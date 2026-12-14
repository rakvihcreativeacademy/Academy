import 'server-only';
import { configured } from '@/lib/supabase/config';
import { createPublicClient } from '@/lib/supabase/public';
import { DEFAULT_OFFERINGS, toCourseOffering, type CourseOffering, type PayableCourseSlug } from '@/lib/payments';

/** Fetch a payable course's live fee & status from Supabase (safe fallback before the migrations run). */
export async function getCourseOffering(slug: PayableCourseSlug): Promise<CourseOffering> {
  if (!configured) return DEFAULT_OFFERINGS[slug];
  try {
    const db = createPublicClient();
    const { data, error } = await db
      .from('course_offerings')
      .select('slug, title, price_inr, currency, batch_label, duration_label, is_live, enrollments_enabled, updated_at')
      .eq('slug', slug)
      .maybeSingle();
    if (error) return DEFAULT_OFFERINGS[slug];
    return toCourseOffering(slug, data);
  } catch {
    return DEFAULT_OFFERINGS[slug];
  }
}

/** Professional Video Editing (45 days). */
export const getVideoEditingOffering = () => getCourseOffering('video-editing');
