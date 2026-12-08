import EcclesiasticalBodySection from "@/components/sections/institutional/EcclesiasticalBodySection";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Corpo Eclesiástico",
  description:
    "Conheça os obreiros que servem na Assembleia de Deus em Santa Maria - RS.",
  path: "/institucional/corpo-eclesiastico",
});

export default function EcclesiasticalBodyPage() {
  return (
    <>
      <BreadcrumbSchema
        items={[
          ["Institucional", "/institucional"],
          ["Corpo Eclesiástico", "/institucional/corpo-eclesiastico"],
        ]}
      />
      <EcclesiasticalBodySection />
    </>
  );
}
