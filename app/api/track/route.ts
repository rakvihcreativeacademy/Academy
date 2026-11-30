import { z } from 'zod';
import { configured } from '@/lib/supabase/config';
import { createServiceClient } from '@/lib/supabase/service';

const body = z.object({
  v: z.string().regex(/^[a-z0-9-]{8,64}$/),
  p: z.string().max(200).regex(/^\/(?!admin)/),
  view: z.boolean(),
});
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp/i;

/** Anonymous visit ping from the public website (see components/p/VisitTracker.tsx). */
export async function POST(req: Request) {
  if (!configured || BOT.test(req.headers.get('user-agent') ?? '')) return new Response(null, { status: 204 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 204 });
  try {
    await createServiceClient().rpc('record_visit', { p_visitor: parsed.data.v, p_path: parsed.data.p.split('?')[0], p_view: parsed.data.view });
  } catch { /* analytics must never break the site */ }
  return new Response(null, { status: 204 });
}
