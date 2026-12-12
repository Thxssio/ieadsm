/**
 * Papéis, guardados em userFlags/{uid}.role.
 * - admin: acesso a tudo no painel.
 * - blogWriter: só a área do blog; escreve, revisa e publica textos.
 * - reader: conta de quem só comenta no blog (entra com Google); sem painel.
 */
export type Role = "admin" | "blogWriter";
export type AnyRole = Role | "reader";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  blogWriter: "Escritor do blog",
};

/** Papel gravado; null quando ainda não foi definido. */
export const roleOf = (data?: { role?: unknown } | null): AnyRole | null =>
  data?.role === "admin" ||
  data?.role === "blogWriter" ||
  data?.role === "reader"
    ? data.role
    : null;

export const isStaffRole = (role: AnyRole | null | undefined): role is Role =>
  role === "admin" || role === "blogWriter";

/** Páginas do painel que cada papel pode abrir. */
export const canOpen = (role: AnyRole, pathname: string) =>
  role === "admin" ||
  (role === "blogWriter" && pathname.startsWith("/admin/blog"));
