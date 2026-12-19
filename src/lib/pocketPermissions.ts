import type { Pocket } from '@/types';

export function isActivePocketMember(pocket: Pocket, uid: string): boolean {
  const role = pocket.roles[uid];
  return !pocket.deleted && pocket.participants.includes(uid) && (role === 'provider' || role === 'spender');
}
