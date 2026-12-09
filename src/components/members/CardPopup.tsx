"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Download, Printer, RefreshCw, X } from "lucide-react";

// Largura do cartão no layout de celular, antes de reduzir para caber.
const SIDE_WIDTH = 360;

type Side = "front" | "back";

/** Um lado da carteirinha. A altura vem do conteúdo. */
function SideFrame({
  html,
  title,
  onHeight,
}: {
  html: string;
  title: string;
  onHeight: (height: number) => void;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const measure = () => {
    const frame = ref.current;
    const doc = frame?.contentDocument;
    const view = frame?.contentWindow as (Window & typeof globalThis) | null;
    if (!doc || !view) return;
    const update = () => onHeight(doc.body.scrollHeight);
    update();
    new view.ResizeObserver(update).observe(doc.body);
  };
  return (
    <iframe
      ref={ref}
      title={title}
      srcDoc={html}
      onLoad={measure}
      tabIndex={-1}
      className="pointer-events-none block border-0 bg-transparent"
      style={{ width: SIDE_WIDTH, height: "100%" }}
    />
  );
}

/**
 * Carteirinha no celular, em tela cheia como um cartão de carteira digital:
 * tocar no cartão vira para o verso. Abaixo, baixar em PDF e imprimir.
 */
export default function CardPopup({
  name,
  html,
  onDownload,
  onPrint,
  onClose,
}: {
  name: string;
  html: (side: Side) => string;
  onDownload: () => void;
  onPrint: () => void;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [side, setSide] = useState<Side>("front");
  const [heights, setHeights] = useState({ front: 0, back: 0 });
  const [stage, setStage] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () =>
      setStage({ width: el.clientWidth, height: el.clientHeight });
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Página parada por trás, Esc fecha e o botão voltar do celular também.
  useEffect(() => {
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
    };
  }, [onClose]);

  const tallest = Math.max(heights.front, heights.back);
  const scale = tallest
    ? Math.min(1, stage.width / SIDE_WIDTH, stage.height / tallest)
    : 0;
  const flip = () => setSide(side === "front" ? "back" : "front");

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Carteirinha digital de ${name}`}
      className="fixed inset-0 z-[90] flex flex-col bg-[radial-gradient(ellipse_at_top,#0b3576_0%,#000a1f_70%)] text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="flex items-center justify-between gap-4 px-5 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">
            Carteirinha digital
          </p>
          <p className="truncate font-bold">{name}</p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fechar carteirinha"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Frente e verso, com o mesmo tamanho para virar no lugar. */}
      <div
        ref={stageRef}
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 [perspective:1600px]"
      >
        <motion.button
          type="button"
          onClick={flip}
          aria-label={side === "front" ? "Ver o verso" : "Ver a frente"}
          className="relative [transform-style:preserve-3d]"
          style={{
            width: SIDE_WIDTH * scale,
            height: tallest * scale,
            visibility: scale ? "visible" : "hidden",
          }}
          initial={reduceMotion ? false : { rotateY: -25, scale: 0.9 }}
          animate={{ rotateY: side === "front" ? 0 : 180, scale: 1 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 140, damping: 18 }
          }
        >
          {(["front", "back"] as const).map((face) => (
            <span
              key={face}
              aria-hidden="true"
              className="absolute inset-0 [-webkit-backface-visibility:hidden] [backface-visibility:hidden]"
              style={{
                transform: face === "back" ? "rotateY(180deg)" : undefined,
              }}
            >
              <span
                className="absolute left-0 origin-top-left"
                style={{
                  width: SIDE_WIDTH,
                  height: heights[face] || 1,
                  top: ((tallest - heights[face]) / 2) * scale,
                  transform: `scale(${scale})`,
                }}
              >
                <SideFrame
                  html={html(face)}
                  title={face === "front" ? "Frente" : "Verso"}
                  onHeight={(height) =>
                    setHeights((all) =>
                      all[face] === height ? all : { ...all, [face]: height }
                    )
                  }
                />
              </span>
            </span>
          ))}
        </motion.button>
      </div>

      <div className="space-y-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        <button
          type="button"
          onClick={flip}
          className="mx-auto flex items-center gap-2 text-sm font-semibold text-blue-100"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {side === "front"
            ? "Toque no cartão para ver o verso"
            : "Toque no cartão para ver a frente"}
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onDownload}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3.5 font-bold text-brand transition-colors hover:bg-ember"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Baixar PDF
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/30 py-3.5 font-bold transition-colors hover:bg-white/10"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Imprimir
          </button>
        </div>
      </div>
    </motion.div>,
    document.body
  );
}
