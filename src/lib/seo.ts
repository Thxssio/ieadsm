import type { Metadata } from "next";

export const SITE_URL = "https://adsantamariars.com.br";
export const SITE_NAME = "Assembleia de Deus em Santa Maria - RS";
export const SITE_SHORT_NAME = "AD Santa Maria";
export const SITE_LEGAL_NAME =
  "Igreja Evangélica Assembleia de Deus de Santa Maria";
export const SITE_DESCRIPTION =
  "Igreja Evangélica Assembleia de Deus de Santa Maria - RS (IEADSM). Veja horários de cultos, congregações, ministérios, eventos e como nos visitar.";

// Gerada em src/app/opengraph-image.tsx a partir de src/assets/logo-compartilhamento.png.
const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: SITE_NAME,
};

type PageMetadataInput = {
  /** Sem título, usa o título padrão do site (página inicial). */
  title?: string;
  description: string;
  path: string;
};

/** Metadados de uma página pública, com canonical e compartilhamento próprios. */
export function pageMetadata({
  title,
  description,
  path,
}: PageMetadataInput): Metadata {
  const socialTitle = title ? `${title} | ${SITE_SHORT_NAME}` : SITE_NAME;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: SITE_NAME,
      title: socialTitle,
      description,
      url: path,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [OG_IMAGE],
    },
  };
}

/** Metadados de páginas que não devem aparecer em buscadores. */
export function privateMetadata(title: string): Metadata {
  return { title, robots: { index: false, follow: false } };
}
