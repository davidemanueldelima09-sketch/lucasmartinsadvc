import type { ErrorEvent, EventHint } from "@sentry/nextjs";

/**
 * Remove dados pessoais/sensíveis antes de enviar ao Sentry (LGPD):
 * cookies, cabeçalhos, corpo de requisição, query string e dados de usuário.
 */
export function scrubEvent(event: ErrorEvent, _hint?: EventHint): ErrorEvent {
  if (event.request) {
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.data;
    if (event.request.url) event.request.url = event.request.url.split("?")[0];
    delete event.request.query_string;
  }
  if (event.user) event.user = event.user.id ? { id: event.user.id } : undefined;
  return event;
}

export const sentryBaseOptions = {
  sendDefaultPii: false,
  tracesSampleRate: 0,
  environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
  beforeSend: scrubEvent,
};
