/**
 * The redesign typefaces (DESIGN.md), for the instructor onboarding pages and
 * the school portal.
 *
 * Each family is declared once, here: Turbopack's production build fails when
 * the same Google font is declared twice. They are exposed as CSS variables on
 * a wrapper only (`.nd-theme` in Shell.tsx, `.nd-portal` in the organisations
 * layout), so nothing outside those wrappers picks them up. The root layout
 * still loads DM Sans and Fraunces for ops.
 */
import { Bricolage_Grotesque, Caveat, Instrument_Sans } from "next/font/google";

const bricolage = Bricolage_Grotesque({
  variable: "--nd-font-bricolage",
  subsets: ["latin"],
  weight: ["700", "800"],
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--nd-font-instrument",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// For the one hand-written aside a page may carry. Not preloaded: the browser
// only fetches it if a page actually sets something in it.
const caveat = Caveat({
  variable: "--nd-font-caveat",
  subsets: ["latin"],
  weight: ["700"],
  display: "swap",
  preload: false,
});

export const themeFontVariables = `${bricolage.variable} ${instrumentSans.variable} ${caveat.variable}`;

/** The school portal's two families, with no Caveat. */
export const portalFontVariables = `${bricolage.variable} ${instrumentSans.variable}`;
