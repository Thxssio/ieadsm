import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 600;

const PUBLIC_PATHS = [
  "",
  "/institucional",
  "/institucional/historia",
  "/institucional/diretoria",
  "/institucional/assessorias",
  "/congregacoes",
  "/cultos",
  "/ministerios",
  "/eventos",
  "/contato",
  "/contribua",
  "/links",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` }));
}
