import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, MapPin, Share2 } from "lucide-react";
import VideoPlayer from "@/components/mensagem/VideoPlayer";

// Página do QR Code do panfleto de Natal. O endereço /mensagem NÃO pode mudar:
// está impresso.
const TITLE = "Uma mensagem para você";
const DESCRIPTION = "Jesus está em pé para te receber, te ouvir e te abençoar.";
const URL = "https://adsantamariars.com.br/mensagem";
const MAPS =
  "https://www.google.com/maps/search/?api=1&query=Rua+Ven%C3%A2ncio+Aires+1504+Centro+Santa+Maria+RS";
const SHARE = `https://wa.me/?text=${encodeURIComponent(
  `${TITLE}: uma palavra do Pr. Moisés Lamberty para quem precisa de um recomeço.\n${URL}`
)}`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/mensagem" },
  openGraph: {
    type: "video.other",
    locale: "pt_BR",
    url: "/mensagem",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/mensagem/capa.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/mensagem/capa.jpg"],
  },
};

export default function Mensagem() {
  return (
    <main className="relative isolate overflow-hidden bg-night text-white">
      {/* Luz de fundo: azul da igreja e um brilho quente de Natal. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_15%_-10%,rgba(37,99,235,0.35),transparent_60%),radial-gradient(40rem_30rem_at_100%_100%,rgba(255,176,97,0.18),transparent_60%)]"
      />

      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-20 pt-28 sm:px-8 lg:min-h-[100svh] lg:grid-cols-[minmax(0,auto)_1fr] lg:gap-16 lg:pb-16 lg:pt-32">
        {/* Título no celular: antes do vídeo. */}
        <header className="text-center lg:hidden">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-ember">
            Pr. Moisés Lamberty
          </p>
          <h1 className="mt-3 font-display text-[2.4rem] font-bold leading-[1.05]">
            Uma mensagem
            <span className="block text-blue-300">para você</span>
          </h1>
        </header>

        <div className="mx-auto w-full max-w-[24rem] lg:w-[min(24rem,calc((100svh-12rem)*9/16))] lg:max-w-none">
          <div className="relative rounded-[2rem] bg-white/5 p-2 shadow-2xl shadow-blue-950/60 ring-1 ring-white/15">
            <VideoPlayer
              src="/mensagem/video.mp4"
              poster="/mensagem/capa.jpg"
              title="Vídeo: uma mensagem para você, com o Pr. Moisés Lamberty"
            />
          </div>
        </div>

        <div className="text-center lg:text-left">
          <div className="hidden lg:block">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-ember">
              Pr. Moisés Lamberty
            </p>
            <h1 className="mt-4 font-display text-6xl font-bold leading-[1.02] xl:text-7xl">
              Uma mensagem
              <span className="block text-blue-300">para você</span>
            </h1>
          </div>

          <blockquote className="mx-auto mt-2 max-w-xl lg:mx-0 lg:mt-10">
            <p className="font-serif text-[1.9rem] italic leading-snug text-blue-50 md:text-4xl">
              &ldquo;Se alguém tem sede, venha a mim e beba.&rdquo;
            </p>
            <footer className="mt-2 text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">
              João 7:37
            </footer>
          </blockquote>

          <p className="mx-auto mt-8 max-w-xl text-lg leading-relaxed text-blue-100 lg:mx-0 lg:text-xl">
            Jesus está em pé para te receber, te ouvir e te abençoar. Você só
            precisa crer. Venha nos visitar: será uma alegria receber você.
          </p>

          <div className="mx-auto mt-10 grid max-w-md gap-3 sm:max-w-xl sm:grid-cols-2 lg:mx-0">
            <Link
              href="/cultos"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-ember px-6 py-4 font-bold text-night shadow-lg shadow-amber-500/20 transition hover:brightness-105"
            >
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
              Horários dos cultos
            </Link>
            <a
              href={MAPS}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-4 font-bold text-white transition hover:bg-white/10"
            >
              <MapPin className="h-5 w-5" aria-hidden="true" />
              Como chegar
            </a>
            <a
              href={SHARE}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold text-blue-100 transition hover:bg-white/10 hover:text-white sm:col-span-2"
            >
              <Share2 className="h-5 w-5" aria-hidden="true" />
              Enviar para alguém que precisa de um recomeço
            </a>
          </div>

          <p className="mt-10 flex items-start justify-center gap-2 text-blue-200/90 lg:justify-start">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-ember"
              aria-hidden="true"
            />
            <span>
              Templo Sede · Rua Venâncio Aires, 1504, Centro, Santa Maria - RS
            </span>
          </p>
        </div>
      </div>
    </main>
  );
}
