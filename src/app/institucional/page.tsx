import InstitutionalTabsSection from "@/components/sections/institutional/InstitutionalTabsSection";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Institucional",
  description:
    "Conheça a história, a diretoria, o corpo eclesiástico, os setores e as congregações da Assembleia de Deus em Santa Maria - RS.",
  path: "/institucional",
});

export default function InstitutionalPage() {
  return (
    <main className="pb-24 bg-white animate-fade-in-up">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="sr-only">
          Institucional: Assembleia de Deus em Santa Maria - RS
        </h1>
        <InstitutionalTabsSection />
      </div>
    </main>
  );
}
