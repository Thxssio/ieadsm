"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import type { Department } from "@/data/site";
import InfoModal from "@/components/ui/InfoModal";
import { useDepartments } from "@/lib/firebase/useDepartments";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";

const logoOf = (dept: Department | null, className: string) => {
  if (!dept) return null;
  return dept.logo ? (
    <img
      src={encodeURI(dept.logo)}
      alt=""
      className={`object-contain ${className}`}
      loading="lazy"
    />
  ) : (
    dept.icon
  );
};

/**
 * Ministérios em rolagem horizontal. No computador, a seção fica parada e a
 * rolagem da página move os cartões; no toque, desliza-se com o dedo.
 */
export default function DepartmentsSection() {
  const { items } = useDepartments();
  // A lista só monta com conteúdo, para a rolagem ser medida com os cartões.
  return items.length > 0 ? (
    <DepartmentsTrack departments={items} />
  ) : (
    <span id="ministerios" className="block h-0 scroll-mt-16" />
  );
}

function DepartmentsTrack({ departments }: { departments: Department[] }) {
  const { settings } = useSiteSettings();
  const [active, setActive] = useState<Department | null>(null);
  const [distance, setDistance] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const desktop = window.matchMedia(
      "(min-width: 1024px) and (hover: hover) and (prefers-reduced-motion: no-preference)"
    );
    const measure = () =>
      setDistance(
        desktop.matches
          ? Math.max(
              0,
              track.scrollWidth - document.documentElement.clientWidth
            )
          : 0
      );
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(document.documentElement);
    desktop.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", measure);
    };
  }, [departments.length]);

  const { scrollY, scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  // Os cartões inclinam com a velocidade da rolagem.
  const velocity = useSpring(useVelocity(scrollY), {
    stiffness: 120,
    damping: 24,
  });
  const rotateY = useTransform(velocity, [-2500, 2500], [22, -22]);
  const isPinned = distance > 0;

  const heading = (
    <div className="flex shrink-0 flex-col justify-center px-4 sm:px-8 lg:px-0 lg:pr-20">
      <h2 className="display text-[8.2vw] lg:text-[min(5.9vw,15svh)]">
        {settings.departmentsTitle.split("\n").map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h2>
      <Link
        href="/ministerios"
        className="mt-8 inline-flex items-center gap-2 self-start border-b border-ember pb-1 text-lg font-bold text-ember transition-colors hover:border-white hover:text-white"
      >
        Ver todos os ministérios
        <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
      </Link>
    </div>
  );

  return (
    <>
      <section
        ref={sectionRef}
        id="ministerios"
        data-scene="ember"
        className="relative"
        style={
          isPinned ? { height: `calc(100svh + ${distance}px)` } : undefined
        }
      >
        {isPinned ? null : <div className="pt-20 lg:px-12">{heading}</div>}
        <div
          className={
            isPinned
              ? "sticky top-0 flex h-svh items-center overflow-hidden pt-16"
              : "snap-x snap-proximity scroll-px-4 sm:scroll-px-8 lg:scroll-px-12 overflow-x-auto pb-20 pt-10 [scrollbar-width:none]"
          }
        >
          <motion.div
            ref={trackRef}
            className="flex w-max items-stretch gap-5 px-4 sm:px-8 lg:gap-7 lg:px-12"
            style={isPinned ? { x } : undefined}
          >
            {isPinned ? heading : null}
            {departments.map((dept) => (
              <motion.button
                key={dept.id}
                type="button"
                onClick={() => setActive(dept)}
                aria-label={`Saiba mais: ${dept.title}`}
                className="group flex snap-start w-[76vw] max-w-[25rem] shrink-0 flex-col overflow-hidden rounded-[2rem] bg-white text-left text-brand sm:w-[22rem] lg:h-[min(34rem,68svh)] lg:w-[25rem]"
                style={
                  isPinned && !reduceMotion
                    ? { rotateY, transformPerspective: 1100 }
                    : undefined
                }
              >
                <span className="relative flex min-h-64 flex-1 items-center justify-center overflow-hidden p-4">
                  <span
                    aria-hidden="true"
                    className="absolute h-40 w-40 scale-0 rounded-full bg-blue-100 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[5]"
                  />
                  {logoOf(
                    dept,
                    "relative h-64 w-64 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-115"
                  )}
                </span>
                <span className="flex items-end justify-between gap-4 bg-brand p-6 text-white lg:p-7">
                  <span className="text-xl font-bold leading-tight lg:text-2xl">
                    {dept.title}
                  </span>
                  <Plus
                    aria-hidden="true"
                    className="h-7 w-7 shrink-0 text-ember transition-transform duration-500 group-hover:rotate-180"
                  />
                </span>
              </motion.button>
            ))}
          </motion.div>
        </div>
      </section>
      <InfoModal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={active?.title ?? ""}
        description={active?.description ?? ""}
        icon={logoOf(active, "h-32 w-32")}
      />
    </>
  );
}
