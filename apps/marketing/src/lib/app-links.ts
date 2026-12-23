/**
 * Links the Newdryve app hands out, served on newdryve.com since
 * app.newdryve.com was retired (December 2026):
 *
 *   /i/<code>        an instructor's invite (the app's src/native/v2/inviteLinks.mjs)
 *   /i/school/<id>   a school's page, from its own website (src/native/v2/schoolLinks.mjs)
 *   /claim/<token>   a school's held lesson (src/native/v2/claimLinks.mjs)
 *   /track/<token>   a private student's lesson tracker (public/track.js)
 *
 * The API builds all three from its PUBLIC_APP_URL. The installed live app
 * opens /i/* and /claim/* itself (iOS universal links, Android app links,
 * verified against the two /.well-known files below); these pages are what a
 * browser shows when it does not. /track/* is web only.
 *
 * Tokens and codes are bearer secrets: the pages never log or send them
 * anywhere, they only put them in the "open the app" link.
 */

/** Apple Developer team that signs the live app (public: it is in every AASA file). */
export const APPLE_TEAM_ID = 'G2JDSCUTCR';
export const BUNDLE_ID = 'com.newdryve.app';
export const ANDROID_PACKAGE = 'com.newdryve.app';
/**
 * SHA-256 of the live app's Play app-signing certificate (the app repo's
 * ANDROID_CERT_SHA256 repository variable). Public: Google publishes it in
 * every assetlinks.json.
 */
export const ANDROID_CERT_SHA256 = [
  '82:6A:BF:A2:EC:51:1F:E7:32:4A:F7:FF:B5:0C:93:C5:14:0F:FD:32:C9:A6:12:3D:32:B6:15:F4:8D:86:CA:02',
] as const;
/** The only paths the app claims. Everything else, /track/* included, stays on the web. */
export const APP_LINK_PATHS = ['/i/*', '/claim/*'] as const;

export const APP_STORE_URL = 'https://apps.apple.com/gb/app/newdryve/id6795593802';
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.newdryve.app';
/** Google Play hands this to the app on its first launch (inviteLinks.mjs INVITE_REFERRER_PARAM). */
export const INVITE_REFERRER_PARAM = 'newdryve_invite';
export const PRODUCTION_API = 'https://api.newdryve.com';

/** Hosts that serve links for the live app. Any other host (staging) is the staging build's. */
const LIVE_HOSTS = new Set(['newdryve.com', 'www.newdryve.com']);

export function appleAppSiteAssociation() {
  return {
    applinks: {
      details: [
        {
          appIDs: [`${APPLE_TEAM_ID}.${BUNDLE_ID}`],
          components: APP_LINK_PATHS.map((path) => ({ '/': path })),
        },
      ],
    },
  };
}

export function assetLinks() {
  return [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: ANDROID_PACKAGE,
        sha256_cert_fingerprints: [...ANDROID_CERT_SHA256],
      },
    },
  ];
}

/** The /.well-known JSON response: served as is, never redirected. */
export function wellKnownResponse(body: unknown): Response {
  return new Response(`${JSON.stringify(body, null, 2)}\n`, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

/**
 * Which app an "open the app" link opens. The live app registers newdryve://
 * and is the only one entitled to newdryve.com's links. The staging build
 * (APP_VARIANT=staging) registers newdryve-staging:// and has no universal
 * links, so on any other host the scheme is the only way into it.
 */
export function appVariantFor(hostname: string | null | undefined) {
  const host = String(hostname || '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  return LIVE_HOSTS.has(host)
    ? { scheme: 'newdryve', live: true, appName: 'Newdryve' }
    : { scheme: 'newdryve-staging', live: false, appName: 'Newdryve Staging' };
}

/** The host the visitor typed. The landing router passes it on as x-forwarded-host. */
export function requestHostname(request: Request, fallback: string): string {
  const forwarded = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('host')?.trim() || fallback;
}

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** The canonical invite code, as the API reads it: Crockford base32, separators dropped. Null when it cannot be one. */
export function normalizeInviteCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase().replace(/[\s-]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (cleaned.length !== 10) return null;
  for (const ch of cleaned) if (!ALPHABET.includes(ch)) return null;
  return cleaned;
}

export function formatInviteCode(raw: unknown): string | null {
  const code = normalizeInviteCode(raw);
  return code ? `${code.slice(0, 5)}-${code.slice(5)}` : null;
}

/** Google Play's listing with the invite as its install referrer. */
export function playStoreUrlForInvite(code: string): string {
  return `${PLAY_STORE_URL}&referrer=${encodeURIComponent(`${INVITE_REFERRER_PARAM}=${code}`)}`;
}

const SCHOOL_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function normalizeSchoolId(raw: unknown): string | null {
  return typeof raw === 'string' && SCHOOL_ID.test(raw) ? raw.toLowerCase() : null;
}

/** The app reads this from Google Play's install referrer (the app's schoolLinks.mjs). */
export const SCHOOL_REFERRER_PARAM = 'newdryve_school';

/** The stores for a school's link, carrying which advert or button the visit came from. */
export function schoolStoreUrls(id: string, query: URLSearchParams) {
  const referrer = new URLSearchParams({ [SCHOOL_REFERRER_PARAM]: id });
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
    const value = query.get(key);
    if (value) referrer.set(key, value.slice(0, 100));
  }
  const campaign = (query.get('utm_campaign') || query.get('utm_source') || 'school-link').replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 40);
  return {
    ios: `${APP_STORE_URL}?ct=${campaign}&mt=8`,
    android: `${PLAY_STORE_URL}&referrer=${encodeURIComponent(referrer.toString())}`,
  };
}

/**
 * The store a phone without the app goes straight to. Null shows the page: on
 * a computer, and in the browsers inside Instagram and Facebook, which can
 * open this page on a phone that does have the app.
 */
export function storeFor(userAgent: string): 'ios' | 'android' | null {
  if (/Instagram|FBAN|FBAV|FB_IAB|FB4A|FBIOS|TikTok|musical_ly|BytedanceWebview/i.test(userAgent)) return null;
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  return /Android/i.test(userAgent) ? 'android' : null;
}

const CLAIM_TOKEN = /^[A-Za-z0-9_-]{32,64}$/;
export function normalizeClaimToken(raw: unknown): string | null {
  return typeof raw === 'string' && CLAIM_TOKEN.test(raw) ? raw : null;
}

/** The https origin of an API URL, or null when it is not one. */
export function apiOrigin(url: unknown): string | null {
  try {
    const parsed = new URL(String(url || ''));
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.origin : null;
  } catch {
    return null;
  }
}

/** The API the tracker reads: NEWDRYVE_API_ORIGIN (staging sets its own), else the live API. */
export function trackerApiOrigin(env: Record<string, string | undefined> = process.env): string {
  return apiOrigin(env.NEWDRYVE_API_ORIGIN) || PRODUCTION_API;
}

/**
 * Headers for the three link pages. The token in the address is a bearer
 * secret: no Referer leaves the page, it is never cached or indexed, and the
 * page may only talk to `connectSrc` ('none' for the download pages, the API
 * for the tracker).
 */
export function linkPageHeaders(connectSrc: string): Record<string, string> {
  return {
    'Content-Security-Policy': `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'${connectSrc === "'none'" ? '' : ' https: data:'}; connect-src ${connectSrc}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };
}
