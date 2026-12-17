'use client';

import React from 'react';
import { CreditCard, Wallet } from '@/components/icons';
import { useTranslations } from 'next-intl';
import { UserRole } from '@/types';

interface RoleSelectorProps {
  value: UserRole;
  onChange: (role: UserRole) => void;
}

const RoleSelector: React.FC<RoleSelectorProps> = ({ value, onChange }) => {
  const t = useTranslations('pocketSetup.roles');
  const group = React.useId();
  const roles: { id: UserRole; name: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'provider', name: t('provider.name'), desc: t('provider.desc'), icon: <CreditCard /> },
    { id: 'spender',  name: t('spender.name'),  desc: t('spender.desc'),  icon: <Wallet /> },
  ];

  return (
    <div className="role-opts">
      <p className="ro-desc">{t('shared')}</p>
      {roles.map(role => (
        <label
          key={role.id}
          className={`role-opt ${value === role.id ? 'sel' : ''}`}
        >
          <div className="ro-ico">{role.icon}</div>
          <div>
            <div className="ro-name">{role.name}</div>
            <div className="ro-desc">{role.desc}</div>
          </div>
          <input type="radio" name={group} checked={value === role.id} value={role.id}
            onChange={() => onChange(role.id)} className="role-choice" />
        </label>
      ))}
    </div>
  );
};

export default RoleSelector;
