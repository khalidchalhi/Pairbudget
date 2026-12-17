'use client';

import React from 'react';
import { motion } from 'motion/react';
import { easeOut, useReduced } from '@/components/ui/Motion';
import { ArrowRight, Check, PairBudgetMark, Trash2, Users } from '@/components/icons';
import { useTranslations } from 'next-intl';
import { formatCurrency, formatDate, moneyTone } from '@/lib/utils';
import { isActivePocketMember } from '@/lib/pocketPermissions';
import { Pocket } from '@/types';

interface PocketListProps {
  pockets: Pocket[];
  onSelect: (pocket: Pocket) => void;
  onDelete?: (pocket: Pocket) => void;
  userId?: string;
  currentPocketId?: string;
  locale: string;
  preferredCurrency?: string;
  isLoading: boolean;
  editing?: boolean;
}

const PocketList: React.FC<PocketListProps> = ({
  pockets, onSelect, onDelete, userId, currentPocketId, locale, preferredCurrency, isLoading, editing = false,
}) => {
  const minimize = useReduced();
  const t = useTranslations('pocketSetup');
  const shortDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <ul className="pocket-list" data-editing={editing} aria-busy={isLoading}>
      {pockets.map((pocket, index) => {
        const tone = moneyTone(pocket.balance);
        const current = pocket.id === currentPocketId;
        const timestamp = formatDate(pocket.createdAt, locale);
        return (
          <motion.li key={pocket.id} className="pocket-list-row" layout={minimize ? false : 'position'}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .2, ease: easeOut, delay: Math.min(index, 4) * .035 }}>
            <span className="pocket-list-icon" aria-hidden="true"><PairBudgetMark size={22} /></span>
            <div className="pocket-list-info">
              <div className="pocket-list-title">
                <h2 id={`pocket-${pocket.id}`}><bdi>{pocket.name}</bdi></h2>
                {current && (
                  <span className="pocket-current">
                    <Check size={15} variant="Bold" aria-hidden="true" />
                    <span className="wide-label">{t('status.current')}</span>
                    <span className="compact-label">{t('status.currentShort')}</span>
                  </span>
                )}
              </div>
              <div className="pocket-list-meta">
                <span><Users size={14} aria-hidden="true" />{t('memberCount', { count: pocket.participants.length })}</span>
                <time dateTime={pocket.createdAt.toISOString()} title={timestamp}>
                  <span className="wide-label">{timestamp}</span>
                  <span className="compact-label">{shortDate.format(pocket.createdAt)}</span>
                </time>
              </div>
            </div>
            <div className="pocket-list-balance" id={`balance-${pocket.id}`} data-money={tone}>
              <span className="balance-label">{t('balance')}</span>
              <bdi>{formatCurrency(pocket.balance, { locale, currency: preferredCurrency })}</bdi>
              {tone === 'negative' && <span className="pocket-overdrawn">{t('status.overdrawn')}</span>}
            </div>
            <div className="pocket-list-actions">
              {onDelete && userId && isActivePocketMember(pocket, userId) && (
                <button type="button" onClick={() => onDelete(pocket)} disabled={isLoading} className="btn btn-icon btn-text text-danger pocket-delete"
                  aria-label={t('deletePocketNamed', { name: pocket.name })}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              )}
              <button type="button" onClick={() => onSelect(pocket)} disabled={isLoading}
                aria-labelledby={`open-${pocket.id} pocket-${pocket.id}`} aria-current={current || undefined}
                aria-describedby={`balance-${pocket.id}`} className="btn btn-ghost pocket-open">
                <span id={`open-${pocket.id}`}>{t('openDashboard')}</span>
                <ArrowRight size={18} className="directional" aria-hidden="true" />
              </button>
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
};

export default PocketList;
