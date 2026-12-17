'use client';

import React from 'react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import MobileModal from '@/components/ui/MobileModal';
import { ArrowDownRight, ArrowUpRight, Home, Layers, Plus, Receipt, User } from '@/components/icons';

interface BottomNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onAddTransaction?: (type: 'fund' | 'expense') => void;
}

const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab, onTabChange, onAddTransaction,
}) => {
  const tNav = useTranslations('mobileNav');
  const [showAddMenu, setShowAddMenu] = React.useState(false);

  return (
    <>
      <MobileModal isOpen={Boolean(onAddTransaction) && showAddMenu} onClose={() => setShowAddMenu(false)} title={tNav('addTransaction')}>
        <div className="modal-body sheet-body">
          <button
            type="button"
            className="sheet-row"
            onClick={() => { onAddTransaction?.('fund'); setShowAddMenu(false); }}
          >
            <div className="sheet-row-ico" style={{ background: 'var(--positive-soft)' }}>
              <ArrowUpRight size={17} style={{ color: 'var(--positive)' }} />
            </div>
            <div>
              <div className="sheet-row-name">{tNav('addFunds')}</div>
              <div className="sheet-row-sub">{tNav('addFundsDesc')}</div>
            </div>
          </button>
          <button
            type="button"
            className="sheet-row"
            onClick={() => { onAddTransaction?.('expense'); setShowAddMenu(false); }}
          >
            <div className="sheet-row-ico" style={{ background: 'var(--negative-soft)' }}>
              <ArrowDownRight size={17} style={{ color: 'var(--negative)' }} />
            </div>
            <div>
              <div className="sheet-row-name">{tNav('addExpense')}</div>
              <div className="sheet-row-sub">{tNav('addExpenseDesc')}</div>
            </div>
          </button>
        </div>
      </MobileModal>

      <nav className={onAddTransaction ? 'bnav' : 'bnav bnav-four'} aria-label={tNav('label')}>
        <button data-page="home" type="button" className={`bnav-item ${activeTab === 'home' ? 'active' : ''}`} aria-current={activeTab === 'home' ? 'page' : undefined} onClick={() => onTabChange('home')}>
          {activeTab === 'home' && <span className="tab-marker" aria-hidden="true" />}
          <Home size={18} />
          <span>{tNav('home')}</span>
        </button>
        <button data-page="history" type="button" className={`bnav-item ${activeTab === 'history' ? 'active' : ''}`} aria-current={activeTab === 'history' ? 'page' : undefined} onClick={() => onTabChange('history')}>
          {activeTab === 'history' && <span className="tab-marker" aria-hidden="true" />}
          <Receipt size={18} />
          <span>{tNav('history')}</span>
        </button>
        {onAddTransaction && (
          <button type="button" className="bnav-item fab" onClick={() => setShowAddMenu(true)} aria-label={tNav('add')}>
            <motion.span className="grid" animate={{ rotate: showAddMenu ? 45 : 0 }}><Plus size={20} /></motion.span>
          </button>
        )}
        <button data-page="pockets" type="button" className={`bnav-item ${activeTab === 'pockets' ? 'active' : ''}`} aria-current={activeTab === 'pockets' ? 'page' : undefined} onClick={() => onTabChange('pockets')}>
          {activeTab === 'pockets' && <span className="tab-marker" aria-hidden="true" />}
          <Layers size={18} />
          <span>{tNav('pockets')}</span>
        </button>
        <button data-page="profile" type="button" className={`bnav-item ${activeTab === 'profile' ? 'active' : ''}`} aria-current={activeTab === 'profile' ? 'page' : undefined} onClick={() => onTabChange('profile')}>
          {activeTab === 'profile' && <span className="tab-marker" aria-hidden="true" />}
          <User size={18} />
          <span>{tNav('profile')}</span>
        </button>
      </nav>
    </>
  );
};

export default BottomNavigation;
