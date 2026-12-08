"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";

/** Barra que liga as páginas institucionais. */
export default function InstitutionalNav() {
  const pathname = usePathname();
  const { settings } = useSiteSettings();
  const listRef = useRef<HTMLDivElement>(null);
  const links = [
    {
      href: "/institucional",
      label: settings.institutionalPresidentTitle || "Palavra do Presidente",
    },
    {
      href: "/institucional/historia",
      label: settings.institutionalHistoryTitle || "Nossa História",
    },
    {
      href: "/institucional/diretoria",
      label: settings.institutionalBoardTitle || "Diretoria",
    },
    {
      href: "/institucional/assessorias",
      label:
        settings.institutionalAdvisoryTitle || "Assessorias da Presidência",
    },
    {
      href: "/institucional/corpo-eclesiastico",
      label: "Corpo Eclesiástico",
    },
    {
      href: "/congregacoes",
      label: settings.institutionalSectorsTitle || "Setores e Congregações",
    },
  ];

  // No celular a barra rola: mostra o item da página atual.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && current)
      list.scrollLeft =
        current.offsetLeft - (list.clientWidth - current.clientWidth) / 2;
  }, [pathname]);

  return (
    <nav
      aria-label="Institucional"
      className="rounded-3xl border border-slate-100 bg-white p-2 shadow-sm"
    >
      <div ref={listRef} className="relative flex gap-2 overflow-x-auto">
        {links.map(({ href, label }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "bg-blue-600 text-white shadow-md"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
