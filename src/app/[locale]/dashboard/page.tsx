'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import nextDynamic from 'next/dynamic';

// Force dynamic rendering
export const dynamic = 'force-dynamic';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/store/authStore';
import { usePocketStore } from '@/store/pocketStore';
import { cleanupAllSubscriptions, subscribeToPocket, subscribeToTransactions } from '@/services/pocketService';
import ErrorBoundary from '@/components/ErrorBoundary';
import LoadingSpinner from '@/components/LoadingSpinner';
import { logger } from '@/lib/logger';

const Dashboard = nextDynamic(() => import('@/components/Dashboard'));
const PocketSelection = nextDynamic(() => import('@/components/PocketSelection'));
const PocketSetup = nextDynamic(() => import('@/components/PocketSetup'));

export default function DashboardPage() {
  const { user, userProfile, loading: authLoading } = useAuthStore();
  const { currentPocket, setCurrentPocket, setTransactions, clearPocketData } = usePocketStore();

  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [degradedMessage, setDegradedMessage] = useState<string | null>(null);
  const router = useRouter();
  const locale = useLocale();
  const tDashboard = useTranslations('dashboard');
  
  // Use refs to track cleanup functions and prevent race conditions
  const unsubscribeRefs = useRef<{
    pocket?: () => void;
    transactions?: () => void;
  }>({});
  const mountedRef = useRef(true);
  const subscriptionSetupRef = useRef(false);

  // Memoize user status to prevent unnecessary re-renders
  const userStatus = useMemo(() => ({
    isAuthenticated: !!user,
    hasProfile: !!userProfile,
    currentPocketId: userProfile?.currentPocketId,
    hasPockets: userProfile?.pocketIds && userProfile.pocketIds.length > 0
  }), [user, userProfile]);

  // Optimize cleanup function
  const cleanupSubscriptions = useCallback(() => {
    if (unsubscribeRefs.current.pocket) {
      try {
        unsubscribeRefs.current.pocket();
      } catch (error) {
        logger.warn('Error cleaning up pocket subscription', { error });
      }
    }
    if (unsubscribeRefs.current.transactions) {
      try {
        unsubscribeRefs.current.transactions();
      } catch (error) {
        logger.warn('Error cleaning up transactions subscription', { error });
      }
    }
    unsubscribeRefs.current = {};
    subscriptionSetupRef.current = false;
  }, []);

  // Clear any corrupted state on mount
  useEffect(() => {
    mountedRef.current = true;
    clearPocketData();
    
    // Clean up any existing subscriptions on mount
    return () => {
      mountedRef.current = false;
      cleanupSubscriptions();
    };
  }, [clearPocketData, cleanupSubscriptions]);

  // Handle authentication redirect
  useEffect(() => {
    if (!authLoading && !userStatus.isAuthenticated) {
      // Immediate redirect for unauthenticated users
      const timeoutId = setTimeout(() => {
        router.replace(`/${locale}`);
      }, 100); // Very short delay to prevent race conditions

      return () => clearTimeout(timeoutId);
    }
  }, [userStatus.isAuthenticated, authLoading, router, locale]);

  // Setup subscriptions with optimized logic
  useEffect(() => {
    // Fast return for unauthenticated users or missing profile
    if (!userStatus.isAuthenticated || !userStatus.hasProfile) {
      setInitialLoadComplete(true);
      return;
    }

    const currentPocketId = userStatus.currentPocketId;
    
    // If no current pocket, clear state and mark as loaded
    if (!currentPocketId) {
      setCurrentPocket(null);
      setTransactions([]);
      setInitialLoadComplete(true);
      return;
    }

    // Prevent duplicate subscriptions
    if (subscriptionSetupRef.current && currentPocket?.id === currentPocketId) {
      setInitialLoadComplete(true);
      return;
    }

    // Cleanup existing subscriptions
    cleanupSubscriptions();
    subscriptionSetupRef.current = true;
    
    // Setup subscriptions with better error handling
    const setupSubscriptions = async () => {
      try {
        // Set up pocket subscription
        unsubscribeRefs.current.pocket = subscribeToPocket(currentPocketId, (pocket) => {
          if (!mountedRef.current) return;
          
          setCurrentPocket(pocket);
          setInitialLoadComplete(true);
          setDegradedMessage(null);
          
          if (!pocket) {
            setTransactions([]);
          }
        }, () => setDegradedMessage(tDashboard('degradedBanner')));

        // Set up transactions subscription
        unsubscribeRefs.current.transactions = subscribeToTransactions(currentPocketId, (transactions) => {
          if (!mountedRef.current) return;
          setTransactions(transactions);
          setDegradedMessage(null);
        }, () => setDegradedMessage(tDashboard('degradedBanner')));

        // Set a timeout to ensure we don't wait forever
        setTimeout(() => {
          if (!initialLoadComplete) {
            setInitialLoadComplete(true);
          }
        }, 2000); // 2-second timeout for faster loading

      } catch (error) {
        logger.error('Error setting up subscriptions', { error });
        setInitialLoadComplete(true);
        setDegradedMessage(tDashboard('degradedBanner'));
        setCurrentPocket(null);
        setTransactions([]);
      }
    };

    setupSubscriptions();
    
    return cleanupSubscriptions;
  }, [userStatus, setCurrentPocket, setTransactions, currentPocket?.id, cleanupSubscriptions, initialLoadComplete, tDashboard]);

  // Global cleanup on unmount
  useEffect(() => {
    return () => {
      // Final cleanup when component is about to unmount
      try {
        cleanupAllSubscriptions();
      } catch (error) {
        logger.warn('Error during global subscription cleanup', { error });
      }
    };
  }, []);

  // Optimized loading conditions - only show loading when truly necessary
  const shouldShowLoading = authLoading || 
                           (!initialLoadComplete && userStatus.hasProfile && userStatus.currentPocketId);

  if (shouldShowLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div className="card card-padded" style={{ maxWidth: 420, width: '100%', margin: '0 1rem', textAlign: 'center' }}>
          <LoadingSpinner size="lg" text={authLoading ? tDashboard('loading.authenticating') : tDashboard('loading.budget')} />
          <p style={{ marginTop: '1rem', fontSize: '.85rem', color: 'var(--text-muted)' }}>
            {authLoading ? tDashboard('loading.verifying') : tDashboard('loading.settingUp')}
          </p>
        </div>
      </div>
    );
  }

  if (!userStatus.isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div className="card card-padded" style={{ maxWidth: 420, width: '100%', margin: '0 1rem', textAlign: 'center' }}>
          <LoadingSpinner size="lg" text={tDashboard('loading.redirecting')} />
          <p style={{ marginTop: '.6rem', fontSize: '.85rem', color: 'var(--text-muted)' }}>{tDashboard('loading.loginRedirect')}</p>
        </div>
      </div>
    );
  }

  // Check user state
  const hasNoPockets = !userStatus.hasPockets;
  const hasNoCurrentPocket = !currentPocket && userStatus.hasPockets;

  return (
    <ErrorBoundary>
      {hasNoPockets ? (
        <PocketSetup isModal={false} />
      ) : hasNoCurrentPocket ? (
        <PocketSelection />
      ) : (
        <Dashboard degradedMessage={degradedMessage} />
      )}
    </ErrorBoundary>
  );
} 
