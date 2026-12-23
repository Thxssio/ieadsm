import { Fragment } from "react";
import VideoPlayer from "@/components/mensagem/VideoPlayer";
import { safeImage, toBlocks, toInline, type Inline } from "@/lib/blog/text";

function InlineText({ parts }: { parts: Inline[] }) {
  return parts.map((part, index) => {
    switch (part.type) {
      case "bold":
        return (
          <strong key={index} className="font-bold text-slate-900">
            <InlineText parts={part.children} />
          </strong>
        );
      case "italic":
        return (
          <em key={index}>
            <InlineText parts={part.children} />
          </em>
        );
      case "link": {
        const external = /^https?:/.test(part.href);
        return (
          <a
            key={index}
            href={part.href}
            className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4 transition-colors hover:text-blue-900 [overflow-wrap:anywhere]"
            {...(external
              ? { target: "_blank", rel: "noopener nofollow" }
              : {})}
          >
            <InlineText parts={part.children} />
          </a>
        );
      }
      default:
        return <Fragment key={index}>{part.text}</Fragment>;
    }
  });
}

/** Texto do blog já formatado. Serve na página, no painel e na prévia. */
export default function BlogContent({ text }: { text: string }) {
  return (
    <div className="flow-root space-y-6 text-[1.075rem] leading-[1.85] md:text-[1.15rem] text-slate-700">
      {toBlocks(text).map((block, index) => {
        switch (block.type) {
          case "heading":
            return block.level === 2 ? (
              <h2
                key={index}
                className="clear-both pt-4 font-display text-2xl font-bold leading-tight text-slate-900 md:text-[1.75rem]"
              >
                <InlineText parts={toInline(block.text)} />
              </h2>
            ) : (
              <h3
                key={index}
                className="pt-2 font-display text-xl font-bold text-slate-900"
              >
                <InlineText parts={toInline(block.text)} />
              </h3>
            );
          case "quote":
            return (
              <blockquote
                key={index}
                className="flow-root rounded-r-2xl border-l-4 border-ember bg-amber-50/60 py-4 pl-6 pr-5 font-serif text-[1.35rem] italic leading-snug text-slate-800"
              >
                {block.text.split("\n").map((line, lineIndex) => (
                  <p key={lineIndex}>
                    <InlineText parts={toInline(line)} />
                  </p>
                ))}
              </blockquote>
            );
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List
                key={index}
                className={`space-y-2 pl-6 ${
                  block.ordered
                    ? "list-decimal marker:font-bold marker:text-blue-700"
                    : "list-disc marker:text-blue-600"
                }`}
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex} className="pl-1">
                    <InlineText parts={toInline(item)} />
                  </li>
                ))}
              </List>
            );
          }
          case "image": {
            const src = safeImage(block.src);
            // Legenda começando com "<" ou ">" põe a foto ao lado do texto.
            const side = block.alt.match(/^[<>]/)?.[0];
            const alt = side ? block.alt.slice(1).trim() : block.alt;
            const layout =
              side === "<"
                ? "my-6 md:float-left md:mb-4 md:mr-7 md:mt-2 md:w-1/2"
                : side === ">"
                  ? "my-6 md:float-right md:mb-4 md:ml-7 md:mt-2 md:w-1/2"
                  : "clear-both my-8";
            return src ? (
              <figure key={index} className={layout}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={alt}
                  loading="lazy"
                  className="w-full rounded-2xl"
                />
                {alt ? (
                  <figcaption className="mt-2 text-center text-sm leading-snug text-slate-500">
                    {alt}
                  </figcaption>
                ) : null}
              </figure>
            ) : null;
          }
          case "video": {
            const src = safeImage(block.src);
            return src ? (
              <figure key={index} className="my-8">
                <VideoPlayer
                  src={src}
                  poster={safeImage(block.poster)}
                  title={block.alt || "Vídeo"}
                  ratio="16/9"
                  adaptive
                />
                {block.alt ? (
                  <figcaption className="mt-2 text-center text-sm text-slate-500">
                    {block.alt}
                  </figcaption>
                ) : null}
              </figure>
            ) : null;
          }
          case "youtube":
            return (
              <figure key={index} className="my-8">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${block.id}?rel=0`}
                  title={block.alt || "Vídeo do YouTube"}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="aspect-video w-full rounded-2xl bg-slate-900"
                />
                {block.alt ? (
                  <figcaption className="mt-2 text-center text-sm text-slate-500">
                    {block.alt}
                  </figcaption>
                ) : null}
              </figure>
            );
          case "divider":
            return (
              <hr
                key={index}
                className="clear-both mx-auto my-10 w-24 border-t-2 border-slate-200"
              />
            );
          default:
            return (
              <p key={index}>
                <InlineText parts={toInline(block.text)} />
              </p>
            );
        }
      })}
    </div>
  );
}
