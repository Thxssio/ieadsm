"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence } from "framer-motion";
import { CreditCard, Download, Printer, RotateCcw } from "lucide-react";
import CardPopup from "@/components/members/CardPopup";
import {
  buildCarteiraDocument,
  buildCarteiraMarkup,
  buildWalletPass,
  resolveCarteiraTitle,
  type CardMember,
  type CardSettings,
  type PrintMode,
} from "@/lib/members/card";

// Largura da carteirinha na prévia (160mm do cartão mais as margens).
const PREVIEW_WIDTH = 640;
// Abaixo disso, o cartão reduzido ficaria ilegível.
const NARROW_BELOW = 480;

/** Mostra a carteirinha como ela sai no PDF, reduzida para caber na tela. */
function CardPreview({ html }: { html: (responsive: boolean) => string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(1);
  // Tela estreita: em vez de reduzir o cartão, usa o layout de celular dele.
  const [narrow, setNarrow] = useState<number | null>(null);
  const [height, setHeight] = useState(0);

  // Antes da pintura, para o cartão não carregar duas vezes.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => {
      const width = box.clientWidth;
      setNarrow(width < NARROW_BELOW ? width : null);
      setScale(width < NARROW_BELOW ? 1 : Math.min(1, width / PREVIEW_WIDTH));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // A altura acompanha o conteúdo (fontes, foto, largura da tela).
  const measure = () => {
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    const view = frame?.contentWindow as (Window & typeof globalThis) | null;
    if (!doc || !view) return;
    const update = () => setHeight(doc.body.scrollHeight);
    update();
    new view.ResizeObserver(update).observe(doc.body);
  };

  return (
    <div ref={boxRef} className="mt-6 overflow-hidden">
      <div
        className="mx-auto"
        style={{
          width: (narrow ?? PREVIEW_WIDTH) * scale,
          height: height * scale,
        }}
      >
        <iframe
          ref={frameRef}
          title="Carteirinha digital"
          srcDoc={html(narrow !== null)}
          onLoad={measure}
          className="origin-top-left border-0"
          style={{
            width: narrow ?? PREVIEW_WIDTH,
            height: height || 1,
            transform: `scale(${scale})`,
          }}
        />
      </div>
    </div>
  );
}

const cardTitle = (member: CardMember) => {
  const carteiraTitle = resolveCarteiraTitle(member.cargo);
  return member.name ? `${carteiraTitle} • ${member.name}` : carteiraTitle;
};

/**
 * Carteirinha encontrada na consulta: a versão digital na tela e, abaixo, as
 * opções de baixar em PDF e imprimir.
 */
export default function DigitalCard({
  member,
  qrDataUrl,
  settings,
  onReset,
  onError,
  resetLabel = "Consultar outro CPF",
}: {
  member: CardMember;
  qrDataUrl: string;
  settings: CardSettings;
  onReset?: () => void;
  onError: (message: string) => void;
  /** Texto do botão de voltar; sem ele, o botão não aparece. */
  resetLabel?: string;
}) {
  const sheets = buildCarteiraMarkup(member, qrDataUrl, settings);

  // No celular, a carteirinha abre numa janela própria, em tela cheia.
  const [isPhone, setIsPhone] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const pushedRef = useRef(false);

  const openPopup = useCallback(() => {
    setIsOpen(true);
    // O botão voltar do celular fecha a janela em vez de sair da página.
    window.history.pushState(null, "", window.location.href);
    pushedRef.current = true;
  }, []);

  const closePopup = useCallback(() => {
    if (pushedRef.current) window.history.back();
    else setIsOpen(false);
  }, []);

  useEffect(() => {
    const onPop = () => {
      pushedRef.current = false;
      setIsOpen(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    // Celular em pé ou deitado.
    const phone = window.matchMedia(
      "(max-width: 639px), (max-height: 500px)"
    ).matches;
    setIsPhone(phone);
    if (phone) openPopup();
  }, [openPopup]);

  // Gera o PDF ou imprime numa moldura escondida na própria página, sem abrir
  // janela nova (o celular costuma bloquear).
  const openCard = (mode: PrintMode) => {
    onError("");
    document.getElementById("carteirinha-saida")?.remove();
    const frame = document.createElement("iframe");
    frame.id = "carteirinha-saida";
    frame.title = "Carteirinha para impressão";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    // Largura de folha A4, fora da tela: o cartão precisa de espaço para o
    // layout de impressão.
    frame.style.cssText =
      "position:fixed;left:-10000px;top:0;width:820px;height:1160px;border:0;opacity:0;pointer-events:none;";
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    if (!doc) {
      frame.remove();
      onError("Não foi possível preparar a carteirinha. Tente de novo.");
      return;
    }
    doc.open();
    doc.write(
      buildCarteiraDocument(sheets, {
        mode,
        filename: "carteira-membro",
        pageSelector: ".card-sheet",
        title: cardTitle(member),
      })
    );
    doc.close();
  };

  return (
    <section className="mt-8 border-t border-slate-100 pt-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
        Carteirinha digital
      </p>
      <h2 className="mt-1 text-lg font-bold text-slate-900">
        {member.name || "Membro"}
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Confira os dados. Se algo estiver errado, procure a secretaria da igreja
        antes de imprimir.
      </p>

      {isPhone ? (
        <button
          type="button"
          onClick={openPopup}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 font-semibold text-white transition hover:bg-blue-800"
        >
          <CreditCard className="h-5 w-5" aria-hidden="true" />
          Abrir carteirinha
        </button>
      ) : (
        <CardPreview
          html={(responsive) =>
            buildCarteiraDocument(sheets, {
              mode: "preview",
              title: cardTitle(member),
              responsive,
            })
          }
        />
      )}

      <AnimatePresence>
        {isOpen ? (
          <CardPopup
            pass={buildWalletPass(member, settings)}
            qrDataUrl={qrDataUrl}
            onDownload={() => openCard("download")}
            onPrint={() => openCard("print")}
            onClose={closePopup}
          />
        ) : null}
      </AnimatePresence>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => openCard("download")}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Baixar PDF
        </button>
        <button
          type="button"
          onClick={() => openCard("print")}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Imprimir
        </button>
      </div>
      {onReset ? (
        <button
          type="button"
          onClick={onReset}
          className="mx-auto mt-4 flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {resetLabel}
        </button>
      ) : null}
    </section>
  );
}
