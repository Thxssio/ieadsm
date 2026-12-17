"use client";

import { useRef, useState } from "react";
import {
  Bold,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Video,
} from "lucide-react";
import BlogContent from "@/components/blog/BlogContent";
import { LIMITS } from "@/lib/blog/types";

type Tool = {
  label: string;
  icon: typeof Bold;
  /** Marca em volta do trecho selecionado. */
  wrap?: [string, string];
  /** Marca no começo de cada linha selecionada. */
  line?: string | ((index: number) => string);
  /** Pede um endereço e insere um bloco próprio (vídeo). */
  ask?: string;
  placeholder: string;
};

const TOOLS: Tool[] = [
  {
    label: "Título",
    icon: Heading2,
    line: "## ",
    placeholder: "Título da seção",
  },
  {
    label: "Negrito",
    icon: Bold,
    wrap: ["**", "**"],
    placeholder: "texto em negrito",
  },
  {
    label: "Itálico",
    icon: Italic,
    wrap: ["*", "*"],
    placeholder: "texto em itálico",
  },
  {
    label: "Citação ou versículo",
    icon: Quote,
    line: "> ",
    placeholder: "Porque Deus amou o mundo de tal maneira… (João 3:16)",
  },
  { label: "Lista", icon: List, line: "- ", placeholder: "item" },
  {
    label: "Lista numerada",
    icon: ListOrdered,
    line: (index) => `${index + 1}. `,
    placeholder: "item",
  },
  {
    label: "Link",
    icon: Link2,
    wrap: ["[", "](https://)"],
    placeholder: "texto do link",
  },
  {
    label: "Vídeo (YouTube ou arquivo .mp4)",
    icon: Video,
    ask: "Cole o endereço do vídeo (YouTube ou arquivo .mp4):",
    placeholder: "Legenda do vídeo",
  },
  { label: "Linha separadora", icon: Minus, line: "---", placeholder: "" },
];

/**
 * Campo de texto do blog com botões de formatação e prévia. O texto fica com
 * marcações simples (**negrito**, ## título, > citação), que o site mostra
 * formatadas.
 */
export default function BlogEditor({
  id,
  value,
  onChange,
  rows = 16,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);

  const apply = (tool: Tool) => {
    const area = ref.current;
    if (!area) return;
    const { selectionStart: start, selectionEnd: end } = area;
    const selected = value.slice(start, end);
    let insert: string;
    let caretFrom: number;
    let caretTo: number;

    if (tool.ask) {
      const url = window.prompt(tool.ask)?.trim();
      if (!url) return;
      insert = `![${selected.trim() || tool.placeholder}](${url})`;
      if (value.slice(0, start) && !value.slice(0, start).endsWith("\n"))
        insert = `\n${insert}`;
      if (!value.slice(end).startsWith("\n")) insert = `${insert}\n`;
      caretFrom = start + insert.length;
      caretTo = caretFrom;
    } else if (tool.wrap) {
      const text = selected || tool.placeholder;
      insert = `${tool.wrap[0]}${text}${tool.wrap[1]}`;
      caretFrom = start + tool.wrap[0].length;
      caretTo = caretFrom + text.length;
    } else {
      const lines = (selected || tool.placeholder).split("\n");
      const prefix = tool.line!;
      insert = lines
        .map((line, index) =>
          typeof prefix === "function" ? prefix(index) + line : prefix + line
        )
        .join("\n");
      // Bloco novo em linha própria.
      const before = value.slice(0, start);
      if (before && !before.endsWith("\n")) insert = `\n${insert}`;
      if (!value.slice(end).startsWith("\n")) insert = `${insert}\n`;
      caretFrom = start + insert.length;
      caretTo = caretFrom;
    }

    onChange(value.slice(0, start) + insert + value.slice(end));
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(caretFrom, caretTo);
    });
  };

  const tab = (active: boolean) =>
    `rounded-full px-3 py-1 text-sm font-semibold transition ${
      active
        ? "bg-white text-slate-900 shadow-sm"
        : "text-slate-500 hover:text-slate-800"
    }`;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
        <div
          role="toolbar"
          aria-label="Formatação"
          className={`flex flex-wrap gap-0.5 ${preview ? "invisible" : ""}`}
        >
          {TOOLS.map((tool) => (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              aria-label={tool.label}
              onClick={() => apply(tool)}
              className="flex h-9 w-8 items-center justify-center rounded-lg text-slate-600 sm:w-9 transition hover:bg-white hover:text-blue-700"
            >
              <tool.icon className="h-4 w-4" aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-full bg-slate-200/70 p-1">
          <button
            type="button"
            className={tab(!preview)}
            onClick={() => setPreview(false)}
          >
            Escrever
          </button>
          <button
            type="button"
            className={tab(preview)}
            onClick={() => setPreview(true)}
          >
            Prévia
          </button>
        </div>
      </div>

      {preview ? (
        <div className="max-h-[36rem] min-h-[16rem] overflow-y-auto px-5 py-6">
          {value.trim() ? (
            <BlogContent text={value} />
          ) : (
            <p className="text-slate-400">Nada escrito ainda.</p>
          )}
        </div>
      ) : (
        <textarea
          ref={ref}
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={rows}
          maxLength={LIMITS.content}
          placeholder={
            "Escreva aqui. Deixe uma linha em branco entre os parágrafos.\n\nUse os botões acima para títulos, negrito, citações e listas."
          }
          className="block w-full resize-y border-0 px-5 py-4 text-base leading-relaxed text-slate-800 outline-none"
        />
      )}
      <p className="border-t border-slate-100 px-4 py-2 text-right text-xs text-slate-400">
        {value.length.toLocaleString("pt-BR")} /{" "}
        {LIMITS.content.toLocaleString("pt-BR")} caracteres
      </p>
    </div>
  );
}
