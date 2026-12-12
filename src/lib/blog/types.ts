/**
 * Blog da igreja.
 *
 * Textos em `blogPosts`: a equipe (administradores e escritores do blog)
 * escreve e publica; qualquer pessoa pode enviar um texto pelo site, que fica
 * "pending" até alguém da equipe aprovar. O contato de quem enviou fica à
 * parte, em `blogContacts/{id do texto}`, que só a equipe lê.
 */
export type BlogStatus = "draft" | "pending" | "published" | "rejected";

export type BlogCategory = {
  /** O próprio slug, usado no endereço /blog/categoria/{id}. */
  id: string;
  name: string;
  order: number;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover: string;
  categoryId: string;
  authorName: string;
  /** "staff" quando escrito no painel; "public" quando enviado pelo site. */
  source: "staff" | "public";
  status: BlogStatus;
  reviewNote?: string;
  /** Datas em milissegundos. */
  createdAt?: number;
  updatedAt?: number;
  publishedAt?: number;
};

export type BlogContact = {
  name: string;
  email: string;
  phone?: string;
};

export const DEFAULT_CATEGORIES: BlogCategory[] = [
  { id: "devocionais", name: "Devocionais", order: 1 },
  { id: "estudos-biblicos", name: "Estudos bíblicos", order: 2 },
  { id: "testemunhos", name: "Testemunhos", order: 3 },
  { id: "familia", name: "Família", order: 4 },
  { id: "jovens", name: "Jovens", order: 5 },
];

export const STATUS_LABELS: Record<BlogStatus, string> = {
  draft: "Rascunho",
  pending: "Aguardando revisão",
  published: "Publicado",
  rejected: "Recusado",
};

export const BLOG_COVER_FALLBACK = "/capa.png";

/** Limites também conferidos nas regras do Firestore. */
export const LIMITS = {
  title: 140,
  excerpt: 300,
  content: 40000,
  name: 80,
};
