import { describe, expect, it, vi } from 'vitest';
import { commitDeletesInBatches } from '../src/cleanup';

describe('cleanup batching', () => {
  it('commits deletes in batches for more than 500 refs', async () => {
    const batches: Array<{ delete: ReturnType<typeof vi.fn>; commit: ReturnType<typeof vi.fn> }> = [];
    const firestore = {
      batch: vi.fn(() => {
        const batch = {
          delete: vi.fn(),
          commit: vi.fn().mockResolvedValue(undefined),
        };
        batches.push(batch);
        return batch;
      }),
    };
    const refs = Array.from({ length: 1001 }, (_, index) => ({ id: `tx-${index}` }));

    const deletedCount = await commitDeletesInBatches(firestore, refs);

    expect(deletedCount).toBe(1001);
    expect(firestore.batch).toHaveBeenCalledTimes(3);
    expect(batches.map(batch => batch.delete.mock.calls.length)).toEqual([450, 450, 101]);
    expect(batches.every(batch => batch.commit.mock.calls.length === 1)).toBe(true);
  });
});
