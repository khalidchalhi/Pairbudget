'use client';

import React, { useEffect, useState } from 'react';
import nextDynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useLocale, useTranslations } from 'next-intl';
import LoadingSpinner from '@/components/LoadingSpinner';
import FirebaseStatus from '@/components/FirebaseStatus';
import LanguageSelector from '@/components/LanguageSelector';
import { isFirebaseConfigured } from '@/lib/firebase-init';
import LandingHero from '@/components/LandingHero';
import { motion } from 'motion/react';
import { easeOut } from '@/components/ui/Motion';
import { setUserLocale } from '@/i18n/locale';
import { LockIcon, PairBudgetMark, RefreshCw, Users } from '@/components/icons';

const AuthForm = nextDynamic(() => import('@/components/AuthForm'));

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const { user, userProfile, loading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useLocale();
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
        <LandingHero onStart={() => openAuth('signup')} />

        <section className="landing-features">
          <h2>{t('features.title')}</h2>
          <div className="landing-feature-grid">
            {features.map(({key, icon: Icon}, index) => (
              <motion.div key={key} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px 48px' }} transition={{ duration: .32, delay: index * .055, ease: easeOut }}>
                <Icon size={22} aria-hidden="true" />
                <div>
                  <h3>{t('features.' + key + '.title')}</h3>
                  <p>{t('features.' + key + '.description')}</p>
                </div>
              </motion.div>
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
