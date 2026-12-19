/**
 * `import.meta.env` as Astro/Vite provides it, for the marketing modules the
 * root tests import (apps/marketing is outside this tsconfig, so its own
 * env.d.ts does not apply here). Vitest fills these in at run time.
 */
interface ImportMetaEnv {
  readonly PROD: boolean;
  readonly PUBLIC_SITE_URL?: string;
  readonly [key: string]: unknown;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
