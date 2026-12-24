"use client";

import { blogHref } from "@/lib/blog/urls";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import {
  CheckCircle2,
  ExternalLink,
  EyeOff,
  ImagePlus,
  Loader2,
  Mail,
  MessageCircle,
  NotebookPen,
  Save,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import BlogEditor from "@/components/blog/BlogEditor";
import { PostCover } from "@/components/blog/PostCard";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import {
  toPost,
  uniqueSlug,
  useBlogCategories,
  useBlogPosts,
} from "@/lib/blog/client";
import { autoExcerpt, longDate, slugify } from "@/lib/blog/text";
import {
  LIMITS,
  STATUS_LABELS,
  type BlogContact,
  type BlogPost,
  type BlogStatus,
} from "@/lib/blog/types";
import { db, storage } from "@/lib/firebase/client";
import { friendlyError } from "@/lib/firebase/errors";
import { deleteStorageObject } from "@/lib/firebase/storageUtils";

type Form = Pick<
  BlogPost,
  | "title"
  | "slug"
  | "excerpt"
  | "content"
  | "cover"
  | "categoryId"
  | "authorName"
>;

const input =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";
const label = "mb-2 block text-sm font-semibold text-slate-700";

export default function AdminBlogEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "novo";
  const router = useRouter();
  const { isAuthenticated, isReady, user } = useAuth();
  const { pushToast } = useToast();
  const { posts } = useBlogPosts();
  const { categories } = useBlogCategories();

  const [post, setPost] = useState<BlogPost | null>(null);
  const [missing, setMissing] = useState(false);
  const [contact, setContact] = useState<BlogContact | null>(null);
  const [form, setForm] = useState<Form>({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    cover: "",
    categoryId: "",
    authorName: "",
  });
  // O endereço acompanha o título até alguém mexer nele.
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (isReady && !isAuthenticated) router.replace("/?login=1");
  }, [isReady, isAuthenticated, router]);

  // Texto existente: carrega e acompanha mudanças.
  useEffect(() => {
    if (!db || isNew || !isAuthenticated) return;
    return onSnapshot(
      doc(db, "blogPosts", id),
      (snap) => {
        if (!snap.exists()) {
          setMissing(true);
          return;
        }
        const loaded = toPost(snap.id, snap.data());
        setPost((previous) => {
          // Só preenche o formulário na primeira leitura.
          if (!previous) {
            setForm({
              title: loaded.title,
              slug: loaded.slug,
              excerpt: loaded.excerpt,
              content: loaded.content,
              cover: loaded.cover,
              categoryId: loaded.categoryId,
              authorName: loaded.authorName,
            });
            setSlugTouched(Boolean(loaded.slug));
          }
          return loaded;
        });
      },
      () => setMissing(true)
    );
  }, [id, isNew, isAuthenticated]);

  useEffect(() => {
    if (!db || !post || post.source !== "public") return;
    getDoc(doc(db, "blogContacts", post.id))
      .then((snap) =>
        setContact(snap.exists() ? (snap.data() as BlogContact) : null)
      )
      .catch(() => setContact(null));
  }, [post?.id, post?.source]); // eslint-disable-line react-hooks/exhaustive-deps

  // Texto novo: autor e categoria padrão.
  useEffect(() => {
    if (!isNew) return;
    setForm((prev) => ({
      ...prev,
      authorName: prev.authorName || user?.displayName || "",
      categoryId: prev.categoryId || categories[0]?.id || "",
    }));
  }, [isNew, user?.displayName, categories]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "title" && !slugTouched) next.slug = slugify(String(value));
      return next;
    });

  const status: BlogStatus = post?.status ?? "draft";
  const slug = useMemo(
    () => uniqueSlug(form.slug || form.title, posts, post?.id),
    [form.slug, form.title, posts, post?.id]
  );

  const uploadCover = async (file?: File) => {
    if (!file || !storage) return;
    if (!file.type.startsWith("image/")) {
      pushToast({ type: "error", title: "Escolha uma imagem" });
      return;
    }
    setUploading(true);
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const fileRef = ref(storage, `uploads/blog/${Date.now()}-${safe}`);
      await uploadBytes(fileRef, file, { contentType: file.type });
      const url = await getDownloadURL(fileRef);
      // A capa anterior só sai do Storage se ainda não estava salva no texto.
      if (form.cover && form.cover !== post?.cover) {
        void deleteStorageObject(form.cover);
      }
      set("cover", url);
    } catch (error) {
      pushToast({
        type: "error",
        title: "Falha ao enviar a imagem",
        description: friendlyError(error, "Tente novamente em instantes."),
      });
    } finally {
      setUploading(false);
    }
  };

  const save = async (
    next: BlogStatus,
    extra: Record<string, unknown> = {}
  ) => {
    if (!db) return;
    if (!form.title.trim()) {
      pushToast({ type: "error", title: "Dê um título ao texto" });
      return;
    }
    if (next === "published" && form.content.trim().length < 50) {
      pushToast({ type: "error", title: "O texto está vazio ou curto demais" });
      return;
    }
    setBusy(next);
    const content = form.content.trim();
    const data = {
      title: form.title.trim().slice(0, LIMITS.title),
      slug,
      excerpt: (form.excerpt.trim() || autoExcerpt(content)).slice(
        0,
        LIMITS.excerpt
      ),
      content,
      cover: form.cover,
      categoryId: form.categoryId,
      authorName: form.authorName.trim() || "Equipe do blog",
      status: next,
      updatedAt: serverTimestamp(),
      ...(next === "published" && !post?.publishedAt
        ? { publishedAt: serverTimestamp() }
        : {}),
      ...extra,
    };
    try {
      if (isNew) {
        const created = await addDoc(collection(db, "blogPosts"), {
          ...data,
          source: "staff",
          createdAt: serverTimestamp(),
        });
        router.replace(`/admin/blog/${created.id}`);
      } else {
        await updateDoc(doc(db, "blogPosts", id), data);
      }
      setForm((prev) => ({ ...prev, slug }));
      setSlugTouched(true);
      pushToast({
        type: "success",
        title:
          next === "published"
            ? status === "published"
              ? "Alterações publicadas"
              : "Texto publicado"
            : next === "rejected"
              ? "Texto recusado"
              : "Rascunho salvo",
        description:
          next === "published"
            ? "Aparece no blog em até 2 minutos."
            : undefined,
      });
    } catch (error) {
      pushToast({
        type: "error",
        title: "Não foi possível salvar",
        description: friendlyError(error, "Tente novamente em instantes."),
      });
    } finally {
      setBusy(null);
    }
  };

  const reject = () => {
    const note = window.prompt(
      "Motivo da recusa (opcional, fica só no painel):",
      post?.reviewNote ?? ""
    );
    if (note === null) return;
    void save("rejected", { reviewNote: note.trim().slice(0, 500) });
  };

  const remove = async () => {
    if (!db || isNew) return;
    if (!window.confirm("Excluir este texto de vez? Não dá para desfazer."))
      return;
    setBusy("delete");
    try {
      await deleteDoc(doc(db, "blogPosts", id));
      if (post?.source === "public") {
        await deleteDoc(doc(db, "blogContacts", id)).catch(() => undefined);
      }
      if (post?.cover) void deleteStorageObject(post.cover);
      // Os comentários do texto saem junto.
      const comments = await getDocs(
        query(collection(db, "blogComments"), where("postId", "==", id))
      ).catch(() => null);
      await Promise.all(
        (comments?.docs ?? []).map((item) =>
          deleteDoc(item.ref).catch(() => undefined)
        )
      );
      pushToast({ type: "success", title: "Texto excluído" });
      router.replace("/admin/blog");
    } catch (error) {
      setBusy(null);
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

  if (missing) {
    return (
      <div className="min-h-screen bg-slate-50">
        <AdminHeader title="Blog" icon={<NotebookPen className="h-6 w-6" />} />
        <p className="mx-auto max-w-xl px-4 py-20 text-center text-slate-600">
          Texto não encontrado.{" "}
          <Link
            href="/admin/blog"
            className="font-semibold text-blue-700 underline"
          >
            Voltar ao blog
          </Link>
        </p>
      </div>
    );
  }

  const button =
    "inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 font-bold transition disabled:cursor-not-allowed disabled:opacity-60";
  const spinner = (key: string) =>
    busy === key ? (
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
    ) : null;

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-900">
      <AdminHeader
        title={isNew ? "Novo texto" : form.title || "Texto"}
        subtitle={isNew ? "Escreva e publique no blog." : STATUS_LABELS[status]}
        icon={<NotebookPen className="h-6 w-6" />}
        right={
          <Link
            href="/admin/blog"
            className="font-semibold text-blue-700 hover:text-blue-900"
          >
            Todos os textos
          </Link>
        }
      />

      <main className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_21rem] lg:px-8">
        <section className="min-w-0 space-y-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm md:p-8">
          <div>
            <label htmlFor="p-title" className={label}>
              Título
            </label>
            <input
              id="p-title"
              value={form.title}
              maxLength={LIMITS.title}
              onChange={(e) => set("title", e.target.value)}
              className={`${input} font-display text-xl font-bold`}
              placeholder="Título do texto"
            />
            <div className="mt-2 flex items-center gap-1 text-xs text-slate-500">
              <span className="shrink-0">blog.adsantamariars.com.br/</span>
              <label htmlFor="p-slug" className="sr-only">
                Endereço do texto
              </label>
              <input
                id="p-slug"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set(
                    "slug",
                    slugify(e.target.value) || e.target.value.toLowerCase()
                  );
                }}
                className="min-w-0 flex-1 rounded-md border border-transparent px-1 py-0.5 font-mono text-slate-700 outline-none hover:border-slate-200 focus:border-blue-400"
              />
            </div>
            {slug !== (form.slug || slugify(form.title)) && form.title ? (
              <p className="mt-1 text-xs text-amber-700">
                Já existe um texto com esse endereço. Vai ficar: /{slug}
              </p>
            ) : null}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="p-category" className={label}>
                Categoria
              </label>
              <select
                id="p-category"
                value={form.categoryId}
                onChange={(e) => set("categoryId", e.target.value)}
                className={input}
              >
                {!categories.some((item) => item.id === form.categoryId) ? (
                  <option value={form.categoryId}>Escolha uma categoria</option>
                ) : null}
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="p-author" className={label}>
                Autor
              </label>
              <input
                id="p-author"
                value={form.authorName}
                maxLength={LIMITS.name}
                onChange={(e) => set("authorName", e.target.value)}
                className={input}
                placeholder="Nome que aparece no texto"
              />
            </div>
          </div>

          <div>
            <label htmlFor="p-excerpt" className={label}>
              Resumo{" "}
              <span className="font-normal text-slate-400">
                (aparece no card e no Google; em branco, usa o começo do texto)
              </span>
            </label>
            <textarea
              id="p-excerpt"
              rows={2}
              maxLength={LIMITS.excerpt}
              value={form.excerpt}
              onChange={(e) => set("excerpt", e.target.value)}
              className={input}
            />
          </div>

          <div>
            <label htmlFor="p-content" className={label}>
              Texto
            </label>
            <BlogEditor
              id="p-content"
              value={form.content}
              onChange={(value) => set("content", value)}
              rows={22}
            />
          </div>
        </section>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section className="space-y-3 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Situação:{" "}
              <strong className="text-slate-900">
                {STATUS_LABELS[status]}
              </strong>
              {post?.publishedAt ? (
                <span className="block">
                  Publicado em {longDate(post.publishedAt)}
                </span>
              ) : null}
            </p>

            {status === "pending" ? (
              <>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    save("published", { reviewNote: deleteField() })
                  }
                  className={`${button} bg-emerald-600 text-white hover:bg-emerald-700`}
                >
                  {spinner("published") ?? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  Aprovar e publicar
                </button>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={reject}
                  className={`${button} bg-red-50 text-red-700 hover:bg-red-100`}
                >
                  {spinner("rejected") ?? (
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                  )}
                  Recusar
                </button>
              </>
            ) : status === "published" ? (
              <>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => save("published")}
                  className={`${button} bg-blue-600 text-white hover:bg-blue-700`}
                >
                  {spinner("published") ?? (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  Salvar alterações
                </button>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => save("draft")}
                  className={`${button} bg-slate-100 text-slate-700 hover:bg-slate-200`}
                >
                  {spinner("draft") ?? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  )}
                  Tirar do ar
                </button>
                <Link
                  href={blogHref(`/${post?.slug}`)}
                  target="_blank"
                  className={`${button} text-blue-700 hover:bg-blue-50`}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Ver no site
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    save("published", { reviewNote: deleteField() })
                  }
                  className={`${button} bg-blue-600 text-white hover:bg-blue-700`}
                >
                  {spinner("published") ?? (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  Publicar
                </button>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    save(status === "rejected" ? "rejected" : "draft")
                  }
                  className={`${button} bg-slate-100 text-slate-700 hover:bg-slate-200`}
                >
                  {spinner("draft") ?? spinner("rejected") ?? (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  Salvar {status === "rejected" ? "" : "rascunho"}
                </button>
              </>
            )}

            {!isNew ? (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={remove}
                className={`${button} text-sm text-red-600 hover:bg-red-50`}
              >
                {spinner("delete") ?? (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
                Excluir texto
              </button>
            ) : null}

            {post?.reviewNote ? (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                Motivo da recusa: {post.reviewNote}
              </p>
            ) : null}
          </section>

          {post?.source === "public" ? (
            <section className="rounded-3xl border border-violet-100 bg-violet-50/60 p-6 text-sm">
              <h2 className="font-bold text-slate-900">Enviado pelo site</h2>
              {contact ? (
                <div className="mt-3 space-y-2 text-slate-600">
                  <p className="font-semibold text-slate-800">{contact.name}</p>
                  <a
                    href={`mailto:${contact.email}`}
                    className="flex items-center gap-2 font-semibold text-blue-700 hover:underline [overflow-wrap:anywhere]"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {contact.email}
                  </a>
                  {contact.phone ? (
                    <a
                      href={`https://wa.me/55${contact.phone.replace(/\D/g, "").replace(/^55/, "")}`}
                      target="_blank"
                      rel="noopener"
                      className="flex items-center gap-2 font-semibold text-emerald-700 hover:underline"
                    >
                      <MessageCircle
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      {contact.phone}
                    </a>
                  ) : null}
                </div>
              ) : (
                <p className="mt-2 text-slate-500">Sem contato registrado.</p>
              )}
              <p className="mt-3 text-xs text-slate-500">
                O contato não aparece no site. Revise o texto antes de aprovar.
              </p>
            </section>
          ) : null}

          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className={label}>Capa</h2>
            <PostCover
              post={{ cover: form.cover, title: form.title }}
              className="aspect-[16/9] w-full rounded-2xl"
            />
            <div className="mt-3 flex gap-2">
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                {uploading ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                )}
                {form.cover ? "Trocar" : "Enviar imagem"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => void uploadCover(e.target.files?.[0])}
                />
              </label>
              {form.cover ? (
                <button
                  type="button"
                  onClick={() => set("cover", "")}
                  className="rounded-full px-4 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Tirar
                </button>
              ) : null}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Opcional. Sem capa, o texto aparece só com o título. Ideal: 1600 ×
              900.
            </p>
          </section>
        </aside>
      </main>
    </div>
  );
}
