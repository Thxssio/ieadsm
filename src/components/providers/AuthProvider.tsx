"use client";

import type { ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  sendPasswordResetEmail,
  signOut,
  type User,
} from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { friendlyError } from "@/lib/firebase/errors";
import { isStaffRole, roleOf, type AnyRole } from "@/lib/roles";

type AuthContextValue = {
  isAuthenticated: boolean;
  isReady: boolean;
  user: User | null;
  /** Papel da conta; null enquanto carrega ou sem login. */
  role: AnyRole | null;
  /** Administrador ou escritor do blog (pode usar o painel). */
  isStaff: boolean;
  /** Entrar com Google, para comentar no blog. */
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [role, setRole] = useState<AnyRole | null>(null);
  const isStaff = isStaffRole(role);

  const updatePresence = useCallback(
    async (currentUser: User, state: "online" | "offline") => {
      if (!db) return;
      try {
        const ref = doc(db, "presence", currentUser.uid);
        await setDoc(
          ref,
          {
            uid: currentUser.uid,
            email: currentUser.email ?? "",
            displayName: currentUser.displayName ?? "",
            state,
            lastSeen: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (error) {
        console.warn("[AuthProvider] Presence update failed:", error);
      }
    },
    []
  );

  useEffect(() => {
    if (!auth) {
      setIsReady(true);
      return;
    }
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsReady(true);
    });
  }, []);

  // Papel em userFlags/{uid}. Sem papel gravado, o servidor define: contas
  // antigas da equipe são administradoras, as novas são de leitores.
  useEffect(() => {
    if (!db || !user) {
      setRole(null);
      return;
    }
    let asked = false;
    return onSnapshot(
      doc(db, "userFlags", user.uid),
      (snap) => {
        const stored = roleOf(snap.data());
        setRole(stored);
        if (stored || asked) return;
        asked = true;
        void user
          .getIdToken()
          .then((token) =>
            fetch("/api/auth/role", {
              method: "POST",
              headers: { Authorization: `Bearer ${token}` },
            })
          )
          .then((res) => res.json())
          .then((data) => setRole(roleOf(data) ?? "reader"))
          .catch(() => setRole("reader"));
      },
      () => setRole("reader")
    );
  }, [user]);

  // "Online" no painel de usuários: só a equipe.
  useEffect(() => {
    if (!user || !isStaff) return;
    void updatePresence(user, "online");
    const timer = setInterval(() => void updatePresence(user, "online"), 45000);
    return () => clearInterval(timer);
  }, [user, isStaff, updatePresence]);

  const loginWithGoogle = useCallback(async () => {
    if (!auth) return { ok: false, error: "Login indisponível agora." };
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await signInWithPopup(auth, provider);
      return { ok: true };
    } catch (error) {
      const code = (error as { code?: string }).code ?? "";
      if (code === "auth/popup-blocked") {
        await signInWithRedirect(auth, provider);
        return { ok: true };
      }
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        return { ok: false };
      }
      return {
        ok: false,
        error: friendlyError(error, "Não foi possível entrar com o Google."),
      };
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      if (!auth) {
        return { ok: false, error: "Firebase Auth não configurado." };
      }
      try {
        await signInWithEmailAndPassword(auth, email, password);
        return { ok: true };
      } catch (error) {
        const message =
          friendlyError(
          error,
          "Não foi possível entrar. Tente de novo em instantes."
        );
        return { ok: false, error: message };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    if (!auth) return;
    const currentUser = auth.currentUser;
    if (currentUser && isStaff) {
      await updatePresence(currentUser, "offline");
    }
    await signOut(auth);
  }, [updatePresence, isStaff]);

  const resetPassword = useCallback(async (email: string) => {
    if (!auth) {
      return { ok: false, error: "Firebase Auth não configurado." };
    }
    const trimmed = email.trim();
    if (!trimmed) {
      return { ok: false, error: "Informe um email válido." };
    }
    try {
      const actionCodeSettings = {
        url: typeof window !== "undefined" 
          ? `${window.location.origin}/?mode=resetPassword` 
          : "https://ieadsm.web.app/?mode=resetPassword",
        handleCodeInApp: false,
      };
      await sendPasswordResetEmail(auth, trimmed, actionCodeSettings);
      return { ok: true };
    } catch (error) {
      const message =
        friendlyError(
          error,
          "Não foi possível enviar o e-mail de recuperação. Tente de novo em instantes."
        );
      console.error("[AuthProvider] Reset password error:", error);
      return { ok: false, error: message };
    }
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(user),
      isReady,
      user,
      role,
      isStaff,
      loginWithGoogle,
      login,
      resetPassword,
      logout,
    }),
    [isReady, user, role, isStaff, loginWithGoogle, login, resetPassword, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
