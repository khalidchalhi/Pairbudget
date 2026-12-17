import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LandingHero from '@/components/LandingHero';
import { AppMotion, Disclosure, LedgerSkeleton, useReduced } from '@/components/ui/Motion';
import TransactionCard from '@/components/ui/TransactionCard';
import en from '@/messages/en.json';
import ar from '@/messages/ar.json';
import type { Transaction } from '@/types';

const transaction: Transaction = {
  id: 't1', pocketId: 'p1', userId: 'u1', type: 'expense', category: 'Groceries',
  description: 'Milk', amount: 12, date: new Date(0), createdAt: new Date(0),
};

let preference: EventTarget & { matches: boolean };
beforeEach(() => {
  preference = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', (query: string) =>
    query.includes('prefers-reduced-motion') ? preference : { matches: false });
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('motion preferences and content', () => {
  it('reacts to changes in the system setting without reloading', () => {
    function Preference() {
      return <output>{useReduced() ? 'Reduced' : 'Full'}</output>;
    }
    render(<AppMotion><Preference /></AppMotion>);
    expect(screen.getByRole('status')).toHaveTextContent('Reduced');
    act(() => {
      preference.matches = false;
      preference.dispatchEvent(new Event('change'));
    });
    expect(screen.getByRole('status')).toHaveTextContent('Full');
  });

  it('announces loading once and removes collapsed controls from the page', async () => {
    const panel = (open: boolean) => (
      <AppMotion>
        <LedgerSkeleton label="Loading transactions" />
        <Disclosure open={open}><button>More filters</button></Disclosure>
      </AppMotion>
    );
    const { rerender } = render(panel(true));
    expect(screen.getByRole('status')).toHaveTextContent('Loading transactions');
    expect(screen.getByRole('button')).toHaveTextContent('More filters');
    rerender(panel(false));
    await waitFor(() => expect(screen.queryByText('More filters')).not.toBeInTheDocument());
  });

  it('preserves the exact sample balance while switching views and starting signup', () => {
    const start = vi.fn();
    render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <AppMotion><LandingHero onStart={start} /></AppMotion>
      </NextIntlClientProvider>
    );
    const balance = screen.getByText(/2,165/, { selector: '.sr-only' });
    expect(screen.getByText('Monthly funding')).toBeInTheDocument();
    const breakdown = screen.getByRole('button', { name: 'Breakdown' });
    fireEvent.click(breakdown);
    expect(breakdown).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Remaining').parentElement).toHaveTextContent('60.1%');
    expect(screen.getByText('Bills').parentElement).toHaveTextContent('33.3%');
    expect(balance).toHaveTextContent('2,165');
    fireEvent.click(screen.getByRole('button', { name: 'Recent activity' }));
    expect(screen.getByText('Monthly funding').parentElement).toHaveTextContent('3,600');
    expect(start).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Get Started' }));
    expect(start).toHaveBeenCalledOnce();
  });
});

function renderRow(locale: 'en' | 'ar' = 'en') {
  const edit = vi.fn();
  const remove = vi.fn();
  const { container } = render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : ar} timeZone="UTC">
      <AppMotion>
        <TransactionCard transaction={transaction} showActions onEdit={edit} onDelete={remove} />
      </AppMotion>
    </NextIntlClientProvider>
  );
  const row = screen.getByText('Milk');
  const menu = container.querySelector('details')!;
  const trigger = container.querySelector('summary')!;
  const pointer = { isPrimary: true, pointerType: 'touch', pointerId: 1, clientX: 150, clientY: 50 };
  function swipe(dx: number, dy = 0) {
    const end = { ...pointer, clientX: 150 + dx, clientY: 50 + dy };
    fireEvent.pointerDown(row, pointer);
    fireEvent.pointerMove(row, end);
    fireEvent.pointerUp(row, end);
  }
  return { row, menu, trigger, pointer, edit, remove, swipe };
}

describe('transaction gestures', () => {
  it.each(['en', 'ar'] as const)('only opens actions on a swipe toward the leading edge in %s', locale => {
    const { menu, trigger, edit, remove, swipe } = renderRow(locale);
    const distance = locale === 'ar' ? 70 : -70;
    swipe(-distance);
    expect(menu.open).toBe(false);
    swipe(distance);
    expect(menu.open).toBe(true);
    expect(trigger).toHaveFocus();
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(menu.open).toBe(false);
    expect(edit).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('leaves the menu closed on short, vertical, or cancelled swipes', () => {
    preference.matches = false;
    const { menu, row, pointer, swipe } = renderRow();
    swipe(-53);
    expect(menu.open).toBe(false);
    swipe(-60, 100);
    expect(menu.open).toBe(false);
    fireEvent.pointerDown(row, pointer);
    fireEvent.pointerMove(row, { ...pointer, clientX: 70 });
    fireEvent.pointerCancel(row, pointer);
    fireEvent.pointerUp(row, { ...pointer, clientX: 70 });
    expect(menu.open).toBe(false);
  });

  it('returns focus to the trigger and only invokes the chosen action', () => {
    const { menu, trigger, edit, remove, swipe } = renderRow();
    swipe(-75);
    fireEvent.click(screen.getByRole('button', { name: 'Edit transaction' }));
    expect(edit).toHaveBeenCalledOnce();
    expect(remove).not.toHaveBeenCalled();
    expect(menu.open).toBe(false);
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Delete transaction' }));
    expect(remove).toHaveBeenCalledOnce();
    expect(menu.open).toBe(false);
  });
});
