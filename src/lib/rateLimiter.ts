type RateLimitOptions = {
  key: string;
  windowMs: number;
  maxRequests: number;
  errorMessage?: string;
};

const requestLog = new Map<string, number[]>();

/**
 * UX-only throttle for accidental repeated actions.
 *
 * This limiter is intentionally in-memory and client-side. It improves the
 * interface for double-clicks, but it is not a production abuse-control
 * boundary because it resets on refresh and can be bypassed by direct SDK/API
 * calls. Real abuse controls must live in Firestore rules, Firebase Auth,
 * App Check, or trusted Cloud Functions.
 */
export const enforceRateLimit = ({
  key,
  windowMs,
  maxRequests,
  errorMessage = 'Too many requests. Please try again soon.',
}: RateLimitOptions) => {
  const now = Date.now();
  const timestamps = requestLog.get(key) ?? [];
  const filteredTimestamps = timestamps.filter((timestamp) => now - timestamp < windowMs);

  if (filteredTimestamps.length >= maxRequests) {
    throw new Error(errorMessage);
  }

  filteredTimestamps.push(now);
  requestLog.set(key, filteredTimestamps);
};
