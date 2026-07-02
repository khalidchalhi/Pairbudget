export const REDACTED_VALUE = '[REDACTED]';

const DEFAULT_MAX_DEPTH = 8;
const DEFAULT_MAX_ARRAY_LENGTH = 50;
const DEFAULT_MAX_STRING_LENGTH = 2_000;
const SENSITIVE_KEY_FRAGMENTS = [
  'password',
  'token',
  'secret',
  'cookie',
  'csrf',
  'authorization',
  'email',
  'phone',
  'invitecode',
  'profile',
];

interface RedactionOptions {
  maxDepth?: number;
  maxArrayLength?: number;
  maxStringLength?: number;
}

const normalizeKey = (key: string) => key.replace(/[_\s-]/g, '').toLowerCase();

export const shouldRedactKey = (key: string) => {
  const normalized = normalizeKey(key);

  return (
    SENSITIVE_KEY_FRAGMENTS.some((fragment) => normalized.includes(fragment)) ||
    normalized === 'uid' ||
    normalized.endsWith('uid') ||
    normalized === 'userid'
  );
};

const truncateString = (value: string, maxLength: number) => {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, Math.max(0, maxLength - 15))}[TRUNCATED]`;
};

const scrubUrl = (value: string) => {
  try {
    const url = new URL(value);
    url.searchParams.forEach((_paramValue, key) => {
      if (shouldRedactKey(key)) {
        url.searchParams.set(key, REDACTED_VALUE);
      }
    });
    return url.toString();
  } catch {
    return value;
  }
};

const redactInternal = (
  value: unknown,
  options: Required<RedactionOptions>,
  seen: WeakSet<object>,
  depth: number,
  keyHint?: string
): unknown => {
  if (keyHint && shouldRedactKey(keyHint)) {
    return REDACTED_VALUE;
  }

  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    const scrubbed = keyHint && /url|href|link/i.test(keyHint) ? scrubUrl(value) : value;
    return truncateString(scrubbed, options.maxStringLength);
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (typeof value === 'symbol' || typeof value === 'function') {
    return `[${typeof value}]`;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof Error) {
    return serializeErrorForTelemetry(value);
  }

  if (depth >= options.maxDepth) {
    return '[MAX_DEPTH]';
  }

  if (Array.isArray(value)) {
    const items = value.slice(0, options.maxArrayLength).map((item) =>
      redactInternal(item, options, seen, depth + 1)
    );

    if (value.length > options.maxArrayLength) {
      items.push(`[${value.length - options.maxArrayLength} more items]`);
    }

    return items;
  }

  if (typeof value === 'object') {
    if (seen.has(value)) {
      return '[CIRCULAR]';
    }

    seen.add(value);

    return Object.entries(value as Record<string, unknown>).reduce<Record<string, unknown>>(
      (acc, [key, entryValue]) => {
        acc[key] = redactInternal(entryValue, options, seen, depth + 1, key);
        return acc;
      },
      {}
    );
  }

  return String(value);
};

export const redactForTelemetry = (value: unknown, options: RedactionOptions = {}) =>
  redactInternal(
    value,
    {
      maxDepth: options.maxDepth ?? DEFAULT_MAX_DEPTH,
      maxArrayLength: options.maxArrayLength ?? DEFAULT_MAX_ARRAY_LENGTH,
      maxStringLength: options.maxStringLength ?? DEFAULT_MAX_STRING_LENGTH,
    },
    new WeakSet(),
    0
  );

export const serializeErrorForTelemetry = (
  error: unknown,
  options: RedactionOptions & { includeStack?: boolean } = {}
) => {
  if (error instanceof Error) {
    const serialized: Record<string, unknown> = {
      name: error.name,
      message: error.message,
    };

    const maybeCode = (error as { code?: unknown }).code;
    if (typeof maybeCode === 'string' || typeof maybeCode === 'number') {
      serialized.code = maybeCode;
    }

    if (options.includeStack && error.stack) {
      serialized.stack = error.stack;
    }

    return redactForTelemetry(serialized, options);
  }

  return redactForTelemetry(error, options);
};
