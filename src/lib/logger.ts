import { redactForTelemetry, serializeErrorForTelemetry } from './redaction';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogOptions {
  context?: Record<string, unknown>;
  error?: unknown;
}

const isBrowser = typeof window !== 'undefined';
const isDevelopment = process.env.NODE_ENV !== 'production';
const REMOTE_LOG_ENDPOINT = process.env.NEXT_PUBLIC_LOGGER_ENDPOINT;
const REMOTE_LOG_STACKS_ENABLED = process.env.NEXT_PUBLIC_REMOTE_LOG_STACKS === 'true';
export const MAX_REMOTE_LOG_PAYLOAD_BYTES = 8_192;

const getRelease = () =>
  process.env.NEXT_PUBLIC_APP_VERSION ||
  process.env.SENTRY_RELEASE ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  undefined;

const getEnvironment = () =>
  process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ||
  process.env.SENTRY_ENVIRONMENT ||
  process.env.VERCEL_ENV ||
  process.env.NODE_ENV ||
  'development';

const safeJsonStringify = (value: unknown) => {
  try {
    return JSON.stringify(value);
  } catch {
    return JSON.stringify({ message: 'Unable to serialize log payload.', truncated: true });
  }
};

const truncateToPayloadLimit = (payload: Record<string, unknown>, maxBytes: number) => {
  let serialized = safeJsonStringify(payload);
  if (serialized.length <= maxBytes) {
    return serialized;
  }

  const compactPayload = {
    level: payload.level,
    message: payload.message,
    timestamp: payload.timestamp,
    environment: payload.environment,
    release: payload.release,
    app: payload.app,
    truncated: true,
    omittedFields: ['context', 'error', 'userAgent'],
  };

  serialized = safeJsonStringify(compactPayload);
  if (serialized.length <= maxBytes) {
    return serialized;
  }

  let message = String(payload.message ?? '');
  while (serialized.length > maxBytes && message.length > 0) {
    message = message.slice(0, Math.max(0, message.length - 100));
    serialized = safeJsonStringify({ ...compactPayload, message: `${message}[TRUNCATED]` });
  }

  return serialized.length <= maxBytes
    ? serialized
    : safeJsonStringify({ level: payload.level, message: '[TRUNCATED]', truncated: true });
};

export const createRemoteLogBody = (
  level: LogLevel,
  message: string,
  options?: LogOptions,
  maxBytes = MAX_REMOTE_LOG_PAYLOAD_BYTES
) => {
  const payload = {
    level,
    message,
    context: options?.context ? redactForTelemetry(options.context) : undefined,
    error: options?.error
      ? serializeErrorForTelemetry(options.error, {
          includeStack: !isBrowser || REMOTE_LOG_STACKS_ENABLED,
        })
      : undefined,
    timestamp: new Date().toISOString(),
    environment: getEnvironment(),
    release: getRelease(),
    app: 'pairbudget',
    userAgent: isBrowser ? window.navigator.userAgent : undefined,
  };

  return truncateToPayloadLimit(payload, maxBytes);
};

const sendToRemote = (level: LogLevel, message: string, options?: LogOptions) => {
  if (!REMOTE_LOG_ENDPOINT) {
    return;
  }

  try {
    const body = createRemoteLogBody(level, message, options);

    if (isBrowser && typeof window.navigator?.sendBeacon === 'function') {
      window.navigator.sendBeacon(REMOTE_LOG_ENDPOINT, body);
    } else {
      void fetch(REMOTE_LOG_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      });
    }
  } catch (remoteError) {
    if (isDevelopment) {
      console.error('[logger] Failed to forward log payload', remoteError);
    }
  }
};

const baseLog = (level: LogLevel, message: string, options?: LogOptions) => {
  const { context, error } = options || {};
  const safeContext = context ? redactForTelemetry(context) : undefined;
  const safeError = error ? serializeErrorForTelemetry(error, { includeStack: isDevelopment }) : undefined;

  switch (level) {
    case 'debug':
      if (isDevelopment) {
        console.debug(message, safeContext ?? '');
      }
      break;
    case 'info':
      console.info(message, safeContext ?? '');
      break;
    case 'warn':
      console.warn(message, safeContext ?? '');
      break;
    case 'error':
      console.error(message, safeContext ?? '', safeError ?? '');
      break;
    default:
      console.log(message, safeContext ?? '');
  }

  if (level === 'warn' || level === 'error') {
    sendToRemote(level, message, options);
  }
};

export const logger = {
  debug: (message: string, options?: LogOptions) => baseLog('debug', message, options),
  info: (message: string, options?: LogOptions) => baseLog('info', message, options),
  warn: (message: string, options?: LogOptions) => baseLog('warn', message, options),
  error: (message: string, options?: LogOptions) => baseLog('error', message, options),
};

export type Logger = typeof logger;
