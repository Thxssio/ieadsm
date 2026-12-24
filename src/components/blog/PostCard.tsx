import { blogHref } from "@/lib/blog/urls";
import Link from "next/link";
import { Clock, ImageOff } from "lucide-react";
import { longDate, readingMinutes, safeImage } from "@/lib/blog/text";
import type { BlogPost } from "@/lib/blog/types";

/** Capa do texto. Sem imagem escolhida, mostra um quadro vazio (só no painel). */
export function PostCover({
  post,
  className,
  priority = false,
}: {
  post: Pick<BlogPost, "cover" | "title">;
  className: string;
  priority?: boolean;
}) {
  const src = safeImage(post.cover);
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-slate-300 ${className}`}
      >
        <ImageOff className="h-6 w-6" aria-label="Sem imagem" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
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
  const hasCover = Boolean(safeImage(post.cover));
  // Destaque sem imagem: cartão escuro, só com o texto.
  const dark = featured && !hasCover;
  return (
    <article
      className={`group relative flex overflow-hidden rounded-3xl border shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-950/5 ${
        dark
          ? "border-transparent bg-brand bg-[radial-gradient(ellipse_at_top_right,rgba(59,130,246,0.35),transparent_60%)]"
          : "border-slate-100 bg-white"
      } ${featured && hasCover ? "flex-col md:flex-row" : "flex-col"}`}
    >
      {hasCover ? (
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
      ) : !featured ? (
        // Sem imagem: o resumo ocupa o lugar da foto, como uma citação.
        <div className="relative flex aspect-[16/10] flex-col justify-center overflow-hidden bg-gradient-to-br from-blue-50 via-white to-amber-50 px-7">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 left-4 select-none font-serif text-[7rem] leading-none text-blue-200/70"
          >
            &ldquo;
          </span>
          <p className="relative line-clamp-4 font-serif text-[1.35rem] italic leading-snug text-slate-700">
            {post.excerpt}
          </p>
        </div>
      ) : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-2 select-none font-serif text-[9rem] leading-none text-white/10"
        >
          &ldquo;
        </span>
      )}
      <div
        className={`relative flex flex-1 flex-col ${
          dark ? "p-8 md:p-14" : featured ? "p-7 md:p-10" : "p-6"
        }`}
      >
        {category ? (
          <p
            className={`text-xs font-bold uppercase tracking-[0.16em] ${
              dark ? "text-ember" : "text-blue-700"
            }`}
          >
            {category}
          </p>
        ) : null}
        <h2
          className={`mt-2 font-display font-bold leading-tight ${
            dark ? "max-w-3xl text-white" : "text-slate-900"
          } ${
            dark
              ? "text-3xl md:text-5xl"
              : featured
                ? "text-2xl md:text-4xl"
                : "text-xl"
          }`}
        >
          <Link
            href={blogHref(`/${post.slug}`)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {post.title}
          </Link>
        </h2>
        {post.excerpt && (hasCover || featured) ? (
          <p
            className={`mt-3 ${dark ? "max-w-2xl text-blue-100" : "text-slate-600"} ${
              featured
                ? "text-lg md:line-clamp-4"
                : hasCover
                  ? "line-clamp-3"
                  : "line-clamp-5"
            }`}
          >
            {post.excerpt}
          </p>
        ) : null}
        <p
          className={`mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-5 text-sm ${
            dark ? "text-blue-200" : "text-slate-500"
          }`}
        >
          <span
            className={`font-semibold ${dark ? "text-white" : "text-slate-700"}`}
          >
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
