'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { AlertTriangle, ArrowLeft, Download, LogOut, Trash2 } from '@/components/icons';
import { useAuthStore } from '@/store/authStore';
import { deleteUserAccountAndData, signOut, updateUserProfile } from '@/services/authService';
import { usePocketStore } from '@/store/pocketStore';
import { exportUserData } from '@/services/exportService';
import { setUserLocale } from '@/i18n/locale';
import { logger } from '@/lib/logger';
import LoadingSpinner from '@/components/LoadingSpinner';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
] as const;

type NameFormValues = { name: string };

const Profile: React.FC = () => {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('profile');
  const tC = useTranslations('common');
  const actions = useTranslations('dashboard.quickActions');
  const { user, userProfile, setUserProfile, signOut: clearAuth, loading } = useAuthStore();
  const { clearPocketData } = usePocketStore();

  const [selectedLang, setSelectedLang] = useState(userProfile?.preferredLanguage ?? locale);
  const [savingLang, setSavingLang] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [exporting, setExporting] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDeleteSection, setShowDeleteSection] = useState(false);

  const { register, handleSubmit, reset: resetName, formState: { errors, isSubmitting } } = useForm<NameFormValues>({
    defaultValues: { name: userProfile?.name ?? '' },
  });

  useEffect(() => {
    if (!loading && !user) router.replace(`/${locale}`);
  }, [loading, user, locale, router]);

  useEffect(() => {
    resetName({ name: userProfile?.name ?? '' });
    setSelectedLang(userProfile?.preferredLanguage ?? locale);
  }, [userProfile?.name, userProfile?.preferredLanguage, locale, resetName]);

  if (loading || !user || !userProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const initials = userProfile.name.split(' ').map(w => w[0] ?? '').join('').toUpperCase().slice(0, 2);

  const onSaveName = async (data: NameFormValues) => {
    try {
      await updateUserProfile(user.uid, { name: data.name.trim() });
      setUserProfile({ ...userProfile, name: data.name.trim() });
      toast.success(t('successName'));
    } catch (err) {
      logger.error('Error updating name', { error: err });
      toast.error(t('errorName'));
    }
  };

  const onSaveLanguage = async () => {
    setSavingLang(true);
    try {
      await updateUserProfile(user.uid, { preferredLanguage: selectedLang });
      setUserProfile({ ...userProfile, preferredLanguage: selectedLang });
      setUserLocale(selectedLang as 'en' | 'fr' | 'ar');
      toast.success(t('successLanguage'));
      router.replace(`/${selectedLang}/profile`);
    } catch (err) {
      logger.error('Error updating language', { error: err });
      toast.error(t('errorLanguage'));
    } finally {
      setSavingLang(false);
    }
  };

  const onDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE' || !deletePassword || deleteLoading) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteUserAccountAndData(deletePassword);
      clearPocketData();
      clearAuth();
      router.replace(`/${locale}`);
    } catch (err) {
      logger.error('Error deleting account', { error: err });
      const code = (err as { code?: string })?.code;
      setDeleteError(code === 'auth/invalid-credential' || code === 'auth/wrong-password' ? t('deletePasswordError') : t('deleteError'));
      setDeleteLoading(false);
    }
  };

  const onExport = async () => {
    setExporting(true);
    try {
      await exportUserData(user.uid);
      toast.success(actions('exportDataSuccess'));
    } catch (error) {
      logger.error('Error exporting profile data', { error });
      toast.error(actions('exportDataError'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <nav className="nav">
        <button
          type="button"
          onClick={() => router.push(`/${locale}/dashboard`)}
          className="btn btn-icon btn-ghost"
          aria-label={t('back')}
        >
          <ArrowLeft size={18} className="directional" />
        </button>
        <span className="nav-name">PairBudget</span>
        <div className="nav-spacer" />
        <button type="button" className="btn btn-ghost" onClick={async () => {
          try { await signOut(); router.replace('/' + locale); }
          catch { toast.error(t('signOutError')); }
        }}><LogOut size={18} /> {tC('signOut')}</button>
      </nav>

      <main className="ledger-main profile-main">
        <header className="profile-heading">
          <div className="profile-avatar" aria-hidden="true">{initials}</div>
          <div>
            <h1 className="pt-title">{t('title')}</h1>
            <p>{userProfile.email}</p>
          </div>
          <button type="button" className="btn btn-ghost profile-export" disabled={exporting} onClick={onExport}>
            <Download size={18} /> {actions('exportData')}
          </button>
        </header>

        {/* Edit name */}
        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', marginBottom: '1rem' }}>
            <h2 className="t-head" style={{ fontSize: '1rem' }}>{t('displayName')}</h2>
          </div>

          <form onSubmit={handleSubmit(onSaveName)}>
            <div className="field">
              <input
                id="profile-name"
                aria-label={t('displayName')}
                type="text"
                placeholder={t('namePlaceholder')}
                {...register('name', {
                  required: t('nameMinLength'),
                  minLength: { value: 2, message: t('nameMinLength') },
                  maxLength: { value: 40, message: t('nameMaxLength') },
                })}
                className="input-base"
              />
              {errors.name && (
                <p style={{ marginTop: '.4rem', fontSize: '.75rem', color: 'var(--red)' }}>{errors.name.message}</p>
              )}
            </div>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary" style={{ width: '100%' }}>
              {isSubmitting ? <LoadingSpinner size="sm" /> : t('saveNameBtn')}
            </button>
          </form>
        </div>

        {/* Language */}
        <div className="card card-padded">
          <h2 className="t-head" style={{ fontSize: '1rem', marginBottom: '1rem' }}>{t('language')}</h2>

          <div className="profile-languages">
            {LANGUAGES.map(lang => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLang(lang.code)}
                aria-pressed={selectedLang === lang.code}
                className={`role-opt ${selectedLang === lang.code ? 'sel' : ''}`}
                style={{ justifyContent: 'center', padding: '.7rem' }}
              >
                <span className="ro-name" style={{ fontSize: '.85rem' }}>{lang.label}</span>
              </button>
            ))}
          </div>

          <button type="button" onClick={onSaveLanguage} disabled={savingLang} className="btn btn-primary" style={{ width: '100%' }}>
            {savingLang ? <LoadingSpinner size="sm" /> : t('saveLanguageBtn')}
          </button>
        </div>

        {/* Danger Zone */}
        <div className="card" style={{ borderColor: 'var(--red-border)', overflow: 'hidden' }}>
          <button
            type="button"
            aria-expanded={showDeleteSection}
            onClick={() => { setShowDeleteSection(v => !v); setDeleteConfirm(''); setDeletePassword(''); setDeleteError(null); }}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '1rem 1.4rem', background: 'transparent', border: 'none', cursor: 'pointer',
              fontFamily: 'inherit', textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem' }}>
              <AlertTriangle size={18} style={{ color: 'var(--red)' }} />
              <div>
                <p style={{ fontFamily: 'var(--f-body)', fontWeight: 700, color: 'var(--red)' }}>{t('deleteAccount')}</p>
                <p style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>{t('deleteAccountDesc')}</p>
              </div>
            </div>
            <span style={{ color: 'var(--red)', fontSize: '1.2rem' }}>{showDeleteSection ? '−' : '+'}</span>
          </button>

          {showDeleteSection && (
            <div style={{ padding: '0 1.4rem 1.4rem', borderTop: '1px solid var(--red-border)', paddingTop: '1rem' }}>
              <p style={{ fontSize: '.85rem', color: 'var(--text-muted)', marginBottom: '.85rem' }}>
                {t('deleteWarning')} <strong>{t('cannotUndo')}</strong>
              </p>

              {deleteError && <div className="alert alert-error" style={{ marginBottom: '.85rem' }}>{deleteError}</div>}

              <div className="field">
                <label htmlFor="delete-confirm" className="field-label">{t('deleteConfirmLabel')}</label>
                <input
                  id="delete-confirm"
                  type="text"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value.toUpperCase())}
                  disabled={deleteLoading}
                  placeholder="DELETE"
                  className="input-base"
                  style={{ textAlign: 'center', fontFamily: 'var(--f-head)', letterSpacing: '.1em' }}
                />
              </div>

              <div className="field">
                <label htmlFor="delete-password" className="field-label">{t('deletePassword')}</label>
                <input id="delete-password" type="password" autoComplete="current-password" className="input-base"
                  value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} disabled={deleteLoading} />
              </div>
              <button
                type="button"
                onClick={onDeleteAccount}
                disabled={deleteLoading || !deletePassword || deleteConfirm !== 'DELETE'}
                className="btn btn-red-solid"
                style={{ width: '100%' }}
              >
                {deleteLoading ? <LoadingSpinner size="sm" /> : (
                  <>
                    <Trash2 size={14} />
                    <span>{tC('delete')}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Profile;
