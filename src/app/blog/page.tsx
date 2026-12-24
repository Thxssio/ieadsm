import { blogUrl } from "@/lib/blog/urls";
import BlogHero from "@/components/blog/BlogHero";
import BlogList from "@/components/blog/BlogList";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { getCategories, getPublishedPosts } from "@/lib/blog/server";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 120;

export const metadata = pageMetadata({
  title: "Blog",
  description:
    "Devocionais, estudos bíblicos, testemunhos e textos para a família e os jovens, escritos pela Assembleia de Deus em Santa Maria - RS.",
  path: blogUrl(),
});

export default async function BlogPage() {
  const [posts, categories] = await Promise.all([
    getPublishedPosts(),
    getCategories(),
  ]);
  return (
    <main className="bg-slate-50 pb-24">
      <BreadcrumbSchema items={[["Blog", blogUrl()]]} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <BlogHero
          title="Palavra para o dia a dia"
          description="Devocionais, estudos bíblicos, testemunhos e reflexões da nossa igreja para edificar a sua semana."
          categories={categories}
        />
        <BlogList
          posts={posts}
          categories={categories}
          emptyText="Os primeiros textos estão sendo preparados. Volte em breve!"
        />
      </div>
    </main>
  );
}
