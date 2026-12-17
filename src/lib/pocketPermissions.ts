import type { Pocket } from '@/types';

/** Adding either kind of entry and deleting the pocket are shared member actions. */
export function isActivePocketMember(pocket: Pocket, uid: string): boolean {
  const role = pocket.roles[uid];
  return !pocket.deleted && pocket.participants.includes(uid) && (role === 'provider' || role === 'spender');
}
