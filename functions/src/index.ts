import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { commitDeletesInBatches, FIRESTORE_BATCH_WRITE_LIMIT } from './cleanup';

initializeApp();

const db = getFirestore();
const CLEANUP_RETENTION_DAYS = 30;
const MS_IN_DAY = 24 * 60 * 60 * 1000;
const AUDIT_ACTIONS = new Set([
  'account.delete',
  'pocket.delete',
  'pocket.leave',
  'pocket.role.reassigned',
  'pocket.role.assigned',
]);
const AUDIT_TARGET_TYPES = new Set(['user', 'pocket']);
const MAX_AUDIT_METADATA_BYTES = 2048;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const sanitizeFunctionError = (error: unknown) => {
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;

    return {
      name: error.name,
      message: error.message,
      code: typeof code === 'string' ? code : undefined,
    };
  }

  if (typeof error === 'string') {
    return { message: error };
  }

  return { message: 'Unknown error' };
};

const sanitizeAuditMetadata = (metadata: unknown): Record<string, string | number | boolean | null> => {
  if (metadata === undefined || metadata === null) {
    return {};
  }

  if (!isRecord(metadata)) {
    throw new HttpsError('invalid-argument', 'Audit metadata must be an object.');
  }

  const entries = Object.entries(metadata);
  if (entries.length > 20) {
    throw new HttpsError('invalid-argument', 'Audit metadata has too many fields.');
  }

  const sanitized = entries.reduce<Record<string, string | number | boolean | null>>((acc, [key, value]) => {
    if (!/^[A-Za-z0-9_.-]{1,40}$/.test(key)) {
      throw new HttpsError('invalid-argument', 'Audit metadata contains an invalid key.');
    }

    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      acc[key] = value;
      return acc;
    }

    throw new HttpsError('invalid-argument', 'Audit metadata contains an invalid value.');
  }, {});

  if (JSON.stringify(sanitized).length > MAX_AUDIT_METADATA_BYTES) {
    throw new HttpsError('invalid-argument', 'Audit metadata is too large.');
  }

  return sanitized;
};

export const writeAuditLog = onCall(
  {
    region: 'us-central1',
    maxInstances: 10,
  },
  async (request) => {
    const actorUid = request.auth?.uid;
    if (!actorUid) {
      throw new HttpsError('unauthenticated', 'Authentication required.');
    }

    const data = isRecord(request.data) ? request.data : {};
    const requestedActorUid = typeof data.actorUid === 'string' ? data.actorUid : actorUid;
    const action = typeof data.action === 'string' ? data.action : '';
    const targetId = typeof data.targetId === 'string' ? data.targetId : null;
    const targetType = typeof data.targetType === 'string' ? data.targetType : null;

    if (requestedActorUid !== actorUid) {
      throw new HttpsError('permission-denied', 'Actor mismatch.');
    }

    if (!AUDIT_ACTIONS.has(action)) {
      throw new HttpsError('invalid-argument', 'Unsupported audit action.');
    }

    if (targetType !== null && !AUDIT_TARGET_TYPES.has(targetType)) {
      throw new HttpsError('invalid-argument', 'Unsupported audit target type.');
    }

    if (targetId !== null && (targetId.length === 0 || targetId.length > 128)) {
      throw new HttpsError('invalid-argument', 'Invalid audit target.');
    }

    const metadata = sanitizeAuditMetadata(data.metadata);

    await db.collection('audit-logs').add({
      actorUid,
      action,
      targetId,
      targetType,
      metadata,
      ip: request.rawRequest.ip ?? null,
      userAgent: request.rawRequest.get('user-agent') ?? null,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { ok: true };
  }
);

export const cleanupSoftDeletedData = onSchedule(
  {
    schedule: 'every day 02:00',
    timeZone: 'UTC',
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 540,
  },
  async () => {
    const cutoff = Timestamp.fromMillis(
      Date.now() - CLEANUP_RETENTION_DAYS * MS_IN_DAY
    );
    const startedAtMs = Date.now();

    try {
      logger.info('Starting soft-deleted records cleanup', {
        retentionDays: CLEANUP_RETENTION_DAYS,
        cutoff: cutoff.toDate().toISOString(),
      });

      const stalePockets = await db
        .collection('pockets')
        .where('deleted', '==', true)
        .where('deletedAt', '<=', cutoff)
        .get();

      let deletedPocketCount = 0;
      let deletedTransactionCount = 0;

      for (const pocketDoc of stalePockets.docs) {
        const pocketId = pocketDoc.id;
        let pocketTransactionCount = 0;

        while (true) {
          const transactionsSnapshot = await db
            .collection('transactions')
            .where('pocketId', '==', pocketId)
            .limit(FIRESTORE_BATCH_WRITE_LIMIT)
            .get();

          if (transactionsSnapshot.empty) {
            break;
          }

          const deletedCount = await commitDeletesInBatches(
            db,
            transactionsSnapshot.docs.map((transactionDoc) => transactionDoc.ref)
          );
          pocketTransactionCount += deletedCount;
          deletedTransactionCount += deletedCount;
        }

        await pocketDoc.ref.delete();
        deletedPocketCount++;

        logger.info('Soft-deleted pocket cleanup completed', {
          pocketId,
          deletedTransactionCount: pocketTransactionCount,
        });
      }

      logger.info('Soft-deleted records cleanup completed', {
        deletedPocketCount,
        deletedTransactionCount,
        stalePocketCandidates: stalePockets.size,
        durationMs: Date.now() - startedAtMs,
      });
    } catch (error) {
      logger.error('Soft-deleted records cleanup failed', {
        retentionDays: CLEANUP_RETENTION_DAYS,
        cutoff: cutoff.toDate().toISOString(),
        durationMs: Date.now() - startedAtMs,
        error: sanitizeFunctionError(error),
      });
      throw error;
    }
  }
);
