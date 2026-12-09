"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Download, Printer, RefreshCw, X } from "lucide-react";
import type { WalletPass } from "@/lib/members/card";

// Em pé, o cartão é alto como um passe da Wallet; deitado, tem o formato de
// um cartão de crédito. O cartão é montado nessa largura e depois reduzido ou
// ampliado inteiro para caber na tela, então nada fica cortado mesmo com a
// letra maior do iPhone. ratio = altura mínima / largura.
const TALL = { width: 340, ratio: 1.4 };
const WIDE = { width: 560, ratio: 1 / 1.586 };
const MAX_SCALE = 1.2;

type Side = "front" | "back";

const labelClass =
  "text-[0.65rem] font-bold uppercase tracking-[0.12em] text-blue-200/80";

function Field({
  label,
  value,
  align = "left",
}: {
  label: string;
  value: string;
  align?: "left" | "right";
}) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <p className={labelClass}>{label}</p>
      <p className="mt-0.5 text-[1.05rem] font-medium leading-tight">{value}</p>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/marca/simbolo-claro.svg"
        alt=""
        className="h-9 w-9 shrink-0 object-contain"
      />
      <div className="min-w-0 leading-tight">
        <p className="text-[1rem] font-bold">Assembleia de Deus</p>
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-blue-200/80">
          Santa Maria · RS
        </p>
      </div>
    </div>
  );
}

