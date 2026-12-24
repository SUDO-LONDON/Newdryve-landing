import type { Metadata } from "next";
import { portalFontVariables } from "@/components/instructor/fonts";
import "../organisations/portal.css";

// Applies to the whole /ops subtree: never index, never follow, never cache.
// Belt-and-braces with robots.txt (which disallows /ops) and the auth gate.
export const metadata: Metadata = {
  title: "Ops",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

// The founder portal has the school portal's look: its tokens, fonts and
// primitives (components/organisations/ui), light only.
export default function OpsRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`nd-portal ${portalFontVariables} min-h-full bg-paper font-body text-fg1 antialiased`}>{children}</div>;
}
