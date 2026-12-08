import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// /admin, /login, /carteirinha e /patrimonio usam noindex. Não bloqueie essas
// rotas aqui: o buscador precisa acessá-las para ler o noindex.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
