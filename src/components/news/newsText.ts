export type NewsBlock =
  { type: "paragraph"; text: string } | { type: "list"; items: string[] };

// Linhas que começam com •, -, – ou * viram itens de lista.
const BULLET = /^\s*[•\-–*·]\s+/;
const URL = /(https?:\/\/[^\s]+[^\s.,;:!?)])/g;

/** Separa o texto do painel em parágrafos e listas. */
export function toBlocks(text?: string): NewsBlock[] {
  const blocks: NewsBlock[] = [];
  for (const raw of (text ?? "").split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "");
      const last = blocks.at(-1);
      if (last?.type === "list") last.items.push(item);
      else blocks.push({ type: "list", items: [item] });
    } else {
      blocks.push({ type: "paragraph", text: line });
    }
  }
  return blocks;
}

/** Trechos de texto e links, para transformar endereços em links. */
export function splitLinks(text: string) {
  return text
    .split(URL)
    .filter(Boolean)
    .map((part) => ({ part, isLink: /^https?:\/\//.test(part) }));
}

export function readingMinutes(text?: string) {
  const words = (text ?? "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

type DateValue = { toDate: () => Date } | Date | number | null | undefined;

export function toDate(value: DateValue) {
  if (!value) return null;
  if (typeof value === "number") return new Date(value);
  if (value instanceof Date) return value;
  return typeof value.toDate === "function" ? value.toDate() : null;
}

/** 29 de janeiro de 2026 */
export function longDate(value: DateValue) {
  const date = toDate(value);
  return date
    ? date.toLocaleDateString("pt-BR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";
}
