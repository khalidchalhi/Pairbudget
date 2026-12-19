'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import WorkspaceNavigation from '@/components/WorkspaceNavigation';
import { useAuthStore } from '@/store/authStore';
import { usePocketStore } from '@/store/pocketStore';
import { logger } from '@/lib/logger';
import { getPocket } from '@/services/pocketService';
import { updateUserProfile } from '@/services/authService';
import LoadingSpinner from '@/components/LoadingSpinner';
import PocketList from '@/components/pocket-setup/PocketList';
import { Pocket } from '@/types';
import PocketSetup from '@/components/PocketSetup';

const PocketSelection: React.FC = () => {
  const { user, userProfile, setUserProfile } = useAuthStore();
  const { setCurrentPocket } = usePocketStore();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('pocketSetup');
  const tCommon = useTranslations('common');
  const [userPockets, setUserPockets] = useState<Pocket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateNew, setShowCreateNew] = useState(false);
  const [loadingPocketId, setLoadingPocketId] = useState<string | null>(null);

  const pocketIds = useMemo(() => userProfile?.pocketIds || [], [userProfile?.pocketIds]);

  useEffect(() => {
    let isMounted = true;
    const loadUserPockets = async () => {
      if (pocketIds.length === 0) { setUserPockets([]); setLoading(false); return; }
      try {
        const pockets = await Promise.all(
          pocketIds.map(async (pocketId) => {
            try {
              return (await Promise.race([
                getPocket(pocketId),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000)),
              ])) as Pocket | null;
            } catch (err) {
              logger.warn('Failed to load pocket', { error: err, context: { pocketId } });
              return null;
            }
          })
        );
        if (!isMounted) return;
        setUserPockets(pockets.filter((p): p is Pocket => p !== null));
      } catch (err) {
        logger.error('Error loading user pockets', { error: err });
        if (isMounted) setUserPockets([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadUserPockets();
    return () => { isMounted = false; };
  }, [pocketIds]);

  const handlePocketSelect = useCallback(async (pocket: Pocket) => {
    if (!user || !userProfile || loadingPocketId) return;
    setLoadingPocketId(pocket.id);
    try {
      await updateUserProfile(user.uid, { currentPocketId: pocket.id });
      setUserProfile({ ...userProfile, currentPocketId: pocket.id });
      setCurrentPocket(pocket);
    } catch (err) {
      logger.error('Error selecting pocket', { error: err });
    } finally {
      setLoadingPocketId(null);
    }
  }, [user, userProfile, setUserProfile, setCurrentPocket, loadingPocketId]);

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.altKey && (event.key === 'h' || event.key === 'H')) {
        event.preventDefault();
        router.push(`/${locale}/dashboard`);
      }
    };
    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [locale, router]);

  if (showCreateNew) return <PocketSetup isModal={false} />;

  return (
    <div className="workspace">
      <WorkspaceNavigation page="pockets" />

      <main className="workspace-page pockets-inner">
        <div className="page-top-row">
          <div>
            <h1 className="pt-title">{t('choosePocket')}</h1>
            <div className="pt-sub">
              {t('chooseCount', { count: userPockets.length })}
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setShowCreateNew(true)}>
            {t('newPocket')}
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <LoadingSpinner size="lg" text={tCommon('loading')} />
          </div>
        ) : (
          <PocketList
            pockets={userPockets}
            onSelect={handlePocketSelect}
            locale={locale}
            preferredCurrency={userProfile?.preferredCurrency}
            isLoading={!!loadingPocketId}
          />
        )}
      </main>
    </div>
  );
};

export default PocketSelection;
