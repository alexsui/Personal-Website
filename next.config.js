/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    const headers = [
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ];
    // Observe stricter rules in the browser before enforcing on Next's inline scripts.
    if (process.env.NODE_ENV === 'production') {
      headers.push({
        key: 'Content-Security-Policy-Report-Only',
        value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https://*.supabase.co data: blob:; connect-src 'self' https://*.supabase.co",
      });
    }
    return [{ source: '/:path*', headers }];
  },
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
