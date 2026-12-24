import { blogUrl } from "@/lib/blog/urls";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogHero from "@/components/blog/BlogHero";
import BlogList from "@/components/blog/BlogList";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { getCategories, getPublishedPosts } from "@/lib/blog/server";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 120;

// Gera cada página na primeira visita e guarda por 2 minutos.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const categories = await getCategories();
  return { categories, category: categories.find((item) => item.id === slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { category } = await load(slug);
  if (!category) return {};
  return pageMetadata({
    title: `${category.name} | Blog`,
    description: `Textos de ${category.name.toLowerCase()} no blog da Assembleia de Deus em Santa Maria - RS.`,
    path: blogUrl(`/categoria/${category.id}`),
  });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [{ categories, category }, posts] = await Promise.all([
    load(slug),
    getPublishedPosts(),
  ]);
  if (!category) notFound();
  return (
    <main className="bg-slate-50 pb-24">
      <BreadcrumbSchema
        items={[
          ["Blog", blogUrl()],
          [category.name, blogUrl(`/categoria/${category.id}`)],
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <BlogHero
          title={category.name}
          description="Textos desta categoria, do mais novo para o mais antigo."
          categories={categories}
          active={category.id}
        />
        <BlogList
          posts={posts.filter((post) => post.categoryId === category.id)}
          categories={categories}
          emptyText="Ainda não há textos nesta categoria."
        />
      </div>
    </main>
  );
}
