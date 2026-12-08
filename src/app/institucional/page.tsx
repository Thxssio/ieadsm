import PresidentMessageSection from "@/components/sections/institutional/PresidentMessageSection";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Institucional",
  description:
    "Palavra do presidente e informações institucionais da Assembleia de Deus em Santa Maria - RS: história, diretoria, assessorias e congregações.",
  path: "/institucional",
});

export default function InstitutionalPage() {
  return (
    <>
      <BreadcrumbSchema items={[["Institucional", "/institucional"]]} />
      <h1 className="sr-only">
        Institucional: Assembleia de Deus em Santa Maria - RS
      </h1>
      <PresidentMessageSection />
    </>
  );
}
