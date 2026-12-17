'use client';

import React, { useState } from 'react';
import { Check, Copy } from '@/components/icons';
import { useTranslations } from 'next-intl';
import MobileModal from '@/components/ui/MobileModal';

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  inviteCode: string;
  inviteLink: string;
}

const InviteModal: React.FC<InviteModalProps> = ({ isOpen, onClose, inviteCode, inviteLink }) => {
  const tDashboard = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const handleCopy = async () => {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <MobileModal isOpen={isOpen} onClose={onClose} title={tDashboard('quickActions.invitePartner')}>
      <div className="modal-body">
        <div className="invite-content">
          <p>{tDashboard('invite.body')}</p>
          <div>
            <label className="field-label" htmlFor="invite-address">{tDashboard('invite.linkLabel')}</label>
            <div className="invite-copy">
              <input id="invite-address" className="input-base" value={inviteLink} readOnly dir="ltr"
                onFocus={(event) => event.currentTarget.select()} />
              <button type="button" onClick={handleCopy} className="btn btn-icon btn-ghost" aria-label={tDashboard('invite.copyLink')}>
                {copied ? <Check size={18} /> : <Copy size={18} />}
              </button>
            </div>
          </div>
          {copyFailed && <p role="status">{tDashboard('invite.copyFailed')}</p>}
          <p>{tDashboard('invite.codeLabel')} <strong dir="ltr">{inviteCode}</strong></p>
        </div>
        <button type="button" onClick={onClose} className="btn btn-ghost" style={{ width: '100%' }}>{tCommon('close')}</button>
      </div>
    </MobileModal>
  );
};

export default InviteModal;
