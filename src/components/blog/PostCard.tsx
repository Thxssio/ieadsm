import Link from "next/link";
import { Clock } from "lucide-react";
import { longDate, readingMinutes, safeImage } from "@/lib/blog/text";
import { BLOG_COVER_FALLBACK, type BlogPost } from "@/lib/blog/types";

export function PostCover({
  post,
  className,
  priority = false,
}: {
  post: Pick<BlogPost, "cover" | "title">;
  className: string;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={safeImage(post.cover) || BLOG_COVER_FALLBACK}
      alt=""
      loading={priority ? "eager" : "lazy"}
      className={`object-cover ${className}`}
    />
  );
}

/** Card de um texto na lista do blog. */
export default function PostCard({
  post,
  category,
  featured = false,
}: {
  post: BlogPost;
  category?: string;
  featured?: boolean;
}) {
  return (
    <article
      className={`group relative flex overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-950/5 ${
        featured ? "flex-col md:flex-row" : "flex-col"
      }`}
    >
      <div
        className={`relative overflow-hidden bg-slate-100 ${
          featured
            ? "aspect-[16/10] md:aspect-auto md:w-[55%]"
            : "aspect-[16/10]"
        }`}
      >
        <PostCover
          post={post}
          priority={featured}
          className="absolute inset-0 h-full w-full transition duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div
        className={`flex flex-1 flex-col ${featured ? "p-7 md:p-10" : "p-6"}`}
      >
        {category ? (
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
            {category}
          </p>
        ) : null}
        <h2
          className={`mt-2 font-display font-bold leading-tight text-slate-900 ${
            featured ? "text-2xl md:text-4xl" : "text-xl"
          }`}
        >
          <Link
            href={`/blog/${post.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {post.title}
          </Link>
        </h2>
        {post.excerpt ? (
          <p
            className={`mt-3 text-slate-600 ${
              featured ? "text-lg md:line-clamp-4" : "line-clamp-3"
            }`}
          >
            {post.excerpt}
          </p>
        ) : null}
        <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-5 text-sm text-slate-500">
          <span className="font-semibold text-slate-700">
            {post.authorName}
          </span>
          <span aria-hidden="true">·</span>
          <span>{longDate(post.publishedAt)}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {readingMinutes(post.content)} min
          </span>
        </p>
      </div>
    </article>
  );
}
