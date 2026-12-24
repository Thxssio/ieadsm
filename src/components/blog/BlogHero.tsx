import { blogHref } from "@/lib/blog/urls";
import Link from "next/link";
import { PenLine } from "lucide-react";
import type { BlogCategory } from "@/lib/blog/types";

/** Topo das páginas do blog, com as categorias. */
export default function BlogHero({
  title,
  description,
  categories,
  active,
}: {
  title: string;
  description: string;
  categories: BlogCategory[];
  active?: string;
}) {
  const chip = (selected: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
      selected
        ? "bg-brand text-white shadow-md shadow-blue-950/20"
        : "border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700"
    }`;

  return (
    <header className="mb-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-700">
            Blog
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold leading-[1.05] text-slate-900 md:text-6xl">
            {title}
          </h1>
          <p className="mt-4 text-lg text-slate-600">{description}</p>
        </div>
        <Link
          href={blogHref("/enviar")}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-ember px-5 py-3 font-bold text-night shadow-lg shadow-amber-500/20 transition hover:brightness-105 md:self-auto"
        >
          <PenLine className="h-4 w-4" aria-hidden="true" />
          Escreva para o blog
        </Link>
      </div>

      <nav
        aria-label="Categorias do blog"
        className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        <Link
          href={blogHref()}
          className={chip(!active)}
          aria-current={!active ? "page" : undefined}
        >
          Todos
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={blogHref(`/categoria/${category.id}`)}
            className={chip(active === category.id)}
            aria-current={active === category.id ? "page" : undefined}
          >
            {category.name}
          </Link>
        ))}
      </nav>
    </header>
  );
}
