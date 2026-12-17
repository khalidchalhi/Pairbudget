'use client';

import React, { useEffect, useState } from 'react';
import nextDynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import LoadingSpinner from '@/components/LoadingSpinner';
import FirebaseStatus from '@/components/FirebaseStatus';
import LanguageSelector from '@/components/LanguageSelector';
import { isFirebaseConfigured } from '@/lib/firebase-init';
import { setUserLocale } from '@/i18n/locale';
import { ArrowDownRight, ArrowRight, ArrowUpRight, PairBudgetMark } from '@/components/icons';

const AuthForm = nextDynamic(() => import('@/components/AuthForm'));

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const { user, userProfile, loading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const format = useFormatter();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [showAuth, setShowAuth] = useState(false);

  const t = useTranslations('landing');
  const tNav = useTranslations('navigation');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');

  useEffect(() => {
    const authParam = searchParams.get('auth');
    if (authParam === 'login' || authParam === 'signup') {
      setAuthMode(authParam);
      setShowAuth(true);
      const url = new URL(window.location.href);
      url.searchParams.delete('auth');
      window.history.replaceState({}, '', url.toString());
    }
  }, [searchParams]);

  useEffect(() => {
    if (loading || !user) return;
    const invite = searchParams.get('invite');
    const preferred = userProfile?.preferredLanguage;
    const preferredLocale = preferred === 'en' || preferred === 'fr' || preferred === 'ar' ? preferred : null;
    if (preferredLocale && preferredLocale !== locale && !invite) setUserLocale(preferredLocale);
    router.replace(invite && /^[A-Z0-9]{6}$/i.test(invite)
      ? `/${locale}/join?code=${invite.toUpperCase()}`
      : `/${preferredLocale ?? locale}/dashboard`);
  }, [user, userProfile?.preferredLanguage, loading, router, locale, searchParams]);

  const toggleAuthMode = () => {
    setAuthMode(mode => mode === 'login' ? 'signup' : 'login');
  };

  if (!isFirebaseConfigured()) {
    return process.env.NODE_ENV === 'development' ? <FirebaseStatus /> : null;
  }

  if (loading && user) {
    return (
      <main className="min-h-screen grid place-items-center">
        <LoadingSpinner size="lg" text={tCommon('loading')} />
      </main>
    );
  }

  if (!user && showAuth) {
    return <AuthForm mode={authMode} onToggleMode={toggleAuthMode} onBack={() => setShowAuth(false)} />;
  }

  if (user) return null;

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setShowAuth(true);
  };
  const example = [
    { label: t('preview.funding'), amount: 3600 },
    { label: t('preview.groceries'), amount: -235 },
    { label: t('preview.bills'), amount: -1200 },
  ];
  const currency = (value: number) => format.number(value, { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 });

  return (
    <div className="landing-page">
      <header className="nav landing-nav">
        <div className="nav-logo">
          <div className="nav-mark"><PairBudgetMark /></div>
          <span className="nav-name">{tNav('pairbudget')}</span>
        </div>
        <div className="nav-spacer" />
        <div className="nav-right">
          <LanguageSelector />
          <button type="button" className="btn btn-text" onClick={() => openAuth('login')}>{tNav('signIn')}</button>
        </div>
      </header>
      <main>
        <section className="landing-hero">
          <div className="landing-intro">
            <h1>{t('headline')}</h1>
            <p>{t('heroDescription')}</p>
            <button type="button" className="btn btn-primary btn-lg" onClick={() => openAuth('signup')}>
              {tNav('getStarted')} <ArrowRight className="directional" size={18} />
            </button>
          </div>

          <figure className="preview-ledger">
            <figcaption>{t('preview.caption')}</figcaption>
            <div className="preview-balance">
              <PairBudgetMark className="preview-mark" size={128} />
              <h2>{t('pocket.familyBudget')}</h2>
              <p>{t('pocket.balance')}</p>
              <bdi>{currency(example.reduce((sum, entry) => sum + entry.amount, 0))}</bdi>
            </div>
            <ul className="preview-entries">
              {example.map(({ label, amount }) => (
                <li key={label}>
                  {amount > 0 ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                  <span>{label}</span>
                  <bdi>{amount > 0 ? '+' : '−'}{currency(Math.abs(amount))}</bdi>
                </li>
              ))}
            </ul>
          </figure>
        </section>

        <section className="landing-features">
          <h2>{t('features.title')}</h2>
          <div className="landing-feature-grid">
            {(['twoPersonFocus', 'realTimeSync', 'securePrivate'] as const).map((feature) => (
              <div key={feature}>
                <h3>{t('features.' + feature + '.title')}</h3>
                <p>{t('features.' + feature + '.description')}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <span>PairBudget</span>
        <a href={'/' + locale + '/privacy'}>{tAuth('privacyPolicy')}</a>
        <a href={'/' + locale + '/terms'}>{tAuth('termsOfService')}</a>
      </footer>
    </div>
  );
}
