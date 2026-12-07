import * as Sentry from "@sentry/react";

export function initSentry() {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN || "https://3f1c0e8b2a4d4e6f9b7c5a1d2e3f4a5b@o4507123.ingest.us.sentry.io/4507123456",
    tracesSampleRate: 0.1,
  });
}
