'use client';

import React from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { glide, useReduced } from '@/components/ui/Motion';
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
  const canSwipe = Boolean(showActions && (onEdit || onDelete));
  const start = React.useRef<{ x: number; y: number; pointer: number } | null>(null);
  const offset = useMotionValue(0);
  const minimize = useReduced();
  const direction = locale === 'ar' ? 1 : -1;

  function startSwipe(event: React.PointerEvent) {
    if (!canSwipe || event.pointerType !== 'touch' || !event.isPrimary ||
        menuRef.current?.contains(event.target as Node)) return;
    start.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId };
  }

  function moveSwipe(event: React.PointerEvent) {
    const origin = start.current;
    if (!origin || event.pointerId !== origin.pointer) return;
    const dx = (event.clientX - origin.x) * direction;
    if (Math.abs(event.clientY - origin.y) > Math.max(8, dx)) {
      finishSwipe();
      return;
    }
    // Resist pulling beyond the action affordance. Vertical pan stays native.
    if (!minimize) offset.set(direction * 64 * (1 - Math.exp(-Math.max(dx, 0) / 60)));
  }

  function finishSwipe(event?: React.PointerEvent) {
    const origin = start.current;
    if (!origin || (event && event.pointerId !== origin.pointer)) return;
    start.current = null;
    if (minimize) offset.jump(0);
    else animate(offset, 0, glide);
    if (event && menuRef.current && (event.clientX - origin.x) * direction >= 54 &&
        Math.abs(event.clientY - origin.y) < 36) {
      triggerRef.current?.focus({ preventScroll: true });
      menuRef.current.open = true;
    }
  }

  function closeActions(action?: () => void) {
    if (menuRef.current) menuRef.current.open = false;
    triggerRef.current?.focus();
    action?.();
  }

  return (
    <motion.div className="tx-slot" layout={minimize ? false : 'position'}
      initial={{ opacity: .35, y: 5 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: .16, layout: glide }}>
      {canSwipe && <span className="swipe-hint" aria-hidden="true"><MoreHorizontal size={20} /></span>}
      <motion.div className="tx-row" data-money={isFund ? 'positive' : 'negative'}
        style={{ x: offset, touchAction: canSwipe ? 'pan-y pinch-zoom' : undefined }}
        onPointerDown={startSwipe} onPointerMove={moveSwipe} onPointerUp={finishSwipe}
        onPointerCancel={() => finishSwipe()}>
        <div className="tx-dir" aria-hidden="true">
          {isFund ? <ArrowUpRight /> : <ArrowDownRight />}
        </div>
        <div className="tx-body">
          <span className="tx-name"><bdi>{transaction.description}</bdi></span>
          <div className="tx-meta">
            {transaction.category && <span className="tx-category" dir="auto">{transaction.category}</span>}
            {userName && <span className="tx-user" dir="auto">{userName}</span>}
            <span className="tx-date">{dateText}</span>
          </div>
        </div>
        <bdi className="tx-amt">
          {isFund ? '+' : '−'}{formatCurrency(transaction.amount, { locale, currency })}
        </bdi>
        {canSwipe && (
          <details
            ref={menuRef}
            className="tx-menu"
            name="transaction-actions"
            onToggle={event => {
              const menu = event.currentTarget;
              if (!menu.open) return;
              const rect = menu.getBoundingClientRect();
              const reserve = window.matchMedia('(max-width: 1023px)').matches ? 100 : 12;
              const height = menu.querySelector<HTMLElement>('.tx-menu-items')?.offsetHeight ?? 0;
              menu.classList.toggle('open-above', rect.top > height && rect.bottom + height + reserve > window.innerHeight);
            }}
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
      </motion.div>
    </motion.div>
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
