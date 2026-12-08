import LightField from "@/components/home/LightField";
import SmoothScroll from "@/components/home/SmoothScroll";
import HeroSection from "@/components/sections/HeroSection";
import VerseSection from "@/components/sections/VerseSection";
import StorySection from "@/components/sections/StorySection";
import ServiceTimesSection from "@/components/sections/ServiceTimesSection";
import DepartmentsSection from "@/components/sections/DepartmentsSection";
import NewsSection from "@/components/sections/NewsSection";
import EventsSection from "@/components/sections/EventsSection";
import MapSection from "@/components/sections/MapSection";
import { InitialContent } from "@/components/providers/InitialContent";
import { getDepartments } from "@/lib/firebase/publicContent";
import { seedSiteSettings } from "@/data/siteContent";
import {
  pageMetadata,
  SITE_DESCRIPTION,
  SITE_LEGAL_NAME,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";

export const metadata = pageMetadata({
  description: SITE_DESCRIPTION,
  path: "/",
});

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: ["AD Santa Maria", "ADSM", "IEADSM"],
      inLanguage: "pt-BR",
      publisher: { "@id": `${SITE_URL}/#church` },
    },
    {
      "@type": ["Church", "Organization"],
      "@id": `${SITE_URL}/#church`,
      name: SITE_NAME,
      legalName: SITE_LEGAL_NAME,
      alternateName: ["AD Santa Maria", "ADSM", "IEADSM"],
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      image: `${SITE_URL}/opengraph-image`,
      telephone: "+55-55-3221-5863",
      address: {
        "@type": "PostalAddress",
        streetAddress: "R. Venâncio Aires, 1504 - Centro",
        addressLocality: "Santa Maria",
        addressRegion: "RS",
        postalCode: "97010-001",
        addressCountry: "BR",
      },
      sameAs: [
        seedSiteSettings.socialInstagram,
        seedSiteSettings.socialFacebook,
        seedSiteSettings.socialYoutube,
      ],
    },
  ],
};

export default async function HomePage() {
  const departments = await getDepartments();
  return (
    <main className="text-white">
      <SmoothScroll />
      <LightField />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <HeroSection />
      <InitialContent departments={departments}>
        <StorySection />
        <VerseSection />
        <ServiceTimesSection />
        <DepartmentsSection />
      </InitialContent>
      <NewsSection />
      <EventsSection />
      <span
        id="contribuicao"
        className="block h-0 scroll-mt-16"
        aria-hidden="true"
      ></span>
      <MapSection />
    </main>
  );
}
