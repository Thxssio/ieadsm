import type { ReactNode } from "react";
import { privateMetadata } from "@/lib/seo";

export const metadata = privateMetadata("Login");

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
