import { describe, expect, it } from 'vitest';
import { createRemoteLogBody } from './logger';

describe('createRemoteLogBody', () => {
  it('redacts and caps remote logger payloads', () => {
    const maxBytes = 700;
    const body = createRemoteLogBody(
      'error',
      'Export failed for current user',
      {
        context: {
          email: 'person@example.com',
          userUid: 'uid-123',
          notes: 'x'.repeat(10_000),
        },
        error: new Error('Export failed'),
      },
      maxBytes
    );
    const parsed = JSON.parse(body) as Record<string, unknown>;

    expect(body.length).toBeLessThanOrEqual(maxBytes);
    expect(body).not.toContain('person@example.com');
    expect(body).not.toContain('uid-123');
    expect(parsed.truncated).toBe(true);
  });
});
