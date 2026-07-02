import { describe, expect, it } from 'vitest';
import { REDACTED_VALUE, redactForTelemetry } from './redaction';

describe('redactForTelemetry', () => {
  it('redacts sensitive keys recursively', () => {
    const redacted = redactForTelemetry({
      email: 'person@example.com',
      displayName: 'Amina',
      nested: {
        authToken: 'token-123',
        csrf: 'csrf-123',
        phoneNumber: '+15551234567',
        inviteCode: 'ABC123',
        userUid: 'uid-123',
        privateProfile: {
          name: 'Private Name',
        },
        safeCount: 2,
      },
      list: [{ authorization: 'Bearer secret' }],
    }) as Record<string, unknown>;

    const nested = redacted.nested as Record<string, unknown>;
    const list = redacted.list as Record<string, unknown>[];

    expect(redacted.email).toBe(REDACTED_VALUE);
    expect(redacted.displayName).toBe('Amina');
    expect(nested.authToken).toBe(REDACTED_VALUE);
    expect(nested.csrf).toBe(REDACTED_VALUE);
    expect(nested.phoneNumber).toBe(REDACTED_VALUE);
    expect(nested.inviteCode).toBe(REDACTED_VALUE);
    expect(nested.userUid).toBe(REDACTED_VALUE);
    expect(nested.privateProfile).toBe(REDACTED_VALUE);
    expect(nested.safeCount).toBe(2);
    expect(list[0].authorization).toBe(REDACTED_VALUE);
  });
});
