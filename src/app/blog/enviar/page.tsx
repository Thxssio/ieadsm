import { blogHref, blogUrl } from "@/lib/blog/urls";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import SubmitPostForm from "@/components/blog/SubmitPostForm";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { getCategories } from "@/lib/blog/server";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export const metadata = pageMetadata({
  title: "Escreva para o blog",
  description:
    "Envie um devocional, estudo, testemunho ou reflexão para o blog da Assembleia de Deus em Santa Maria - RS. A equipe do blog revisa antes de publicar.",
  path: blogUrl("/enviar"),
});

export default async function SubmitPage() {
  const categories = await getCategories();
  return (
    <main className="bg-slate-50 pb-24">
      <BreadcrumbSchema
        items={[
          ["Blog", blogUrl()],
          ["Escreva para o blog", blogUrl("/enviar")],
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          href={blogHref()}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Blog
        </Link>
        <h1 className="mt-6 font-display text-4xl font-bold leading-tight text-slate-900 md:text-5xl">
          Escreva para o blog
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          Tem um devocional, um estudo ou um testemunho que edificou a sua vida?
          Envie aqui. A equipe do blog lê cada texto e, se aprovado, publica com
          o seu nome.
        </p>
        <div className="mt-10">
          <SubmitPostForm categories={categories} />
        </div>
      </div>
    </main>
  );
}
