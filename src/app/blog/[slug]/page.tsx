import { blogHref, blogUrl } from "@/lib/blog/urls";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, PenLine } from "lucide-react";
import BlogContent from "@/components/blog/BlogContent";
import PostCard, { PostCover } from "@/components/blog/PostCard";
import BlogComments from "@/components/blog/BlogComments";
import ShareButtons from "@/components/blog/ShareButtons";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import {
  getCategories,
  getPostBySlug,
  getPublishedPosts,
} from "@/lib/blog/server";
import { longDate, readingMinutes, safeImage } from "@/lib/blog/text";
import { BLOG_COVER_FALLBACK } from "@/lib/blog/types";
import {
  SITE_LEGAL_NAME,
  SITE_NAME,
  SITE_SHORT_NAME,
  SITE_URL,
} from "@/lib/seo";

export const revalidate = 120;

// Gera cada página na primeira visita e guarda por 2 minutos.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const absolute = (src: string) =>
  src.startsWith("http") ? src : `${SITE_URL}${src}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  const path = blogUrl(`/${post.slug}`);
  const image = absolute(safeImage(post.cover) || BLOG_COVER_FALLBACK);
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: path },
    authors: [{ name: post.authorName }],
    openGraph: {
      type: "article",
      locale: "pt_BR",
      siteName: SITE_NAME,
      title: `${post.title} | ${SITE_SHORT_NAME}`,
      description: post.excerpt,
      url: path,
      images: [{ url: image, alt: post.title }],
      publishedTime: post.publishedAt
        ? new Date(post.publishedAt).toISOString()
        : undefined,
      authors: [post.authorName],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [image],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const [post, posts, categories] = await Promise.all([
    getPostBySlug(slug),
    getPublishedPosts(),
    getCategories(),
  ]);
  if (!post) notFound();

  const category = categories.find((item) => item.id === post.categoryId);
  const url = blogUrl(`/${post.slug}`);
  const others = posts.filter((item) => item.id !== post.id);
  const related = [
    ...others.filter((item) => item.categoryId === post.categoryId),
    ...others.filter((item) => item.categoryId !== post.categoryId),
  ].slice(0, 3);
  const names = Object.fromEntries(
    categories.map((item) => [item.id, item.name])
  );

  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: absolute(safeImage(post.cover) || BLOG_COVER_FALLBACK),
    datePublished: post.publishedAt
      ? new Date(post.publishedAt).toISOString()
      : undefined,
    dateModified: post.updatedAt
      ? new Date(post.updatedAt).toISOString()
      : undefined,
    author: { "@type": "Person", name: post.authorName },
    publisher: {
      "@type": "Organization",
      name: SITE_LEGAL_NAME,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` },
    },
    mainEntityOfPage: url,
    articleSection: category?.name,
  };

  return (
    <main className="bg-slate-50 pb-24">
      <BreadcrumbSchema
        items={[
          ["Blog", blogUrl()],
          [post.title, blogUrl(`/${post.slug}`)],
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />

      <article>
        <header className="mx-auto max-w-4xl px-4 sm:px-6">
          <Link
            href={blogHref()}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Blog
          </Link>
          {category ? (
            <Link
              href={blogHref(`/categoria/${category.id}`)}
              className="mt-6 block text-sm font-bold uppercase tracking-[0.18em] text-blue-700"
            >
              {category.name}
            </Link>
          ) : null}
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.08] text-slate-900 md:text-[3.4rem]">
            {post.title}
          </h1>
          {post.excerpt ? (
            <p className="mt-5 text-xl leading-relaxed text-slate-600">
              {post.excerpt}
            </p>
          ) : null}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-slate-200 py-4">
            <p className="text-sm text-slate-500">
              <span className="block font-bold text-slate-800">
                {post.authorName}
              </span>
              {longDate(post.publishedAt)}
              <span aria-hidden="true"> · </span>
              <Clock
                className="inline h-3.5 w-3.5 align-[-2px]"
                aria-hidden="true"
              />{" "}
              {readingMinutes(post.content)} min de leitura
            </p>
            <ShareButtons title={post.title} url={url} />
          </div>
        </header>

        {safeImage(post.cover) ? (
          <div className="mx-auto mt-10 max-w-4xl px-4 sm:px-6">
            <PostCover
              post={post}
              priority
              className="aspect-[16/9] w-full rounded-3xl shadow-xl shadow-blue-950/10"
            />
          </div>
        ) : null}

        <div className="mx-auto mt-10 max-w-4xl px-4 sm:px-6">
          <BlogContent text={post.content} />

          <footer className="mt-14 space-y-8 border-t border-slate-200 pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="font-semibold text-slate-700">
                Gostou? Compartilhe com alguém.
              </p>
              <ShareButtons title={post.title} url={url} />
            </div>
            <div className="flex flex-col gap-4 rounded-3xl bg-brand p-7 text-white sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-xl font-bold">
                  Tem uma palavra para compartilhar?
                </p>
                <p className="mt-1 text-blue-100">
                  Envie seu texto. A equipe do blog lê e publica.
                </p>
              </div>
              <Link
                href={blogHref("/enviar")}
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-ember px-5 py-3 font-bold text-night transition hover:brightness-105 sm:self-auto"
              >
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Escrever
              </Link>
            </div>
          </footer>

          <BlogComments postId={post.id} />
        </div>
      </article>

      {related.length ? (
        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Continue lendo
          </h2>
          <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <PostCard
                key={item.id}
                post={item}
                category={names[item.categoryId]}
              />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
