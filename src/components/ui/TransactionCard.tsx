'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowDownRight, ArrowUpRight, Pencil, Trash2 } from '@/components/icons';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Transaction } from '@/types';

interface TransactionCardProps {
  transaction: Transaction;
  userName?: string;
  currency?: string;
  /** @deprecated kept for backwards compat — no longer used */
  delay?: number;
  /** @deprecated kept for backwards compat — no longer used */
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showActions?: boolean;
}

const TransactionCardComponent: React.FC<TransactionCardProps> = ({
  transaction, userName, currency, onEdit, onDelete, showActions = false,
}) => {
  const locale = useLocale();
  const tTransactions = useTranslations('transactions');
  const isFund = transaction.type === 'fund';

  return (
    <div className="tx-row">
      <div className={`tx-dir ${isFund ? 'up' : 'dn'}`} aria-hidden="true">
        {isFund ? <ArrowUpRight /> : <ArrowDownRight />}
      </div>
      <div className="tx-body">
        {/* Line 1: name + amount */}
        <div className="tx-top">
          <span className="tx-name" dir="auto">{transaction.description}</span>
          <bdi className={`tx-amt ${isFund ? 'up' : 'dn'}`}>
            {isFund ? '+' : '−'}{formatCurrency(transaction.amount, { locale, currency })}
          </bdi>
        </div>
        {/* Line 2: meta + actions */}
        <div className="tx-bottom">
          <div className="tx-meta">
            {transaction.category && (
              <span className="tx-category">
                {transaction.category}
              </span>
            )}
            {userName && <span className="tx-user">{userName}</span>}
            <span className="tx-date">{formatDate(transaction.date, locale)}</span>
          </div>
          {showActions && (
            <div className="tx-acts">
              {onEdit && (
                <button type="button" onClick={onEdit} className="btn btn-icon btn-text" aria-label={tTransactions('editTransaction')}>
                  <Pencil size={16} />
                </button>
              )}
              {onDelete && (
                <button type="button" onClick={onDelete} className="btn btn-icon btn-text text-danger" aria-label={tTransactions('deleteTransaction')}>
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const propsAreEqual = (prev: TransactionCardProps, next: TransactionCardProps) =>
  prev.transaction.id === next.transaction.id &&
  prev.transaction.type === next.transaction.type &&
  prev.transaction.amount === next.transaction.amount &&
  prev.transaction.description === next.transaction.description &&
  prev.transaction.category === next.transaction.category &&
  prev.transaction.date?.getTime?.() === next.transaction.date?.getTime?.() &&
  prev.userName === next.userName &&
  prev.currency === next.currency &&
  prev.onEdit === next.onEdit &&
  prev.onDelete === next.onDelete &&
  prev.showActions === next.showActions;

const TransactionCard = React.memo(TransactionCardComponent, propsAreEqual);

export default TransactionCard;
