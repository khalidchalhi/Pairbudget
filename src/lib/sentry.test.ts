import type { ErrorEvent } from '@sentry/nextjs';
import { describe, expect, it } from 'vitest';
import { sentryBeforeSend } from './sentry';
import { REDACTED_VALUE } from './redaction';

describe('sentryBeforeSend', () => {
  it('removes sensitive fields from Sentry events', () => {
    const event = {
      message: 'Handled test error',
      user: {
        id: 'uid-123',
        email: 'person@example.com',
      },
      request: {
        url: 'https://pairbudget.app/en/join?inviteCode=ABC123&safe=1',
        headers: {
          cookie: 'session=secret',
          authorization: 'Bearer token',
        },
      },
      extra: {
        profile: {
          email: 'nested@example.com',
        },
        context: {
          phone: '+15551234567',
          transactionId: 'txn-123',
        },
      },
    };

    const redacted = sentryBeforeSend(event as unknown as ErrorEvent) as unknown as {
      user?: unknown;
      extra: {
        context: {
          transactionId: string;
        };
      };
    };
    const serialized = JSON.stringify(redacted);

    expect(redacted.user).toEqual({ id: REDACTED_VALUE });
    expect(redacted.extra.context.transactionId).toBe('txn-123');
    expect(serialized).not.toContain('uid-123');
    expect(serialized).not.toContain('person@example.com');
    expect(serialized).not.toContain('nested@example.com');
    expect(serialized).not.toContain('session=secret');
    expect(serialized).not.toContain('Bearer token');
    expect(serialized).not.toContain('ABC123');
    expect(serialized).toContain(REDACTED_VALUE);
  });
});
