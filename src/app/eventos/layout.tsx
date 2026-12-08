import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Eventos e Inscrições",
  description:
    "Eventos e formulários de inscrição abertos na Assembleia de Deus em Santa Maria - RS.",
  path: "/eventos",
});

export default function EventsLayout({ children }: { children: ReactNode }) {
  return children;
}
