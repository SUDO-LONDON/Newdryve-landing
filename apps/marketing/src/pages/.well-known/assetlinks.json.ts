/**
 * GET /.well-known/assetlinks.json: Android's Digital Asset Links, so the
 * live Android app's autoVerify intent filter for newdryve.com/i/* and
 * /claim/* verifies (src/lib/app-links.ts). 200, application/json, no redirect.
 */
import type { APIRoute } from 'astro';
import { assetLinks, wellKnownResponse } from '../../lib/app-links';

export const prerender = false;

export const GET: APIRoute = () => wellKnownResponse(assetLinks());
