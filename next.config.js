const { withSentryConfig } = require('@sentry/nextjs');

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: [],
  },
  // Required for Sentry instrumentation hook
  experimental: {
    instrumentationHook: true,
  },
};

module.exports = withSentryConfig(nextConfig, {
  // Silences warnings when Sentry DSN is not set (e.g. local dev without Sentry)
  silent: !process.env.SENTRY_DSN && !process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Upload source maps for better stack traces in Sentry (requires SENTRY_AUTH_TOKEN)
  widenClientFileUpload: true,

  // Route browser requests through Next.js to avoid ad-blockers
  tunnelRoute: '/monitoring',

  // Hide source maps from client bundles
  hideSourceMaps: true,

  // Tree-shake Sentry logger to reduce bundle size
  disableLogger: true,
});
