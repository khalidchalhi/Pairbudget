'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/store/authStore';
import { usePocketStore } from '@/store/pocketStore';
import { logger } from '@/lib/logger';
import { createPocket, deletePocket, getPocket, joinPocket } from '@/services/pocketService';
import { getUserProfile, signOut, updateUserProfile } from '@/services/authService';
import { Pocket, UserRole } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';
import LanguageSelector from '@/components/LanguageSelector';
import CreatePocketForm from '@/components/pocket-setup/CreatePocketForm';
import JoinPocketForm from '@/components/pocket-setup/JoinPocketForm';
import PocketList from '@/components/pocket-setup/PocketList';
import DeletePocketModal from '@/components/pocket-setup/DeletePocketModal';
import { ChevronRight, Home, PairBudgetMark, Plus, UserPlus } from '@/components/icons';

interface PocketSetupProps {
  onSuccess?: () => void;
  isModal?: boolean;
}

const PocketSetup: React.FC<PocketSetupProps> = ({ onSuccess, isModal = false }) => {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('pocketSetup');
  const tCommon = useTranslations('common');
  const tNav = useTranslations('navigation');

  const [mode, setMode] = useState<'create' | 'join' | 'manage'>('create');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userPockets, setUserPockets] = useState<Pocket[]>([]);
  const [loadingPockets, setLoadingPockets] = useState(true);
  const [deletingPocketId, setDeletingPocketId] = useState<string | null>(null);
  const [confirmDeletePocket, setConfirmDeletePocket] = useState<Pocket | null>(null);

  const { user, userProfile, setUserProfile } = useAuthStore();
  const { setCurrentPocket } = usePocketStore();

  useEffect(() => {
    const loadUserPockets = async () => {
      if (!userProfile?.pocketIds || userProfile.pocketIds.length === 0) {
        setUserPockets([]);
        setLoadingPockets(false);
        return;
      }
      setLoadingPockets(true);
      try {
        const pockets = await Promise.all(userProfile.pocketIds.map(id => getPocket(id)));
        const validPockets = pockets.filter((p): p is Pocket => p !== null && !p.deleted);
        setUserPockets(validPockets);
        if (validPockets.length > 0 && !isModal) setMode('manage');
      } catch (err) {
        logger.error('Error loading user pockets', { error: err });
        setUserPockets([]);
      } finally {
        setLoadingPockets(false);
      }
    };
    loadUserPockets();
  }, [userProfile?.pocketIds, userProfile?.currentPocketId, isModal]);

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

  const handleCreatePocket = useCallback(async (name: string, role: UserRole) => {
    if (!user || !userProfile) return;
    setLoading(true);
    setError('');
    try {
      const pocket = await createPocket(name.trim(), user.uid, role);
      const updatedProfile = await getUserProfile(user.uid);
      if (updatedProfile) setUserProfile(updatedProfile);
      setCurrentPocket(pocket);
      if (onSuccess) onSuccess();
      else router.push(`/${locale}/dashboard`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('createError'));
    } finally {
      setLoading(false);
    }
  }, [user, userProfile, setUserProfile, setCurrentPocket, locale, router, onSuccess, t]);

  const handleJoinPocket = useCallback(async (code: string, role: UserRole) => {
    if (!user || !userProfile) return;
    setLoading(true);
    setError('');
    try {
      const pocket = await joinPocket(code, user.uid, role);
      if (!pocket) throw new Error(t('joinError'));
      const updatedProfile = await getUserProfile(user.uid);
      if (updatedProfile) setUserProfile(updatedProfile);
      setCurrentPocket(pocket);
      if (onSuccess) onSuccess();
      else router.push(`/${locale}/dashboard`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('joinError'));
    } finally {
      setLoading(false);
    }
  }, [user, userProfile, setUserProfile, setCurrentPocket, locale, router, onSuccess, t]);

  const handleSelectPocket = useCallback(async (pocket: Pocket) => {
    if (!user || !userProfile) return;
    setLoading(true);
    try {
      await updateUserProfile(user.uid, { currentPocketId: pocket.id });
      const updatedProfile = await getUserProfile(user.uid);
      if (updatedProfile) {
        setUserProfile({ ...updatedProfile, currentPocketId: pocket.id });
        setCurrentPocket(pocket);
        if (onSuccess) onSuccess();
        else router.push(`/${locale}/dashboard`);
      }
    } catch (err) {
      logger.error('Error selecting pocket', { error: err });
    } finally {
      setLoading(false);
    }
  }, [user, userProfile, setUserProfile, setCurrentPocket, locale, router, onSuccess]);

  const handleDeletePocket = useCallback(async () => {
    if (!confirmDeletePocket || !user) return;
    setDeletingPocketId(confirmDeletePocket.id);
    try {
      await deletePocket(confirmDeletePocket.id, user.uid);
      const updatedProfile = await getUserProfile(user.uid);
      if (updatedProfile) setUserProfile(updatedProfile);
      setUserPockets(userPockets.filter(p => p.id !== confirmDeletePocket.id));
      setConfirmDeletePocket(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('deleteError'));
    } finally {
      setDeletingPocketId(null);
    }
  }, [confirmDeletePocket, user, userPockets, setUserProfile, t]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
      router.push(`/${locale}`);
    } catch (err) {
      logger.error('Error signing out', { error: err });
    }
  }, [locale, router]);

  const userName = userProfile?.name || user?.displayName || user?.email?.split('@')[0] || '';

  if (isModal) {
    return (
      <div style={{ padding: '1.5rem' }}>
        <div className="tab-toggle">
          <button type="button" onClick={() => setMode('create')} disabled={loading} className={`tt-btn ${mode === 'create' ? 'active' : ''}`}>
            <Plus size={14} /> {t('createNew')}
          </button>
          <button type="button" onClick={() => setMode('join')} disabled={loading} className={`tt-btn ${mode === 'join' ? 'active' : ''}`}>
            <UserPlus size={14} /> {t('joinExisting')}
          </button>
        </div>
        {mode === 'create'
          ? <CreatePocketForm onSubmit={handleCreatePocket} isSubmitting={loading} error={error} />
          : <JoinPocketForm onSubmit={handleJoinPocket} isSubmitting={loading} error={error} />
        }
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>

      {/* Nav */}
      <nav className="nav">
        <button type="button" className="nav-logo" onClick={() => router.push(`/${locale}`)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
          <div className="nav-mark"><PairBudgetMark /></div>
          <span className="nav-name">{tNav('pairbudget')}</span>
        </button>
        <div className="nav-spacer" />
        <div className="nav-right">
          <span className="nav-user">{t('signedInAs')} <strong>{userName}</strong></span>
          <LanguageSelector />
          {userPockets.length > 0 && (
            <button type="button" onClick={() => router.push(`/${locale}/dashboard`)} className="btn btn-ghost btn-sm">
              <Home size={14} />
              <span>{t('backToDashboard')}</span>
            </button>
          )}
          <button type="button" onClick={handleSignOut} className="btn btn-ghost btn-sm">
            {tCommon('signOut')}
          </button>
        </div>
      </nav>

      {/* Body */}
      {loadingPockets ? (
        <div className="setup-wrap" style={{ textAlign: 'center' }}>
          <LoadingSpinner size="lg" className="mb-4" />
          <p style={{ color: 'var(--text-muted)' }}>{tCommon('loading')}</p>
        </div>
      ) : userPockets.length === 0 ? (
        // First-time setup
        <main className="setup-wrap">
          <h1 className="setup-h">{t('title')}</h1>
          <p className="setup-sub">{t('firstPocketSubtitle')}</p>

          <div className="tab-toggle">
            <button type="button" onClick={() => setMode('create')} disabled={loading} className={`tt-btn ${mode === 'create' ? 'active' : ''}`}>
              <Plus size={14} /> {t('createNew')}
            </button>
            <button type="button" onClick={() => setMode('join')} disabled={loading} className={`tt-btn ${mode === 'join' ? 'active' : ''}`}>
              <UserPlus size={14} /> {t('joinExisting')}
            </button>
          </div>

          {mode === 'create'
            ? <CreatePocketForm onSubmit={handleCreatePocket} isSubmitting={loading} error={error} />
            : <JoinPocketForm onSubmit={handleJoinPocket} isSubmitting={loading} error={error} />
          }
        </main>
      ) : (
        // Manage existing pockets
        <main className="pockets-inner">
          <div className="page-top-row">
            <div>
              <h1 className="pt-title">{t('managePockets')}</h1>
              <div className="pt-sub">{t('manageCount', { count: userPockets.length })}</div>
            </div>
            <div className="page-actions">
              <button type="button" onClick={() => { setError(''); setMode('join'); }} className="btn btn-ghost">
                <UserPlus size={18} /> {t('joinExisting')}
              </button>
              <button type="button" onClick={() => { setError(''); setMode('create'); }} className="btn btn-primary">
                <Plus size={18} /> {t('newPocket')}
              </button>
            </div>
          </div>

          {error && mode === 'manage' && <div className="alert alert-error" role="alert">{error}</div>}

          <div className={mode === 'manage' ? 'pocket-workspace' : 'pocket-workspace with-form'}>
          {mode === 'create' && (
            <div className="card card-padded pocket-form">
              <CreatePocketForm
                onSubmit={handleCreatePocket}
                isSubmitting={loading}
                error={error}
                onCancel={() => { setError(''); setMode('manage'); }}
              />
            </div>
          )}

          {mode === 'join' && (
            <div className="card card-padded pocket-form">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 className="t-head" style={{ fontSize: '1.1rem' }}>{t('joinExisting')}</h3>
                <button type="button" onClick={() => { setError(''); setMode('manage'); }} className="modal-close" aria-label={tCommon('close')}>
                  <ChevronRight size={16} />
                </button>
              </div>
              <JoinPocketForm onSubmit={handleJoinPocket} isSubmitting={loading} error={error} />
            </div>
          )}

          <PocketList
            pockets={userPockets}
            onSelect={handleSelectPocket}
            onDelete={setConfirmDeletePocket}
            userId={user?.uid}
            locale={locale}
            preferredCurrency={userProfile?.preferredCurrency}
            isLoading={loading}
          />
          </div>
        </main>
      )}

      <DeletePocketModal
        pocket={confirmDeletePocket}
        onConfirm={handleDeletePocket}
        onClose={() => setConfirmDeletePocket(null)}
        isDeleting={deletingPocketId !== null}
      />
    </div>
  );
};

export default PocketSetup;
