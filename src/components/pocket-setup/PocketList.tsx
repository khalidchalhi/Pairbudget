'use client';

import React from 'react';
import { ArrowRight, PairBudgetMark, Trash2 } from '@/components/icons';
import { useTranslations } from 'next-intl';
import { formatCurrency, formatDate } from '@/lib/utils';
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
  const t = useTranslations('pocketSetup');

  return (
    <ul className="pocket-list">
      {pockets.map((pocket) => {
        const negative = pocket.balance < 0;
        const current = pocket.id === currentPocketId;
        return (
          <li key={pocket.id} className="pocket-list-row">
            <span className="pocket-list-icon" aria-hidden="true"><PairBudgetMark size={22} /></span>
            <div className="pocket-list-info">
              <h2 dir="auto" id={`pocket-${pocket.id}`}>{pocket.name}</h2>
              <div className="pocket-list-meta">
                <span>{t('memberCount', { count: pocket.participants.length })}</span>
                <span>{formatDate(pocket.createdAt, locale)}</span>
                {current && <span className="pocket-current">{t('status.current')}</span>}
              </div>
            </div>
            <div className="pocket-list-balance">
              <span>{t('balance')}</span>
              <bdi className={negative ? 'text-danger' : undefined}>{formatCurrency(pocket.balance, { locale, currency: preferredCurrency })}</bdi>
              {negative && <span className="pocket-overdrawn">{t('status.overdrawn')}</span>}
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
          </li>
        );
      })}
    </ul>
  );
};

export default PocketList;
