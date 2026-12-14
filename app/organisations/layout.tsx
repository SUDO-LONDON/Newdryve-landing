import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./portal.css";

// The app's two families (DESIGN.md): Bricolage Grotesque for headings and
// big figures, Instrument Sans for everything else.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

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
    <div className={`nd-portal ${bricolage.variable} ${instrument.variable} min-h-full bg-paper font-body text-fg1 antialiased`}>
      {children}
    </div>
  );
}
