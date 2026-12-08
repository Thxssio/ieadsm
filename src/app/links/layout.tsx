import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Links Oficiais",
  description:
    "Acesse os canais oficiais da Assembleia de Deus de Santa Maria - RS: redes sociais, WhatsApp, formulários e localização.",
  path: "/links",
});

export default function LinksLayout({ children }: { children: ReactNode }) {
  return children;
}
