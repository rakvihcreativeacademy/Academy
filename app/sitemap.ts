import type { MetadataRoute } from 'next';
import { courses } from '@/lib/courses';
import { siteUrl } from '@/lib/site';

// Only clean, indexable URLs. Login, register, admin, API and URLs with ?query are left out.
// Update UPDATED when page content changes meaningfully.
const UPDATED = new Date('2026-12-02');
const pages = ['', '/about', '/courses', '/upcoming', '/podcast-studio', '/careers', '/contact', '/admissions', '/projects', '/privacy', '/terms'];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...pages.map(p => ({ url: `${siteUrl}${p}`, lastModified: UPDATED })),
    ...courses.map(c => ({ url: `${siteUrl}/courses/${c.slug}`, lastModified: UPDATED })),
  ];
}
