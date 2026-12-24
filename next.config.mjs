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
      {
        source: "/blog/:path*",
        has: [{ type: "host", value: "(?:www\\.)?adsantamariars\\.com\\.br" }],
        destination: "https://blog.adsantamariars.com.br/:path*",
        permanent: true,
      },
      ...Object.entries(tabs).map(([tab, destination]) => ({
        source: "/institucional",
        has: [{ type: "query", key: "tab", value: tab }],
        destination,
        permanent: true,
      })),
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.adsantamariars.com.br",
          },
        ],
        destination: "https://adsantamariars.com.br/:path*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    const blogHost = [{ type: "host", value: "blog\\.adsantamariars\\.com\\.br" }];
    return {
      beforeFiles: [
        // Os endereços públicos são curtos; as páginas usam as rotas originais.
        { source: "/categoria/:slug([a-z0-9-]+)", has: blogHost, destination: "/blog/categoria/:slug" },
        // Não reescreve a rota de imagem social ou os arquivos estáticos.
        { source: "/:slug((?!opengraph-image$)[a-z0-9-]+)", has: blogHost, destination: "/blog/:slug" },
        // A raiz precisa vir depois do slug, para não reescrever /blog novamente.
        { source: "/", has: blogHost, destination: "/blog" },
        { source: "/sitemap.xml", has: blogHost, destination: "/blog/sitemap.xml" },
        { source: "/robots.txt", has: blogHost, destination: "/blog/robots.txt" },
      ],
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
