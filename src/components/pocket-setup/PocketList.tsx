'use client';

import React from 'react';
import { motion } from 'motion/react';
import { easeOut, useReduced } from '@/components/ui/Motion';
import { ArrowRight, PairBudgetMark, Trash2 } from '@/components/icons';
import { useTranslations } from 'next-intl';
import { formatCurrency, formatDate, moneyTone } from '@/lib/utils';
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
}

const PocketList: React.FC<PocketListProps> = ({
  pockets, onSelect, onDelete, userId, currentPocketId, locale, preferredCurrency, isLoading,
}) => {
  const minimize = useReduced();
  const t = useTranslations('pocketSetup');

  return (
    <ul className="pocket-list">
      {pockets.map((pocket, index) => {
        const tone = moneyTone(pocket.balance);
        const current = pocket.id === currentPocketId;
        return (
          <motion.li key={pocket.id} className="pocket-list-row" layout={minimize ? false : 'position'}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .2, ease: easeOut, delay: Math.min(index, 4) * .035 }}>
            <span className="pocket-list-icon" aria-hidden="true"><PairBudgetMark size={22} /></span>
            <div className="pocket-list-info">
              <h2 dir="auto" id={`pocket-${pocket.id}`}>{pocket.name}</h2>
              <div className="pocket-list-meta">
                <span>{t('memberCount', { count: pocket.participants.length })}</span>
                <span>{formatDate(pocket.createdAt, locale)}</span>
                {current && <span className="pocket-current">{t('status.current')}</span>}
              </div>
            </div>
            <div className="pocket-list-balance" data-money={tone}>
              <span>{t('balance')}</span>
              <bdi>{formatCurrency(pocket.balance, { locale, currency: preferredCurrency })}</bdi>
              {tone === 'negative' && <span className="pocket-overdrawn">{t('status.overdrawn')}</span>}
            </div>
            <div className="pocket-list-actions">
              {onDelete && userId && pocket.roles[userId] === 'provider' && (
                <button type="button" onClick={() => onDelete(pocket)} className="btn btn-icon btn-text text-danger"
                  aria-label={t('deletePocketNamed', { name: pocket.name })}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              )}
              <button type="button" onClick={() => onSelect(pocket)} disabled={isLoading}
                aria-describedby={`pocket-${pocket.id}`} className="btn btn-ghost">
                {t('openDashboard')} <ArrowRight size={16} className="directional" aria-hidden="true" />
              </button>
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
};

export default PocketList;
