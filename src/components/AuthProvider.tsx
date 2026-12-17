'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { useLocale, useTranslations } from 'next-intl';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import { createMissingUserProfile, getUserProfile, signOut, updateUserProfile, waitForProfileRegistration } from '@/services/authService';
import { logger } from '@/lib/logger';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const { setUser, setUserProfile, setLoading } = useAuthStore();
  const t = useTranslations('auth');
  const locale = useLocale();
  const localeRef = useRef(locale);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => { localeRef.current = locale; }, [locale]);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_E2E_SMOKE === 'true') {
      setUser(null);
      setUserProfile(null);
      setLoading(false);
      return;
    }

    let active = true;
    let version = 0;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const current = ++version;
      const stillCurrent = () => active && version === current;
      setLoading(true);
      setFailed(false);

      if (!user) {
        setUser(null);
        setUserProfile(null);
        setLoading(false);
        return;
      }

      try {
        const registered = await waitForProfileRegistration();
        if (!stillCurrent() || auth.currentUser?.uid !== user.uid) return;
        let profile = registered?.user.uid === user.uid ? registered.userProfile : await getUserProfile(user.uid);
        if (!stillCurrent()) return;
        if (!profile && user.email) {
          const alias = (user.displayName?.trim() || user.email.split('@')[0]).slice(0, 40);
          profile = await createMissingUserProfile(user.uid, user.email, alias.length >= 2 ? alias : 'Member', localeRef.current);
        }
        if (!profile) throw new Error('Account profile unavailable');
        if (!Array.isArray(profile.pocketIds)) {
          profile.pocketIds = profile.currentPocketId ? [profile.currentPocketId] : [];
          await updateUserProfile(user.uid, { pocketIds: profile.pocketIds });
        }
        if (stillCurrent()) {
          setUser(user);
          setUserProfile(profile);
        }
      } catch (error) {
        logger.error('Unable to load the signed-in profile', { error });
        if (stillCurrent()) setFailed(true);
      } finally {
        if (stillCurrent()) setLoading(false);
      }
    });
    return () => { active = false; unsubscribe(); };
  }, [retry, setLoading, setUser, setUserProfile]);

  if (failed) {
    return (
      <main className="setup-wrap">
        <h1 className="setup-h">{t('profileUnavailable')}</h1>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={() => setRetry(value => value + 1)}>{t('retryProfile')}</button>
          <button type="button" className="btn btn-ghost" onClick={() => void signOut().catch(error => logger.warn('Sign out failed', { error }))}>{t('leaveSession')}</button>
        </div>
      </main>
    );
  }

  return children;
}
