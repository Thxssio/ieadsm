import type { ServiceTime } from "@/data/site";

const DAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
const DAY_SECONDS = 24 * 60 * 60;
const WEEK_SECONDS = 7 * DAY_SECONDS;

/** "Terça-feira" -> 2. Devolve -1 se o texto não for um dia da semana. */
export const weekdayOf = (day: string) =>
  DAYS.indexOf(
    day.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().slice(0, 3).toLowerCase()
  );

/** "19:30 - Culto de Oração" -> ["19:30", "Culto de Oração"] */
export const splitTime = (entry: string): [string, string] => {
  const [time, ...rest] = entry.split(" - ");
  return [time.trim(), rest.join(" - ").trim() || "Culto"];
};

/** Segundos desde domingo à meia-noite, no horário de Santa Maria. */
function weekSeconds(now: Date) {
  // O Rio Grande do Sul usa UTC-3 o ano todo.
  const local = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return (
    local.getUTCDay() * DAY_SECONDS +
    local.getUTCHours() * 3600 +
    local.getUTCMinutes() * 60 +
    local.getUTCSeconds()
  );
}

export const currentWeekday = (now: Date) =>
  Math.floor(weekSeconds(now) / DAY_SECONDS);

export type NextService = {
  day: string;
  time: string;
  name: string;
  /** Segundos que faltam para começar. */
  remaining: number;
};

export function findNextService(
  services: ServiceTime[],
  now: Date
): NextService | null {
  const current = weekSeconds(now);
  let next: NextService | null = null;
  for (const service of services) {
    const weekday = weekdayOf(service.day);
    if (weekday < 0) continue;
    for (const entry of service.times ?? []) {
      const [time, name] = splitTime(entry);
      const match = /^(\d{1,2})[:h](\d{2})/.exec(time);
      if (!match) continue;
      const start =
        weekday * DAY_SECONDS + Number(match[1]) * 3600 + Number(match[2]) * 60;
      const remaining = (start - current + WEEK_SECONDS) % WEEK_SECONDS;
      if (!next || remaining < next.remaining)
        next = { day: service.day, time, name, remaining };
    }
  }
  return next;
}
