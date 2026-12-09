"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Download, Printer, RefreshCw, X } from "lucide-react";
import type { WalletPass } from "@/lib/members/card";

// Proporção do cartão (altura / largura), como os passes da Wallet.
const RATIO = 1.5;
const MAX_WIDTH = 400;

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
        <p className="truncate text-[1.05rem] font-bold">Assembleia de Deus</p>
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-blue-200/80">
          Santa Maria · RS
        </p>
      </div>
    </div>
  );
}

function Front({ pass, qrDataUrl }: { pass: WalletPass; qrDataUrl: string }) {
  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <Brand />
        <Field label="Cargo" value={pass.cargo} align="right" />
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className={labelClass}>Nome</p>
          <p className="mt-0.5 text-[1.6rem] font-semibold uppercase leading-[1.1] [overflow-wrap:anywhere]">
            {pass.name}
          </p>
        </div>
        <div className="h-[5.5rem] w-[4.4rem] shrink-0 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/25">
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
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3">
        <Field label="ID" value={pass.id} />
        <Field label="Membro desde" value={pass.memberSince} align="right" />
        <Field label="Nascimento" value={pass.birthDate} />
        <Field label="Expedição" value={pass.issuedAt} align="right" />
      </div>

      <div className="mt-auto flex justify-center pt-4">
        <div className="rounded-2xl bg-white p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt="QR Code da carteirinha"
            className="block aspect-square w-[min(9.5rem,32vh)]"
          />
        </div>
      </div>
    </div>
  );
}

function Back({ pass }: { pass: WalletPass }) {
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
      <dl className="mt-4 min-h-0 flex-1 divide-y divide-white/10 overflow-y-auto">
        {rows.map(([label, value]) => (
          <div key={label} className="py-2.5">
            <dt className={labelClass}>{label}</dt>
            <dd className="mt-0.5 font-medium leading-snug [overflow-wrap:anywhere]">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="pt-3 text-center text-[0.6rem] font-bold uppercase tracking-[0.16em] text-blue-200/60">
        Documento pessoal e intransferível
      </p>
    </div>
  );
}

/**
 * Carteirinha no celular, como um passe da Wallet: o cartão sobe do pé da
 * tela e um toque vira para o verso. Abaixo, baixar em PDF e imprimir.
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
  const [width, setWidth] = useState(0);

  // Maior cartão que cabe no espaço livre, sem mudar a proporção.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => {
      const style = getComputedStyle(el);
      const free =
        el.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      setWidth(Math.min(MAX_WIDTH, free, el.clientHeight / RATIO));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
    "absolute inset-0 overflow-hidden rounded-[1.4rem] bg-[radial-gradient(120%_70%_at_100%_0%,#1d4f9e_0%,transparent_60%),linear-gradient(160deg,#0b3576_0%,#001d47_75%)] text-white shadow-[0_30px_80px_-20px_rgba(52,99,173,0.55)] ring-1 ring-white/15 [-webkit-backface-visibility:hidden] [backface-visibility:hidden]";

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Carteirinha digital de ${pass.name}`}
      className="fixed inset-0 z-[90] flex flex-col bg-black text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-center justify-end px-4 pb-1 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fechar carteirinha"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div
        ref={stageRef}
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 [perspective:1600px]"
      >
        <motion.div
          className="relative shrink-0"
          style={{
            width,
            height: width * RATIO,
            visibility: width ? "visible" : "hidden",
          }}
          initial={reduceMotion ? false : { y: "70vh" }}
          animate={{ y: 0 }}
          exit={reduceMotion ? undefined : { y: "70vh" }}
          transition={{ type: "spring", stiffness: 170, damping: 24 }}
        >
          <motion.button
            type="button"
            onClick={flip}
            aria-label={side === "front" ? "Ver o verso" : "Ver a frente"}
            className="absolute inset-0 text-left [transform-style:preserve-3d]"
            animate={{ rotateY: side === "front" ? 0 : 180 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 140, damping: 18 }
            }
          >
            <div className={face}>
              <Front pass={pass} qrDataUrl={qrDataUrl} />
            </div>
            <div className={face} style={{ transform: "rotateY(180deg)" }}>
              <Back pass={pass} />
            </div>
          </motion.button>
        </motion.div>
      </div>

      <div className="space-y-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <button
          type="button"
          onClick={flip}
          className="mx-auto flex items-center gap-2 text-sm font-medium text-white/60"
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
