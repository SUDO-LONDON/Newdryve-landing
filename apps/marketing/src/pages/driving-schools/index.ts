/**
 * /driving-schools has no page of its own: the schools are on the list of who
 * is free, beside the solo instructors. Temporary (307), in case a page of
 * schools is worth having once more than one is live.
 */
import type { APIRoute } from 'astro';
import { PAGE_PATH } from '../../lib/norwich-availability';

export const prerender = false;

export const GET: APIRoute = ({ redirect }) => redirect(PAGE_PATH, 307);
