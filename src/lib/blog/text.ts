/**
 * Formatação simples dos textos do blog, parecida com a do WhatsApp e do
 * Markdown, para quem escreve não precisar de editor complicado:
 *
 *   ## Título            ### Subtítulo
 *   **negrito**          *itálico*
 *   > citação ou versículo
 *   - item de lista      1. item numerado
 *   [texto](https://link)
 *   ![legenda](https://imagem)
 *   ![legenda](https://video.mp4 /capa.jpg)  (vídeo; a capa é opcional)
 *   ![legenda](https://youtu.be/...)          (vídeo do YouTube)
 *   ---  (linha separadora)
 */

export type Inline =
  | { type: "text"; text: string }
  | { type: "bold"; children: Inline[] }
  | { type: "italic"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

export type Block =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "quote"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "image"; src: string; alt: string }
  | { type: "video"; src: string; poster: string; alt: string }
  | { type: "youtube"; id: string; alt: string }
  | { type: "divider" };

const BULLET = /^[-*•–]\s+/;
const NUMBER = /^\d+[.)]\s+/;
const URL_PART = String.raw`(https?:\/\/[^\s)]+|\/[^\s)]+)`;
const IMAGE = new RegExp(
  String.raw`^!\[([^\]]*)\]\(${URL_PART}(?:\s+${URL_PART})?\)$`
);
const VIDEO_FILE = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;
const YOUTUBE =
  /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/;

/** Arquivo de vídeo pelo final do endereço (também no Firebase Storage). */
export const isVideoFile = (src: string) => {
  try {
    return VIDEO_FILE.test(decodeURIComponent(src.split("?")[0]));
  } catch {
    return VIDEO_FILE.test(src);
  }
};
export const youtubeId = (src: string) => src.match(YOUTUBE)?.[1] ?? "";

/** Separa o texto em blocos: títulos, parágrafos, citações, listas e imagens. */
export function toBlocks(text?: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", text: paragraph.join(" ") });
      paragraph = [];
    }
  };

  for (const raw of (text ?? "").replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const last = blocks.at(-1);
    if (!line) {
      flush();
      continue;
    }
    if (/^#{2,3}\s+/.test(line)) {
      flush();
      blocks.push({
        type: "heading",
        level: line.startsWith("###") ? 3 : 2,
        text: line.replace(/^#{2,3}\s+/, ""),
      });
    } else if (/^#\s+/.test(line)) {
      flush();
      blocks.push({ type: "heading", level: 2, text: line.slice(2).trim() });
    } else if (/^(-{3,}|\*{3,})$/.test(line)) {
      flush();
      blocks.push({ type: "divider" });
    } else if (line.startsWith(">")) {
      flush();
      const quote = line.replace(/^>\s?/, "");
      if (last?.type === "quote") last.text += `\n${quote}`;
      else blocks.push({ type: "quote", text: quote });
    } else if (BULLET.test(line) || NUMBER.test(line)) {
      flush();
      const ordered = NUMBER.test(line);
      const item = line.replace(ordered ? NUMBER : BULLET, "");
      if (last?.type === "list" && last.ordered === ordered) {
        last.items.push(item);
      } else {
        blocks.push({ type: "list", ordered, items: [item] });
      }
    } else if (IMAGE.test(line)) {
      flush();
      const [, alt, src, poster = ""] = line.match(IMAGE)!;
      const id = youtubeId(src);
      if (id) blocks.push({ type: "youtube", id, alt });
      else if (isVideoFile(src))
        blocks.push({ type: "video", src, poster, alt });
      else blocks.push({ type: "image", src, alt });
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

const INLINE =
  /(\*\*([^*]+)\*\*)|(\*([^*\s][^*]*)\*)|(_([^_\s][^_]*)_)|(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*|mailto:[^\s)]+)\))|(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g;

/** Negrito, itálico e links dentro de uma linha. */
export function toInline(text: string): Inline[] {
  const out: Inline[] = [];
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;
    if (start > index)
      out.push({ type: "text", text: text.slice(index, start) });
    if (match[2] !== undefined) {
      out.push({ type: "bold", children: toInline(match[2]) });
    } else if (match[4] !== undefined || match[6] !== undefined) {
      out.push({
        type: "italic",
        children: toInline(match[4] ?? match[6]),
      });
    } else if (match[8] !== undefined) {
      out.push({
        type: "link",
        href: match[9],
        children: toInline(match[8]),
      });
    } else if (match[10] !== undefined) {
      out.push({
        type: "link",
        href: match[10],
        children: [{ type: "text", text: match[10] }],
      });
    }
    index = start + match[0].length;
  }
  if (index < text.length) out.push({ type: "text", text: text.slice(index) });
  return out;
}

/** Texto sem as marcações, para resumo, busca e contagem de palavras. */
export function plainText(text?: string) {
  return (text ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,3}\s+|^>\s?|^[-*•–]\s+|^\d+[.)]\s+/gm, "")
    .replace(/\*\*|__|[*_]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Resumo automático quando quem escreveu não preencheu. */
export function autoExcerpt(text?: string, max = 180) {
  const plain = plainText(text);
  if (plain.length <= max) return plain;
  return `${plain.slice(0, plain.lastIndexOf(" ", max)).trim()}…`;
}

export function readingMinutes(text?: string) {
  const words = plainText(text).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** "Fé que Vence o Medo!" → "fe-que-vence-o-medo" */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** 29 de janeiro de 2026 */
export function longDate(ms?: number) {
  return ms
    ? new Date(ms).toLocaleDateString("pt-BR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "America/Sao_Paulo",
      })
    : "";
}

/** Só endereços de imagem seguros (do próprio site ou https). */
export function safeImage(src?: string) {
  if (!src) return "";
  if (src.startsWith("https://")) return src;
  if (src.startsWith("/") && !src.startsWith("//")) return encodeURI(src);
  return "";
}
