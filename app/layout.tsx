import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./fonts.css";
import "./globals.css";

// The font files are ours (assets/fonts), never downloaded while building: see
// app/fonts.css, which holds the rest of each family.
const dmSans = localFont({
  src: "../assets/fonts/dm-sans-latin.woff2",
  variable: "--font-dm-sans",
  weight: "400 700",
  style: "normal",
  display: "swap",
  declarations: [
    { prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" },
  ],
  adjustFontFallback: false,
  fallback: ["DM Sans", "DM Sans Fallback"],
});

// Editorial display serif for headings.
const fraunces = localFont({
  src: "../assets/fonts/fraunces-latin.woff2",
  variable: "--font-fraunces",
  weight: "100 900",
  style: "normal",
  display: "swap",
  declarations: [
    { prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" },
  ],
  adjustFontFallback: false,
  fallback: ["Fraunces", "Fraunces Fallback"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://newdryve.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Newdryve · Early Access · Driving Lessons in Norwich",
    template: "%s · Newdryve",
  },
  description:
    "Find a verified driving instructor in Norwich and book in 60 seconds. Newdryve is the driving lesson app launching in Norwich — instant booking, real availability, and automatic cancellation protection for instructors.",
  applicationName: "Newdryve",
  generator: "Next.js",
  keywords: [
    "driving lessons Norwich",
    "driving instructor Norwich",
    "Norwich driving school",
    "ADI instructor Norwich",
    "early access driving app",
    "Newdryve",
  ],
  authors: [{ name: "Newdryve", url: SITE_URL }],
  creator: "Newdryve",
  publisher: "Newdryve",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
    languages: {
      "en-GB": "/",
      "x-default": "/",
    },
  },
  openGraph: {
    type: "website",
    siteName: "Newdryve",
    title: "Newdryve · Early Access in Norwich",
    description:
      "Find a verified driving instructor in Norwich and book in 60 seconds. Launching summer 2026 — apply for early access now.",
    url: "/",
    locale: "en_GB",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Newdryve · Early Access in Norwich",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@newdryve",
    creator: "@newdryve",
    title: "Newdryve · Early Access in Norwich",
    description:
      "Find a verified driving instructor in Norwich and book in 60 seconds. Launching summer 2026 — apply for early access now.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "education",
  classification: "Driving lessons booking platform",
  appleWebApp: {
    capable: true,
    title: "Newdryve",
    statusBarStyle: "default",
  },
  manifest: "/manifest.webmanifest",
  other: {
    "geo.region": "GB-NFK",
    "geo.placename": "Norwich",
    "geo.position": "52.6309;1.2974",
    ICBM: "52.6309, 1.2974",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F0EDF0" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A14" },
  ],
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB" className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-[family-name:var(--font-dm-sans)]">{children}</body>
    </html>
  );
}
