import HistoryTimelineSection from "@/components/sections/institutional/HistoryTimelineSection";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Nossa História",
  description:
    "Do primeiro culto, em 1927, aos dias de hoje: conheça a história da Assembleia de Deus em Santa Maria - RS.",
  path: "/institucional/historia",
});

export default function HistoryPage() {
  return (
    <>
      <BreadcrumbSchema
        items={[
          ["Institucional", "/institucional"],
          ["Nossa História", "/institucional/historia"],
        ]}
      />
      <HistoryTimelineSection />
    </>
  );
}
