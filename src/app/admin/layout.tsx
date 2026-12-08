import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { privateMetadata } from "@/lib/seo";

export const metadata = privateMetadata("Painel Administrativo");

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
