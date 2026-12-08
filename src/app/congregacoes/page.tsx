import { InitialContent } from "@/components/providers/InitialContent";
import InstitutionalShell from "@/components/sections/institutional/InstitutionalShell";
import SectorsSection from "@/components/sections/institutional/SectorsSection";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { getCongregations } from "@/lib/firebase/publicContent";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Congregações",
  description:
    "Encontre a congregação da Assembleia de Deus mais perto de você em Santa Maria - RS, com endereços e horários de cultos por setor.",
  path: "/congregacoes",
});

export default async function CongregationsPage() {
  return (
    <InitialContent congregations={await getCongregations()}>
      <BreadcrumbSchema items={[["Congregações", "/congregacoes"]]} />
      <InstitutionalShell>
        <SectorsSection />
      </InstitutionalShell>
    </InitialContent>
  );
}
