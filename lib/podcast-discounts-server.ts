import 'server-only';
import { unstable_noStore as noStore } from 'next/cache';
import { PODCAST_PACKAGES } from '@/lib/podcast-studio';
import { configured } from '@/lib/supabase/config';
import { createPublicClient } from '@/lib/supabase/public';
import type { PodcastDiscountMap, PodcastDiscountRow } from '@/lib/podcast-discounts';

/** Loads active Podcast Studio package discounts from Supabase (returns empty map if not yet migrated). */
export async function getPodcastDiscounts(): Promise<{
  discounts: PodcastDiscountMap;
  setupNeeded: boolean;
}> {
  noStore();
  if (!configured) return { discounts: {}, setupNeeded: false };
  try {
    const db = createPublicClient();
    const { data, error } = await db
      .from('podcast_discounts')
      .select('package_id, discount_percent, promo_label, is_active, updated_at');

    if (error) {
      return { discounts: {}, setupNeeded: error.code === '42P01' };
    }

    const validIds = new Set<string>(PODCAST_PACKAGES.map(p => p.id));
    const map: PodcastDiscountMap = {};
    for (const row of (data ?? []) as PodcastDiscountRow[]) {
      if (validIds.has(row.package_id)) {
        map[row.package_id] = row;
      }
    }
    return { discounts: map, setupNeeded: false };
  } catch {
    return { discounts: {}, setupNeeded: false };
  }
}
