/**
 * Papéis do painel, guardados em userFlags/{uid}.role.
 * - admin: acesso a tudo (quem não tem papel definido também é admin).
 * - blogWriter: só a área do blog; escreve, revisa e publica textos.
 */
export type Role = "admin" | "blogWriter";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  blogWriter: "Escritor do blog",
};

export const roleOf = (data?: { role?: unknown } | null): Role =>
  data?.role === "blogWriter" ? "blogWriter" : "admin";

/** Páginas do painel que o escritor do blog pode abrir. */
export const canOpen = (role: Role, pathname: string) =>
  role === "admin" || pathname.startsWith("/admin/blog");
