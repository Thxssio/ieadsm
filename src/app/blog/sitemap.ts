import type { MetadataRoute } from "next";
import { getCategories, getPublishedPosts } from "@/lib/blog/server";
import { blogUrl } from "@/lib/blog/urls";

export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([
    getPublishedPosts().catch(() => []),
    getCategories().catch(() => []),
  ]);
  const used = new Set(posts.map((post) => post.categoryId));
  return [
    { url: blogUrl() },
    { url: blogUrl("/enviar") },
    ...categories
      .filter((category) => used.has(category.id))
      .map((category) => ({ url: blogUrl(`/categoria/${category.id}`) })),
    ...posts.map((post) => {
      const changed = post.updatedAt ?? post.publishedAt;
      return {
        url: blogUrl(`/${post.slug}`),
        ...(changed ? { lastModified: new Date(changed) } : {}),
      };
    }),
  ];
}
