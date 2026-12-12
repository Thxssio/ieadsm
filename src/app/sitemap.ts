import type { MetadataRoute } from "next";
import { getCategories, getPublishedPosts } from "@/lib/blog/server";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 600;

const PUBLIC_PATHS = [
  "",
  "/institucional",
  "/institucional/historia",
  "/institucional/diretoria",
  "/institucional/assessorias",
  "/congregacoes",
  "/cultos",
  "/ministerios",
  "/eventos",
  "/blog",
  "/contato",
  "/contribua",
  "/links",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([
    getPublishedPosts().catch(() => []),
    getCategories().catch(() => []),
  ]);
  const used = new Set(posts.map((post) => post.categoryId));
  return [
    ...PUBLIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...categories
      .filter((category) => used.has(category.id))
      .map((category) => ({ url: `${SITE_URL}/blog/categoria/${category.id}` })),
    ...posts.map((post) => {
      const changed = post.updatedAt ?? post.publishedAt;
      return {
        url: `${SITE_URL}/blog/${post.slug}`,
        ...(changed ? { lastModified: new Date(changed) } : {}),
      };
    }),
  ];
}
