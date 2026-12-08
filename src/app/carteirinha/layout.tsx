import type { ReactNode } from "react";
import { privateMetadata } from "@/lib/seo";

export const metadata = privateMetadata("Carteirinha de Membro");

export default function CarteirinhaLayout({ children }: { children: ReactNode }) {
  return children;
}
