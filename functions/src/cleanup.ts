export const FIRESTORE_BATCH_WRITE_LIMIT = 450;

export interface WriteBatchLike<TRef> {
  delete: (ref: TRef) => unknown;
  commit: () => Promise<unknown>;
}

export interface BatchFirestoreLike<TRef> {
  batch: () => WriteBatchLike<TRef>;
}

export const commitDeletesInBatches = async <TRef>(
  firestore: BatchFirestoreLike<TRef>,
  refs: TRef[],
  batchSize = FIRESTORE_BATCH_WRITE_LIMIT
): Promise<number> => {
  if (!Number.isInteger(batchSize) || batchSize <= 0 || batchSize > FIRESTORE_BATCH_WRITE_LIMIT) {
    throw new Error(`Batch size must be between 1 and ${FIRESTORE_BATCH_WRITE_LIMIT}.`);
  }

  let committedRefs = 0;

  for (let index = 0; index < refs.length; index += batchSize) {
    const chunk = refs.slice(index, index + batchSize);
    const batch = firestore.batch();

    for (const ref of chunk) {
      batch.delete(ref);
    }

    await batch.commit();
    committedRefs += chunk.length;
  }

  return committedRefs;
};
