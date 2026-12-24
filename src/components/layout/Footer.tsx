"use client";

import { blogHref } from "@/lib/blog/urls";
import { SITE_URL } from "@/lib/seo";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { Facebook, Instagram, Youtube } from "lucide-react";
import { LOGO_HORIZONTAL_WHITE } from "@/data/site";
import { useServiceTimes } from "@/lib/firebase/useServiceTimes";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";
import { findNextService, type NextService } from "@/lib/nextService";

const LINKS = [
  { label: "Institucional", href: "/institucional" },
  { label: "Nossa História", href: "/institucional/historia" },
  { label: "Diretoria", href: "/institucional/diretoria" },
  { label: "Congregações", href: "/congregacoes" },
  { label: "Cultos", href: "/cultos" },
  { label: "Ministérios", href: "/ministerios" },
  { label: "Eventos", href: "/eventos" },
  { label: "Blog", href: "/blog" },
  { label: "Contato", href: "/contato" },
  { label: "Contribua", href: "/contribua" },
  { label: "Carteirinha", href: "/carteirinha" },
];

export default function Footer({ isBlog = false }: { isBlog?: boolean }) {
  const { settings } = useSiteSettings();
  const { times } = useServiceTimes();
  const templeRef = useRef<HTMLDivElement>(null);
  const [next, setNext] = useState<NextService | null>(null);

  useEffect(() => {
    const update = () => setNext(findNextService(times, new Date()));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [times]);

  const lightTemple = (event: PointerEvent) => {
    const temple = templeRef.current;
    if (!temple || event.pointerType !== "mouse") return;
    const rect = temple.getBoundingClientRect();
    temple.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    temple.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  };

  const socials = [
    { label: "Instagram", href: settings.socialInstagram, Icon: Instagram },
    { label: "Facebook", href: settings.socialFacebook, Icon: Facebook },
    { label: "YouTube", href: settings.socialYoutube, Icon: Youtube },
  ].filter((social) => social.href);

  return (
    <footer
      onPointerMove={lightTemple}
      className="relative overflow-hidden border-t border-white/10 bg-night text-white"
    >
      {/* Fachada do Templo Matriz: as linhas acendem em volta do mouse. */}
      <div
        ref={templeRef}
        aria-hidden="true"
        className="temple-stage pointer-events-none absolute bottom-0 right-0 aspect-[1576/960] h-44 opacity-50 sm:h-64 lg:h-full lg:opacity-100"
      >
        <div className="temple-lines" />
        <div className="temple-lines temple-lines-lit" />
        <div className="temple-windows" />
        <div className="absolute inset-0 bg-gradient-to-r from-night via-night/30 to-transparent" />
      </div>

      <div className="relative px-4 py-10 sm:px-8 lg:max-w-[62%] lg:px-12 lg:py-12">
        <div className="grid gap-8 sm:grid-cols-[1.2fr_1fr] xl:grid-cols-[1fr_1.4fr] lg:gap-12">
          <div>
            <img
              src={LOGO_HORIZONTAL_WHITE}
              alt="Assembleia de Deus Santa Maria - RS"
              className="h-11 w-auto"
            />
            {next ? (
              <p className="mt-6 text-lg leading-snug">
                <span className="font-serif text-2xl italic text-ember">
                  Esperamos você
                </span>
                <br />
                <strong>
                  {next.day}, {next.time}
                </strong>
                <br />
                <span className="text-blue-100">{next.name}</span>
              </p>
            ) : null}
          </div>
          <nav aria-label="Rodapé">
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2 xl:grid-cols-3">
              {LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href === "/blog" ? blogHref() : isBlog && process.env.NODE_ENV !== "development" ? `${SITE_URL}${href}` : href}
                    className="transition-colors hover:text-ember"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex gap-3">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-night/60 transition-colors hover:border-ember hover:bg-ember hover:text-night"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </nav>
        </div>
        <p className="mt-8 border-t border-white/15 pt-5 text-sm leading-relaxed text-blue-200">
          {settings.locationAddress1}, {settings.locationAddress2}
          <br />
          &copy; {new Date().getFullYear()} DECOM - Tecnologia da Informação.
          Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
