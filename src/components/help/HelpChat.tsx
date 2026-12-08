"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useCongregations } from "@/lib/firebase/useCongregations";
import { useDepartments } from "@/lib/firebase/useDepartments";
import { useServiceTimes } from "@/lib/firebase/useServiceTimes";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";
import {
  Answer,
  MAIN_OPTIONS,
  optionsAfter,
  type HelpData,
  type Option,
} from "./answers";

const TYPING_MS = 500;

type Exchange = Option & { askedAt: Date };

const bubble =
  "max-w-[92%] rounded-2xl rounded-tl-sm bg-white/10 px-4 py-3 text-blue-100";
const chip =
  "min-h-11 rounded-full border px-4 py-2 text-left text-[0.9375rem] font-semibold leading-snug transition-colors";

/** Conversa com perguntas e respostas prontas. */
export default function HelpChat({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { times, loading: isLoadingTimes } = useServiceTimes();
  const { items: departments, loading: isLoadingDepartments } =
    useDepartments();
  const { items: congregations, loading: isLoadingCongregations } =
    useCongregations();
  const { settings } = useSiteSettings();
  const data: HelpData = {
    times,
    departments,
    congregations,
    settings,
    isLoading: isLoadingTimes || isLoadingDepartments || isLoadingCongregations,
  };

  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isAtStart, setIsAtStart] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) panelRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    if (!isTyping) return;
    const timer = setTimeout(() => setIsTyping(false), TYPING_MS);
    return () => clearTimeout(timer);
  }, [isTyping]);

  // A última pergunta sobe ao topo, para a resposta ser lida do começo.
  useEffect(() => {
    if (logRef.current && lastRef.current)
      logRef.current.scrollTo({
        top: lastRef.current.offsetTop - 16,
        behavior: "smooth",
      });
  }, [exchanges, isTyping, isAtStart]);

  const ask = (option: Option) => {
    setExchanges((list) => [...list, { ...option, askedAt: new Date() }]);
    setIsAtStart(false);
    setIsTyping(true);
    // O botão clicado some: o foco não pode se perder.
    panelRef.current?.focus({ preventScroll: true });
  };

  const last = exchanges.at(-1);
  const options =
    isAtStart || !last ? MAIN_OPTIONS : optionsAfter(last.topic, data);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Tire suas dúvidas"
      tabIndex={-1}
      hidden={!isOpen}
      data-lenis-prevent
      // Sem propagar, para o clique não soltar a onda de luz da home.
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      className="fixed inset-x-3 bottom-3 z-40 flex h-[34rem] max-h-[calc(100svh-6rem)] animate-fade-in flex-col overflow-hidden rounded-3xl border border-white/15 bg-night/95 text-white shadow-2xl outline-none backdrop-blur-xl [&[hidden]]:hidden sm:left-auto sm:right-6 sm:w-[25rem] lg:bottom-6 lg:h-[38rem] lg:max-h-[calc(100svh-11rem)]"
    >
      <div className="flex items-center gap-3 border-b border-white/15 py-3 pl-4 pr-2">
        <img
          src="/marca/simbolo-claro.svg"
          alt=""
          className="h-10 w-10 shrink-0 object-contain"
        />
        <div className="min-w-0 flex-1">
          <p className="font-bold">Como podemos ajudar?</p>
          <p className="text-sm text-blue-200">Respostas automáticas</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div
        ref={logRef}
        className="relative flex-1 overflow-y-auto overscroll-contain p-4"
      >
        <div role="log" aria-live="polite" className="space-y-4">
          <p className={bubble}>
            A paz do Senhor! Escolha uma pergunta e eu respondo na hora.
          </p>
          {exchanges.map((item, index) => {
            const isLast = index === exchanges.length - 1;
            return (
              <div
                key={index}
                ref={isLast ? lastRef : undefined}
                className="space-y-4"
              >
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-white px-4 py-3 font-semibold text-brand">
                  {item.label}
                </p>
                {isLast && isTyping ? (
                  <p className={`${bubble} flex w-fit gap-1.5 py-5`}>
                    <span className="sr-only">Respondendo</span>
                    {[0, 150, 300].map((delay) => (
                      <span
                        key={delay}
                        aria-hidden="true"
                        className="h-2 w-2 animate-pulse rounded-full bg-blue-200"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </p>
                ) : (
                  <div className={`${bubble} animate-fade-in`}>
                    <Answer {...item} data={data} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {isTyping ? null : (
          <div className="mt-5 flex animate-fade-in flex-wrap gap-2">
            {options.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => ask(option)}
                className={`${chip} border-ember/60 text-white hover:border-ember hover:bg-ember hover:text-night`}
              >
                {option.label}
              </button>
            ))}
            {isAtStart ? null : (
              <button
                type="button"
                onClick={() => setIsAtStart(true)}
                className={`${chip} border-white/25 text-blue-100 hover:bg-white/10`}
              >
                Outras perguntas
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
