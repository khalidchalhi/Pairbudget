'use client';

import React, { useState } from 'react';
import { Plus, PocketCardIcon, X } from '@/components/icons';
import { useTranslations } from 'next-intl';
import LoadingSpinner from '@/components/LoadingSpinner';
import RoleSelector from '@/components/pocket-setup/RoleSelector';
import { UserRole } from '@/types';

interface CreatePocketFormProps {
  onSubmit: (name: string, role: UserRole) => Promise<void>;
  isSubmitting: boolean;
  error?: string;
  onCancel?: () => void;
}

const NAME_MIN = 3;
const NAME_MAX = 50;

const CreatePocketForm: React.FC<CreatePocketFormProps> = ({ onSubmit, isSubmitting, error, onCancel }) => {
  const t = useTranslations('pocketSetup');
  const tCommon = useTranslations('common');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('provider');
  const [nameError, setNameError] = useState('');

  const validate = (v: string) => {
    const trimmed = v.trim();
    if (trimmed.length < NAME_MIN) return t('nameMin', { min: NAME_MIN });
    if (trimmed.length > NAME_MAX) return t('nameMax', { max: NAME_MAX });
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate(name);
    if (err) { setNameError(err); return; }
    setNameError('');
    await onSubmit(name.trim(), role);
  };

  return (
    <div>
      {onCancel && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h3 className="t-head" style={{ fontSize: '1.1rem' }}>{t('createNewPocket')}</h3>
          <button type="button" onClick={onCancel} className="modal-close" aria-label={tCommon('close')}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="pocket-name" className="field-label">{t('pocketName')}</label>
          <div className="input-wrap">
            <PocketCardIcon />
            <input
              id="pocket-name"
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setNameError(validate(e.target.value)); }}
              placeholder={t('pocketNamePlaceholder')}
              maxLength={NAME_MAX}
              required
              className="input-base with-icon"
            />
          </div>
          {nameError && <p style={{ marginTop: '.4rem', fontSize: '.75rem', color: 'var(--red)' }}>{nameError}</p>}
        </div>

        <span className="field-label" style={{ display: 'block', marginBottom: '.65rem' }}>{t('yourRole')}</span>
        <RoleSelector value={role} onChange={setRole} />

        <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
          {isSubmitting ? <LoadingSpinner size="sm" /> : (
            <>
              <Plus size={15} />
              <span>{t('createPocket')}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default CreatePocketForm;
