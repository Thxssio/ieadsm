import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contribua",
  description:
    "Contribua com a obra da Assembleia de Deus em Santa Maria - RS. Faça seu dízimo ou oferta por PIX, com QR Code.",
  path: "/contribua",
});

export default function ContributeLayout({ children }: { children: ReactNode }) {
  return children;
}
