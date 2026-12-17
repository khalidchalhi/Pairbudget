'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import WorkspaceNavigation from '@/components/WorkspaceNavigation';
import { useAuthStore } from '@/store/authStore';
import { usePocketStore } from '@/store/pocketStore';
import { logger } from '@/lib/logger';
import { isActivePocketMember } from '@/lib/pocketPermissions';
import { createPocket, deletePocket, getPocket, joinPocket } from '@/services/pocketService';
import { getUserProfile, updateUserProfile } from '@/services/authService';
import { Pocket, UserRole } from '@/types';
import { LedgerSkeleton, TabMarker } from '@/components/ui/Motion';
import { motion } from 'motion/react';
import CreatePocketForm from '@/components/pocket-setup/CreatePocketForm';
import JoinPocketForm from '@/components/pocket-setup/JoinPocketForm';
import PocketList from '@/components/pocket-setup/PocketList';
import DeletePocketModal from '@/components/pocket-setup/DeletePocketModal';
import MobileModal from '@/components/ui/MobileModal';
import { Check, Pencil, Plus, UserPlus } from '@/components/icons';

interface PocketSetupProps {
  onSuccess?: () => void;
  isModal?: boolean;
}

const PocketSetup: React.FC<PocketSetupProps> = ({ onSuccess, isModal = false }) => {
  const indicator = React.useId();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('pocketSetup');
  const tCommon = useTranslations('common');
  const tDashboard = useTranslations('dashboard');

  const [mode, setMode] = useState<'create' | 'join' | 'manage'>('create');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userPockets, setUserPockets] = useState<Pocket[]>([]);
  const [loadingPockets, setLoadingPockets] = useState(true);
  const [editing, setEditing] = useState(false);
  const [deletingPocketId, setDeletingPocketId] = useState<string | null>(null);
  const [confirmDeletePocket, setConfirmDeletePocket] = useState<Pocket | null>(null);

  const { user, userProfile, setUserProfile } = useAuthStore();
  const { setCurrentPocket } = usePocketStore();

  useEffect(() => {
    const loadUserPockets = async () => {
      if (!userProfile?.pocketIds || userProfile.pocketIds.length === 0) {
        setUserPockets([]);
        setMode('create');
        setLoadingPockets(false);
        return;
      }
      setLoadingPockets(true);
      try {
        const pockets = await Promise.all(userProfile.pocketIds.map(id => getPocket(id)));
        const validPockets = pockets.filter((p): p is Pocket => p !== null && !p.deleted);
        setUserPockets(validPockets);
        if (!isModal) setMode(validPockets.length > 0 ? 'manage' : 'create');
      } catch (err) {
        logger.error('Error loading user pockets', { error: err });
        setUserPockets([]);
      } finally {
        setLoadingPockets(false);
      }
    };
    loadUserPockets();
  }, [userProfile?.pocketIds, isModal]);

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
    if (!user || !userProfile || loading) return;
    setLoading(true);
    setError('');
    try {
      if (userProfile.currentPocketId !== pocket.id) {
        await updateUserProfile(user.uid, { currentPocketId: pocket.id });
        setUserProfile({ ...userProfile, currentPocketId: pocket.id });
      }
      setCurrentPocket(pocket);
      if (onSuccess) onSuccess();
      else router.push(`/${locale}/dashboard`);
    } catch (err) {
      logger.error('Error selecting pocket', { error: err });
      setError(tDashboard('switchError'));
    } finally {
      setLoading(false);
    }
  }, [user, userProfile, setUserProfile, setCurrentPocket, locale, router, onSuccess, loading, tDashboard]);

  const handleDeletePocket = useCallback(async () => {
    if (!confirmDeletePocket || !user) return;
    setDeletingPocketId(confirmDeletePocket.id);
    setError('');
    try {
      await deletePocket(confirmDeletePocket.id, user.uid);
      const updatedProfile = await getUserProfile(user.uid);
      if (updatedProfile) setUserProfile(updatedProfile);
      setUserPockets(userPockets.filter(p => p.id !== confirmDeletePocket.id));
      setConfirmDeletePocket(null);
      setEditing(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('deleteError'));
    } finally {
      setDeletingPocketId(null);
    }
  }, [confirmDeletePocket, user, userPockets, setUserProfile, t]);

  const changeMode = (next: typeof mode) => {
    setError('');
    setEditing(false);
    setMode(next);
  };

  const pocketForm = mode === 'join'
    ? <JoinPocketForm onSubmit={handleJoinPocket} isSubmitting={loading} error={error} />
    : <CreatePocketForm onSubmit={handleCreatePocket} isSubmitting={loading} error={error} />;

  const setupForm = (
    <>
      <div className="tab-toggle">
        {(['create', 'join'] as const).map(key => (
          <button key={key} type="button" onClick={() => changeMode(key)} disabled={loading}
            aria-pressed={mode === key} className={mode === key ? 'tt-btn active' : 'tt-btn'}>
            {mode === key && <TabMarker id={indicator} />}
            {key === 'create' ? <Plus size={14} /> : <UserPlus size={14} />}
            {t(key === 'create' ? 'createNew' : 'joinExisting')}
          </button>
        ))}
      </div>
      <motion.div key={mode} initial={{ opacity: 0, x: (mode === 'join' ? 12 : -12) * (locale === 'ar' ? -1 : 1) }}
        animate={{ opacity: 1, x: 0 }}>
        {pocketForm}
      </motion.div>
    </>
  );

  if (isModal) return <div style={{ padding: '1.5rem' }}>{setupForm}</div>;

  return (
    <div className="workspace">
      <WorkspaceNavigation page="pockets" />

      {/* Body */}
      {loadingPockets ? (
        <div className="setup-wrap workspace-setup" style={{ textAlign: 'center' }}>
          <LedgerSkeleton label={tCommon('loading')} count={3} />
        </div>
      ) : userPockets.length === 0 ? (
        // First-time setup
        <main className="setup-wrap workspace-setup">
          <h1 className="setup-h">{t('title')}</h1>
          <p className="setup-sub">{t('firstPocketSubtitle')}</p>

          {setupForm}
        </main>
      ) : (
        // Manage existing pockets
        <main className="workspace-page pockets-inner">
          <div className="page-top-row pockets-header">
            <div className="pockets-heading">
              <h1 className="pt-title">
                <span className="wide-label">{t('managePockets')}</span>
                <span className="compact-label">{t('myPockets')} <span className="pocket-count">({userPockets.length})</span></span>
              </h1>
              <div className="pt-sub wide-label">{t('manageCount', { count: userPockets.length })}</div>
              {user && userPockets.some(pocket => isActivePocketMember(pocket, user.uid)) && (
                <button type="button" className="btn pocket-edit" disabled={loading} onClick={() => setEditing(value => !value)}>
                  {editing ? <Check size={16} aria-hidden="true" /> : <Pencil size={16} aria-hidden="true" />}
                  {editing ? tCommon('done') : tCommon('edit')}
                </button>
              )}
            </div>
            <div className="page-actions">
              <button type="button" onClick={() => changeMode('join')} disabled={loading} className="btn btn-ghost" aria-haspopup="dialog">
                <UserPlus size={18} aria-hidden="true" />
                <span className="wide-label">{t('joinExisting')}</span>
                <span className="compact-label">{t('joinShort')}</span>
              </button>
              <button type="button" onClick={() => changeMode('create')} disabled={loading} className="btn btn-primary" aria-haspopup="dialog">
                <Plus size={18} aria-hidden="true" /> {t('newPocket')}
              </button>
            </div>
          </div>

          {error && mode === 'manage' && !confirmDeletePocket && <div className="alert alert-error" role="alert">{error}</div>}

          <PocketList
            pockets={userPockets}
            onSelect={handleSelectPocket}
            onDelete={pocket => { setError(''); setConfirmDeletePocket(pocket); }}
            userId={user?.uid}
            currentPocketId={userProfile?.currentPocketId}
            locale={locale}
            preferredCurrency={userProfile?.preferredCurrency}
            isLoading={loading}
            editing={editing}
          />
        </main>
      )}

      <MobileModal isOpen={!loadingPockets && userPockets.length > 0 && mode !== 'manage'}
        title={mode === 'create' ? t('createNewPocket') : t('joinPocket')}
        pending={loading} onClose={() => changeMode('manage')}>
        <div className="modal-body pocket-form">{pocketForm}</div>
      </MobileModal>

      <DeletePocketModal
        pocket={confirmDeletePocket}
        onConfirm={handleDeletePocket}
        onClose={() => { setError(''); setConfirmDeletePocket(null); }}
        error={error}
        isDeleting={deletingPocketId !== null}
      />
    </div>
  );
};

export default PocketSetup;
