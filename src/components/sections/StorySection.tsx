"use client";

import { useRef } from "react";
import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import type { SceneName } from "@/components/home/lightEngine";
import Counter from "@/components/motion/Counter";
import { useCongregations } from "@/lib/firebase/useCongregations";
import { useDepartments } from "@/lib/firebase/useDepartments";

// Primeiro culto em Santa Maria, conforme a história em data/site.tsx.
const FIRST_SERVICE_YEAR = 1927;

// Trecho da rolagem em que cada ato está parado na tela (ato de 190svh).
const ENTER: [number, number] = [0.22, 0.4];
const LEAVE: [number, number] = [0.62, 0.76];
// Paradas do toque (sceneSteps.ts), em telas a partir do topo do ato: forma
// e frase completas. A cidade tem duas, uma para o mapa e outra para o templo.
const ACT_REST = "0.48";
const CITY_RESTS = "0.45 1.8";

const ACTS: { scene: SceneName; lead: string; word: string; side: string }[] = [
  { scene: "book", lead: "A", word: "Palavra", side: "items-start" },
  {
    scene: "globe",
    lead: "para o",
    word: "mundo,",
    side: "items-start lg:items-end lg:text-right",
  },
  {
    scene: "dove",
    lead: "no poder do",
    word: "Espírito,",
    side: "items-start",
  },
];

function Letter({
  children,
  index,
  total,
  progress,
}: {
  children: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const step = (ENTER[1] - ENTER[0]) / (total + 3);
  const from = ENTER[0] + index * step;
  const range = [from, from + step * 4];
  const opacity = useTransform(progress, range, [0, 1]);
  const y = useTransform(progress, range, ["0.7em", "0em"]);
  const rotate = useTransform(progress, range, [14, 0]);
  return (
    <motion.span
      className="inline-block motion-reduce:transform-none! motion-reduce:opacity-100!"
      style={{ opacity, y, rotate }}
    >
      {children}
    </motion.span>
  );
}

function Phrase({
  lead,
  word,
  progress,
  className = "",
}: {
  lead: string;
  word: string;
  progress: MotionValue<number>;
  className?: string;
}) {
  const leadOpacity = useTransform(progress, ENTER, [0, 1]);
  const leadX = useTransform(progress, ENTER, [-60, 0]);
  return (
    <p>
      <span className="sr-only">{`${lead} ${word}`}</span>
      <motion.span
        aria-hidden="true"
        className="block font-serif text-[clamp(2.25rem,5vw,5.5rem)] italic leading-none text-blue-100 motion-reduce:transform-none! motion-reduce:opacity-100!"
        style={{ opacity: leadOpacity, x: leadX }}
      >
        {lead}
      </motion.span>
      <span
        aria-hidden="true"
        className={`display mt-1 block whitespace-nowrap ${className}`}
      >
        {[...word].map((letter, index) => (
          <Letter
            key={index}
            index={index}
            total={word.length}
            progress={progress}
          >
            {letter === " " ? " " : letter}
          </Letter>
        ))}
      </span>
    </p>
  );
}

function Act({ scene, lead, word, side }: (typeof ACTS)[number]) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const opacity = useTransform(scrollYProgress, LEAVE, [1, 0]);
  const y = useTransform(scrollYProgress, LEAVE, [0, -120]);
  return (
    <div
      ref={ref}
      data-scene={scene}
      data-rest={ACT_REST}
      className="h-[190svh] motion-reduce:h-svh"
    >
      <motion.div
        className={`sticky top-0 flex h-svh flex-col justify-end px-4 pb-[12svh] sm:px-8 lg:justify-center lg:px-12 lg:pb-0 motion-reduce:transform-none! motion-reduce:opacity-100! ${side}`}
        style={{ opacity, y }}
      >
        <Phrase
          lead={lead}
          word={word}
          progress={scrollYProgress}
          className="text-[12.4vw] lg:text-[8.6vw]"
        />
      </motion.div>
    </div>
  );
}

/** O mapa da cidade se acende e vira o Templo Matriz em linhas de luz. */
function CityAct() {
  const { items: congregations } = useCongregations();
  const { items: departments } = useDepartments();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  // Este ato tem 330svh: ajusta a rolagem ao ritmo de ENTER e LEAVE.
  const progress = useTransform(
    scrollYProgress,
    [0, 0.14, 0.28, 0.77, 0.87, 1],
    [0, ENTER[0], ENTER[1], LEAVE[0], LEAVE[1], 1]
  );
  const opacity = useTransform(progress, LEAVE, [1, 0]);
  const y = useTransform(progress, LEAVE, [0, -120]);
  const stats = [
    {
      // O centenário, em 2027, já é contado desde a campanha de 2026.
      value: Math.max(100, new Date().getFullYear() - FIRST_SERVICE_YEAR),
      label: "anos de história",
    },
    { value: congregations.length, label: "congregações" },
    { value: departments.length, label: "ministérios" },
  ].filter((stat) => stat.value > 0);

  return (
    <div
      ref={ref}
      data-rest={CITY_RESTS}
      className="relative h-[330svh] motion-reduce:h-svh"
    >
      <span
        data-scene="city"
        className="absolute top-0 h-[170svh] motion-reduce:hidden"
      />
      <span
        data-scene="temple"
        className="absolute bottom-0 h-[200svh] motion-reduce:h-svh"
      />
      <motion.div
        className="sticky top-0 flex h-svh flex-col justify-end gap-10 px-4 landscape:max-lg:gap-5 pb-8 sm:px-8 lg:gap-[9svh] lg:px-12 lg:pb-12 motion-reduce:transform-none! motion-reduce:opacity-100!"
        style={{ opacity, y }}
      >
        <div className="lg:self-end lg:text-right">
          <Phrase
            lead="a partir de"
            word="Santa Maria."
            progress={progress}
            className="text-[8.6vw] landscape:text-[5.4vw]"
          />
        </div>
        <dl className="flex gap-4 sm:gap-8">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-1 flex-col-reverse justify-end border-t border-white/30 pt-4"
            >
              <dt className="mt-2 text-sm leading-snug text-blue-100 md:text-lg">
                {stat.label}
              </dt>
              <dd className="display text-[11vw] md:text-7xl xl:text-8xl landscape:max-lg:text-5xl">
                <Counter value={stat.value} />
              </dd>
            </div>
          ))}
        </dl>
      </motion.div>
    </div>
  );
}

export default function StorySection() {
  return (
    <section aria-label="Quem somos">
      {ACTS.map((act) => (
        <Act key={act.scene} {...act} />
      ))}
      <CityAct />
    </section>
  );
}
