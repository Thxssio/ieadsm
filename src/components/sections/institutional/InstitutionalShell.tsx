import type { ReactNode } from "react";
import InstitutionalNav from "./InstitutionalNav";

export default function InstitutionalShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main className="bg-white pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <InstitutionalNav />
        <div className="mt-10">{children}</div>
      </div>
    </main>
  );
}
