import type { UserRecord } from "firebase-admin/auth";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { roleOf, type AnyRole } from "@/lib/roles";

/**
 * Antes dos comentários, só a equipe tinha conta (com e-mail e senha), e quem
 * não tinha papel gravado era administrador. Essas contas antigas continuam
 * administradoras; contas novas sem papel são de leitores.
 */
const LEGACY_STAFF_BEFORE = Date.parse("2026-12-13T03:00:00Z");

export const legacyRole = (user: UserRecord): AnyRole =>
  user.providerData.some((item) => item.providerId === "password") &&
  Date.parse(user.metadata.creationTime) < LEGACY_STAFF_BEFORE
    ? "admin"
    : "reader";

/** Papel da conta; grava o papel na primeira vez, se ainda não tinha. */
export async function resolveRole(uid: string): Promise<AnyRole | null> {
  const adminDb = getAdminDb();
  const adminAuth = getAdminAuth();
  if (!adminDb || !adminAuth) return null;
  const ref = adminDb.collection("userFlags").doc(uid);
  const stored = roleOf((await ref.get()).data());
  if (stored) return stored;
  const role = legacyRole(await adminAuth.getUser(uid));
  await ref.set({ role, updatedAt: new Date().toISOString() }, { merge: true });
  return role;
}
