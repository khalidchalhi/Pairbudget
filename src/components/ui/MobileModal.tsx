'use client';

import React from 'react';
import { X } from '@/components/icons';
import FocusLock from 'react-focus-lock';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { easeOut } from '@/components/ui/Motion';
import { useTranslations } from 'next-intl';

interface MobileModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** @deprecated kept for backwards compat — modal is responsive by default */
  fullScreen?: boolean;
  showCloseButton?: boolean;
  pending?: boolean;
}

const DialogPanel: React.FC<MobileModalProps> = ({
  onClose, title, children, showCloseButton = true, pending = false,
}) => {
  const isOpen = useIsPresent();
  const [sheet] = React.useState(() => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches);
  const tCommon = useTranslations('common');
  const titleId = React.useId();

  React.useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pending) onClose();
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [isOpen, onClose, pending]);

  React.useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [isOpen]);

  return (
    <motion.div
      className="modal-overlay motion-overlay"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: isOpen ? .16 : .12, ease: easeOut }}
      onClick={pending || !isOpen ? undefined : onClose}
      inert={!isOpen}
      aria-hidden={!isOpen}
    >
      <FocusLock returnFocus autoFocus disabled={!isOpen}>
        <motion.dialog
          open
          className="modal-dialog"
          initial={sheet ? { y: '100%' } : { y: 10, scale: .965 }}
          animate={{ y: 0, scale: 1 }}
          transition={{ duration: sheet ? .26 : .2, ease: easeOut }}
          exit={{ y: sheet ? '100%' : 6, scale: sheet ? 1 : .98, transition: { duration: .15, ease: easeOut } }}
          aria-modal="true"
          aria-labelledby={titleId}
          aria-busy={pending}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-head">
            <span id={titleId} className="modal-title">{title}</span>
            {showCloseButton && (
              <button type="button" onClick={onClose} disabled={pending} className="modal-close" aria-label={tCommon('closeDialog')}>
                <X size={16} />
              </button>
            )}
          </div>
          {children}
        </motion.dialog>
      </FocusLock>
    </motion.div>
  );
};

const MobileModal: React.FC<MobileModalProps> = props => (
  <AnimatePresence>{props.isOpen && <DialogPanel {...props} />}</AnimatePresence>
);

export default MobileModal;
