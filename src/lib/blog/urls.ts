/** Endereços públicos do blog. As rotas internas continuam em /blog. */
export const BLOG_URL = "https://blog.adsantamariars.com.br";

export function blogUrl(path = "") {
  return `${BLOG_URL}${path || "/"}`;
}

/** Em desenvolvimento, não envia os leitores para o ambiente de produção. */
export function blogHref(path = "") {
  return process.env.NODE_ENV === "development" ? `/blog${path}` : blogUrl(path);
}
