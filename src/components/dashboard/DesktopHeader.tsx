'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, LogOut, PairBudgetMark, PocketCardIcon, User as UserIcon } from '@/components/icons';
import LanguageSelector from '@/components/LanguageSelector';
import { Pocket, User as UserProfile } from '@/types';

interface DesktopHeaderProps {
  currentPocket: Pocket;
  userRole: string | undefined;
  userProfile: UserProfile;
  userName: string;
  onProfile: () => void;
  onSignOut: () => void;
  onPocketSwitcher?: () => void;
}

const DesktopHeader: React.FC<DesktopHeaderProps> = ({
  currentPocket, userRole, userProfile, userName, onProfile, onSignOut, onPocketSwitcher,
}) => {
  const router = useRouter();
  const locale = useLocale();
  const tDashboard = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  return (
    <nav className="nav">
      <button type="button" className="nav-logo" onClick={() => router.push(`/${locale}`)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
        <div className="nav-mark"><PairBudgetMark /></div>
        <span className="nav-name">{tDashboard('brand')}</span>
      </button>

      <button
        type="button"
        className="pocket-sel"
        onClick={onPocketSwitcher ?? (() => router.push(`/${locale}/pocket-setup`))}
      >
        <PocketCardIcon size={14} color="var(--primary)" />
        <div className="pocket-switch-text">
          <div className="pocket-switch-name" dir="auto">
            {currentPocket.name}
          </div>
          <div className="pocket-switch-meta">
            {userRole === 'provider' ? tDashboard('role.provider') : tDashboard('role.spender')} · {tDashboard('memberCount', { count: Object.keys(currentPocket.roles).length })}
          </div>
        </div>
        <ChevronDown size={13} style={{ color: 'var(--text-faint)' }} />
      </button>

      <div className="nav-spacer" />

      <div className="nav-right">
        <span className="nav-user"><strong>{userProfile.name || userName}</strong></span>
        <LanguageSelector />
        <button type="button" onClick={onProfile} className="btn btn-icon btn-ghost" title={tDashboard('quickActions.profile')} aria-label={tDashboard('quickActions.profile')}>
          <UserIcon size={15} />
        </button>
        <button type="button" onClick={onSignOut} className="btn btn-ghost btn-sm">
          <LogOut size={14} />
          {tCommon('signOut')}
        </button>
      </div>
    </nav>
  );
};

export default DesktopHeader;
