import type { ReactNode } from "react";
import { InitialContent } from "@/components/providers/InitialContent";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { getDepartments } from "@/lib/firebase/publicContent";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Ministérios e Departamentos",
  description:
    "Conheça os ministérios e departamentos da Assembleia de Deus em Santa Maria - RS e encontre o seu lugar para servir.",
  path: "/ministerios",
});

export default async function MinistriesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <InitialContent departments={await getDepartments()}>
      <BreadcrumbSchema items={[["Ministérios", "/ministerios"]]} />
      {children}
    </InitialContent>
  );
}
