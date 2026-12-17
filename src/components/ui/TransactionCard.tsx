'use client';

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowDownRight, ArrowUpRight, MoreHorizontal, Pencil, Trash2 } from '@/components/icons';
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
  dateDisplay?: 'full' | 'time';
}

const TransactionCardComponent: React.FC<TransactionCardProps> = ({
  transaction, userName, currency, onEdit, onDelete, showActions = false, dateDisplay = 'full',
}) => {
  const locale = useLocale();
  const tTransactions = useTranslations('transactions');
  const dateText = dateDisplay === 'time'
    ? new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(transaction.date)
    : formatDate(transaction.date, locale);
  const isFund = transaction.type === 'fund';

  const menuRef = React.useRef<HTMLDetailsElement>(null);
  const triggerRef = React.useRef<HTMLElement>(null);

  function closeActions(action?: () => void) {
    if (menuRef.current) menuRef.current.open = false;
    triggerRef.current?.focus();
    action?.();
  }

  return (
    <div className="tx-row">
      <div className={`tx-dir ${isFund ? 'up' : 'dn'}`} aria-hidden="true">
        {isFund ? <ArrowUpRight /> : <ArrowDownRight />}
      </div>
      <div className="tx-body">
        <span className="tx-name" dir="auto">{transaction.description}</span>
        <div className="tx-meta">
          {transaction.category && <span className="tx-category" dir="auto">{transaction.category}</span>}
          {userName && <span className="tx-user" dir="auto">{userName}</span>}
          <span className="tx-date">{dateText}</span>
        </div>
      </div>
      <bdi className={`tx-amt ${isFund ? 'up' : 'dn'}`}>
        {isFund ? '+' : '−'}{formatCurrency(transaction.amount, { locale, currency })}
      </bdi>
      {showActions && (onEdit || onDelete) && (
        <details
          ref={menuRef}
          className="tx-menu"
          name="transaction-actions"
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={event => {
            if (event.key === 'Escape' && event.currentTarget.open) {
              event.stopPropagation();
              closeActions();
            }
          }}
        >
          <summary ref={triggerRef} aria-label={tTransactions('rowActions', { description: transaction.description })}>
            <MoreHorizontal size={20} aria-hidden="true" />
          </summary>
          <div className="tx-menu-items">
            {onEdit && (
              <button type="button" className="btn btn-text" onClick={() => closeActions(onEdit)}>
                <Pencil size={16} aria-hidden="true" /> {tTransactions('editTransaction')}
              </button>
            )}
            {onDelete && (
              <button type="button" className="btn btn-text text-danger" onClick={() => closeActions(onDelete)}>
                <Trash2 size={16} aria-hidden="true" /> {tTransactions('deleteTransaction')}
              </button>
            )}
          </div>
        </details>
      )}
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
  prev.showActions === next.showActions &&
  prev.dateDisplay === next.dateDisplay;

const TransactionCard = React.memo(TransactionCardComponent, propsAreEqual);

export default TransactionCard;
