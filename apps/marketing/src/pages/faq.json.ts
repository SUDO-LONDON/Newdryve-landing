/**
 * GET /faq.json: the questions on /faq as data, built from the same list.
 *
 * Newdryve's WhatsApp assistant (the app repo, backend/src/lib/assistant/faq.ts)
 * reads this to answer questions in these exact words, so an answer changed in
 * src/content/faq.ts changes on WhatsApp too, within the hour. Keep the shape:
 * the assistant ignores a file it cannot read.
 */
import type { APIRoute } from 'astro';
import { FAQ_AUDIENCES } from '../content/faq';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      version: 1,
      items: FAQ_AUDIENCES.flatMap((audience) =>
        audience.groups.flatMap((group) =>
          group.items.map(({ id, q, a }) => ({ id, audience: audience.id, topic: group.title, q, a })),
        ),
      ),
    }),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
