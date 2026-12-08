import PresidencyAdvisorySection from "@/components/sections/institutional/PresidencyAdvisorySection";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Assessorias da Presidência",
  description:
    "Comissões, equipes e assessorias da presidência da Assembleia de Deus em Santa Maria - RS.",
  path: "/institucional/assessorias",
});

export default function AdvisoryPage() {
  return (
    <>
      <BreadcrumbSchema
        items={[
          ["Institucional", "/institucional"],
          ["Assessorias da Presidência", "/institucional/assessorias"],
        ]}
      />
      <PresidencyAdvisorySection />
    </>
  );
}
