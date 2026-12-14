import type { Metadata } from "next";
import { portalFontVariables } from "@/components/instructor/fonts";
import "./portal.css";

export const metadata: Metadata = {
  title: "Organisations",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function OrganisationsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`nd-portal ${portalFontVariables} min-h-full bg-paper font-body text-fg1 antialiased`}>
      {children}
    </div>
  );
}
