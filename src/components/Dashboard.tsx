'use client';

import React, { type CSSProperties, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/store/authStore';
import { usePocketStore } from '@/store/pocketStore';
import { addTransaction, deleteTransaction, ensurePocketInvite, getPocket, leavePocket, updateTransaction } from '@/services/pocketService';
import { updateUserProfile } from '@/services/authService';
import { exportUserData } from '@/services/exportService';
import { formatCurrency, generateInviteLink, moneyTone } from '@/lib/utils';
import { Pocket, Transaction } from '@/types';
import WorkspaceNavigation from '@/components/WorkspaceNavigation';
import TransactionCard from '@/components/ui/TransactionCard';
import AddTransactionModal from '@/components/dashboard/AddTransactionModal';
import EditTransactionModal from '@/components/dashboard/EditTransactionModal';
import DeleteTransactionModal from '@/components/dashboard/DeleteTransactionModal';
import LeaveModal from '@/components/dashboard/LeaveModal';
import InviteModal from '@/components/dashboard/InviteModal';
import { logger } from '@/lib/logger';
import { useLoadUserNames } from '@/hooks/useLoadUserNames';
import { toast } from 'sonner';
import MobilePocketSheet from '@/components/ui/MobilePocketSheet';
import { BalanceMeter } from '@/components/ui/Motion';
import { motion } from 'motion/react';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, ChevronDown, Download, Layers, LogOut, PairBudgetMark, Plus, Receipt, Share2, Users,
} from '@/components/icons';

interface DashboardProps {
  degradedMessage?: string | null;
}

