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
import { moneyTone } from '@/lib/utils';
import { setUserLocale } from '@/i18n/locale';
import { ArrowDownRight, ArrowRight, ArrowUpRight, LockIcon, PairBudgetMark, Receipt, RefreshCw, Users } from '@/components/icons';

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
  const exampleBalance = example.reduce((sum, entry) => sum + entry.amount, 0);
  const currency = (value: number) => format.number(value, { style: 'currency', currency: 'MAD', maximumFractionDigits: 0 });
  const features = [
    { key: 'twoPersonFocus', icon: Users },
    { key: 'realTimeSync', icon: RefreshCw },
    { key: 'securePrivate', icon: LockIcon },
  ] as const;

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="nav-logo">
            <div className="nav-mark" aria-hidden="true"><PairBudgetMark /></div>
            <span className="nav-name">{tNav('pairbudget')}</span>
          </div>
          <div className="nav-right">
            <LanguageSelector />
            <button type="button" className="btn btn-ghost" onClick={() => openAuth('login')}>{tNav('signIn')}</button>
          </div>
        </div>
      </header>
      <main>
        <section className="landing-hero">
          <div className="landing-intro">
            <h1>{t('headline')}</h1>
            <div className="landing-intro-cta">
              <p>{t('heroDescription')}</p>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => openAuth('signup')}>
                {tNav('getStarted')} <ArrowRight className="directional" size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="landing-demo">
            <PairBudgetMark className="landing-demo-fold" aria-hidden="true" />
            <figure className="preview-ledger">
              <figcaption>
                <span className="preview-caption-icon"><PairBudgetMark size={17} aria-hidden="true" /></span>
                <span>{t('pocket.familyBudget')} <small>{t('preview.caption')}</small></span>
                <Users size={20} className="preview-members" aria-hidden="true" />
              </figcaption>
              <div className="preview-sheet">
                <div className="preview-balance">
                  <p>{t('pocket.balance')}</p>
                  <bdi data-money={moneyTone(exampleBalance)}>{currency(exampleBalance)}</bdi>
                  <div className="balance-meter" aria-hidden="true"><span style={{ inlineSize: '40%' }} /></div>
                </div>
                <div className="preview-activity">
                  <h2><Receipt size={16} aria-hidden="true" /> {t('preview.activity')}</h2>
                  <ul className="preview-entries">
                    {example.map(({ label, amount }) => (
                      <li key={label} data-money={moneyTone(amount)}>
                        <span className="preview-direction" aria-hidden="true">
                          {amount > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        </span>
                        <span>{label}</span>
                        <bdi>{amount > 0 ? '+' : '−'}{currency(Math.abs(amount))}</bdi>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </figure>
          </div>
        </section>

        <section className="landing-features">
          <h2>{t('features.title')}</h2>
          <div className="landing-feature-grid">
            {features.map(({key, icon: Icon}) => (
              <div key={key}>
                <Icon size={22} aria-hidden="true" />
                <div>
                  <h3>{t('features.' + key + '.title')}</h3>
                  <p>{t('features.' + key + '.description')}</p>
                </div>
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
