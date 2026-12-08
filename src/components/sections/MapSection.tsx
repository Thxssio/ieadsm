"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import Magnetic from "@/components/motion/Magnetic";
import Reveal from "@/components/motion/Reveal";
import { MAP_EMBED_URL } from "@/data/site";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";

export default function MapSection() {
  const { settings } = useSiteSettings();
  const [isMapActive, setIsMapActive] = useState(false);
  const embedUrl = settings.mapEmbedUrl?.trim() || MAP_EMBED_URL;
  return (
    <section
      id="contato"
      data-scene="closing"
      className="scroll-mt-16 px-4 pb-10 pt-[52svh] sm:px-8 lg:px-12 lg:pt-32"
    >
      <Reveal className="flex flex-col justify-center lg:min-h-[74svh] lg:max-w-[48vw]">
        <h2 className="display text-[8.2vw] lg:text-[clamp(2rem,4.2vw,5.25rem)]">
          {settings.mapTitle}
        </h2>
        <p className="mt-8 max-w-xl text-lg leading-relaxed text-blue-100 md:text-xl">
          {settings.mapDescription}
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Magnetic>
            <Link
              href="/contato"
              className="flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-brand transition-colors hover:bg-ember"
            >
              Planeje sua Visita
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </Magnetic>
          <Magnetic>
            <Link
              href="/institucional?tab=sectors"
              className="block rounded-full border border-white/30 bg-night/30 px-7 py-3.5 font-bold backdrop-blur-sm transition-colors hover:border-white hover:bg-white/10"
            >
              Setores e Congregações
            </Link>
          </Magnetic>
        </div>
      </Reveal>

      <div className="mt-16 overflow-hidden rounded-[2rem] border border-white/15 bg-night/70 backdrop-blur-xl lg:grid lg:grid-cols-[1fr_2fr]">
        <dl className="grid content-center gap-10 p-8 sm:grid-cols-2 lg:grid-cols-1 lg:p-12">
          <div>
            <dt className="font-serif text-3xl italic text-ember">
              {settings.locationTitle}
            </dt>
            <dd className="mt-3 text-lg leading-relaxed">
              {settings.locationAddress1}
              <br />
              {settings.locationAddress2}
              <br />
              <span className="text-blue-200">{settings.locationCep}</span>
            </dd>
          </div>
          <div>
            <dt className="font-serif text-3xl italic text-ember">
              {settings.officeTitle}
            </dt>
            <dd className="mt-3 text-lg leading-relaxed">
              {settings.officeHours}
              <br />
              <span className="text-blue-200">{settings.officePhone}</span>
            </dd>
          </div>
        </dl>
        {/* Parado até o clique: o mapa do Google prende a rolagem da página. */}
        <div
          className="relative h-[420px] lg:h-[560px]"
          onPointerLeave={() => setIsMapActive(false)}
        >
          <iframe
            src={embedUrl}
            className={`h-full w-full ${isMapActive ? "" : "pointer-events-none"}`}
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            title="Mapa das Congregações"
          ></iframe>
          {isMapActive ? null : (
            <button
              type="button"
              onClick={() => setIsMapActive(true)}
              className="absolute inset-0 flex items-end justify-center bg-night/20 pb-8 transition-colors hover:bg-transparent"
            >
              <span className="rounded-full bg-night/90 px-6 py-3 font-bold">
                Explorar o mapa
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
