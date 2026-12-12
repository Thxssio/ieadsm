import {
  DEFAULT_CATEGORIES,
  type BlogCategory,
  type BlogPost,
} from "@/lib/blog/types";

/**
 * Leitura do blog no servidor, pela API pública do Firestore, para as páginas
 * chegarem prontas no HTML (bom para o Google). As regras só deixam ler sem
 * login os textos publicados, então a busca sempre filtra por eles.
 */
const REVALIDATE_SECONDS = 120;

type Value = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
};
type Document = { name: string; fields?: Record<string, Value> };

function decode(value: Value): unknown {
  if (value.timestampValue) return Date.parse(value.timestampValue);
  if (value.integerValue !== undefined) return Number(value.integerValue);
  return value.stringValue ?? value.doubleValue ?? value.booleanValue;
}

const fieldsOf = (document: Document) => ({
  ...Object.fromEntries(
    Object.entries(document.fields ?? {}).map(([key, value]) => [
      key,
      decode(value),
    ])
  ),
  id: document.name.split("/").at(-1)!,
});

const base = () => {
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const database = process.env.NEXT_PUBLIC_FIRESTORE_DATABASE_ID || "ieadsm";
  return project
    ? `https://firestore.googleapis.com/v1/projects/${project}/databases/${database}/documents`
    : "";
};

async function request<T>(url: string, init?: RequestInit) {
  try {
    const response = await fetch(url, {
      ...init,
      cache: "force-cache",
      next: { revalidate: REVALIDATE_SECONDS, tags: ["blog"] },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    console.warn("[blog]", url.split("/documents")[1] ?? url, error);
    return undefined;
  }
}

const toPost = (document: Document) => {
  const data = fieldsOf(document) as Partial<BlogPost> & { id: string };
  return {
    title: "",
    slug: data.id,
    excerpt: "",
    content: "",
    cover: "",
    categoryId: "",
    authorName: "",
    source: "staff",
    status: "published",
    ...data,
  } as BlogPost;
};

/** Textos publicados, do mais novo para o mais antigo. */
export async function getPublishedPosts(): Promise<BlogPost[]> {
  const url = base();
  if (!url) return [];
  const rows = await request<{ document?: Document }[]>(`${url}:runQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "blogPosts" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "status" },
            op: "EQUAL",
            value: { stringValue: "published" },
          },
        },
        limit: 500,
      },
    }),
  });
  return (rows ?? [])
    .flatMap((row) => (row.document ? [toPost(row.document)] : []))
    .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0));
}

export async function getPostBySlug(slug: string) {
  const posts = await getPublishedPosts();
  return posts.find((post) => post.slug === slug);
}

/** Categorias do painel; sem nenhuma cadastrada, as sugeridas. */
export async function getCategories(): Promise<BlogCategory[]> {
  const url = base();
  if (!url) return DEFAULT_CATEGORIES;
  const data = await request<{ documents?: Document[] }>(
    `${url}/blogCategories?pageSize=100`
  );
  const list = (data?.documents ?? []).map(
    (document) => fieldsOf(document) as BlogCategory
  );
  return list.length
    ? list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : DEFAULT_CATEGORIES;
}
