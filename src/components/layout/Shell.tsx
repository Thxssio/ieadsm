"use client";

import type { ReactNode } from "react";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import HelpBot from "@/components/help/HelpBot";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ForcePasswordChangeModal from "@/components/ui/ForcePasswordChangeModal";

const HIDE_SHELL_PREFIXES = ["/links", "/linktree"];

export default function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const isBlog = useSelectedLayoutSegment() === "blog";
  const hideShell = !isBlog && HIDE_SHELL_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isHome = !isBlog && pathname === "/";
  // Páginas escuras que cuidam do próprio espaço embaixo do cabeçalho.
  const isFullBleed = isHome || (!isBlog && pathname === "/mensagem");
  const pageBackground =
    !isBlog && (pathname.startsWith("/institucional") || pathname === "/congregacoes")
      ? "bg-white"
      : "bg-slate-50";

  if (hideShell) {
    return (
      <>
        <ForcePasswordChangeModal />
        {children}
      </>
    );
  }

  const contentSpacing = isFullBleed ? "" : `pt-24 lg:pt-30 ${pageBackground}`;

  return (
    <>
      <ForcePasswordChangeModal />
      <Header isBlog={isBlog} />
      <div className={contentSpacing}>{children}</div>
      <Footer isBlog={isBlog} />
      <HelpBot />
    </>
  );
}
