import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Ministérios e Departamentos",
  description:
    "Conheça os ministérios e departamentos da Assembleia de Deus em Santa Maria - RS e encontre o seu lugar para servir.",
  path: "/ministerios",
});

export default function MinistriesLayout({ children }: { children: ReactNode }) {
  return children;
}
