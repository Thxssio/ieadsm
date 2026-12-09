"use client";

import { useRef, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import { fitText, fitWord } from "@/components/home/fitText";
import Magnetic from "@/components/motion/Magnetic";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";

function Letters({ text, start = 0 }: { text: string; start?: number }) {
  let index = start;
  return text.split(" ").map((word, position) => (
    <span key={position} aria-hidden="true">
      {position > 0 ? " " : null}
      <span className="inline-block whitespace-nowrap">
        {[...word].map((letter, i) => (
          <span
            key={i}
            className="hero-letter"
            style={{ animationDelay: `${300 + index++ * 45}ms` }}
          >
            {letter}
          </span>
        ))}
      </span>
    </span>
  ));
}

export default function HeroSection() {
  const { settings } = useSiteSettings();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 0.6], [0, -160]);
  const opacity = useTransform(scrollYProgress, [0.08, 0.45], [1, 0]);

  const { heroTitleLine: line, heroTitleHighlight: highlight } = settings;
  const longest = line.length > highlight.length ? line : highlight;
  const size = {
    "--wide": `${Math.min(fitText(longest, 91), 12)}vw`,
    "--tall": `${Math.min(fitWord(`${line} ${highlight}`, 88), 17)}vw`,
  } as CSSProperties;

  return (
    <section
      ref={ref}
      id="capa"
      data-scene="intro"
      data-rest="0"
      className="relative h-[150svh] motion-reduce:h-svh"
    >
      <motion.div
        className="sticky top-0 flex h-svh flex-col justify-end px-4 pb-8 sm:px-8 lg:px-12 lg:pb-10 motion-reduce:transform-none! motion-reduce:opacity-100!"
        style={{ y, opacity }}
      >
        <p className="hero-actions mb-4 text-base text-ember md:hidden">
          {settings.heroBadge}
        </p>
        <h1
          aria-label={`${line} ${highlight}`}
          className="display text-(length:--tall) landscape:text-[min(var(--wide),23svh)]"
          style={size}
        >
          <span className="block font-light! text-blue-100">
            <Letters text={line} />
          </span>{" "}
          <span className="block">
            <Letters text={highlight} start={line.length} />
          </span>
        </h1>
        <div className="hero-actions mt-8 md:flex md:items-center md:justify-between md:gap-6 md:border-t md:border-white/20 md:pt-6 lg:mt-9">
          <p className="hidden items-center gap-3 text-base text-blue-100 md:flex lg:text-lg">
            <ArrowDown
              className="h-5 w-5 shrink-0 animate-bounce text-ember"
              aria-hidden="true"
            />
            {settings.heroBadge}
          </p>
          <div className="flex flex-wrap gap-3">
            <Magnetic className="flex-1 basis-40 md:flex-none">
              <Link
                href="/contato"
                className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white bg-white px-3 py-4 text-[0.9375rem] font-bold text-brand transition-colors hover:border-ember hover:bg-ember md:px-7 md:py-3.5 md:text-base"
              >
                Planeje sua Visita
                <ArrowUpRight
                  className="hidden h-5 w-5 md:block"
                  aria-hidden="true"
                />
              </Link>
            </Magnetic>
            <Magnetic className="flex-1 basis-40 md:flex-none">
              <Link
                href="/institucional/historia"
                className="block whitespace-nowrap rounded-full border border-white/40 bg-night/30 px-3 py-4 text-center text-[0.9375rem] font-bold backdrop-blur-sm transition-colors hover:border-white hover:bg-white/10 md:px-7 md:py-3.5 md:text-base"
              >
                Nossa História
              </Link>
            </Magnetic>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
