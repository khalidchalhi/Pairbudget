'use client';

import { createContext, type ReactNode, useCallback, useContext, useRef, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, MotionConfig, useIsPresent } from 'motion/react';

export const easeOut = [0.22, 1, 0.36, 1] as const;
export const glide = { type: 'spring', stiffness: 520, damping: 40, mass: 0.8 } as const;
const reducedQuery = '(prefers-reduced-motion: reduce)';
const reduced = () => window.matchMedia?.(reducedQuery).matches ?? false;
function subscribe(fn: () => void) {
  const query = window.matchMedia?.(reducedQuery);
  query?.addEventListener('change', fn);
  return () => query?.removeEventListener('change', fn);
}

const Reduced = createContext(false);
export const useReduced = () => useContext(Reduced);
export const TrackPage = createContext<(page: string) => string | null>(() => null);

export function AppMotion({ children }: { children: ReactNode }) {
  const minimize = useSyncExternalStore(subscribe, reduced, () => false);
  const page = useRef<string | null>(null);
  const trackPage = useCallback((next: string) => {
    const previous = page.current;
    page.current = next;
    return previous;
  }, []);
  return (
    <Reduced.Provider value={minimize}>
      <TrackPage.Provider value={trackPage}>
        <MotionConfig reducedMotion="user" skipAnimations={minimize} transition={{ duration: 0.2, ease: easeOut }}>
          {children}
        </MotionConfig>
      </TrackPage.Provider>
    </Reduced.Provider>
  );
}

export function TabMarker({ id }: { id: string }) {
  const minimize = useReduced();
  return <motion.span aria-hidden="true" className="tab-marker" layoutId={minimize ? undefined : id} transition={glide} />;
}

export function IconSwap({ state, children }: { state: boolean; children: ReactNode }) {
  return (
    <span className="icon-swap" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.span key={String(state)}
          initial={{ opacity: 0, scale: .8, filter: 'blur(3px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: .8, filter: 'blur(3px)' }}
          transition={{ duration: .14, ease: easeOut }}>
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function DisclosureBody({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  return (
    <motion.div inert={!present} className="disclosure-body"
      initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0, transition: { duration: .14, ease: easeOut } }}
      transition={{ duration: .23, ease: easeOut }}>
      {children}
    </motion.div>
  );
}

export function Disclosure({ open, children }: { open: boolean; children: ReactNode }) {
  return <AnimatePresence initial={false}>{open && <DisclosureBody>{children}</DisclosureBody>}</AnimatePresence>;
}

export function InputProgress({ value, confirmation = false }: { value: string; confirmation?: boolean }) {
  const progress = confirmation
    ? ('DELETE'.startsWith(value) ? value.length / 6 : 0)
    : Math.min(value.replace(/-/g, '').length / 6, 1);
  return (
    <span className="code-progress" aria-hidden="true" data-confirmation={confirmation}>
      <motion.span initial={false} animate={{ scaleX: progress }} transition={{ duration: .14, ease: easeOut }} />
    </span>
  );
}

export function BalanceMeter({ spent, preview = false }: { spent: number; preview?: boolean }) {
  const minimize = useReduced();
  return (
    <div className="balance-meter" aria-hidden="true">
      <motion.span style={preview ? { width: spent + '%' } : undefined}
        initial={preview && !minimize ? { scaleX: 0 } : false}
        animate={{ scaleX: preview ? 1 : spent / 100 }}
        transition={preview ? { duration: .52, delay: .32, ease: easeOut } : glide} />
    </div>
  );
}

export function LedgerSkeleton({ label, count = 4 }: { label: string; count?: number }) {
  return (
    <div className="ledger-skeleton" role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} aria-hidden="true"><i /><i /><i /></div>
      ))}
    </div>
  );
}
