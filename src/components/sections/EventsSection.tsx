"use client";

import { useEffect } from "react";
import { Facebook, Instagram } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";

const ELFSIGHT_SRC = "https://elfsightcdn.com/platform.js";

export default function EventsSection() {
  const { settings } = useSiteSettings();
  useEffect(() => {
    if (document.querySelector(`script[src="${ELFSIGHT_SRC}"]`)) {
      return;
    }
    const script = document.createElement("script");
    script.src = ELFSIGHT_SRC;
    script.async = true;
    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  return (
    <section
      id="eventos"
      data-scene="ember"
      className="scroll-mt-16 px-4 py-28 sm:px-8 md:py-36 lg:px-12"
    >
      <Reveal className="mb-12 flex flex-col gap-8 md:mb-16 md:flex-row md:items-end md:justify-between">
        <h2 className="display max-w-[12ch] text-[10.5vw] sm:text-[clamp(2.5rem,6vw,6.5rem)]">
          {settings.socialFeedTitle}
        </h2>
        <div className="flex items-center gap-4 text-blue-100">
          <span>{settings.socialPrompt}</span>
          <a
            href={settings.socialInstagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 transition-colors hover:border-ember hover:bg-ember hover:text-night"
          >
            <Instagram size={22} />
          </a>
          <a
            href={settings.socialFacebook}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 transition-colors hover:border-ember hover:bg-ember hover:text-night"
          >
            <Facebook size={22} />
          </a>
        </div>
      </Reveal>
      {/* O widget do Instagram é feito para fundo claro. */}
      <div className="overflow-hidden rounded-[2rem] bg-white p-3 text-slate-800 md:p-5">
        <div
          className="elfsight-app-3e9bcb32-ee05-40e9-abf9-97e5aa7840c1"
          data-elfsight-app-lazy
        ></div>
      </div>
    </section>
  );
}
