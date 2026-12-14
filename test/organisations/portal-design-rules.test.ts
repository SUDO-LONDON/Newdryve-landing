import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The school portal keeps to Newdryve's DESIGN.md (the app's look, by value):
 * colours only from the portal's tokens (app/organisations/portal.css), the
 * app's two fonts, sentence case, flat cards with hairlines, and hot pink only
 * for the wordmark's y and an unread dot. Comments are left out of the check.
 */

const ROOT = join(__dirname, "..", "..");
const DIRS = ["components/organisations", "app/organisations"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "design-preview" ? [] : files(path);
    return /\.(tsx|ts)$/.test(name) ? [path] : [];
  });
}

const stripComments = (source: string) =>
  source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

const SOURCES = DIRS.flatMap((dir) => files(join(ROOT, dir))).map((path) => ({
  file: relative(ROOT, path),
  code: stripComments(readFileSync(path, "utf8")),
}));

const RULES: Array<{ name: string; pattern: RegExp }> = [
  { name: "a colour literal (use a token)", pattern: /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/ },
  { name: "an old font", pattern: /font-display|font-serif|Fraunces|DM_Sans|DM Sans/ },
  { name: "an uppercase or tracked label", pattern: /\buppercase\b|tracking-(wide|wider|widest)\b|tracking-\[(?!-)/ },
  { name: "a shadow, gradient, blur or glass", pattern: /\bshadow(-[a-z0-9[]|\b)|bg-gradient|bg-linear|bg-radial|\bblur\b|blur-|backdrop-/ },
  {
    name: "an old portal colour",
    pattern: /racing-green|deep-rose|blush-|\b(bg|text|border)-canvas\b|ink-secondary|ink-muted|\b(text|bg)-ink\b|(border|divide)-border\b|\b(bg|text)-(white|black)\b/,
  },
  {
    name: "a Tailwind palette colour",
    pattern: /\b(bg|text|border|ring|divide|from|to|via|fill|stroke|outline|decoration)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
  },
  { name: "a radius outside 12/16/20/24 (rounded-inner, -field, -tile, -card, -full)", pattern: /\brounded-(sm|md|lg|xl|2xl|3xl)\b|\brounded(?=["'`\s])/ },
  { name: "an eyebrow label", pattern: /\beyebrow=/ },
  { name: "an emoji", pattern: /\p{Extended_Pictographic}/u },
  // The portal is light only (the owner's decision of 14 Dec 2026).
  { name: "a dark-mode variant (the portal is light only)", pattern: /\bdark:|nd-light/ },
];

describe("school portal design rules", () => {
  it("finds the portal's files", () => {
    expect(SOURCES.length).toBeGreaterThan(30);
  });

  for (const rule of RULES) {
    it(`has no ${rule.name}`, () => {
      const hits = SOURCES.flatMap(({ file, code }) =>
        code.split("\n").flatMap((line, index) => (rule.pattern.test(line) ? [`${file}:${index + 1}: ${line.trim()}`] : []))
      );
      expect(hits).toEqual([]);
    });
  }

  it("keeps hot pink to the wordmark's y and the unread dot", () => {
    const hot = SOURCES.filter(({ code }) => /\b(bg|text|border)-hot\b/.test(code)).map(({ file }) => file).sort();
    expect(hot).toEqual(["components/organisations/NotificationBell.tsx", "components/organisations/ui/index.tsx"]);
    const bell = SOURCES.find(({ file }) => file.endsWith("NotificationBell.tsx"))!.code;
    expect(bell.match(/\b(bg|text|border)-hot\b/g)).toEqual(["bg-hot"]);
  });

  it("loads only the app's fonts for the portal", () => {
    const layout = readFileSync(join(ROOT, "app/organisations/layout.tsx"), "utf8");
    expect(layout).toMatch(/\bportalFontVariables\b/);
    expect(layout).not.toMatch(/next\/font|DM_Sans|Fraunces|Caveat/);
    const fonts = readFileSync(join(ROOT, "components/instructor/fonts.ts"), "utf8");
    const portal = fonts.match(/export const portalFontVariables = `([^`]*)`/);
    expect(portal?.[1]).toBe("${bricolage.variable} ${instrumentSans.variable}");
    expect(fonts).toMatch(/const bricolage = Bricolage_Grotesque\(/);
    expect(fonts).toMatch(/const instrumentSans = Instrument_Sans\(/);
  });

  // Turbopack's production build fails ("next/font/google queries have exactly
  // one entry") when one Google font is declared in two places.
  it("declares each Google font once in the whole site", () => {
    const seen = new Map<string, string[]>();
    for (const dir of ["app", "components", "lib"]) {
      for (const path of files(join(ROOT, dir))) {
        const source = readFileSync(path, "utf8");
        const imported = source.match(/import\s*\{([^}]*)\}\s*from\s*"next\/font\/google"/);
        if (!imported) continue;
        for (const name of imported[1].split(",").map((part) => part.trim()).filter(Boolean)) {
          if (!new RegExp(`\\b${name}\\(`).test(source)) continue;
          seen.set(name, [...(seen.get(name) ?? []), relative(ROOT, path)]);
        }
      }
    }
    const twice = [...seen].filter(([, where]) => where.length > 1);
    expect(twice).toEqual([]);
  });

  it("takes every colour in the token sheet from the app's light scheme, with no dark mode", () => {
    const css = readFileSync(join(ROOT, "app/organisations/portal.css"), "utf8");
    expect(css).not.toMatch(/prefers-color-scheme/);
    expect(css).not.toMatch(/nd-light|color-scheme: dark/);
    expect(css).toMatch(/--nd-paper: #FBFAF6;/);
    expect(css).toMatch(/--nd-card: #FFFFFF;/);
    expect(css).not.toMatch(/box-shadow|gradient|backdrop-filter/);
  });
});
