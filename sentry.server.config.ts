import * as Sentry from '@sentry/nextjs';
import { getSentryBaseOptions } from './src/lib/sentry';

Sentry.init({
  ...getSentryBaseOptions(),
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
});
