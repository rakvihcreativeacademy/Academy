import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// /login and /register are NOT blocked here on purpose: they carry a noindex tag, which crawlers can only see if allowed in.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/auth/'] }],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
