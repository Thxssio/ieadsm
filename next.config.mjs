// O Firebase App Hosting encaminha o domínio visitado em X-Forwarded-Host.
// Considere apenas a última entrada (em uma cadeia de proxies) e use Host
// como fallback quando não houver X-Forwarded-Host.
function forHost(host, rule) {
  return [
    {
      ...rule,
      has: [
        {
          type: "header",
          key: "x-forwarded-host",
          value: `(?:[^,]+,\\s*)*${host}(?::\\d+)?\\s*`,
        },
      ],
    },
    {
      ...rule,
      has: [{ type: "host", value: host }],
      missing: [{ type: "header", key: "x-forwarded-host" }],
    },
  ];
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://192.168.0.112:3000",
    "https://adsantamariars.com.br",
    "https://www.adsantamariars.com.br",
    "https://blog.adsantamariars.com.br",
  ],
  async redirects() {
    // As abas de /institucional viraram páginas.
    const tabs = {
      history: "/institucional/historia",
      board: "/institucional/diretoria",
      advisory: "/institucional/assessorias",
      ecclesiastical: "/institucional/corpo-eclesiastico",
      sectors: "/congregacoes",
    };
    return [
      // Preserva os links antigos e envia diretamente ao novo domínio (inclusive www).
      ...forHost("(?:www\\.)?adsantamariars\\.com\\.br", {
        source: "/blog/:path*",
        destination: "https://blog.adsantamariars.com.br/:path*",
        permanent: true,
      }),
      ...Object.entries(tabs).map(([tab, destination]) => ({
        source: "/institucional",
        has: [{ type: "query", key: "tab", value: tab }],
        destination,
        permanent: true,
      })),
      ...forHost("www\\.adsantamariars\\.com\\.br", {
        source: "/:path*",
        destination: "https://adsantamariars.com.br/:path*",
        permanent: true,
      }),
    ];
  },
  async rewrites() {
    const blogHost = "blog\\.adsantamariars\\.com\\.br";
    return {
      beforeFiles: [
        // Os endereços públicos são curtos; as páginas usam as rotas originais.
        { source: "/categoria/:slug([a-z0-9-]+)", destination: "/blog/categoria/:slug" },
        // Não reescreve a rota de imagem social ou os arquivos estáticos.
        { source: "/:slug((?!opengraph-image$)[a-z0-9-]+)", destination: "/blog/:slug" },
        // A raiz precisa vir depois do slug, para não reescrever /blog novamente.
        { source: "/", destination: "/blog" },
        { source: "/sitemap.xml", destination: "/blog/sitemap.xml" },
        { source: "/robots.txt", destination: "/blog/robots.txt" },
      ].flatMap((rule) => forHost(blogHost, rule)),
      afterFiles: [],
      fallback: [],
    };
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "firebasestorage.googleapis.com" },
      { protocol: "https", hostname: "storage.googleapis.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "lh4.googleusercontent.com" },
      { protocol: "https", hostname: "lh5.googleusercontent.com" },
      { protocol: "https", hostname: "lh6.googleusercontent.com" },
      { protocol: "https", hostname: "adsantamariars.com.br" },
      { protocol: "https", hostname: "www.adsantamariars.com.br" },
      { protocol: "https", hostname: "blog.adsantamariars.com.br" },
    ],
  },
};

export default nextConfig;
