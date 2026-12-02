import type { NextConfig } from 'next';
const config: NextConfig = {
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [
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
