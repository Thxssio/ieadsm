import ServiceSchedule from "@/components/sections/ServiceSchedule";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Horários de Cultos",
  description:
    "Dias e horários dos cultos no Templo Matriz da Assembleia de Deus em Santa Maria - RS: culto público, oração, ensino, jovens e Escola Bíblica Dominical.",
  path: "/cultos",
});

export default function ServicesPage() {
  return (
    <>
      <BreadcrumbSchema items={[["Horários de Cultos", "/cultos"]]} />
      <ServiceSchedule />
    </>
  );
}
