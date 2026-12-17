'use client';

import { useTranslations } from 'next-intl';
import { History, Home, Layers } from '@/components/icons';

interface DesktopSidebarProps {
  onOverview: () => void;
  onViewReports: () => void;
  onManagePockets: () => void;
}

export default function DesktopSidebar({ onOverview, onViewReports, onManagePockets }: DesktopSidebarProps) {
  const t = useTranslations('dashboard');
  const tNav = useTranslations('navigation');

  return (
    <nav className="dsidebar" aria-label={t('sharedPocket')}>
      <button type="button" className="rail-item" aria-current="page" onClick={onOverview}>
        <Home size={18} /> {t('overview')}
      </button>
      <button type="button" className="rail-item" onClick={onViewReports}>
        <History size={18} /> {tNav('allTransactions')}
      </button>
      <button type="button" className="rail-item" onClick={onManagePockets}>
        <Layers size={18} /> {t('quickActions.managePockets')}
      </button>
    </nav>
  );
}
