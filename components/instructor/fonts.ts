/**
 * The redesign typefaces (DESIGN.md), for the instructor onboarding pages and
 * the school portal.
 *
 * The files are ours (assets/fonts), never downloaded while building; the rest
 * of each family is in app/fonts.css. They are exposed as CSS variables on a
 * wrapper only (`.nd-theme` in Shell.tsx, `.nd-portal` in the organisations
 * layout), so nothing outside those wrappers picks them up. The root layout
 * still loads DM Sans and Fraunces for ops.
 */
import localFont from "next/font/local";

const bricolage = localFont({
  src: "../../assets/fonts/bricolage-grotesque-latin.woff2",
  variable: "--nd-font-bricolage",
  weight: "700 800",
  style: "normal",
  display: "swap",
  declarations: [
    { prop: "font-stretch", value: "100%" },
    { prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" },
  ],
  adjustFontFallback: false,
  fallback: ["Bricolage Grotesque", "Bricolage Grotesque Fallback"],
});

const instrumentSans = localFont({
  src: "../../assets/fonts/instrument-sans-latin.woff2",
  variable: "--nd-font-instrument",
  weight: "400 700",
  style: "normal",
  display: "swap",
  declarations: [
    { prop: "font-stretch", value: "100%" },
    { prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" },
  ],
  adjustFontFallback: false,
  fallback: ["Instrument Sans", "Instrument Sans Fallback"],
});

// For the one hand-written aside a page may carry. Not preloaded: the browser
// only fetches it if a page actually sets something in it.
const caveat = localFont({
  src: "../../assets/fonts/caveat-latin.woff2",
  variable: "--nd-font-caveat",
  weight: "700",
  style: "normal",
  display: "swap",
  preload: false,
  declarations: [
    { prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" },
  ],
  adjustFontFallback: false,
  fallback: ["Caveat", "Caveat Fallback"],
});

export const themeFontVariables = `${bricolage.variable} ${instrumentSans.variable} ${caveat.variable}`;

/** The school portal's two families, with no Caveat. */
export const portalFontVariables = `${bricolage.variable} ${instrumentSans.variable}`;
