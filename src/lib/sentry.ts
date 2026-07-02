import type { ErrorEvent } from '@sentry/nextjs';
import { REDACTED_VALUE, redactForTelemetry } from './redaction';

export const getSentryEnvironment = () =>
  process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ||
  process.env.SENTRY_ENVIRONMENT ||
  process.env.VERCEL_ENV ||
  process.env.NODE_ENV ||
  'development';

export const getSentryRelease = () =>
  process.env.NEXT_PUBLIC_APP_VERSION ||
  process.env.SENTRY_RELEASE ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  undefined;

export const sentryBeforeSend = (event: ErrorEvent): ErrorEvent => {
  const redacted = redactForTelemetry(event) as ErrorEvent;

  if (redacted.user) {
    redacted.user = { id: REDACTED_VALUE };
  }

  redacted.tags = {
    ...redacted.tags,
    app: 'pairbudget',
    privacy: 'redacted',
  };

  return redacted;
};

export const getSentryBaseOptions = () => ({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  environment: getSentryEnvironment(),
  release: getSentryRelease(),
  sendDefaultPii: false,
  beforeSend: sentryBeforeSend,
  initialScope: {
    tags: {
      app: 'pairbudget',
    },
  },
});
