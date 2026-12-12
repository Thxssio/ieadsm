"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { canOpen } from "@/lib/roles";

/**
 * O escritor do blog só usa a área do blog: qualquer outra página do painel
 * leva para lá. Quem só comenta no blog não entra no painel. O bloqueio de verdade está nas regras do Firestore e da API;
 * aqui é para ninguém cair numa tela que não pode usar.
 */
export default function AdminRoleGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, user } = useAuth();
  const waiting = Boolean(user) && role === null;
  const blocked = role !== null && !canOpen(role, pathname);

  useEffect(() => {
    if (blocked) router.replace(role === "blogWriter" ? "/admin/blog" : "/");
  }, [blocked, role, router]);

  return blocked || waiting ? (
    <div className="min-h-screen bg-slate-50" />
  ) : (
    children
  );
}
