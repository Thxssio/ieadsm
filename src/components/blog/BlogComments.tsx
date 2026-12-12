"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  type Timestamp,
} from "firebase/firestore";
import { Loader2, LogOut, MessageCircle, Send, Trash2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { db } from "@/lib/firebase/client";
import { friendlyError } from "@/lib/firebase/errors";

const MAX = 1500;

type Comment = {
  id: string;
  uid: string;
  name: string;
  photo: string;
  text: string;
  createdAt?: number;
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

function Avatar({ name, photo }: { name: string; photo: string }) {
  if (photo.startsWith("https://")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt=""
        referrerPolicy="no-referrer"
        className="h-10 w-10 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

const when = (ms?: number) => {
  if (!ms) return "agora";
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  return new Date(ms).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
};

/** Comentários de um texto. Para comentar, entra com a conta Google. */
export default function BlogComments({ postId }: { postId: string }) {
  const { user, isReady, isStaff, loginWithGoogle, logout } = useAuth();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!db) {
      setComments([]);
      return;
    }
    return onSnapshot(
      query(collection(db, "blogComments"), where("postId", "==", postId)),
      (snap) =>
        setComments(
          snap.docs
            .map((item) => {
              const data = item.data();
              return {
                id: item.id,
                uid: data.uid ?? "",
                name: data.name ?? "",
                photo: data.photo ?? "",
                text: data.text ?? "",
                createdAt: (data.createdAt as Timestamp | null)?.toMillis?.(),
              };
            })
            .sort(
              (a, b) => (a.createdAt ?? Infinity) - (b.createdAt ?? Infinity)
            )
        ),
      () => setComments([])
    );
  }, [postId]);

  const signIn = async () => {
    setError("");
    setSigningIn(true);
    const result = await loginWithGoogle();
    setSigningIn(false);
    if (result.error) setError(result.error);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!db || !user || !body) return;
    setSending(true);
    setError("");
    try {
      await addDoc(collection(db, "blogComments"), {
        postId,
        uid: user.uid,
        name: (user.displayName || user.email?.split("@")[0] || "Leitor").slice(
          0,
          80
        ),
        photo: (user.photoURL ?? "").slice(0, 1000),
        text: body.slice(0, MAX),
        createdAt: serverTimestamp(),
      });
      setText("");
    } catch (err) {
      setError(friendlyError(err, "Não foi possível enviar o comentário."));
    } finally {
      setSending(false);
    }
  };

  const remove = async (comment: Comment) => {
    if (!db || !window.confirm("Apagar este comentário?")) return;
    try {
      await deleteDoc(doc(db, "blogComments", comment.id));
    } catch (err) {
      setError(friendlyError(err, "Não foi possível apagar o comentário."));
    }
  };

  const count = comments?.length ?? 0;

  return (
    <section aria-labelledby="comentarios" className="mt-14">
      <h2
        id="comentarios"
        className="flex items-center gap-2 font-display text-2xl font-bold text-slate-900"
      >
        <MessageCircle className="h-6 w-6 text-blue-700" aria-hidden="true" />
        Comentários
        {count ? <span className="text-slate-400">({count})</span> : null}
      </h2>

      <div className="mt-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
        {!isReady ? (
          <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
        ) : user ? (
          <form onSubmit={submit}>
            <div className="flex gap-3">
              <Avatar
                name={user.displayName ?? ""}
                photo={user.photoURL ?? ""}
              />
              <div className="min-w-0 flex-1">
                <label htmlFor="comment-text" className="sr-only">
                  Seu comentário
                </label>
                <textarea
                  id="comment-text"
                  rows={3}
                  maxLength={MAX}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Escreva um comentário com respeito e carinho"
                  className="w-full resize-y rounded-2xl border border-slate-200 px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-500">
                    Comentando como{" "}
                    <strong className="text-slate-700">
                      {user.displayName || user.email}
                    </strong>
                    {!isStaff ? (
                      <>
                        {" · "}
                        <button
                          type="button"
                          onClick={() => void logout()}
                          className="inline-flex items-center gap-1 font-semibold text-slate-500 underline-offset-2 hover:text-red-600 hover:underline"
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          Sair
                        </button>
                      </>
                    ) : null}
                  </p>
                  <button
                    type="submit"
                    disabled={sending || !text.trim()}
                    className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 font-bold text-white transition hover:bg-blue-900 disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    Comentar
                  </button>
                </div>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-slate-600">
              Entre com a sua conta Google para comentar. Seu nome e foto
              aparecem junto do comentário.
            </p>
            <button
              type="button"
              onClick={signIn}
              disabled={signingIn}
              className="inline-flex shrink-0 items-center gap-3 rounded-full border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
            >
              {signingIn ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <GoogleIcon />
              )}
              Entrar com Google
            </button>
          </div>
        )}
        {error ? (
          <p role="alert" className="mt-3 text-sm font-medium text-red-600">
            {error}
          </p>
        ) : null}
      </div>

      {comments === null ? null : comments.length === 0 ? (
        <p className="mt-6 text-slate-500">Seja o primeiro a comentar.</p>
      ) : (
        <ul className="mt-6 space-y-5">
          {comments.map((comment) => (
            <li key={comment.id} className="flex gap-3">
              <Avatar name={comment.name} photo={comment.photo} />
              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-white px-4 py-3 shadow-sm ring-1 ring-slate-100">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm">
                    <strong className="text-slate-900">{comment.name}</strong>
                    <span className="text-slate-400">
                      {" "}
                      · {when(comment.createdAt)}
                    </span>
                  </p>
                  {user && (user.uid === comment.uid || isStaff) ? (
                    <button
                      type="button"
                      onClick={() => void remove(comment)}
                      aria-label="Apagar comentário"
                      title="Apagar comentário"
                      className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                <p className="mt-1 whitespace-pre-line text-slate-700 [overflow-wrap:anywhere]">
                  {comment.text}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
