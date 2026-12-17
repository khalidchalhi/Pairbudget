'use client';

import { type PointerEvent, useCallback, useEffect, useId, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useSpring } from 'motion/react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { ArrowDownRight, ArrowRight, ArrowUpRight, PairBudgetMark, Users } from '@/components/icons';
import { BalanceMeter, easeOut, glide, TabMarker, useReduced } from '@/components/ui/Motion';
import { moneyTone } from '@/lib/utils';

const funding = 3600;
const groceries = 235;
const bills = 1200;
const available = funding - bills - groceries;
const entries = [
  { id: 'funding', amount: funding },
  { id: 'groceries', amount: -groceries },
  { id: 'bills', amount: -bills },
] as const;

function DemoBalance({ format }: { format: (value: number) => string }) {
  const value = useRef<HTMLSpanElement>(null);
  const minimize = useReduced();
  useEffect(() => {
    const element = value.current;
    if (!element || minimize || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const counter = animate(0, available, {
      duration: .55, delay: .24, ease: easeOut,
      onUpdate: amount => { element.textContent = format(Math.round(amount)); },
    });
    return () => { counter.stop(); element.textContent = format(available); };
  }, [format, minimize]);

  return (
    <bdi data-money="positive">
      <span aria-hidden="true" ref={value}>{format(available)}</span>
      <span className="sr-only">{format(available)}</span>
    </bdi>
  );
}

function ExamplePocket() {
  const t = useTranslations('landing');
  const formatter = useFormatter();
  const [breakdown, setBreakdown] = useState(false);
  const indicator = useId();
  const currency = useCallback((amount: number) => formatter.number(amount, {
    style: 'currency', currency: 'MAD', maximumFractionDigits: 0,
  }), [formatter]);
  const spotlightX = useMotionValue(-500);
  const spotlightY = useMotionValue(-500);
  const minimize = useReduced();
  const rtl = useLocale() === 'ar';

  function spotlight(event: PointerEvent<HTMLElement>) {
    if (minimize || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    spotlightX.set(event.clientX - rect.left);
    spotlightY.set(event.clientY - rect.top);
  }

  return (
    <motion.div className="landing-demo" onPointerMove={spotlight}
      initial={{ clipPath: 'inset(0 0 95% 0 round 16px)', opacity: 0 }}
      animate={{ clipPath: 'inset(0 0 0% 0 round 16px)', opacity: 1 }}
      transition={{ delay: .1, duration: .52, ease: easeOut }}>
      <motion.span aria-hidden="true" className="preview-spotlight" style={{ x: spotlightX, y: spotlightY }} />
      <PairBudgetMark className="landing-demo-fold" aria-hidden="true" />
      <motion.figure className="preview-ledger"
        initial={{ y: 24, scale: .975 }} animate={{ y: 0, scale: 1 }}
        transition={{ duration: .55, delay: .12, ease: easeOut }}>
        <figcaption>
          <span className="preview-caption-icon"><PairBudgetMark size={17} aria-hidden="true" /></span>
          <span>{t('pocket.familyBudget')} <small>{t('preview.caption')}</small></span>
          <Users size={20} className="preview-members" aria-hidden="true" />
        </figcaption>
        <div className="preview-sheet">
          <div className="preview-balance">
            <p>{t('pocket.balance')}</p>
            <DemoBalance format={currency} />
            <BalanceMeter preview spent={(bills + groceries) / funding * 100} />
          </div>
          <div className="preview-activity">
            <div className="preview-tabs" role="group" aria-label={t('preview.caption')}>
              {(['activity', 'breakdown'] as const).map((key, index) => (
                <button type="button" key={key} aria-pressed={Number(breakdown) === index}
                  onClick={() => setBreakdown(index === 1)}>
                  {Number(breakdown) === index && <TabMarker id={indicator} />}
                  {t('preview.' + key)}
                </button>
              ))}
            </div>
            <ul className="preview-entries">
              {entries.map(({ id, amount }, index) => {
                const remainder = breakdown && id === 'funding';
                const value = remainder ? available : amount;
                return (
                  <motion.li key={id} data-money={moneyTone(value)}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: .26 + index * .065, duration: .3, ease: easeOut }}>
                    <motion.span className="preview-direction" aria-hidden="true"
                      initial={false} animate={{ opacity: breakdown ? 0 : 1, scale: breakdown ? .8 : 1 }} >
                      {amount > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    </motion.span>
                    <motion.span initial={false} animate={{ x: breakdown ? (rtl ? 34 : -34) : 0, y: breakdown ? -5 : 0 }} transition={glide}>
                      {t('preview.' + (remainder ? 'remaining' : id))}
                    </motion.span>
                    <motion.bdi key={String(breakdown)}
                      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: breakdown ? -5 : 0 }}>
                      {breakdown ? formatter.number(Math.abs(value) / funding, { style: 'percent', maximumFractionDigits: 1 })
                        : (value > 0 ? '+' : '−') + currency(Math.abs(value))}
                    </motion.bdi>
                    <motion.span aria-hidden="true" className="preview-track" initial={false} animate={{ opacity: breakdown ? 1 : 0 }}>
                      <motion.span initial={false} animate={{ scaleX: breakdown ? Math.abs(value) / funding : 0 }}
                        transition={{ delay: breakdown ? index * .045 : 0, duration: breakdown ? .32 : .12, ease: easeOut }} />
                    </motion.span>
                  </motion.li>
                );
              })}
            </ul>
          </div>
        </div>
      </motion.figure>
    </motion.div>
  );
}

export default function LandingHero({ onStart }: { onStart: () => void }) {
  const t = useTranslations('landing');
  const nav = useTranslations('navigation');
  const x = useSpring(0, glide);
  const y = useSpring(0, glide);
  const minimize = useReduced();
  const reset = () => { x.set(0); y.set(0); };
  function lean(event: PointerEvent<HTMLSpanElement>) {
    if (minimize || event.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - box.left) / box.width - .5) * 10);
    y.set(((event.clientY - box.top) / box.height - .5) * 6);
  }
  return (
    <section className="landing-hero">
      <div className="landing-intro">
        <h1>{t('headline')}</h1>
        <div className="landing-intro-cta">
          <p>{t('heroDescription')}</p>
          <motion.span className="hero-action" onPointerMove={lean} onPointerLeave={reset} onPointerCancel={reset}
            onFocus={reset} style={{ x: minimize ? 0 : x, y: minimize ? 0 : y }}>
            <button type="button" className="btn btn-primary btn-lg" onClick={onStart}>
              {nav('getStarted')} <ArrowRight className="directional" size={18} aria-hidden="true" />
            </button>
          </motion.span>
        </div>
      </div>
      <ExamplePocket />
    </section>
  );
}
