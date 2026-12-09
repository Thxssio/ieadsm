"use client";

import { useEffect, useState } from "react";
import Reveal from "@/components/motion/Reveal";
import { useServiceTimes } from "@/lib/firebase/useServiceTimes";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";
import {
  currentWeekday,
  findNextService,
  splitTime,
  weekdayOf,
} from "@/lib/nextService";

const pad = (value: number) => String(value).padStart(2, "0");

export default function ServiceTimesSection() {
  const { times } = useServiceTimes();
  const { settings } = useSiteSettings();
  // Só no navegador: a página é gerada antes e a hora mudaria.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const next = now ? findNextService(times, now) : null;
  const today = now ? currentWeekday(now) : -1;
  const countdown = next
    ? [
        { value: Math.floor(next.remaining / 86400), label: "dias" },
        { value: Math.floor(next.remaining / 3600) % 24, label: "horas" },
        { value: Math.floor(next.remaining / 60) % 60, label: "min" },
        { value: next.remaining % 60, label: "seg" },
      ]
    : [];

  return (
    <section
      id="programacao"
      data-scene="calm"
      // Fim da abertura: daqui em diante, a rolagem é livre (sceneSteps.ts).
      data-rest="0"
      className="scroll-mt-16 px-4 py-28 sm:px-8 md:py-40 lg:px-12"
    >
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2 lg:items-end">
        <Reveal>
          <h2 className="display text-[10.5vw] sm:text-[clamp(2.5rem,6vw,6.5rem)] text-balance">
            {settings.scheduleTitle}
          </h2>
          <p className="mt-6 max-w-xl text-lg text-blue-100 md:text-xl">
            {settings.scheduleSubtitle}
          </p>
        </Reveal>
        {next ? (
          <div className="min-w-0 rounded-3xl border border-white/15 bg-night/50 p-6 backdrop-blur-xl md:p-9">
            <p className="text-lg text-blue-100">
              <span className="text-ember">A seguir:</span> {next.name}
              <span className="block text-blue-200">
                {next.day}, às {next.time}
              </span>
            </p>
            <dl className="mt-6 grid grid-cols-4 gap-2" role="timer">
              {countdown.map(({ value, label }) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="mt-2 text-sm text-blue-200">{label}</dt>
                  <dd className="display text-[clamp(2rem,4.6vw,4.75rem)] tabular-nums">
                    {pad(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>

      <ul className="mt-16 border-t border-white/20 md:mt-24">
        {times.map((service) => {
          const isToday = weekdayOf(service.day) === today;
          return (
            <li
              key={service.id}
              className="group relative isolate overflow-hidden border-b border-white/20"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-gradient-to-r from-ember to-[#ff6a2b] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
              />
              <div className="grid gap-4 py-7 transition-[padding,color] duration-500 group-hover:text-night md:grid-cols-[1.1fr_1fr] md:items-center md:py-8 md:group-hover:px-8">
                <h3 className="display flex flex-wrap items-center gap-x-4 gap-y-2 text-[clamp(2rem,5vw,5.25rem)]">
                  {service.day.replace(/-feira$/i, "")}
                  {isToday ? (
                    <span className="rounded-full bg-ember px-3 py-1.5 font-sans text-sm font-bold normal-case tracking-normal text-night group-hover:bg-night group-hover:text-white">
                      Hoje
                    </span>
                  ) : null}
                </h3>
                <div>
                  <p className="mb-2 font-serif text-2xl italic text-blue-200 transition-colors group-hover:text-night">
                    {service.label}
                  </p>
                  <ul className="space-y-1.5">
                    {(service.times ?? []).map((entry) => {
                      const [time, name] = splitTime(entry);
                      return (
                        <li key={entry} className="flex gap-4 text-lg">
                          <span className="w-14 shrink-0 font-bold tabular-nums">
                            {time}
                          </span>
                          <span>{name}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
