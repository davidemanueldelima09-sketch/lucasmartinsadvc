import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "@/lib/observability";

/**
 * Observabilidade no servidor. Totalmente desligado sem SENTRY_DSN.
 */
export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  if (process.env.NEXT_RUNTIME === "nodejs" || process.env.NEXT_RUNTIME === "edge") {
    Sentry.init({ dsn, ...sentryBaseOptions });
  }
}

export const onRequestError: typeof Sentry.captureRequestError = (...args) => {
  if (!process.env.SENTRY_DSN) {
    const [err, req] = args;
    console.error(JSON.stringify({ level: "error", msg: "request_error", path: req.path, method: req.method, error: err instanceof Error ? err.message : String(err) }));
    return;
  }
  return Sentry.captureRequestError(...args);
};
