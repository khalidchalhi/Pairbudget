'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/store/authStore';
import { usePocketStore } from '@/store/pocketStore';
import { subscribeToPocket, subscribeToTransactions } from '@/services/pocketService';
import ErrorBoundary from '@/components/ErrorBoundary';
import LoadingSpinner from '@/components/LoadingSpinner';

const Dashboard = dynamic(() => import('@/components/Dashboard'));
const PocketSelection = dynamic(() => import('@/components/PocketSelection'));
const PocketSetup = dynamic(() => import('@/components/PocketSetup'));

export default function DashboardPage() {
  const { user, userProfile, loading: authLoading } = useAuthStore();
  const { currentPocket, setCurrentPocket, setTransactions } = usePocketStore();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('dashboard');
  const tTransactions = useTranslations('transactions');
  const pocketId = userProfile?.currentPocketId;
  const userId = user?.uid;
  const [loadedPocketId, setLoadedPocketId] = useState<string>();
  const [pocketFailed, setPocketFailed] = useState(false);
  const [ledgerFailed, setLedgerFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!authLoading && !userId) router.replace('/' + locale);
  }, [authLoading, locale, router, userId]);

  useEffect(() => {
    setLoadedPocketId(undefined);
    setPocketFailed(false);
    setLedgerFailed(false);
    setCurrentPocket(null);
    setTransactions([]);
    if (!userId || !pocketId) return;

    const stopPocket = subscribeToPocket(pocketId, (pocket) => {
      setCurrentPocket(pocket);
      setLoadedPocketId(pocketId);
      setPocketFailed(false);
    }, () => {
      setLoadedPocketId(pocketId);
      setPocketFailed(true);
    });
    const stopLedger = subscribeToTransactions(pocketId, (transactions) => {
      setTransactions(transactions);
      setLedgerFailed(false);
    }, () => setLedgerFailed(true));

    return () => {
      stopPocket();
      stopLedger();
    };
  }, [pocketId, retry, setCurrentPocket, setTransactions, userId]);

  if (authLoading || !userId || !userProfile || (pocketId && pocketId !== loadedPocketId)) {
    return (
      <main className="min-h-screen grid place-items-center">
        <LoadingSpinner size="lg" text={t(authLoading ? 'loading.authenticating' : 'loading.budget')} />
      </main>
    );
  }

  return (
    <ErrorBoundary>
      {pocketFailed && !currentPocket ? (
        <main className="setup-wrap">
          <h1 className="setup-h">{t('degradedBanner')}</h1>
          <div className="page-actions">
            <button type="button" className="btn btn-primary" onClick={() => setRetry(value => value + 1)}>{tTransactions('retry')}</button>
            <button type="button" className="btn btn-ghost" onClick={() => router.push('/' + locale + '/pocket-setup')}>
              {t('quickActions.managePockets')}
            </button>
          </div>
        </main>
      ) : currentPocket?.id === pocketId && currentPocket ? (
        <Dashboard key={currentPocket.id} degradedMessage={pocketFailed || ledgerFailed ? t('degradedBanner') : null} />
      ) : userProfile.pocketIds?.length ? (
        <PocketSelection />
      ) : (
        <PocketSetup />
      )}
    </ErrorBoundary>
  );
}