const Dashboard: React.FC<DashboardProps> = ({ degradedMessage = null }) => {
  const router = useRouter();
  const locale = useLocale();
  const tDashboard = useTranslations('dashboard');
  const tTransactions = useTranslations('transactions');
  const tCommon = useTranslations('common');
  const { user, userProfile, setUserProfile } = useAuthStore();
  const { currentPocket, transactions, clearPocketData, setCurrentPocket } = usePocketStore();

  // Modal state
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [transactionInitialType, setTransactionInitialType] = useState<'fund' | 'expense'>('fund');
  const [showInviteCode, setShowInviteCode] = useState(false);
  const [preparingInvite, setPreparingInvite] = useState(false);
  const [showLeavePocketModal, setShowLeavePocketModal] = useState(false);
  const [showEditTransactionModal, setShowEditTransactionModal] = useState(false);
  const [showDeleteTransactionModal, setShowDeleteTransactionModal] = useState(false);
  const [showPocketSheet, setShowPocketSheet] = useState(false);

  // Pocket switcher (load all)
  const [userPockets, setUserPockets] = useState<Pocket[]>([]);
  const pocketIds = useMemo(() => userProfile?.pocketIds || [], [userProfile?.pocketIds]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (pocketIds.length === 0) { setUserPockets([]); return; }
      try {
        const results = await Promise.all(pocketIds.map(id => getPocket(id).catch(() => null)));
        if (isMounted) setUserPockets(results.filter((p): p is Pocket => p !== null));
      } catch { /* ignore */ }
    };
    load();
    return () => { isMounted = false; };
  }, [pocketIds, currentPocket?.id]);

  const handlePocketSwitch = useCallback(async (pocket: Pocket) => {
    if (!user || !userProfile) return;
    await updateUserProfile(user.uid, { currentPocketId: pocket.id });
    setUserProfile({ ...userProfile, currentPocketId: pocket.id });
    setCurrentPocket(pocket);
  }, [user, userProfile, setUserProfile, setCurrentPocket]);

  // Loading
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [leavePocketLoading, setLeavePocketLoading] = useState(false);
  const [editTransactionLoading, setEditTransactionLoading] = useState(false);
  const [deleteTransactionLoading, setDeleteTransactionLoading] = useState(false);
  const [exportDataLoading, setExportDataLoading] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const updateOnlineState = () => setIsOffline(typeof navigator !== 'undefined' && !navigator.onLine);
    updateOnlineState();
    window.addEventListener('online', updateOnlineState);
    window.addEventListener('offline', updateOnlineState);
    return () => {
      window.removeEventListener('online', updateOnlineState);
      window.removeEventListener('offline', updateOnlineState);
    };
  }, []);

  // Stats come from pocket aggregates. The transaction subscription is intentionally
  // bounded for the recent list, so deriving totals from it undercounts older rows.
  const transactionFunds = transactions.filter(t => t.type === 'fund').reduce((s, t) => s + t.amount, 0);
  const transactionExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const hasPocketAggregates = Boolean(currentPocket) && (
    currentPocket?.balance !== 0 ||
    currentPocket?.totalFunded !== 0 ||
    currentPocket?.totalSpent !== 0
  );
  const totalFunds = hasPocketAggregates ? currentPocket?.totalFunded ?? 0 : transactionFunds;
  const totalExpenses = hasPocketAggregates ? currentPocket?.totalSpent ?? 0 : transactionExpenses;
  const currentBalance = hasPocketAggregates ? currentPocket?.balance ?? 0 : totalFunds - totalExpenses;
  const recentTransactions = transactions.slice(0, 6);
  const { userNames } = useLoadUserNames([...(currentPocket?.participants ?? []), ...recentTransactions.map(t => t.userId)]);

  const userRole = currentPocket?.roles[user?.uid || ''];
  const preferredCurrency = userProfile?.preferredCurrency;
  const [balanceLabel, fundedLabel, spentLabel] = [currentBalance, totalFunds, totalExpenses]
    .map(amount => formatCurrency(amount, { locale, currency: preferredCurrency }));
  const figureWidth = (label: string) => ({ '--figure-length': Math.max(7, [...label].length) }) as CSSProperties;
  const canAddFunds = userRole === 'provider' || userRole === 'spender';
  const canAddExpenses = userRole === 'spender';

  const canManageTransaction = useCallback((transaction: Transaction) => {
    if (!user || !currentPocket) return false;
    const role = currentPocket.roles[user.uid];
    return transaction.userId === user.uid || role === 'provider';
  }, [currentPocket, user]);

  const handleTransactionSubmit = useCallback(async (data: { type: 'fund' | 'expense'; category: string; description: string; amount: string; clientMutationId: string }) => {
    if (!user || !currentPocket) return;
    const amount = parseFloat(data.amount);
    if (!amount || amount <= 0) return;
    if (data.description.trim().length > 500) {
      toast.error(tTransactions('descriptionTooLong'));
      return;
    }
    setTransactionLoading(true);
    try {
      await addTransaction(currentPocket.id, user.uid, data.type, data.category, data.description, amount, data.clientMutationId);
      setShowTransactionForm(false);
    } catch (err) {
      logger.error('Error adding transaction', { error: err, context: { pocketId: currentPocket.id } });
      toast.error(tTransactions('addError'));
    } finally {
      setTransactionLoading(false);
    }
  }, [currentPocket, tTransactions, user]);

  const handleEditTransactionSubmit = useCallback(async (data: { type: 'fund' | 'expense'; category: string; description: string; amount: string }) => {
    if (!user || !selectedTransaction) return;
    const amount = Number(data.amount);
    const description = data.description.trim();
    if (!Number.isFinite(amount) || amount <= 0 || description.length === 0) {
      toast.error(tTransactions('updateError'));
      return;
    }
    if (description.length > 500) {
      toast.error(tTransactions('descriptionTooLong'));
      return;
    }
    setEditTransactionLoading(true);
    try {
      await updateTransaction(selectedTransaction.id, user.uid, {
        type: data.type,
        category: data.type === 'fund' ? '' : data.category,
        description, amount,
      });
      toast.success(tTransactions('updateSuccess'));
      setShowEditTransactionModal(false);
      setSelectedTransaction(null);
    } catch (err) {
      logger.error('Error updating transaction', { error: err, context: { transactionId: selectedTransaction.id } });
      toast.error(tTransactions('updateError'));
    } finally {
      setEditTransactionLoading(false);
    }
  }, [selectedTransaction, tTransactions, user]);

  const handleDeleteTransaction = useCallback(async () => {
    if (!user || !selectedTransaction) return;
    setDeleteTransactionLoading(true);
    try {
      await deleteTransaction(selectedTransaction.id, user.uid);
      toast.success(tTransactions('deleteSuccess'));
      setShowDeleteTransactionModal(false);
      setSelectedTransaction(null);
    } catch (err) {
      logger.error('Error deleting transaction', { error: err, context: { transactionId: selectedTransaction.id } });
      toast.error(tTransactions('deleteError'));
    } finally {
      setDeleteTransactionLoading(false);
    }
  }, [selectedTransaction, tTransactions, user]);

  const handleLeavePocket = useCallback(async () => {
    if (!user || !userProfile || !currentPocket) return;
    setLeavePocketLoading(true);
    try {
      await leavePocket(currentPocket.id, user.uid);
      const updatedPocketIds = (userProfile.pocketIds || []).filter(id => id !== currentPocket.id);
      const newCurrentPocketId = updatedPocketIds.length > 0 ? updatedPocketIds[0] : undefined;
      setUserProfile({ ...userProfile, pocketIds: updatedPocketIds, currentPocketId: newCurrentPocketId });
      clearPocketData();
      setShowLeavePocketModal(false);
    } catch (err) {
      logger.error('Error leaving pocket', { error: err, context: { pocketId: currentPocket.id } });
      toast.error(tDashboard('pocketManagement.leaveError'));
    } finally {
      setLeavePocketLoading(false);
    }
  }, [clearPocketData, currentPocket, setUserProfile, tDashboard, user, userProfile]);

  const handleExportData = useCallback(async () => {
    if (!user) return;
    setExportDataLoading(true);
    try {
      await exportUserData(user.uid);
      toast.success(tDashboard('quickActions.exportDataSuccess'));
    } catch (err) {
      logger.error('Error exporting user data', { error: err, context: { userUid: user.uid } });
      toast.error(tDashboard('quickActions.exportDataError'));
    } finally {
      setExportDataLoading(false);
    }
  }, [tDashboard, user]);

  const handleInvite = useCallback(async () => {
    if (!currentPocket || !user || preparingInvite) return;
    setPreparingInvite(true);
    try {
      await ensurePocketInvite(currentPocket, user.uid);
      setShowInviteCode(true);
    } catch (error) {
      logger.warn('Could not prepare pocket invite', { error });
      toast.error(tDashboard('inviteError'));
    } finally {
      setPreparingInvite(false);
    }
  }, [currentPocket, preparingInvite, tDashboard, user]);

  const openEditTransactionModal = useCallback((transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setShowEditTransactionModal(true);
  }, []);

  const openDeleteTransactionModal = useCallback((transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setShowDeleteTransactionModal(true);
  }, []);

  const handleAddTransaction = useCallback((type: 'fund' | 'expense') => {
    setTransactionInitialType(type);
    setShowTransactionForm(true);
  }, []);

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.altKey && (event.key === 'h' || event.key === 'H')) {
        event.preventDefault();
        router.push(`/${locale}/dashboard`);
      }
    };
    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [locale, router]);

  if (!user || !userProfile || !currentPocket) return null;

  const spentShare = totalFunds > 0 ? Math.min(100, Math.max(0, totalExpenses / totalFunds * 100)) : 0;
  const isCurrentParticipant = currentPocket.participants.includes(user.uid);
  const permissionTitle = currentPocket.deleted
    ? tDashboard('permission.deletedTitle')
    : tDashboard('permission.notParticipantTitle');
  const permissionBody = currentPocket.deleted
    ? tDashboard('permission.deletedBody')
    : tDashboard('permission.notParticipantBody');

  if (currentPocket.deleted || !isCurrentParticipant || !userRole) {
    return (
      <div className="workspace">
        <WorkspaceNavigation page="home" />
        <main className="dmain" style={{ maxWidth: 720, width: '100%', margin: '0 auto', justifyContent: 'center' }}>
          <div className="card card-padded" style={{ textAlign: 'center' }}>
            <h1 className="t-head" style={{ fontSize: '1.2rem', marginBottom: '.5rem' }}>{permissionTitle}</h1>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1rem' }}>{permissionBody}</p>
            <button type="button" className="btn btn-primary" onClick={() => router.push(`/${locale}/pocket-setup`)}>
              {tDashboard('quickActions.managePockets')}
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="workspace">
      <WorkspaceNavigation page="home" entry={{ onAddTransaction: handleAddTransaction, canAddFunds, canAddExpenses }} />
      <main className="dashboard-main workspace-page">
          {(isOffline || degradedMessage) && (
            <div className="alert alert-warning" role="status" aria-live="polite">
              {isOffline ? tDashboard('offlineBanner') : degradedMessage}
            </div>
          )}

          <header className="dashboard-heading">
            <div className="min-w-0">
              <button type="button" className="dashboard-pocket-switch" onClick={() => setShowPocketSheet(true)} aria-haspopup="dialog">
                <Layers size={16} aria-hidden="true" /> {tDashboard('sharedPocket')} <ChevronDown size={14} aria-hidden="true" />
              </button>
              <h1 dir="auto">{currentPocket.name}</h1>
            </div>
            <div className="page-actions dashboard-entry-actions">
              {canAddFunds && (
                <button type="button" className={'btn ' + (canAddExpenses ? 'btn-ghost' : 'btn-primary')} onClick={() => handleAddTransaction('fund')}>
                  <ArrowUpRight size={18} aria-hidden="true" /> {tDashboard('quickActions.addFunds')}
                </button>
              )}
              {canAddExpenses && (
                <button type="button" className="btn btn-primary" onClick={() => handleAddTransaction('expense')}>
                  <Plus size={18} aria-hidden="true" /> {tDashboard('quickActions.addExpense')}
                </button>
              )}
            </div>
          </header>

          <div className="dashboard-content">
            <section className="dashboard-balance" aria-labelledby="balance-heading">
              <div className="balance-primary" data-money={moneyTone(currentBalance)}>
                <PairBudgetMark className="balance-mark" size={176} aria-hidden="true" />
                <h2 id="balance-heading">{tDashboard('stats.currentBalance')}</h2>
                <p style={figureWidth(balanceLabel)}>
                  <motion.bdi key={balanceLabel} initial={{ opacity: .65, y: 4 }} animate={{ opacity: 1, y: 0 }}>
                    {balanceLabel}
                  </motion.bdi>
                </p>
                <small>{tDashboard(currentBalance >= 0 ? 'stats.availableToSpend' : 'stats.overBudget')}</small>
              </div>
              <div className="balance-breakdown">
                {totalFunds > 0 && <BalanceMeter spent={spentShare} />}
                <dl className="balance-totals">
                  <div data-money="positive">
                    <dt><ArrowUpRight size={15} aria-hidden="true" /> {tDashboard('stats.totalFunded')}</dt>
                    <dd style={figureWidth(fundedLabel)}><bdi>{fundedLabel}</bdi></dd>
                  </div>
                  <div data-money="negative">
                    <dt><ArrowDownRight size={15} aria-hidden="true" /> {tDashboard('stats.totalSpent')}</dt>
                    <dd style={figureWidth(spentLabel)}><bdi>{spentLabel}</bdi></dd>
                  </div>
                </dl>
              </div>
            </section>

          <section className="tx-card dashboard-activity" aria-labelledby="recent-transactions">
            <div className="tx-card-head">
              <h2 className="tx-card-title" id="recent-transactions"><Receipt size={19} aria-hidden="true" /> {tDashboard('recentTransactions.title')}</h2>
              <button type="button" className="btn btn-text btn-sm" onClick={() => router.push(`/${locale}/all-transactions`)}>
                {tDashboard('recentTransactions.viewAll')} <ArrowRight size={16} className="directional" />
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <motion.div className="empty-panel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <h3>{tDashboard('recentTransactions.noTransactions')}</h3>
                <p>{tDashboard('recentTransactions.noTransactionsDesc')}</p>
                <button type="button" className="btn btn-primary" onClick={() => handleAddTransaction(canAddExpenses ? 'expense' : 'fund')}>
                  {tDashboard('recentTransactions.addTransaction')}
                </button>
              </motion.div>
            ) : (
              recentTransactions.map((t) => (
                <TransactionCard
                  key={t.id}
                  transaction={t}
                  userName={userNames[t.userId] || tDashboard('recentTransactions.unknownUser')}
                  currency={preferredCurrency}
                  showActions={canManageTransaction(t)}
                  onEdit={canManageTransaction(t) ? () => openEditTransactionModal(t) : undefined}
                  onDelete={canManageTransaction(t) ? () => openDeleteTransactionModal(t) : undefined}
                />
              ))
            )}
          </section>
          <aside className="card pocket-details" aria-labelledby="pocket-details">
            <h2 className="tx-card-title" id="pocket-details"><Users size={18} aria-hidden="true" /> {tDashboard('pocketDetails')}</h2>
            <p className="pocket-detail-meta">{tDashboard('memberCount', { count: currentPocket.participants.length })}</p>
            <ul className="pocket-members">
              {currentPocket.participants.map(id => {
                const name = id === user.uid ? userProfile.name : userNames[id];
                const role = currentPocket.roles[id];
                return (
                  <li key={id}>
                    <span className="pocket-member-avatar" aria-hidden="true">{name?.trim().slice(0, 1).toLocaleUpperCase(locale) || <Users size={16} />}</span>
                    <span className="pocket-member-name" dir="auto">{name || tDashboard('recentTransactions.unknownUser')}</span>
                    {role && <span className="pocket-member-role">{tDashboard('role.' + role)}</span>}
                  </li>
                );
              })}
            </ul>
            {currentPocket.participants.length < 2 && (
              <button type="button" className="btn btn-ghost" onClick={handleInvite} disabled={preparingInvite}>
                <Share2 size={18} /> {tDashboard('quickActions.invitePartner')}
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={handleExportData} disabled={exportDataLoading}>
              <Download size={18} /> {tDashboard('quickActions.exportData')}
            </button>
            <button type="button" className="btn btn-text text-danger" onClick={() => setShowLeavePocketModal(true)}>
              <LogOut size={18} /> {tDashboard('quickActions.leavePocket')}
            </button>
          </aside>
          </div>
      </main>

      <MobilePocketSheet
        isOpen={showPocketSheet}
        onClose={() => setShowPocketSheet(false)}
        pockets={userPockets.map(pocket =>
          pocket.id === currentPocket.id ? { ...currentPocket, balance: currentBalance } : pocket
        )}
        currentPocketId={currentPocket.id}
        onSelect={handlePocketSwitch}
      />

      <AddTransactionModal
        isOpen={showTransactionForm}
        onClose={() => setShowTransactionForm(false)}
        initialType={transactionInitialType}
        onSubmit={handleTransactionSubmit}
        isSubmitting={transactionLoading}
        canAddFunds={canAddFunds}
        canAddExpenses={canAddExpenses}
      />

      <InviteModal
        isOpen={showInviteCode}
        onClose={() => setShowInviteCode(false)}
        inviteCode={currentPocket.inviteCode || ''}
        inviteLink={generateInviteLink(currentPocket.inviteCode || '', locale)}
      />

      <EditTransactionModal
        isOpen={showEditTransactionModal}
        onClose={() => { setShowEditTransactionModal(false); setSelectedTransaction(null); }}
        transaction={selectedTransaction}
        onSubmit={handleEditTransactionSubmit}
        isSubmitting={editTransactionLoading}
      />

      <DeleteTransactionModal
        isOpen={showDeleteTransactionModal}
        onClose={() => { setShowDeleteTransactionModal(false); setSelectedTransaction(null); }}
        transaction={selectedTransaction}
        onConfirm={handleDeleteTransaction}
        isDeleting={deleteTransactionLoading}
      />

      <LeaveModal
        isOpen={showLeavePocketModal}
        onClose={() => setShowLeavePocketModal(false)}
        onConfirm={handleLeavePocket}
        isLeaving={leavePocketLoading}
      />

    </div>
  );
};

export default Dashboard;
