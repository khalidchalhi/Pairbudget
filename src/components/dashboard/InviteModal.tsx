'use client';

import React, { useState } from 'react';
import { Check, Copy } from '@/components/icons';
import { useTranslations } from 'next-intl';
import MobileModal from '@/components/ui/MobileModal';
import { IconSwap } from '@/components/ui/Motion';
import { motion } from 'motion/react';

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
  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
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
              <button type="button" onClick={handleCopy} className="btn btn-icon btn-ghost invite-copy-button" aria-label={tDashboard('invite.copyLink')}>
                <IconSwap state={copied}>{copied ? <Check size={18} /> : <Copy size={18} />}</IconSwap>
                {copied && Array.from({ length: 6 }, (_, i) => (
                  <motion.i key={i} aria-hidden="true" initial={{ opacity: 1 }}
                    animate={{ opacity: 0, x: 19 * Math.cos(i * Math.PI / 3), y: 19 * Math.sin(i * Math.PI / 3) }}
                    transition={{ duration: .36 }} />
                ))}
              </button>
            </div>
            <span className="sr-only" role="status">{copied && tDashboard('invite.copied')}</span>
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
