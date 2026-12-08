import type { ReactNode } from "react";
import { InitialContent } from "@/components/providers/InitialContent";
import InstitutionalShell from "@/components/sections/institutional/InstitutionalShell";
import { getSiteSettings } from "@/lib/firebase/publicContent";

export default async function InstitutionalLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <InitialContent settings={await getSiteSettings()}>
      <InstitutionalShell>{children}</InstitutionalShell>
    </InitialContent>
  );
}
