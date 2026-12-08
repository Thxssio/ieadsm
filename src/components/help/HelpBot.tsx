"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircleQuestion } from "lucide-react";
import HelpChat from "./HelpChat";

const HIDDEN_PREFIXES = ["/admin", "/login", "/carteirinha", "/patrimonio"];

/** Botão de dúvidas das páginas públicas. */
export default function HelpBot() {
  const pathname = usePathname() || "";
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  // A conversa só busca os dados depois da primeira abertura.
  const [hasOpened, setHasOpened] = useState(false);

  useEffect(() => setIsOpen(false), [pathname]);

  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix)))
    return null;

  // Na home, o canto de baixo é dos botões da capa: fica sob o botão de som.
  const place =
    pathname === "/"
      ? "right-4 top-34 lg:right-6 lg:top-38"
      : "bottom-4 right-4 lg:bottom-6 lg:right-6";
  return (
    <div className="help-bot">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Tire suas dúvidas"
        title="Tire suas dúvidas"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={(event) => {
          event.stopPropagation();
          setHasOpened(true);
          setIsOpen(true);
        }}
        className={`fixed z-40 flex h-11 w-11 items-center justify-center rounded-full bg-ember text-night shadow-lg transition-colors hover:bg-white ${place} ${isOpen ? "invisible" : ""}`}
      >
        <MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />
      </button>
      {hasOpened ? (
        <HelpChat
          isOpen={isOpen}
          onClose={() => {
            setIsOpen(false);
            requestAnimationFrame(() => buttonRef.current?.focus());
          }}
        />
      ) : null}
    </div>
  );
}
