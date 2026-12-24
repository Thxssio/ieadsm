import { SITE_URL } from "@/lib/seo";

/** Caminho da página para os buscadores, a partir do início. */
export default function BreadcrumbSchema({
  items,
}: {
  items: [name: string, path: string][];
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [["Início", ""], ...items].map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: new URL(path || "/", SITE_URL).href,
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
