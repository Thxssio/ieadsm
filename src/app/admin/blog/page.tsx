"use client";

import { blogHref } from "@/lib/blog/urls";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import {
  ExternalLink,
  Globe2,
  NotebookPen,
  Plus,
  Search,
  Tags,
  Trash2,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { PostCover } from "@/components/blog/PostCard";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { useBlogCategories, useBlogPosts } from "@/lib/blog/client";
import { longDate, slugify } from "@/lib/blog/text";
import {
  DEFAULT_CATEGORIES,
  STATUS_LABELS,
  type BlogStatus,
} from "@/lib/blog/types";
import { db } from "@/lib/firebase/client";
import { friendlyError } from "@/lib/firebase/errors";

const TABS: { status: BlogStatus; label: string }[] = [
  { status: "pending", label: "Para revisar" },
  { status: "published", label: "Publicados" },
  { status: "draft", label: "Rascunhos" },
  { status: "rejected", label: "Recusados" },
];

const STATUS_STYLES: Record<BlogStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  rejected: "bg-red-50 text-red-600 border-red-200",
};

export default function AdminBlogPage() {
  const router = useRouter();
  const { isAuthenticated, isReady, role } = useAuth();
  const { pushToast } = useToast();
  const { posts, loading } = useBlogPosts();
  const { categories, stored } = useBlogCategories();
  const [tab, setTab] = useState<BlogStatus>("pending");
  const [term, setTerm] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const isAdmin = role === "admin";

  useEffect(() => {
    if (isReady && !isAuthenticated) router.replace("/?login=1");
  }, [isReady, isAuthenticated, router]);

  const counts = useMemo(() => {
    const result: Record<BlogStatus, number> = {
      pending: 0,
      published: 0,
      draft: 0,
      rejected: 0,
    };
    for (const post of posts) result[post.status] += 1;
    return result;
  }, [posts]);

  // Abre já na aba que tem algo, começando pelo que espera revisão.
  const [tabChosen, setTabChosen] = useState(false);
  useEffect(() => {
    if (tabChosen || loading) return;
    const first = TABS.find((item) => counts[item.status] > 0);
    if (first) setTab(first.status);
    setTabChosen(true);
  }, [counts, loading, tabChosen]);

  const names = useMemo(
    () => Object.fromEntries(categories.map((item) => [item.id, item.name])),
    [categories]
  );

  const shown = useMemo(() => {
    const words = term.toLowerCase().split(/\s+/).filter(Boolean);
    return posts.filter(
      (post) =>
        post.status === tab &&
        words.every((word) =>
          [post.title, post.authorName, names[post.categoryId]]
            .join(" ")
            .toLowerCase()
            .includes(word)
        )
    );
  }, [posts, tab, term, names]);

  const usage = useMemo(() => {
    const result: Record<string, number> = {};
    for (const post of posts)
      result[post.categoryId] = (result[post.categoryId] ?? 0) + 1;
    return result;
  }, [posts]);

  // Grava as categorias sugeridas na primeira vez que um administrador mexe.
  const ensureStored = async () => {
    if (!db || stored) return;
    const batch = writeBatch(db);
    for (const category of DEFAULT_CATEGORIES) {
      batch.set(doc(db, "blogCategories", category.id), {
        name: category.name,
        order: category.order,
      });
    }
    await batch.commit();
  };

  const addCategory = async (event: FormEvent) => {
    event.preventDefault();
    const name = newCategory.trim();
    const id = slugify(name);
    if (!db || !name || !id) return;
    if (categories.some((item) => item.id === id)) {
      pushToast({ type: "error", title: "Essa categoria já existe" });
      return;
    }
    try {
      await ensureStored();
      await setDoc(doc(db, "blogCategories", id), {
        name,
        order: Math.max(0, ...categories.map((item) => item.order ?? 0)) + 1,
        createdAt: serverTimestamp(),
      });
      setNewCategory("");
      pushToast({ type: "success", title: `Categoria "${name}" criada` });
    } catch (error) {
      pushToast({
        type: "error",
        title: "Não foi possível criar a categoria",
        description: friendlyError(error, "Tente novamente em instantes."),
      });
    }
  };

  const removeCategory = async (id: string, name: string) => {
    if (!db) return;
    if (usage[id]) {
      pushToast({
        type: "error",
        title: "Categoria em uso",
        description: `Mude a categoria dos ${usage[id]} texto(s) de "${name}" antes de excluir.`,
      });
      return;
    }
    if (!window.confirm(`Excluir a categoria "${name}"?`)) return;
    try {
      await ensureStored();
      await deleteDoc(doc(db, "blogCategories", id));
      pushToast({ type: "success", title: "Categoria excluída" });
    } catch (error) {
      pushToast({
        type: "error",
        title: "Não foi possível excluir",
        description: friendlyError(error, "Tente novamente em instantes."),
      });
    }
  };

  if (!isReady || !isAuthenticated) {
    return <div className="min-h-screen bg-slate-50" />;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-900">
      <AdminHeader
        title="Blog"
        subtitle="Escreva, revise e publique os textos do blog."
        icon={<NotebookPen className="h-6 w-6" />}
        right={
          <Link
            href={blogHref()}
            target="_blank"
            className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-900"
          >
            <Globe2 className="h-4 w-4" aria-hidden="true" />
            Ver o blog
          </Link>
        }
      />

      <main className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_20rem] lg:px-8">
        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Situação dos textos"
              className="flex gap-1 overflow-x-auto rounded-full bg-slate-200/60 p-1"
            >
              {TABS.map((item) => (
                <button
                  key={item.status}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.status}
                  onClick={() => setTab(item.status)}
                  className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    tab === item.status
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {item.label}
                  {counts[item.status] ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        item.status === "pending"
                          ? "bg-amber-400 text-amber-950"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {counts[item.status]}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
            <Link
              href="/admin/blog/novo"
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Novo texto
            </Link>
          </div>

          <label className="relative mt-6 block">
            <span className="sr-only">Buscar textos</span>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Buscar por título, autor ou categoria"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>

          <div className="mt-6 space-y-3">
            {loading ? (
              [1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-24 animate-pulse rounded-2xl bg-white"
                />
              ))
            ) : shown.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-500">
                {tab === "pending"
                  ? "Nenhum texto esperando revisão."
                  : "Nenhum texto aqui."}
              </p>
            ) : (
              shown.map((post) => (
                <article
                  key={post.id}
                  className="relative flex gap-4 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm transition hover:border-blue-200 hover:shadow-md"
                >
                  <PostCover
                    post={post}
                    className="h-20 w-28 shrink-0 rounded-xl sm:h-24 sm:w-36"
                  />
                  <div className="min-w-0 flex-1 py-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATUS_STYLES[post.status]}`}
                      >
                        {STATUS_LABELS[post.status]}
                      </span>
                      {post.source === "public" ? (
                        <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-violet-700">
                          Enviado pelo site
                        </span>
                      ) : null}
                      <span className="text-xs font-semibold text-blue-700">
                        {names[post.categoryId] ?? "Sem categoria"}
                      </span>
                    </div>
                    <h2 className="mt-1 truncate font-bold text-slate-900">
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="after:absolute after:inset-0"
                      >
                        {post.title || "Sem título"}
                      </Link>
                    </h2>
                    <p className="mt-0.5 truncate text-sm text-slate-500">
                      {post.authorName || "Sem autor"} ·{" "}
                      {post.status === "published"
                        ? `publicado em ${longDate(post.publishedAt)}`
                        : `enviado em ${longDate(post.createdAt)}`}
                    </p>
                  </div>
                  {post.status === "published" && post.slug ? (
                    <Link
                      href={blogHref(`/${post.slug}`)}
                      target="_blank"
                      aria-label={`Ver "${post.title}" no site`}
                      className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center self-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-blue-700"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <Tags className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              Categorias
            </h2>
            <ul className="mt-4 divide-y divide-slate-100">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <span className="font-medium text-slate-700">
                    {category.name}
                  </span>
                  <span className="flex items-center gap-2 text-slate-400">
                    {usage[category.id] ?? 0}
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() =>
                          removeCategory(category.id, category.name)
                        }
                        aria-label={`Excluir a categoria ${category.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
            {isAdmin ? (
              <form onSubmit={addCategory} className="mt-4 flex gap-2">
                <label htmlFor="new-category" className="sr-only">
                  Nova categoria
                </label>
                <input
                  id="new-category"
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                  maxLength={40}
                  placeholder="Nova categoria"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
                <button
                  type="submit"
                  disabled={!newCategory.trim()}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white transition hover:bg-slate-700 disabled:opacity-40"
                >
                  Criar
                </button>
              </form>
            ) : (
              <p className="mt-4 text-xs text-slate-500">
                Só administradores criam e excluem categorias.
              </p>
            )}
          </section>

          <section className="rounded-3xl border border-blue-100 bg-blue-50/60 p-6 text-sm text-slate-600">
            <h2 className="font-bold text-slate-900">Como funciona</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                Qualquer pessoa pode enviar um texto em{" "}
                <Link
                  href={blogHref("/enviar")}
                  target="_blank"
                  className="font-semibold text-blue-700 underline"
                >
                  blog.adsantamariars.com.br/enviar
                </Link>
                . Ele chega em <strong>Para revisar</strong> e só aparece no
                site depois de aprovado.
              </li>
              <li>
                Administradores e escritores do blog escrevem, revisam e
                publicam.
              </li>
              <li>O site mostra textos novos em até 2 minutos.</li>
            </ul>
          </section>
        </aside>
      </main>
    </div>
  );
}
