"use client";

import { blogHref } from "@/lib/blog/urls";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";
import Reveal from "@/components/motion/Reveal";
import Tilt from "@/components/motion/Tilt";
import NewsReader, {
  type Origin,
  type ReaderPost,
} from "@/components/news/NewsReader";

export type NewsPost = {
  id: string;
  title: string;
  excerpt?: string;
  content?: string;
  image?: string;
  createdAt?: { toDate: () => Date } | Date | number | null;
  /** Texto do blog: abre a página dele em vez da leitura na própria seção. */
  blogSlug?: string;
};

const toTime = (value?: NewsPost["createdAt"]) =>
  !value
    ? 0
    : typeof value === "number"
      ? value
      : value instanceof Date
        ? value.getTime()
        : (value.toDate?.().getTime() ?? 0);

const safeImage = (image?: string) => {
  if (!image) return "";
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }
  if (!image.startsWith("/")) return "";
  return encodeURI(image);
};

const formatDate = (value?: NewsPost["createdAt"]) => {
  if (!value) return "";
  const date =
    typeof value === "number"
      ? new Date(value)
      : value instanceof Date
        ? value
        : value?.toDate
          ? value.toDate()
          : null;
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${day}/${month}/${year}`;
};

export default function NewsSection() {
  const { settings } = useSiteSettings();
  const [news, setNews] = useState<NewsPost[]>([]);
  const [blog, setBlog] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [reading, setReading] = useState<{
    id: string;
    origin: Origin | null;
  } | null>(null);
  // A leitura aberta ganhou uma entrada no histórico: voltar fecha.
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "news"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setNews(
          snap.docs.map((doc) => ({
            id: doc.id,
            ...(doc.data() as Omit<NewsPost, "id">),
          }))
        );
        setLoading(false);
      },
      () => setLoading(false)
    );
    // Os textos publicados no blog também entram nas novidades.
    const unsubBlog = onSnapshot(
      query(collection(db, "blogPosts"), where("status", "==", "published")),
      (snap) =>
        setBlog(
          snap.docs.map((doc) => {
            const data = doc.data();
            return {
              id: `blog-${doc.id}`,
              title: data.title ?? "",
              excerpt: data.excerpt ?? "",
              image: data.cover ?? "",
              createdAt: data.publishedAt ?? data.createdAt ?? 0,
              blogSlug: data.slug || doc.id,
            };
          })
        ),
      () => setBlog([])
    );
    return () => {
      unsub();
      unsubBlog();
    };
  }, []);

  const posts = useMemo(
    () =>
      [...news, ...blog].sort(
        (a, b) => toTime(b.createdAt) - toTime(a.createdAt)
      ),
    [news, blog]
  );
  const readable = useMemo(
    () => posts.filter((post) => !post.blogSlug),
    [posts]
  );
  const visiblePosts = useMemo(() => posts.slice(0, 6), [posts]);

  // Link compartilhado (/?noticia=id) abre a notícia direto.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("noticia");
    if (id && readable.some((post) => post.id === id)) {
      setReading({ id, origin: null });
    }
  }, [readable]);

  useEffect(() => {
    const onPop = () => {
      pushedRef.current = false;
      setReading(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const show = (id: string, origin: Origin | null) => {
    setReading({ id, origin });
    const url = `/?noticia=${encodeURIComponent(id)}`;
    if (pushedRef.current) window.history.replaceState(null, "", url);
    else {
      window.history.pushState(null, "", url);
      pushedRef.current = true;
    }
  };

  const open = (post: NewsPost, from: Element) => {
    const image = from.closest("article")?.querySelector("[data-news-image]");
    const rect = image?.getBoundingClientRect();
    show(
      post.id,
      rect
        ? {
            top: rect.top,
            left: rect.left,
            right: window.innerWidth - rect.right,
            bottom: window.innerHeight - rect.bottom,
          }
        : null
    );
  };

  const close = useCallback(() => {
    if (pushedRef.current) {
      window.history.back();
      return;
    }
    window.history.replaceState(null, "", "/");
    setReading(null);
  }, []);

  const toReader = (post: NewsPost): ReaderPost => ({
    ...post,
    image: safeImage(post.image) || "/capa.png",
  });
  const visibleNews = visiblePosts.filter((post) => !post.blogSlug);
  const index = reading
    ? readable.findIndex((post) => post.id === reading.id)
    : -1;
  const current = index >= 0 ? readable[index] : null;
  const at = current ? visibleNews.indexOf(current) : -1;
  const next =
    at >= 0 && visibleNews.length > 1
      ? visibleNews[(at + 1) % visibleNews.length]
      : undefined;

  if (loading || visiblePosts.length === 0) {
    return <span id="noticias" className="block h-0 scroll-mt-16" />;
  }

  return (
    <section
      id="noticias"
      data-scene="calm"
      className="scroll-mt-16 px-4 py-28 sm:px-8 md:py-40 lg:px-12"
    >
      <Reveal className="mb-14 md:mb-20">
        <h2 className="display max-w-[14ch] text-[10.5vw] sm:text-[clamp(2.5rem,6vw,6.5rem)]">
          {settings.newsTitle}
        </h2>
        <p className="mt-6 max-w-xl text-lg text-blue-100 md:text-xl">
          {settings.newsSubtitle}
        </p>
      </Reveal>

      <div className="space-y-20 md:space-y-28">
        {visiblePosts.map((post, index) => (
          <Reveal key={post.id}>
            <article className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <Tilt className={index % 2 ? "lg:order-2" : ""}>
                {post.blogSlug ? (
                  <Link
                    href={blogHref(`/${post.blogSlug}`)}
                    aria-label={`Ler no blog: ${post.title}`}
                    className="relative block aspect-[5/4] w-full overflow-hidden rounded-[2rem] bg-brand"
                  >
                    <Image
                      src={safeImage(post.image) || "/capa.png"}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      unoptimized
                    />
                  </Link>
                ) : (
                  <button
                    type="button"
                    aria-label={`Ler notícia: ${post.title}`}
                    data-news-image
                    onClick={(event) => open(post, event.currentTarget)}
                    className="relative block aspect-[5/4] w-full overflow-hidden rounded-[2rem] bg-brand"
                  >
                    <Image
                      src={safeImage(post.image) || "/capa.png"}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      unoptimized
                    />
                  </button>
                )}
              </Tilt>
              <div>
                <p className="text-ember">
                  {post.blogSlug ? "Blog · " : ""}
                  {formatDate(post.createdAt)}
                </p>
                <h3 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-balance md:text-5xl">
                  {post.title}
                </h3>
                {post.excerpt ? (
                  <p className="mt-6 line-clamp-4 max-w-prose text-lg leading-relaxed text-blue-100">
                    {post.excerpt}
                  </p>
                ) : null}
                {post.blogSlug ? (
                  <Link
                    href={blogHref(`/${post.blogSlug}`)}
                    className="mt-8 inline-block rounded-full border border-white/30 px-7 py-3.5 font-bold transition-colors hover:border-ember hover:bg-ember hover:text-night"
                  >
                    Ler no blog
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={(event) => open(post, event.currentTarget)}
                    className="mt-8 rounded-full border border-white/30 px-7 py-3.5 font-bold transition-colors hover:border-ember hover:bg-ember hover:text-night"
                  >
                    Ler notícia
                  </button>
                )}
              </div>
            </article>
          </Reveal>
        ))}
      </div>
      <AnimatePresence>
        {current && reading ? (
          <NewsReader
            key="leitura"
            post={toReader(current)}
            origin={reading.origin}
            next={next && next.id !== current.id ? toReader(next) : undefined}
            onNext={() => next && show(next.id, reading.origin)}
            onClose={close}
          />
        ) : null}
      </AnimatePresence>
    </section>
  );
}
