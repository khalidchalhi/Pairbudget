'use client';

import Link from 'next/link';
import { useContext, useLayoutEffect, useRef } from 'react';
import { animate } from 'motion/mini';
import { easeOut, TrackPage, useReduced } from '@/components/ui/Motion';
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
  const header = useRef<HTMLElement>(null);
  const trackPage = useContext(TrackPage);
  const minimize = useReduced();

  // Each route owns a new header. Measure both destinations in its current language and width.
  useLayoutEffect(() => {
    const workspace = header.current?.parentElement;
    if (!workspace) return;
    const from = trackPage(page);
    if (!from || from === page || minimize) return;
    const order = ['home', 'history', 'pockets', 'profile'];
    const direction = Math.sign(order.indexOf(page) - order.indexOf(from)) * (locale === 'ar' ? -1 : 1);
    const main = workspace.querySelector('main');
    const slide = main && animate(main, {
      transform: ['translateX(' + direction * 10 + 'px)', 'none'], opacity: [.72, 1],
    }, { duration: .2, ease: easeOut });
    const nav = Array.from(workspace.querySelectorAll('nav')).find(node => node.offsetWidth);
    const old = nav?.querySelector('[data-page="' + from + '"]')?.getBoundingClientRect();
    const marker = nav?.querySelector<HTMLElement>('.tab-marker');
    const rect = marker?.getBoundingClientRect();
    const move = old && marker && rect?.width && animate(marker, {
      transform: ['translateX(' + (old.left - rect.left) + 'px) scaleX(' + old.width / rect.width + ')', 'none'],
    }, { duration: .25, ease: easeOut });
    return () => { slide?.cancel(); if (move) move.cancel(); };
  }, [locale, minimize, page, trackPage]);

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
    <header className="workspace-bar" ref={header}>
      <div className="workspace-bar-inner">
        <Link className="workspace-brand nav-logo" href={`/${locale}/dashboard`}>
          <span className="nav-mark" aria-hidden="true"><PairBudgetMark /></span>
          <span>PairBudget</span>
        </Link>
        <nav className="workspace-links" aria-label={t('label')}>
          {destinations.map(({ key, route, icon: Icon }) => (
            <Link key={key} data-page={key} href={'/' + locale + route} aria-current={page === key ? 'page' : undefined}>
              {page === key && <span aria-hidden="true" className="tab-marker" />}
              <Icon size={17} aria-hidden="true" />
              {t(key)}
            </Link>
          ))}
        </nav>
        <div className="workspace-account">
          <LanguageSelector />
          <Link className="workspace-icon workspace-profile-link" href={`/${locale}/profile`} aria-label={t('profile')} aria-current={page === 'profile' ? 'page' : undefined}>
            <User size={18} aria-hidden="true" />
          </Link>
          <button type="button" className="workspace-icon" onClick={handleSignOut} aria-label={tCommon('signOut')}>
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
