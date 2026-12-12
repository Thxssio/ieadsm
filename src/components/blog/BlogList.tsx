"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import PostCard from "@/components/blog/PostCard";
import { plainText } from "@/lib/blog/text";
import type { BlogCategory, BlogPost } from "@/lib/blog/types";

const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Destaque, busca e a grade de textos. */
export default function BlogList({
  posts,
  categories,
  emptyText,
}: {
  posts: BlogPost[];
  categories: BlogCategory[];
  emptyText: string;
}) {
  const [term, setTerm] = useState("");
  const names = useMemo(
    () => Object.fromEntries(categories.map((item) => [item.id, item.name])),
    [categories]
  );
  const found = useMemo(() => {
    const words = normalize(term).split(/\s+/).filter(Boolean);
    if (!words.length) return posts;
    return posts.filter((post) => {
      const hay = normalize(
        [
          post.title,
          post.excerpt,
          post.authorName,
          names[post.categoryId],
          plainText(post.content),
        ].join(" ")
      );
      return words.every((word) => hay.includes(word));
    });
  }, [posts, term, names]);

  const searching = term.trim().length > 0;
  const [featured, ...rest] = found;

  return (
    <div>
      {posts.length > 3 ? (
        <label className="relative mb-8 block max-w-md">
          <span className="sr-only">Buscar no blog</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Buscar por tema, título ou autor"
            className="w-full rounded-full border border-slate-200 bg-white py-3 pl-12 pr-5 text-base outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
        </label>
      ) : null}

      {found.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-500">
          {searching ? "Nenhum texto encontrado para essa busca." : emptyText}
        </p>
      ) : (
        <div className="space-y-8">
          {!searching && featured ? (
            <PostCard
              post={featured}
              category={names[featured.categoryId]}
              featured
            />
          ) : null}
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {(searching ? found : rest).map((post) => (
              <PostCard
                key={post.id}
                post={post}
                category={names[post.categoryId]}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
