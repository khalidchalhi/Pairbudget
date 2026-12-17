'use client';

import React from 'react';
import { Check, PocketCardIcon } from '@/components/icons';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/store/authStore';
import { formatCurrency, moneyTone } from '@/lib/utils';
import { Pocket } from '@/types';
import MobileModal from '@/components/ui/MobileModal';
import { logger } from '@/lib/logger';

interface MobilePocketSheetProps {
  isOpen: boolean;
  onClose: () => void;
  pockets: Pocket[];
  currentPocketId: string | undefined;
  onSelect: (pocket: Pocket) => Promise<void>;
}

const MobilePocketSheet: React.FC<MobilePocketSheetProps> = ({
  isOpen, onClose, pockets, currentPocketId, onSelect,
}) => {
  const locale = useLocale();
  const tDashboard = useTranslations('dashboard');
  const { userProfile } = useAuthStore();
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState(false);

  if (!isOpen) return null;

  const handleSelect = async (pocket: Pocket) => {
    if (pocket.id === currentPocketId) { onClose(); return; }
    if (loadingId) return;
    setLoadingId(pocket.id);
    setFailed(false);
    try {
      await onSelect(pocket);
      onClose();
    } catch (error) {
      logger.warn('Could not switch pockets', { error });
      setFailed(true);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <MobileModal isOpen={isOpen} onClose={() => { setFailed(false); onClose(); }}
      title={tDashboard('modals.switchPocket')} pending={loadingId !== null}>
      <div className="modal-body sheet-body">
          {failed && <p role="alert" className="alert alert-error">{tDashboard('switchError')}</p>}
          {pockets.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0' }}>{tDashboard('noPocketsAvailable')}</p>
          ) : (
            pockets.map(pocket => {
              const isCurrent = pocket.id === currentPocketId;
              const isLoading = loadingId === pocket.id;
              return (
                <button
                  key={pocket.id}
                  type="button"
                  onClick={() => handleSelect(pocket)}
                  disabled={!!loadingId}
                  aria-current={isCurrent ? true : undefined}
                  className={`sheet-row ${isCurrent ? 'active' : ''}`}
                >
                  <div className="sheet-row-ico"><PocketCardIcon /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="sheet-row-name">{pocket.name}</div>
                    <div className="sheet-row-sub">
                      {tDashboard('memberCount', { count: pocket.participants.length })} ·{' '}
                      <bdi data-money={moneyTone(pocket.balance)}>
                        {formatCurrency(pocket.balance, { locale, currency: userProfile?.preferredCurrency })}
                      </bdi>
                    </div>
                  </div>
                  {isLoading ? (
                    <div className="spinner-circle" style={{ width: 18, height: 18, flexShrink: 0 }} />
                  ) : isCurrent ? (
                    <Check size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                  ) : null}
                </button>
              );
            })
          )}
      </div>
    </MobileModal>
  );
};

export default MobilePocketSheet;
