'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, LogOut, PairBudgetMark, Share2 } from '@/components/icons';
import { Pocket, User } from '@/types';
import { signOut } from '@/services/authService';

interface MobileHeaderProps {
  currentPocket: Pocket | null;
  userProfile: User | null;
  onPocketSelect: () => void;
  onInvite?: () => void;
}

const MobileHeader: React.FC<MobileHeaderProps> = ({ currentPocket, userProfile, onPocketSelect, onInvite }) => {
  const tDashboard = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const locale = useLocale();
  const userRole = currentPocket?.roles[userProfile?.uid || ''] || '';

  return (
    <div className="mhead">
      {currentPocket ? (
        <button type="button" className="pocket-sel mobile-pocket-sel" onClick={onPocketSelect}>
          <span className="nav-mark"><PairBudgetMark /></span>
          <div className="pocket-switch-text">
            <div className="pocket-switch-name" dir="auto">
              {currentPocket.name}
            </div>
            {userRole && <div className="pocket-switch-meta">{tDashboard(`role.${userRole}`)}</div>}
          </div>
          <ChevronDown size={14} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
        </button>
      ) : (
        <button type="button" className="pocket-sel" onClick={onPocketSelect} style={{ flex: 1 }}>
          <PairBudgetMark />
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontWeight: 600, color: 'var(--text)' }}>{tDashboard('pocket.noPocketSelected')}</div>
          </div>
        </button>
      )}
      {onInvite && currentPocket && (
        <button
          type="button"
          onClick={onInvite}
          className="btn btn-icon btn-ghost"
          aria-label={tDashboard('quickActions.invitePartner')}
        >
          <Share2 size={15} />
        </button>
      )}
      <button
        type="button"
        onClick={async () => { try { await signOut(); router.push(`/${locale}`); } catch { /* ignore */ } }}
        className="btn btn-icon btn-ghost"
        aria-label={tCommon('signOut')}
      >
        <LogOut size={15} />
      </button>
    </div>
  );
};

export default MobileHeader;
