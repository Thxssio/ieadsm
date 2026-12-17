import type { Metadata } from "next";
import Link from "next/link";

// Página do QR Code do panfleto de Natal. O endereço /mensagem NÃO pode mudar: está impresso.
export const metadata: Metadata = {
  title: "Uma mensagem para você",
  description: "Jesus está em pé para te receber, te ouvir e te abençoar.",
  alternates: { canonical: "/mensagem" },
  openGraph: {
    type: "video.other",
    locale: "pt_BR",
    url: "/mensagem",
    title: "Uma mensagem para você",
    description: "Jesus está em pé para te receber, te ouvir e te abençoar.",
    images: ["/mensagem/capa.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Uma mensagem para você",
    description: "Jesus está em pé para te receber, te ouvir e te abençoar.",
    images: ["/mensagem/capa.jpg"],
  },
};

const botao = { display: "block", padding: "16px 12px", textAlign: "center", fontWeight: 600, textDecoration: "none" } as const;

export default function Mensagem() {
  return (
    <section style={{ background: "#001D47", color: "#fff", padding: "32px 20px 48px" }}>
      <div style={{ maxWidth: 440, margin: "0 auto" }}>
        <h1 style={{ fontSize: 28, lineHeight: 1.15, fontWeight: 700, margin: "0 0 8px", textAlign: "center", color: "#fff" }}>
          Uma mensagem para você
        </h1>
        <p style={{ margin: "0 0 20px", textAlign: "center", color: "#96BAF0" }}>Pr. Moisés Lamberty</p>
        <video
          src="/mensagem/video.mp4"
          poster="/mensagem/capa.jpg"
          controls
          playsInline
          preload="metadata"
          style={{ width: "100%", aspectRatio: "9 / 16", display: "block", background: "#001230" }}
        />
        <p style={{ margin: "24px 0", textAlign: "center", fontSize: 18, lineHeight: 1.5 }}>
          Jesus está em pé para te receber, te ouvir e te abençoar. Venha nos visitar.
        </p>
        <Link href="/cultos" style={{ ...botao, background: "#fff", color: "#001D47", marginBottom: 12 }}>
          Ver os horários dos cultos
        </Link>
        <a
          href="https://www.google.com/maps/search/?api=1&query=Rua+Ven%C3%A2ncio+Aires+1504+Centro+Santa+Maria+RS"
          style={{ ...botao, background: "#12356B", color: "#fff" }}
        >
          Como chegar ao templo sede
        </a>
        <p style={{ margin: "24px 0 0", textAlign: "center", color: "#96BAF0", fontSize: 15 }}>
          R. Venâncio Aires, 1504, Centro, Santa Maria/RS
        </p>
      </div>
    </section>
  );
}
