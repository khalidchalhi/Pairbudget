'use client';

import React from 'react';
import { Plus, PocketCardIcon, Trash2 } from '@/components/icons';
import { useTranslations } from 'next-intl';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Pocket } from '@/types';

interface PocketListProps {
  pockets: Pocket[];
  onSelect: (pocket: Pocket) => void;
  onDelete: (pocket: Pocket) => void;
  onCreate?: () => void;
  locale: string;
  preferredCurrency?: string;
  isLoading: boolean;
}

const PocketList: React.FC<PocketListProps> = ({
  pockets, onSelect, onDelete, onCreate, locale, preferredCurrency, isLoading,
}) => {
  const t = useTranslations('pocketSetup');

  return (
    <div className="pockets-grid">
      {pockets.map((pocket) => {
        const negative = pocket.balance < 0;
        return (
          <div key={pocket.id} className="pc">
            <div className="pc-top">
              <div className={`pc-ico ${negative ? 'red' : 'green'}`}><PocketCardIcon /></div>
              <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center' }}>
                <span className={`tag ${negative ? 'tag-red' : 'tag-green'}`}>{negative ? t('status.overdrawn') : t('status.active')}</span>
                <button
                  type="button"
                  onClick={() => onDelete(pocket)}
                  className="btn btn-icon btn-ghost"
                  aria-label={t('deletePocketNamed', { name: pocket.name })}
                  style={{ border: 'none', background: 'transparent' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <div className="pc-name">{pocket.name}</div>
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
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              {t('openDashboard')}
            </button>
          </div>
        );
      })}
      {onCreate && (
        <button type="button" className="pc-add" onClick={onCreate}>
          <div className="pc-add-ico"><Plus /></div>
          <span className="pc-add-lbl">{t('newPocket')}</span>
        </button>
      )}
    </div>
  );
};

export default PocketList;
