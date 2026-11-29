import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "@/lib/observability";

// Monitoramento de erros no navegador — só ativa com NEXT_PUBLIC_SENTRY_DSN.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  Sentry.init({ dsn, ...sentryBaseOptions });
}

export const onRouterTransitionStart = dsn ? Sentry.captureRouterTransitionStart : undefined;
