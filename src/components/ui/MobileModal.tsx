'use client';

import React from 'react';
import { X } from '@/components/icons';
import FocusLock from 'react-focus-lock';
import { useTranslations } from 'next-intl';

interface MobileModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** @deprecated kept for backwards compat — modal is responsive by default */
  fullScreen?: boolean;
  showCloseButton?: boolean;
}

const MobileModal: React.FC<MobileModalProps> = ({
  isOpen, onClose, title, children, showCloseButton = true,
}) => {
  const tCommon = useTranslations('common');
  const titleId = React.useId();

  React.useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >
      <FocusLock returnFocus autoFocus>
        <dialog
          open
          className="modal-dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-head">
            <span id={titleId} className="modal-title">{title}</span>
            {showCloseButton && (
              <button type="button" onClick={onClose} className="modal-close" aria-label={tCommon('closeDialog')}>
                <X size={16} />
              </button>
            )}
          </div>
          {children}
        </dialog>
      </FocusLock>
    </div>
  );
};

export default MobileModal;
