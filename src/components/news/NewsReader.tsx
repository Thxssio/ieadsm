"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowRight, Check, Share2, X } from "lucide-react";
import {
  longDate,
  readingMinutes,
  splitLinks,
  toBlocks,
} from "@/components/news/newsText";

export type ReaderPost = {
  id: string;
  title: string;
  excerpt?: string;
  content?: string;
  image: string;
  createdAt?: { toDate: () => Date } | Date | number | null;
};

/** Retângulo de onde a leitura se abre (a imagem do card). */
export type Origin = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

const EASE = [0.22, 1, 0.36, 1] as const;
const FULL = "inset(0px 0px 0px 0px round 0px)";

const fromOrigin = (origin: Origin | null) =>
  origin
    ? `inset(${origin.top}px ${origin.right}px ${origin.bottom}px ${origin.left}px round 32px)`
    : "inset(8% 8% 8% 8% round 32px)";

function Linked({ text }: { text: string }) {
  return splitLinks(text).map(({ part, isLink }, index) =>
    isLink ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noreferrer"
        className="break-all text-ember underline underline-offset-4 hover:text-white"
      >
        {part}
      </a>
    ) : (
      <span key={index}>{part}</span>
    )
  );
}

/**
 * Leitura da notícia em tela cheia. Abre a partir da imagem do card, como se
 * ela crescesse até ocupar a tela, e fecha voltando para lá. No computador, a
 * imagem fica fixa à esquerda e o texto rola à direita; no celular, a imagem
 * vem antes do texto.
 */
