import posthog from 'posthog-js'

posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
  api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  defaults: '2025-11-30',
  // Enable exception capture for error tracking
  capture_exceptions: true,
  // Disable debug mode to prevent internal fetch errors from cluttering console
  debug: false,
  // Suppress errors caused by ad-blockers to keep console clean
  on_xhr_error: () => { },
});
