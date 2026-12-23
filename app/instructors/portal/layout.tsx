import type { Metadata } from "next";
import { portalFontVariables } from "@/components/instructor/fonts";
import "../../organisations/portal.css";

export const metadata: Metadata = {
  title: "Instructor portal",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } },
};

export default function InstructorPortalLayout({ children }: { children: React.ReactNode }) {
  return <div className={`nd-portal ${portalFontVariables} min-h-dvh bg-paper font-body text-fg1 antialiased`}>{children}</div>;
}