export default function NewsReader({
  post,
  origin,
  next,
  onNext,
  onClose,
}: {
  post: ReaderPost;
  origin: Origin | null;
  next?: ReaderPost;
  onNext: () => void;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const progress = useMotionValue(0);
  const scaleX = useSpring(progress, { stiffness: 260, damping: 40 });
  const [copied, setCopied] = useState(false);

  const body = post.content?.trim() ? post.content : (post.excerpt ?? "");
  const blocks = toBlocks(body);
  const minutes = readingMinutes(body);
  const date = longDate(post.createdAt);

  // Página parada por trás, foco no fechar e Esc para sair.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("page-lock", { detail: true }));
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
      window.dispatchEvent(new CustomEvent("page-lock", { detail: false }));
      opener?.focus({ preventScroll: true });
    };
  }, [onClose]);

  // Outra notícia: volta ao topo.
  const scrollers = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    for (const el of scrollers.current) el?.scrollTo({ top: 0 });
    progress.set(0);
    setCopied(false);
  }, [post.id, progress]);

  const onScroll = (event: React.UIEvent<HTMLElement>) => {
    const el = event.currentTarget;
    const max = el.scrollHeight - el.clientHeight;
    if (max > 0) progress.set(el.scrollTop / max);
  };

  const share = async () => {
    const url = `${window.location.origin}/?noticia=${encodeURIComponent(post.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Compartilhamento cancelado.
    }
  };

  const clip = reduceMotion ? undefined : fromOrigin(origin);

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="news-reader-title"
      className="fixed inset-0 z-[80] overflow-hidden bg-night text-white"
      initial={clip ? { clipPath: clip } : { opacity: 0 }}
      animate={clip ? { clipPath: FULL } : { opacity: 1 }}
      exit={clip ? { clipPath: clip } : { opacity: 0 }}
      transition={{ duration: reduceMotion ? 0.2 : 0.7, ease: EASE }}
    >
      {/* Barra do topo: progresso da leitura, compartilhar e fechar. */}
      <div className="absolute inset-x-0 top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-night/75 px-4 backdrop-blur-xl sm:px-6">
        <p className="truncate text-sm font-bold uppercase tracking-[0.2em] text-blue-200">
          Notícias
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={share}
            className="flex h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-bold transition-colors hover:border-ember hover:bg-ember hover:text-night"
          >
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span aria-live="polite">
              {copied ? "Link copiado" : "Compartilhar"}
            </span>
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar notícia"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-night transition-colors hover:bg-ember"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[-1px] h-0.5 origin-left bg-ember"
          style={{ scaleX }}
        />
      </div>

      <div
        ref={(el) => {
          scrollers.current[0] = el;
        }}
        onScroll={onScroll}
        data-lenis-prevent
        className="h-full overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:overflow-hidden"
      >
        {/* Imagem com um fundo feito dela mesma, desfocado. */}
        <figure className="relative flex min-h-[46svh] items-center justify-center overflow-hidden px-6 pb-10 pt-24 lg:h-full lg:px-12 lg:pb-12 lg:pt-28">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-3xl"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-night/30 via-transparent to-night lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-night/80"
          />
          <motion.img
            key={post.id}
            src={post.image}
            alt=""
            className="relative max-h-[62svh] w-auto max-w-full rounded-2xl object-contain shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] lg:max-h-full"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.25, ease: EASE }}
          />
        </figure>

        <div
          ref={(el) => {
            scrollers.current[1] = el;
          }}
          onScroll={onScroll}
          data-lenis-prevent
          className="lg:h-full lg:overflow-y-auto lg:overscroll-contain"
        >
          <motion.article
            key={post.id}
            className="mx-auto max-w-[42rem] px-6 pb-24 pt-6 sm:px-10 lg:px-14 lg:pt-32"
            initial={reduceMotion ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
          >
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold uppercase tracking-[0.16em] text-ember sm:text-sm">
              {date ? (
                <time className="whitespace-nowrap after:ml-3 after:content-['·']">
                  {date}
                </time>
              ) : null}
              <span className="whitespace-nowrap">
                {minutes} min de leitura
              </span>
            </p>
            <h2
              id="news-reader-title"
              className="mt-5 text-[2rem] font-bold leading-[1.08] tracking-tight text-balance sm:text-5xl"
            >
              {post.title}
            </h2>

            {blocks.length ? (
              <div className="mt-8 space-y-6 text-lg leading-relaxed text-blue-100 sm:text-xl">
                {blocks.map((block, index) =>
                  block.type === "list" ? (
                    <ul key={index} className="space-y-3">
                      {block.items.map((item, i) => (
                        <li key={i} className="flex gap-4">
                          <span
                            aria-hidden="true"
                            className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-ember"
                          />
                          <span>
                            <Linked text={item} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p
                      key={index}
                      className={
                        index === 0
                          ? "text-xl font-medium leading-relaxed text-white sm:text-2xl"
                          : undefined
                      }
                    >
                      <Linked text={block.text} />
                    </p>
                  )
                )}
              </div>
            ) : (
              <p className="mt-8 text-lg text-blue-100">
                O texto completo desta notícia ainda não foi publicado.
              </p>
            )}

            <div className="mt-14 flex flex-wrap gap-3 border-t border-white/15 pt-8">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 basis-40 rounded-full bg-white px-7 py-3.5 font-bold text-night transition-colors hover:bg-ember"
              >
                Voltar ao site
              </button>
              <button
                type="button"
                onClick={share}
                className="flex-1 basis-40 rounded-full border border-white/30 px-7 py-3.5 font-bold transition-colors hover:border-ember hover:bg-ember hover:text-night"
              >
                Compartilhar notícia
              </button>
            </div>

            {next ? (
              <button
                type="button"
                onClick={onNext}
                className="group mt-12 flex w-full items-center gap-5 rounded-3xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:border-ember/60 hover:bg-white/10"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={next.image}
                  alt=""
                  className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-ember">
                    Próxima notícia
                  </span>
                  <span className="mt-1 line-clamp-2 block font-bold leading-snug">
                    {next.title}
                  </span>
                </span>
                <ArrowRight
                  className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>
            ) : null}
          </motion.article>
        </div>
      </div>
    </motion.div>,
    document.body
  );
}
