'use client';

import React from 'react';
import { ArrowRight, PairBudgetMark, Trash2 } from '@/components/icons';
import { useTranslations } from 'next-intl';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Pocket } from '@/types';

interface PocketListProps {
  pockets: Pocket[];
  onSelect: (pocket: Pocket) => void;
  onDelete: (pocket: Pocket) => void;
  userId?: string;
  locale: string;
  preferredCurrency?: string;
  isLoading: boolean;
}

const PocketList: React.FC<PocketListProps> = ({
  pockets, onSelect, onDelete, userId, locale, preferredCurrency, isLoading,
}) => {
  const t = useTranslations('pocketSetup');

  return (
    <div className="pockets-grid">
      {pockets.map((pocket) => {
        const negative = pocket.balance < 0;
        return (
          <div key={pocket.id} className="pc">
            <div className="pc-top">
              <div className="pc-ico"><PairBudgetMark /></div>
              <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center' }}>
                {negative && <span className="tag tag-red">{t('status.overdrawn')}</span>}
                {userId && pocket.roles[userId] === 'provider' && (
                  <button type="button" onClick={() => onDelete(pocket)} className="btn btn-icon btn-text"
                    aria-label={t('deletePocketNamed', { name: pocket.name })}>
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            </div>
            <h2 className="pc-name" dir="auto">{pocket.name}</h2>
            <div className="pc-bal-l">{t('balance')}</div>
            <div className={`pc-bal ${negative ? 'red' : 'green'}`}>
              {formatCurrency(pocket.balance, { locale, currency: preferredCurrency })}
            </div>
            <div className="pc-meta">
              <div className="pc-meta-item">{t('memberCount', { count: pocket.participants.length })}</div>
              <div className="pc-meta-item">{formatDate(pocket.createdAt, locale)}</div>
            </div>
            <hr className="pc-divider" />
            <button
              type="button"
              onClick={() => onSelect(pocket)}
              disabled={isLoading}
              className="btn btn-ghost pc-open"
            >
              {t('openDashboard')} <ArrowRight size={16} className="directional" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default PocketList;
