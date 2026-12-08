/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://192.168.0.112:3000",
    "https://adsantamariars.com.br",
    "https://www.adsantamariars.com.br",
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
    ],
  },
};

export default nextConfig;
