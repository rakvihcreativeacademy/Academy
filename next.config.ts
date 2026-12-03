import type { NextConfig } from 'next';
const config: NextConfig = {
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async redirects() {
    // old admin address for Course Registrations
    return [{ source: '/admin/payments', destination: '/admin/course-registrations', permanent: true }];
  },
  async headers() {
    // Preview / staging deployments must never appear in Google next to the live site.
    const isPreview = Boolean(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') || process.env.SITE_ENV === 'staging';
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
          ...(isPreview ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
        ],
      },
      {
        source: '/:folder(images|brand|3d|video)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
        ],
      },
    ];
  },
  outputFileTracingIncludes: { '/admin/setup': ['./supabase/SETUP_ALL.sql'], '/admin/setup/sql': ['./supabase/SETUP_ALL.sql'] },
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
};
export default config;
