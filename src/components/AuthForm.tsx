'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/store/authStore';
import { signIn, signUp } from '@/services/authService';
import { clearAuthCache } from '@/lib/utils';
import { ArrowRight, Check, ChevronLeft, Eye, EyeOff, Globe, Lock, Mail, PairBudgetMark, User } from '@/components/icons';
import { motion } from 'motion/react';
import { IconSwap } from '@/components/ui/Motion';
import LoadingSpinner from './LoadingSpinner';
import WaitingOverlay from './ui/WaitingOverlay';
import { logger } from '@/lib/logger';

const passwordRules = [
  ['passwordLength', (value: string) => value.length >= 12],
  ['passwordCase', (value: string) => /[a-z]/.test(value) && /[A-Z]/.test(value)],
  ['passwordDigit', (value: string) => /\d/.test(value)],
  ['passwordSymbol', (value: string) => /[^A-Za-z0-9]/.test(value)],
] as const;

interface AuthFormProps {
  mode: 'login' | 'signup';
  onToggleMode: () => void;
  onBack?: () => void;
}

export default function AuthForm({ mode, onToggleMode, onBack }: AuthFormProps) {
  const locale = useLocale();
  const router = useRouter();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    preferredLanguage: locale,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [success, setSuccess] = useState('');

  const { setUser, setUserProfile } = useAuthStore();
  const t = useTranslations('auth');
  const tLanding = useTranslations('landing');

  useEffect(() => {
    setFormData(prev => ({ ...prev, preferredLanguage: locale }));
  }, [locale]);

  useEffect(() => { setError(''); setSuccess(''); }, [mode]);

  const getErrorMessage = (e: unknown): { code: string; message: string } => {
    if (typeof e !== 'object' || e === null) return { code: 'unknown', message: t('errors.unexpected') };
    const err = e as { code?: string; message?: string };
    if (!err.code) return { code: 'unknown', message: t('errors.unexpected') };
    switch (err.code) {
      case 'auth/email-already-in-use': return { code: err.code, message: t('errors.emailInUse') };
      case 'auth/weak-password': return { code: err.code, message: t('errors.weakPassword') };
      case 'auth/invalid-email': return { code: err.code, message: t('errors.invalidEmail') };
      case 'auth/user-not-found': return { code: err.code, message: t('errors.userNotFound') };
      case 'auth/wrong-password': return { code: err.code, message: t('errors.wrongPassword') };
      case 'auth/too-many-requests': return { code: err.code, message: t('errors.tooManyRequests') };
      case 'auth/user-disabled': return { code: err.code, message: t('errors.userDisabled') };
      case 'auth/operation-not-allowed': return { code: err.code, message: t('errors.operationNotAllowed') };
      case 'auth/invalid-credential': return { code: err.code, message: t('errors.invalidCredential') };
      case 'auth/network-request-failed': return { code: err.code, message: t('errors.network') };
      default: return { code: err.code, message: t('errors.unexpected') };
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setErrorCode('');

    if (mode === 'signup' && !agreeToTerms) { setError(t('errors.acceptTerms')); return; }
    if (mode === 'signup' && formData.password !== formData.confirmPassword) { setError(t('errors.passwordMismatch')); return; }
    if (mode === 'signup' && !passwordRules.every(([, test]) => test(formData.password))) { setError(t('errors.passwordPolicy')); return; }
    if (!formData.email.trim()) { setError(t('errors.emailRequired')); return; }
    if (!formData.password.trim()) { setError(t('errors.passwordRequired')); return; }
    if (mode === 'signup' && !formData.name.trim()) { setError(t('errors.nameRequired')); return; }

    setIsLoading(true);
    try {
      if (mode === 'signup') {
        const { user, userProfile } = await signUp(formData.email, formData.password, formData.name, formData.preferredLanguage);
        setUser(user);
        setUserProfile(userProfile);
        setSuccess(t('success.accountCreated'));
      } else {
        const user = await signIn(formData.email, formData.password);
        setUser(user);
        setSuccess(t('success.welcomeBack'));
      }
    } catch (err: unknown) {
      logger.error('Auth error', { error: err });
      const parsed = getErrorMessage(err);
      setErrorCode(parsed.code);
      setError(parsed.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (error) setError('');
    if (success) setSuccess('');
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleClearCacheAndRetry = () => {
    clearAuthCache();
    setError(''); setErrorCode('');
    setSuccess(t('success.cacheCleared'));
    setFormData({ email: '', password: '', confirmPassword: '', name: '', preferredLanguage: locale });
  };

  return (
    <div className="signin-split">
      {/* Left brand panel */}
      <div className="signin-left">
        <button type="button" className="sl-back" onClick={onBack ?? (() => router.push('/' + locale))}>
          <ChevronLeft className="directional" />
          {t('backHome')}
        </button>
        <div className="sl-content">
          <div className="sl-logo">
            <div className="sl-mark"><PairBudgetMark /></div>
            <span className="sl-brand">PairBudget</span>
          </div>
          <p className="sl-headline">{tLanding('headline')}</p>
        </div>
        <PairBudgetMark className="signin-brandmark" size={320} />
      </div>

      {/* Right form panel */}
      <main className="signin-right">
        <motion.div key={mode} className="auth-box"
          initial={{ opacity: 0, x: (mode === 'login' ? -12 : 12) * (locale === 'ar' ? -1 : 1) }}
          animate={{ opacity: 1, x: 0 }}>
          <h1 className="auth-title">
            {mode === 'login' ? t('signIn') : t('signUp')}
          </h1>
          <p className="auth-sub">
            {mode === 'login' ? t('description.login') : t('description.signup')}
          </p>

          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 600 }}>{error}</p>
                {errorCode === 'auth/email-already-in-use' && (
                  <button type="button" onClick={onToggleMode} style={{ marginTop: '.4rem', background: 'none', border: 'none', color: 'var(--red)', textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem' }}>
                    {t('signInInstead')}
                  </button>
                )}
                {['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password', 'auth/too-many-requests', 'unknown'].includes(errorCode) && (
                  <button type="button" onClick={handleClearCacheAndRetry} style={{ marginTop: '.4rem', background: 'none', border: 'none', color: 'var(--red)', textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem' }}>
                    {t('clearCacheRetry')}
                  </button>
                )}
              </div>
            </div>
          )}

          {success && (
            <div className="alert alert-success" style={{ marginBottom: '1rem' }}>
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <>
                <div className="field">
                  <label htmlFor="auth-name" className="field-label">{t('name')}</label>
                  <div className="input-wrap">
                    <User />
                    <input
                      type="text" id="auth-name" name="name" placeholder={t('name')} required
                      value={formData.name} onChange={handleInputChange}
                      className="input-base with-icon"
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="auth-language" className="field-label">{t('preferredLanguage')}</label>
                  <div className="input-wrap">
                    <Globe />
                    <select
                      id="auth-language" name="preferredLanguage" value={formData.preferredLanguage} onChange={handleInputChange}
                      className="input-base with-icon"
                    >
                      <option value="en">{t('languages.en')}</option>
                      <option value="fr">{t('languages.fr')}</option>
                      <option value="ar">{t('languages.ar')}</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="auth-email" className="field-label">{t('email')}</label>
              <div className="input-wrap">
                <Mail />
                <input
                  type="email" id="auth-email" name="email" placeholder="you@example.com" required
                  value={formData.email} onChange={handleInputChange}
                  className="input-base with-icon"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="auth-password" className="field-label">{t('password')}</label>
              <div className="input-wrap">
                <Lock />
                <input
                  type={showPassword ? 'text' : 'password'} id="auth-password" name="password" placeholder="••••••••" required
                  value={formData.password} onChange={handleInputChange}
                  className="input-base with-icon"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  aria-describedby={mode === 'signup' ? 'password-rules' : undefined}
                  style={{ paddingInlineEnd: '3rem' }}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  aria-label={t(showPassword ? 'hidePassword' : 'showPassword')} aria-controls="auth-password" className="password-visibility">
                  <IconSwap state={showPassword}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</IconSwap>
                </button>
              </div>
              {mode === 'signup' && (
                <ul className="password-rules" id="password-rules">
                  {passwordRules.map(([key, test]) => {
                    const met = test(formData.password);
                    return (
                      <li key={key} data-met={met}>
                        <span aria-hidden="true">
                          <motion.span initial={false} animate={{ opacity: met ? 1 : 0, scale: met ? 1 : .7 }}>
                            <Check size={13} />
                          </motion.span>
                        </span>
                        {t(key)}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="auth-confirmPassword" className="field-label">{t('confirmPassword')}</label>
                <div className="input-wrap">
                  <Lock />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'} id="auth-confirmPassword" name="confirmPassword" placeholder="••••••••" required
                    value={formData.confirmPassword} onChange={handleInputChange}
                    className="input-base with-icon"
                    autoComplete="new-password" style={{ paddingInlineEnd: '3rem' }}
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={t(showConfirmPassword ? 'hidePassword' : 'showPassword')} aria-controls="auth-confirmPassword" className="password-visibility">
                    <IconSwap state={showConfirmPassword}>{showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}</IconSwap>
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '.6rem', marginBottom: '1.1rem', fontSize: '.8125rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                <input
                  type="checkbox" id="terms" checked={agreeToTerms} onChange={(e) => setAgreeToTerms(e.target.checked)}
                  style={{ marginTop: '.2rem', accentColor: 'var(--primary)' }}
                />
                <label htmlFor="terms">
                  {t('agreeToTermsPrefix')}{' '}
                  <a href={`/${locale}/terms`} style={{ color: 'var(--primary)', fontWeight: 700 }}>{t('termsOfService')}</a>{' '}
                  {t('and')}{' '}
                  <a href={`/${locale}/privacy`} style={{ color: 'var(--primary)', fontWeight: 700 }}>{t('privacyPolicy')}</a>
                </label>
              </div>
            )}

            <button
              type="submit" disabled={isLoading || (mode === 'signup' && !agreeToTerms)}
              className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '.25rem' }}
            >
              {isLoading ? <LoadingSpinner size="sm" /> : <>{mode === 'login' ? t('signIn') : t('signUp')} <ArrowRight className='directional' size={18} /></>}
            </button>
          </form>

          <div className="auth-footer">
            {mode === 'login' ? t('dontHaveAccount') : t('alreadyHaveAccount')}{' '}
            <button type="button" onClick={onToggleMode}>
              {mode === 'login' ? t('signUp') : t('signIn')}
            </button>
          </div>
        </motion.div>
      </main>

      <WaitingOverlay
        isVisible={isLoading}
        label={mode === 'login' ? t('loading.signingIn') : t('loading.creatingAccount')}
      />
    </div>
  );
}
