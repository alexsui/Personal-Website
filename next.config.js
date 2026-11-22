/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // The root layout is app/[lang], so unmatched URLs need their own complete 404 document
    // (app/global-not-found.tsx). This is the case the Next.js docs describe for this flag.
    globalNotFound: true,
  },
  // Translation overlays are read from disk at request time (ISR), so ship them with every route.
  outputFileTracingIncludes: {
    '/**': ['./content/i18n/**/*'],
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.samueltoh.dev' }],
        destination: 'https://samueltoh.dev/:path*',
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

module.exports = nextConfig;
