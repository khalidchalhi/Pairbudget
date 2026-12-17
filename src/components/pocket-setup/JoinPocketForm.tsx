'use client';

import React, { useState } from 'react';
import { Message, UserPlus } from '@/components/icons';
import { useTranslations } from 'next-intl';
import LoadingSpinner from '@/components/LoadingSpinner';
import RoleSelector from '@/components/pocket-setup/RoleSelector';
import { InputProgress } from '@/components/ui/Motion';
import { UserRole } from '@/types';

interface JoinPocketFormProps {
  onSubmit: (code: string, role: UserRole) => Promise<void>;
  isSubmitting: boolean;
  error?: string;
  prefillCode?: string;
}

const normalizeCode = (v: string) => {
  const compact = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return compact.length > 3 ? `${compact.slice(0, 3)}-${compact.slice(3)}` : compact;
};

const JoinPocketForm: React.FC<JoinPocketFormProps> = ({ onSubmit, isSubmitting, error, prefillCode = '' }) => {
  const t = useTranslations('pocketSetup');
  const [inviteCode, setInviteCode] = useState(prefillCode ? normalizeCode(prefillCode) : '');
  const [role, setRole] = useState<UserRole>('provider');
  const [codeError, setCodeError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = inviteCode.replace(/-/g, '');
    if (!/^[A-Z0-9]{6}$/.test(raw)) {
      setCodeError(t('inviteCodeInvalid'));
      return;
    }
    setCodeError('');
    await onSubmit(raw, role);
  };

  return (
    <div>
      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="invite-code" className="field-label">{t('inviteCode')}</label>
          <div className="input-wrap">
            <Message />
            <input
              id="invite-code"
              type="text"
              value={inviteCode}
              onChange={(e) => { setInviteCode(normalizeCode(e.target.value)); setCodeError(''); }}
              placeholder="PB-XXXXXX"
              required
              className="input-base with-icon"
              style={{ textTransform: 'uppercase', letterSpacing: '.1em', textAlign: 'center', fontFamily: 'var(--f-head)' }}
            />
          </div>
          <InputProgress value={inviteCode} />
          {codeError && <p style={{ marginTop: '.4rem', fontSize: '.75rem', color: 'var(--red)' }}>{codeError}</p>}
        </div>

        <span className="field-label" style={{ display: 'block', marginBottom: '.65rem' }}>{t('yourRole')}</span>
        <RoleSelector value={role} onChange={setRole} />

        <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
          {isSubmitting ? <LoadingSpinner size="sm" /> : (
            <>
              <UserPlus size={15} />
              <span>{t('joinPocket')}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default JoinPocketForm;
