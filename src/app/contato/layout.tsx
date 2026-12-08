import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contato",
  description:
    "Fale com a Assembleia de Deus em Santa Maria - RS: endereço da sede, telefone, WhatsApp, horário da secretaria e mapa das congregações.",
  path: "/contato",
});

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}
