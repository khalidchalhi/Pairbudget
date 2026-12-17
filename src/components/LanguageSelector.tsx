'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/store/authStore';
import { setUserLocale } from '@/i18n/locale';
import { logger } from '@/lib/logger';

const LanguageSelector: React.FC = () => {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations('languages');
  const tCommon = useTranslations('common');
  const { user, userProfile, setUserProfile } = useAuthStore();

  const languages = [
    { code: 'en', name: t('en') },
    { code: 'fr', name: t('fr') },
    { code: 'ar', name: t('ar') },
  ];

  const handleLanguageChange = async (newLocale: string) => {
    setUserLocale(newLocale as 'en' | 'fr' | 'ar');
    if (user && userProfile) {
      try {
        const { updateUserProfile } = await import('@/services/authService');
        await updateUserProfile(user.uid, { preferredLanguage: newLocale });
        setUserProfile({ ...userProfile, preferredLanguage: newLocale });
      } catch (error) {
        logger.error('Error updating preferred language', { error });
      }
    }
    const pathSegments = pathname.split('/').filter(Boolean);
    const currentPath = pathSegments.length > 1 ? '/' + pathSegments.slice(1).join('/') : '';
    router.push(`/${newLocale}${currentPath}${window.location.search}`);
  };

  return (
    <select
      value={locale}
      onChange={(e) => handleLanguageChange(e.target.value)}
      className="lang-sel"
      aria-label={tCommon('language')}
    >
      {languages.map((lang) => (
        <option key={lang.code} value={lang.code}>{lang.name}</option>
      ))}
    </select>
  );
};

export default LanguageSelector;
