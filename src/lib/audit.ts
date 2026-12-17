import { httpsCallable } from 'firebase/functions';
import { functions } from '@/lib/firebase';
import { logger } from '@/lib/logger';

export type AuditAction =
  | 'account.delete'
  | 'pocket.delete'
  | 'pocket.leave'
  | 'pocket.role.reassigned'
  | 'pocket.role.assigned';

interface AuditLogInput {
  actorUid: string;
  action: AuditAction;
  targetId?: string;
  targetType?: 'user' | 'pocket';
  metadata?: Record<string, unknown>;
}

const auditEnabled = process.env.NEXT_PUBLIC_FIREBASE_AUDIT_ENABLED === 'true'
  && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR !== 'true';
const writeAuditLogCallable = auditEnabled
  ? httpsCallable<AuditLogInput, { ok: boolean }>(functions, 'writeAuditLog', { timeout: 5_000 })
  : null;

/**
 * Requests a trusted callable function to write an audit event.
 */
export const writeAuditLog = async (entry: AuditLogInput): Promise<void> => {
  if (!writeAuditLogCallable) return;
  try {
    await writeAuditLogCallable({
      ...entry,
      metadata: entry.metadata ?? {},
    });
  } catch (error) {
    logger.warn('Failed to write audit log entry', {
      error,
      context: { action: entry.action, actorUid: entry.actorUid },
    });
  }
};
