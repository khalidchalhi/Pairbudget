'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import LanguageSelector from '@/components/LanguageSelector';
import BottomNavigation from '@/components/ui/BottomNavigation';
import { Home, Layers, LogOut, PairBudgetMark, Receipt, User } from '@/components/icons';
import { signOut } from '@/services/authService';
import { logger } from '@/lib/logger';

const destinations = [
  { key: 'home', route: '/dashboard', icon: Home },
  { key: 'history', route: '/all-transactions', icon: Receipt },
  { key: 'pockets', route: '/pocket-setup', icon: Layers },
] as const;

export type WorkspacePage = 'home' | 'history' | 'pockets' | 'profile';
interface WorkspaceNavigationProps {
  page: WorkspacePage;
  entry?: {
    onAddTransaction: (type: 'fund' | 'expense') => void;
    canAddFunds: boolean;
    canAddExpenses: boolean;
  };
}

export default function WorkspaceNavigation({ page, entry }: WorkspaceNavigationProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('mobileNav');
  const tCommon = useTranslations('common');
  const tDashboard = useTranslations('dashboard');

  async function handleSignOut() {
    try {
      await signOut();
      router.replace('/' + locale);
    } catch (error) {
      logger.error('Error signing out', { error });
      toast.error(tDashboard('signOutError'));
    }
  }

  function navigate(tab: string) {
    const route = tab === 'profile' ? '/profile' : destinations.find(destination => destination.key === tab)?.route;
    if (route && tab !== page) router.push('/' + locale + route);
  }

  return (
    <>
    <header className="workspace-bar">
      <div className="workspace-bar-inner">
        <Link className="workspace-brand nav-logo" href={`/${locale}/dashboard`}>
          <span className="nav-mark" aria-hidden="true"><PairBudgetMark /></span>
          <span>PairBudget</span>
        </Link>
        <nav className="workspace-links" aria-label={t('label')}>
          {destinations.map(({ key, route, icon: Icon }) => (
            <Link key={key} href={'/' + locale + route} aria-current={page === key ? 'page' : undefined}>
              <Icon size={17} aria-hidden="true" />
              {t(key)}
            </Link>
          ))}
        </nav>
        <div className="workspace-account">
          <LanguageSelector />
          <Link className="workspace-icon workspace-profile-link" href={`/${locale}/profile`} aria-label={t('profile')} aria-current={page === 'profile' ? 'page' : undefined} title={t('profile')}>
            <User size={18} aria-hidden="true" />
          </Link>
          <button type="button" className="workspace-icon" onClick={handleSignOut} aria-label={tCommon('signOut')} title={tCommon('signOut')}>
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
    <div className="workspace-mobile-dock">
      <BottomNavigation activeTab={page} onTabChange={navigate} {...entry} />
    </div>
    </>
  );
}
