"use client";

import { useRef } from "react";
import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";

function Word({
  children,
  range,
  progress,
}: {
  children: string;
  range: [number, number];
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, range, [0.13, 1]);
  const filter = useTransform(progress, range, ["blur(10px)", "blur(0px)"]);
  const textShadow = useTransform(
    progress,
    [range[0], range[1], range[1] + 0.12],
    [
      "0 0 0px rgba(255,176,97,0)",
      "0 0 38px rgba(255,176,97,0.95)",
      "0 0 24px rgba(255,176,97,0)",
    ]
  );
  return (
    <motion.span
      className="inline-block whitespace-pre motion-reduce:opacity-100! motion-reduce:filter-none!"
      style={{ opacity, textShadow, filter }}
    >
      {children}{" "}
    </motion.span>
  );
}

/** Versículo do ano: cada palavra acende com a rolagem. */
export default function VerseSection() {
  const { settings } = useSiteSettings();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.35", "end 1.1"],
  });
  const words = settings.heroVerse.split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  return (
    <section
      ref={ref}
      data-scene="verse"
      // Todas as palavras acesas (sceneSteps.ts).
      data-rest="0.95"
      className="h-[220svh] motion-reduce:h-auto"
    >
      <blockquote className="sticky top-0 flex min-h-svh flex-col justify-center px-4 py-24 sm:px-8 lg:px-12">
        <p className="max-w-[20ch] font-serif text-[clamp(2.4rem,6.4vw,7.5rem)] font-medium leading-[1.02] tracking-tight lg:max-w-[24ch]">
          {words.map((word, index) => (
            <Word
              key={index}
              range={[
                (index / words.length) * 0.85,
                ((index + 1) / words.length) * 0.85,
              ]}
              progress={scrollYProgress}
            >
              {word}
            </Word>
          ))}
        </p>
        <footer className="mt-10 text-lg text-ember">
          {settings.heroVerseRef}
        </footer>
      </blockquote>
    </section>
  );
}
