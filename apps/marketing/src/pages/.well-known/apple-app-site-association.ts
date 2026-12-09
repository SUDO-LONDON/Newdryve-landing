/**
 * GET /.well-known/apple-app-site-association: lets the live iPhone app open
 * newdryve.com/i/* and /claim/* itself (src/lib/app-links.ts). Apple fetches
 * it through its CDN, which refuses redirects, so it is served here with a
 * 200 and application/json. A route, not a file in public/: the Node
 * adapter's static server skips dot-directories and would guess no type.
 */
import type { APIRoute } from 'astro';
import { appleAppSiteAssociation, wellKnownResponse } from '../../lib/app-links';

export const prerender = false;

export const GET: APIRoute = () => wellKnownResponse(appleAppSiteAssociation());