function Photo({ pass, className }: { pass: WalletPass; className: string }) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/25 ${className}`}
    >
      {pass.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pass.photo}
          alt="Foto do membro"
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="flex h-full items-center justify-center text-center text-[0.6rem] font-bold uppercase tracking-wider text-blue-200/70">
          Sem foto
        </span>
      )}
    </div>
  );
}

function Qr({ src, size }: { src: string; size: string }) {
  return (
    <div className="rounded-2xl bg-white p-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="QR Code da carteirinha"
        className="block aspect-square"
        style={{ width: size }}
      />
    </div>
  );
}

function Front({
  pass,
  qrDataUrl,
  wide,
}: {
  pass: WalletPass;
  qrDataUrl: string;
  wide: boolean;
}) {
  const name = (
    <div className="min-w-0">
      <p className={labelClass}>Nome</p>
      <p
        className={`mt-0.5 font-semibold uppercase leading-[1.1] [overflow-wrap:anywhere] ${
          wide ? "text-[1.35rem]" : "text-[1.6rem]"
        }`}
      >
        {pass.name}
      </p>
    </div>
  );
  const fields = (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
      <Field label="ID" value={pass.id} />
      <Field label="Membro desde" value={pass.memberSince} align="right" />
      <Field label="Nascimento" value={pass.birthDate} />
      <Field label="Expedição" value={pass.issuedAt} align="right" />
    </div>
  );

  if (wide) {
    return (
      <div className="flex h-full gap-5 p-5">
        <div className="flex min-w-0 flex-1 flex-col">
          <Brand />
          <div className="mt-4 flex items-end gap-4">
            <Photo pass={pass} className="h-[5rem] w-[4rem]" />
            {name}
          </div>
          <div className="mt-auto pt-3">{fields}</div>
        </div>
        <div className="flex shrink-0 flex-col items-end justify-between">
          <Field label="Cargo" value={pass.cargo} align="right" />
          <Qr src={qrDataUrl} size="8.5rem" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <Brand />
        <Field label="Cargo" value={pass.cargo} align="right" />
      </div>
      <div className="mt-5 flex items-end justify-between gap-4">
        {name}
        <Photo pass={pass} className="h-[5.5rem] w-[4.4rem]" />
      </div>
      <div className="mt-5">{fields}</div>
      <div className="mt-auto flex justify-center pt-5">
        <Qr src={qrDataUrl} size="9.5rem" />
      </div>
    </div>
  );
}

function Back({ pass, wide }: { pass: WalletPass; wide: boolean }) {
  const rows: [string, string][] = [
    ["CPF", pass.cpf],
    ["RG", pass.rg],
    ["Estado civil", pass.estadoCivil],
    ["Pai", pass.pai],
    ["Mãe", pass.mae],
  ];
  if (pass.address) rows.push(["Igreja", pass.address]);
  if (pass.pastorName)
    rows.push([pass.pastorRole || "Pastor presidente", pass.pastorName]);
  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <Brand />
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ember">
          Verso
        </p>
      </div>
      <dl
        className={`mt-3 min-h-0 flex-1 overflow-y-auto ${
          wide
            ? "grid grid-cols-2 content-start gap-x-5"
            : "divide-y divide-white/10"
        }`}
      >
        {rows.map(([label, value]) => (
          <div
            key={label}
            className={wide ? "border-b border-white/10 py-1.5" : "py-2.5"}
          >
            <dt className={labelClass}>{label}</dt>
            <dd className="mt-0.5 font-medium leading-snug [overflow-wrap:anywhere]">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="pt-2 text-center text-[0.6rem] font-bold uppercase tracking-[0.16em] text-blue-200/60">
        Documento pessoal e intransferível
      </p>
    </div>
  );
}

/**
 * Carteirinha no celular, como um passe da Wallet: o cartão sobe do pé da
 * tela e um toque vira para o verso. Com o celular deitado, o cartão fica no
 * formato de cartão de crédito e os botões vão para o lado.
 */
export default function CardPopup({
  pass,
  qrDataUrl,
  onDownload,
  onPrint,
  onClose,
}: {
  pass: WalletPass;
  qrDataUrl: string;
  onDownload: () => void;
  onPrint: () => void;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [side, setSide] = useState<Side>("front");
  const [wide, setWide] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [free, setFree] = useState({ width: 0, height: 0 });
  const [cardHeight, setCardHeight] = useState(0);
  const shape = wide ? WIDE : TALL;

  // Deitado ou em pé. No iPhone, as medidas da janela ainda são as antigas
  // quando o aviso de giro chega; a consulta de orientação já vem certa.
  useLayoutEffect(() => {
    const query = window.matchMedia("(orientation: landscape)");
    const check = () => setWide(query.matches);
    check();
    query.addEventListener("change", check);
    window.addEventListener("resize", check);
    return () => {
      query.removeEventListener("change", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  // Espaço livre para o cartão.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => {
      const style = getComputedStyle(el);
      setFree({
        width:
          el.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight),
        height:
          el.clientHeight -
          parseFloat(style.paddingTop) -
          parseFloat(style.paddingBottom),
      });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [wide]);

  // Altura do cartão na largura de montagem (muda com a letra e o nome).
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const measure = () => setCardHeight(el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [wide]);

  const scale =
    cardHeight && free.width > 0 && free.height > 0
      ? Math.min(MAX_SCALE, free.width / shape.width, free.height / cardHeight)
      : 0;

  // Página parada por trás e Esc fecha (o voltar do celular também fecha).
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

  const flip = () => setSide(side === "front" ? "back" : "front");
  const face =
    "relative overflow-hidden rounded-[1.4rem] [grid-area:1/1] bg-[radial-gradient(120%_70%_at_100%_0%,#1d4f9e_0%,transparent_60%),linear-gradient(160deg,#0b3576_0%,#001d47_75%)] text-white shadow-[0_30px_80px_-20px_rgba(52,99,173,0.55)] ring-1 ring-white/15 [-webkit-backface-visibility:hidden] [backface-visibility:hidden]";

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Carteirinha digital de ${pass.name}`}
      className={`fixed inset-0 z-[90] flex bg-black text-white ${
        wide ? "flex-row" : "flex-col"
      }`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Fechar carteirinha"
        className="absolute right-[max(1rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <div
        ref={stageRef}
        className={`relative flex min-h-0 min-w-0 flex-1 [perspective:1600px] ${
          wide
            ? "items-center justify-center py-4 pl-[max(1rem,env(safe-area-inset-left))] pr-2"
            : "items-center justify-center px-4 pb-2 pt-[max(3.75rem,calc(env(safe-area-inset-top)+3rem))]"
        }`}
      >
        <div
          className="relative shrink-0"
          style={{
            width: shape.width * scale,
            height: cardHeight * scale,
            visibility: scale ? "visible" : "hidden",
          }}
        >
          {/* A redução fica num bloco próprio, separada da animação. */}
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{
              width: shape.width,
              transform: `scale(${scale || 1})`,
            }}
          >
            <motion.div
              ref={cardRef}
              style={{ width: shape.width }}
              initial={reduceMotion ? false : { y: "70vh" }}
              animate={{ y: 0 }}
              exit={reduceMotion ? undefined : { y: "70vh" }}
              transition={{ type: "spring", stiffness: 170, damping: 24 }}
            >
              <motion.button
                type="button"
                onClick={flip}
                aria-label={side === "front" ? "Ver o verso" : "Ver a frente"}
                className="grid w-full text-left [transform-style:preserve-3d]"
                style={{ minHeight: shape.width * shape.ratio }}
                animate={{ rotateY: side === "front" ? 0 : 180 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 140, damping: 18 }
                }
              >
                <div className={face}>
                  <Front pass={pass} qrDataUrl={qrDataUrl} wide={wide} />
                </div>
                <div className={face} style={{ transform: "rotateY(180deg)" }}>
                  <Back pass={pass} wide={wide} />
                </div>
              </motion.button>
            </motion.div>
          </div>
        </div>
      </div>

      <div
        className={
          wide
            ? "flex w-56 shrink-0 flex-col justify-center gap-3 py-4 pr-[max(1.25rem,env(safe-area-inset-right))] pt-16"
            : "space-y-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4"
        }
      >
        <button
          type="button"
          onClick={flip}
          className="mx-auto flex items-center gap-2 text-sm font-medium text-white/60"
        >
          <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
          {side === "front"
            ? "Toque no cartão para ver o verso"
            : "Toque no cartão para ver a frente"}
        </button>
        <div className={`grid gap-3 ${wide ? "grid-cols-1" : "grid-cols-2"}`}>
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
            className="flex items-center justify-center gap-2 rounded-2xl bg-white/10 py-3.5 font-bold transition-colors hover:bg-white/20"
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
