"use server";
import { requireAdmin } from '@/lib/cms/server';

export type SiteStats = {
  active_now: number; today: number; yesterday: number; week: number; prev_week: number; month: number;
  views_today: number; views_week: number;
  active_pages: { path: string; visitors: number }[];
  daily: { day: string; visitors: number; views: number }[];
  top_pages: { path: string; views: number; visitors: number }[];
};

export async function getSiteStats(): Promise<{ ok: true; stats: SiteStats } | { ok: false; error: string }> {
  try {
    const { db } = await requireAdmin('visitors', 'view');
    const { data, error } = await db.rpc('admin_site_stats');
    if (error || !data) return { ok: false, error: 'Run supabase/010_site_analytics.sql in the Supabase SQL editor to start counting visitors.' };
    return { ok: true, stats: data as SiteStats };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'Could not load visitor numbers.' }; }
}
