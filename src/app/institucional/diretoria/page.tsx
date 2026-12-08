import BoardSection from "@/components/sections/institutional/BoardSection";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { InitialContent } from "@/components/providers/InitialContent";
import { getBoardMembers } from "@/lib/firebase/publicContent";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Diretoria",
  description:
    "Conheça a diretoria da Assembleia de Deus em Santa Maria - RS: presidente, vice-presidentes, secretários e tesoureiros.",
  path: "/institucional/diretoria",
});

export default async function BoardPage() {
  return (
    <InitialContent boardMembers={await getBoardMembers()}>
      <BreadcrumbSchema
        items={[
          ["Institucional", "/institucional"],
          ["Diretoria", "/institucional/diretoria"],
        ]}
      />
      <BoardSection />
    </InitialContent>
  );
}
