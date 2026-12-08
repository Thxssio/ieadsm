"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";
import Reveal from "@/components/motion/Reveal";
import Tilt from "@/components/motion/Tilt";
import NewsModal from "@/components/ui/NewsModal";

export type NewsPost = {
  id: string;
  title: string;
  excerpt?: string;
  content?: string;
  image?: string;
  createdAt?: { toDate: () => Date } | Date | number | null;
};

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
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "news"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPosts(
          snap.docs.map((doc) => ({
            id: doc.id,
            ...(doc.data() as Omit<NewsPost, "id">),
          }))
        );
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, []);

  const visiblePosts = useMemo(() => posts.slice(0, 6), [posts]);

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
                <button
                  type="button"
                  aria-label={`Ler notícia: ${post.title}`}
                  onClick={() => setSelectedPost(post)}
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
              </Tilt>
              <div>
                <p className="text-ember">{formatDate(post.createdAt)}</p>
                <h3 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-balance md:text-5xl">
                  {post.title}
                </h3>
                {post.excerpt ? (
                  <p className="mt-6 line-clamp-4 max-w-prose text-lg leading-relaxed text-blue-100">
                    {post.excerpt}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={() => setSelectedPost(post)}
                  className="mt-8 rounded-full border border-white/30 px-7 py-3.5 font-bold transition-colors hover:border-ember hover:bg-ember hover:text-night"
                >
                  Ler notícia
                </button>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
      <NewsModal
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        title={selectedPost?.title ?? ""}
        date={formatDate(selectedPost?.createdAt)}
        image={safeImage(selectedPost?.image) || "/capa.png"}
        content={selectedPost?.content}
        excerpt={selectedPost?.excerpt}
      />
    </section>
  );
}
