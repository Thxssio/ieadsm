"use client";

import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  type DocumentData,
  type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { slugify } from "@/lib/blog/text";
import {
  DEFAULT_CATEGORIES,
  type BlogCategory,
  type BlogPost,
} from "@/lib/blog/types";

const millis = (value: unknown) =>
  value && typeof (value as Timestamp).toMillis === "function"
    ? (value as Timestamp).toMillis()
    : typeof value === "number"
      ? value
      : undefined;

export const toPost = (id: string, data: DocumentData): BlogPost => ({
  id,
  title: data.title ?? "",
  slug: data.slug ?? "",
  excerpt: data.excerpt ?? "",
  content: data.content ?? "",
  cover: data.cover ?? "",
  categoryId: data.categoryId ?? "",
  authorName: data.authorName ?? "",
  source: data.source === "public" ? "public" : "staff",
  status: data.status ?? "draft",
  reviewNote: data.reviewNote ?? "",
  createdAt: millis(data.createdAt),
  updatedAt: millis(data.updatedAt),
  publishedAt: millis(data.publishedAt),
});

/** Todos os textos (a equipe do blog lê todos), do mais novo ao mais antigo. */
export function useBlogPosts() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    return onSnapshot(
      collection(db, "blogPosts"),
      (snap) => {
        setPosts(
          snap.docs
            .map((item) => toPost(item.id, item.data()))
            .sort(
              (a, b) =>
                (b.publishedAt ?? b.createdAt ?? Infinity) -
                (a.publishedAt ?? a.createdAt ?? Infinity)
            )
        );
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );
  }, []);

  return { posts, loading, error };
}

/** Categorias; sem nenhuma cadastrada, as sugeridas (stored = false). */
export function useBlogCategories() {
  const [categories, setCategories] =
    useState<BlogCategory[]>(DEFAULT_CATEGORIES);
  const [stored, setStored] = useState(true);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(collection(db, "blogCategories"), (snap) => {
      const list = snap.docs
        .map((item) => ({ ...(item.data() as BlogCategory), id: item.id }))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      setStored(list.length > 0);
      setCategories(list.length ? list : DEFAULT_CATEGORIES);
    });
  }, []);

  return { categories, stored };
}

/** Endereço do texto a partir do título, sem repetir o de outro texto. */
export function uniqueSlug(
  wanted: string,
  posts: Pick<BlogPost, "id" | "slug">[],
  selfId?: string
) {
  const base = slugify(wanted) || "texto";
  const taken = new Set(
    posts.filter((post) => post.id !== selfId).map((post) => post.slug)
  );
  let slug = base;
  for (let n = 2; taken.has(slug); n += 1) slug = `${base}-${n}`;
  return slug;
}
