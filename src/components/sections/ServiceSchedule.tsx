"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { useServiceTimes } from "@/lib/firebase/useServiceTimes";
import { useSiteSettings } from "@/lib/firebase/useSiteSettings";
import {
  currentWeekday,
  findNextService,
  splitTime,
  weekdayOf,
} from "@/lib/nextService";

/** Horários da semana no Templo Matriz (página /cultos). */
export default function ServiceSchedule() {
  const { times } = useServiceTimes();
  const { settings } = useSiteSettings();
  // Só no navegador: a página é gerada antes e o dia mudaria.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const next = now ? findNextService(times, now) : null;
  const today = now ? currentWeekday(now) : -1;
  const address = `${settings.locationAddress1}, ${settings.locationAddress2}`;

  return (
    <main className="bg-slate-50 pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900 md:text-5xl">
          Horários de Cultos
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">
          {settings.scheduleSubtitle}
        </p>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
          {times.length > 0 ? (
            <ul className="divide-y divide-slate-100 rounded-3xl border border-slate-100 bg-white px-6 shadow-sm md:px-10">
              {times.map((service) => (
                <li
                  key={service.id}
                  className="grid gap-4 py-7 md:grid-cols-[14rem_1fr]"
                >
                  <div>
                    <h2 className="flex items-center gap-3 text-xl font-bold text-slate-900">
                      {service.day}
                      {weekdayOf(service.day) === today ? (
                        <span className="rounded-full bg-ember px-2.5 py-0.5 text-sm text-night">
                          Hoje
                        </span>
                      ) : null}
                    </h2>
                    <p className="mt-1 text-slate-500">{service.label}</p>
                  </div>
                  <ul className="space-y-2 text-lg text-slate-700">
                    {(service.times ?? []).map((entry) => {
                      const [time, name] = splitTime(entry);
                      return (
                        <li key={entry} className="flex gap-4">
                          <span className="w-14 shrink-0 font-bold tabular-nums text-blue-700">
                            {time}
                          </span>
                          {name}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-3xl border border-slate-100 bg-white p-8 text-slate-600">
              Consulte os horários com a secretaria. {settings.officePhone}
            </p>
          )}

          <aside className="rounded-3xl bg-brand p-8 text-white">
            {next ? (
              <div className="mb-8 border-b border-white/20 pb-8">
                <p className="text-ember">Próximo culto</p>
                <p className="mt-1 text-2xl font-bold">{next.name}</p>
                <p className="mt-1 text-blue-100">
                  {next.day}, às {next.time}
                </p>
              </div>
            ) : null}
            <h2 className="text-xl font-bold">Templo Matriz</h2>
            <p className="mt-2 text-blue-100">{address}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 font-bold text-brand transition-colors hover:bg-ember"
            >
              <MapPin className="h-5 w-5" aria-hidden="true" />
              Como chegar
            </a>
            <Link
              href="/congregacoes"
              className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/40 px-5 py-3 font-bold transition-colors hover:bg-white/10"
            >
              Cultos nas congregações
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
