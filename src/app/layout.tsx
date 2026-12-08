import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Archivo, Cormorant_Garamond, Manrope } from "next/font/google";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { InitialContent } from "@/components/providers/InitialContent";
import { ENTRANCE_SCRIPT } from "@/components/home/entrance";
import Shell from "@/components/layout/Shell";
import {
  getCommonSettings,
  getServiceTimes,
} from "@/lib/firebase/publicContent";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_SHORT_NAME,
  SITE_URL,
} from "@/lib/seo";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  weight: ["400", "500", "600", "700"],
});

// Letreiros: a largura expandida conversa com o nome na logo.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | IEADSM`,
    template: `%s | ${SITE_SHORT_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_SHORT_NAME,
};

export const viewport: Viewport = {
  themeColor: "#001d47",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [settings, times] = await Promise.all([
    getCommonSettings(),
    getServiceTimes(),
  ]);
  return (
    <html lang="pt-BR" className="h-full" suppressHydrationWarning>
      <body
        className={`${manrope.variable} ${cormorant.variable} ${archivo.variable} min-h-screen bg-slate-50 font-sans text-slate-800 antialiased`}
      >
        <script dangerouslySetInnerHTML={{ __html: ENTRANCE_SCRIPT }} />
        <AuthProvider>
          <InitialContent settings={settings} times={times}>
            <Shell>{children}</Shell>
          </InitialContent>
        </AuthProvider>
      </body>
    </html>
  );
}
