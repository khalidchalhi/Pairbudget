'use client';

import React, { useEffect, useState } from 'react';
import MobileModal from '@/components/ui/MobileModal';
import { InputProgress } from '@/components/ui/Motion';
import { AlertTriangle, Trash2 } from '@/components/icons';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useTranslations } from 'next-intl';
import { Pocket } from '@/types';

interface DeletePocketModalProps {
  pocket: Pocket | null;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  isDeleting: boolean;
  error?: string;
}

const DeletePocketModal: React.FC<DeletePocketModalProps> = ({ pocket, onConfirm, onClose, isDeleting, error }) => {
  const t = useTranslations('pocketSetup');
  const tC = useTranslations('common');
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => { if (!pocket) setConfirmText(''); }, [pocket]);

  const handleClose = () => { setConfirmText(''); onClose(); };

  return (
    <MobileModal isOpen={Boolean(pocket)} title={t('deletePocketConfirm')} onClose={handleClose} pending={isDeleting}>
      <div className="modal-body">
        <p className="delete-pocket-name"><AlertTriangle size={18} aria-hidden="true" /><bdi>{pocket?.name}</bdi></p>
        <p style={{ fontSize: '.875rem', color: 'var(--text-mid)', marginBottom: '.5rem' }}>{t('deletePocketWarning')}</p>
        <label className="field-label" htmlFor="delete-pocket-confirm">{t('deleteConfirmText')}</label>
        <input
          id="delete-pocket-confirm" type="text" disabled={isDeleting}
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
          className="input-base"
          style={{ textAlign: 'center', fontFamily: 'var(--f-head)', letterSpacing: '.1em' }}
        />
        <InputProgress value={confirmText} confirmation />
        {error && <p className="alert alert-error" role="alert">{error}</p>}
      </div>
      <div className="modal-footer">
        <button type="button" onClick={handleClose} disabled={isDeleting} className="btn btn-ghost">{tC('cancel')}</button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={confirmText !== 'DELETE' || isDeleting}
          className="btn btn-red-solid"
        >
          {isDeleting ? <LoadingSpinner size="sm" /> : (
            <>
              <Trash2 size={14} />
              <span>{t('deletePocket')}</span>
            </>
          )}
        </button>
      </div>
    </MobileModal>
  );
};

export default DeletePocketModal;
