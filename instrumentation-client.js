import posthog from 'posthog-js'

posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
  api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  defaults: '2025-11-30',
  // Enable exception capture for error tracking
  capture_exceptions: true,
  // Enable debug mode in development
  debug: process.env.NODE_ENV === 'development',
});
