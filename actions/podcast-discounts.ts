'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/cms/server';
import { PODCAST_PACKAGES } from '@/lib/podcast-studio';

const PACKAGE_IDS = [
  'studio-essential',
  'creator-basic',
  'podcast-professional',
  'creator-growth',
  'elite-production',
] as const;

const singleSchema = z.object({
  package_id: z.enum(PACKAGE_IDS),
  discount_percent: z.coerce.number().int().min(0).max(90),
  promo_label: z.string().trim().max(40).optional().default(''),
  is_active: z.boolean(),
});

const bulkSchema = z.object({
  discount_percent: z.coerce.number().int().min(0).max(90),
  promo_label: z.string().trim().max(40).optional().default(''),
  is_active: z.boolean(),
});

type ActionResult = { ok: true } | { ok: false; error: string };

export async function savePodcastDiscount(input: unknown): Promise<ActionResult> {
  const parsed = singleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid discount values.' };
  }

  try {
    const { db } = await requireAdmin('podcast-offers');
    const d = parsed.data;
    const active = d.is_active && d.discount_percent > 0;
    const { error } = await db.from('podcast_discounts').upsert(
      {
        package_id: d.package_id,
        discount_percent: d.discount_percent,
        promo_label: d.promo_label || null,
        is_active: active,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'package_id' },
    );

    if (error) {
      if (error.code === '42P01') {
        return { ok: false, error: 'Run supabase/018_podcast_discounts.sql in Supabase SQL Editor first.' };
      }
      return { ok: false, error: 'Could not save discount right now.' };
    }

    revalidatePath('/');
    revalidatePath('/podcast-studio');
    revalidatePath('/admin/podcast-offers');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not save discount.' };
  }
}

export async function saveAllPodcastDiscounts(input: unknown): Promise<ActionResult> {
  const parsed = bulkSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid bulk discount values.' };
  }

  try {
    const { db } = await requireAdmin('podcast-offers');
    const d = parsed.data;
    const active = d.is_active && d.discount_percent > 0;
    const now = new Date().toISOString();
    const rows = PODCAST_PACKAGES.map(pkg => ({
      package_id: pkg.id,
      discount_percent: d.discount_percent,
      promo_label: d.promo_label || null,
      is_active: active,
      updated_at: now,
    }));

    const { error } = await db.from('podcast_discounts').upsert(rows, { onConflict: 'package_id' });
    if (error) {
      if (error.code === '42P01') {
        return { ok: false, error: 'Run supabase/018_podcast_discounts.sql in Supabase SQL Editor first.' };
      }
      return { ok: false, error: 'Could not update all package offers right now.' };
    }

    revalidatePath('/');
    revalidatePath('/podcast-studio');
    revalidatePath('/admin/podcast-offers');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not update offers.' };
  }
}
