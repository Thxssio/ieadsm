"use client";

import { blogHref } from "@/lib/blog/urls";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, ImagePlus, Loader2, Send, X } from "lucide-react";
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import BlogEditor from "@/components/blog/BlogEditor";
import { db, storage } from "@/lib/firebase/client";
import { friendlyError } from "@/lib/firebase/errors";
import { autoExcerpt } from "@/lib/blog/text";
import { LIMITS, type BlogCategory } from "@/lib/blog/types";

const MAX_IMAGE = 5 * 1024 * 1024;

const input =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";
const label = "mb-2 block text-sm font-semibold text-slate-700";

/** Qualquer pessoa envia um texto; ele só aparece depois de aprovado. */
export default function SubmitPostForm({
  categories,
}: {
  categories: BlogCategory[];
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    categoryId: categories[0]?.id ?? "",
    title: "",
    excerpt: "",
    content: "",
    website: "",
  });
  const [cover, setCover] = useState<File | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const coverPreview = useMemo(
    () => (cover ? URL.createObjectURL(cover) : ""),
    [cover]
  );
  useEffect(() => () => URL.revokeObjectURL(coverPreview), [coverPreview]);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const pickCover = (file?: File) => {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("A capa precisa ser uma imagem (JPG, PNG ou WEBP).");
      return;
    }
    if (file.size > MAX_IMAGE) {
      setError("A imagem é muito grande. Envie uma de até 5 MB.");
      return;
    }
    setCover(file);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    // Campo escondido: só robôs preenchem.
    if (form.website) {
      setSent(true);
      return;
    }
    if (form.content.trim().length < 200) {
      setError(
        "O texto está muito curto. Escreva pelo menos alguns parágrafos."
      );
      return;
    }
    if (!agreed) {
      setError("Marque a autorização de publicação para enviar.");
      return;
    }
    if (!db) {
      setError("Não foi possível conectar. Tente de novo em instantes.");
      return;
    }
    setSending(true);
    try {
      let coverUrl = "";
      if (cover && storage) {
        const ext =
          cover.name
            .split(".")
            .pop()
            ?.replace(/[^a-z0-9]/gi, "") || "jpg";
        const file = ref(
          storage,
          `uploads/blog-envios/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
        );
        await uploadBytes(file, cover, { contentType: cover.type });
        coverUrl = await getDownloadURL(file);
      }
      const content = form.content.trim();
      const created = await addDoc(collection(db, "blogPosts"), {
        title: form.title.trim().slice(0, LIMITS.title),
        slug: "",
        excerpt: (form.excerpt.trim() || autoExcerpt(content)).slice(
          0,
          LIMITS.excerpt
        ),
        content,
        cover: coverUrl,
        categoryId: form.categoryId,
        authorName: form.name.trim().slice(0, LIMITS.name),
        source: "public",
        status: "pending",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, "blogContacts", created.id), {
        name: form.name.trim().slice(0, LIMITS.name),
        email: form.email.trim().slice(0, 120),
        ...(form.phone.trim() ? { phone: form.phone.trim().slice(0, 30) } : {}),
        createdAt: serverTimestamp(),
      });
      setSent(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(
        friendlyError(
          err,
          "Não foi possível enviar o texto. Tente de novo em instantes."
        )
      );
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-3xl border border-emerald-100 bg-white p-10 text-center shadow-sm">
        <CheckCircle2
          className="mx-auto h-14 w-14 text-emerald-500"
          aria-hidden="true"
        />
        <h2 className="mt-4 font-display text-2xl font-bold text-slate-900">
          Texto enviado. Obrigado!
        </h2>
        <p className="mx-auto mt-3 max-w-md text-slate-600">
          A equipe do blog vai ler com carinho. Se for aprovado, ele aparece no
          blog com o seu nome. Podemos entrar em contato pelo e-mail informado.
        </p>
        <Link
          href={blogHref()}
          className="mt-8 inline-flex rounded-full bg-brand px-6 py-3 font-bold text-white transition hover:bg-blue-900"
        >
          Voltar ao blog
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm md:p-10"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="b-name" className={label}>
            Seu nome
          </label>
          <input
            id="b-name"
            required
            maxLength={LIMITS.name}
            autoComplete="name"
            value={form.name}
            onChange={(e) => set("name")(e.target.value)}
            className={input}
            placeholder="Como vai aparecer no texto"
          />
        </div>
        <div>
          <label htmlFor="b-email" className={label}>
            E-mail
          </label>
          <input
            id="b-email"
            type="email"
            required
            maxLength={120}
            autoComplete="email"
            value={form.email}
            onChange={(e) => set("email")(e.target.value)}
            className={input}
            placeholder="Para a equipe falar com você"
          />
        </div>
        <div>
          <label htmlFor="b-phone" className={label}>
            WhatsApp{" "}
            <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <input
            id="b-phone"
            type="tel"
            maxLength={30}
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => set("phone")(e.target.value)}
            className={input}
            placeholder="(55) 99999-9999"
          />
        </div>
        <div>
          <label htmlFor="b-category" className={label}>
            Categoria
          </label>
          <select
            id="b-category"
            required
            value={form.categoryId}
            onChange={(e) => set("categoryId")(e.target.value)}
            className={input}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="b-title" className={label}>
          Título
        </label>
        <input
          id="b-title"
          required
          maxLength={LIMITS.title}
          value={form.title}
          onChange={(e) => set("title")(e.target.value)}
          className={`${input} font-display text-lg font-bold`}
          placeholder="Ex.: A fé que vence o medo"
        />
      </div>

      <div>
        <label htmlFor="b-excerpt" className={label}>
          Resumo <span className="font-normal text-slate-400">(opcional)</span>
        </label>
        <textarea
          id="b-excerpt"
          rows={2}
          maxLength={LIMITS.excerpt}
          value={form.excerpt}
          onChange={(e) => set("excerpt")(e.target.value)}
          className={input}
          placeholder="Uma ou duas frases que convidem à leitura"
        />
      </div>

      <div>
        <label htmlFor="b-content" className={label}>
          Texto
        </label>
        <BlogEditor
          id="b-content"
          value={form.content}
          onChange={set("content")}
        />
      </div>

      <div>
        <span className={label}>
          Imagem de capa{" "}
          <span className="font-normal text-slate-400">(opcional)</span>
        </span>
        {cover ? (
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverPreview}
              alt=""
              className="h-16 w-24 rounded-xl object-cover"
            />
            <span className="min-w-0 flex-1 truncate text-sm text-slate-600">
              {cover.name}
            </span>
            <button
              type="button"
              onClick={() => setCover(null)}
              aria-label="Tirar a imagem"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 px-4 py-6 text-sm font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/40">
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
            Escolher imagem (até 5 MB)
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => pickCover(e.target.files?.[0])}
            />
          </label>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Use uma foto sua ou com permissão de uso. Sem imagem, o texto aparece
          só com o título.
        </p>
      </div>

      {/* Armadilha para robôs: escondida de pessoas e leitores de tela. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 overflow-hidden"
      >
        <label>
          Site
          <input
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(e) => set("website")(e.target.value)}
          />
        </label>
      </div>

      <label className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-blue-700"
        />
        <span>
          O texto é meu e autorizo a publicação no site da igreja com o meu
          nome. Sei que a equipe do blog pode revisar, fazer pequenos ajustes ou
          não publicar.
        </span>
      </label>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={sending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-8 py-4 font-bold text-white shadow-lg shadow-blue-950/20 transition hover:bg-blue-900 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {sending ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="h-5 w-5" aria-hidden="true" />
        )}
        {sending ? "Enviando…" : "Enviar para revisão"}
      </button>
    </form>
  );
}
