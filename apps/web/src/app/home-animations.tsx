'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { watchVisibility } from '@/lib/motion/observe';
import { cn } from '@/lib/utils';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Variant = 'up' | 'scale' | 'left' | 'right';

/** A reveal plays once the element's top passes 86% of the screen's height. */
const REVEAL_MARGIN = '0px 0px -14% 0px';
/** A "How it works" step lights up once its top passes 72% of the screen's height. */
const STEP_MARGIN = '0px 0px -28% 0px';

/** The line an entry's top must pass (the observer's shrunk screen), in viewport pixels. */
const lineOf = (entry: IntersectionObserverEntry) => entry.rootBounds?.bottom ?? window.innerHeight;

/**
 * Plays the entrance of `targets` once `trigger` reaches its line: a CSS animation (`data-reveal`
 * in globals.css) that runs on the compositor, cleared when it ends so hover effects work as written.
 * What is already on screen when the page wakes up (or was scrolled past) stays as drawn: only
 * what still lies below the screen waits, hidden, for its turn. Returns the clean-up.
 */
function revealOnce(trigger: HTMLElement, targets: HTMLElement[], { variant, delay, stagger, margin }: { variant: Variant; delay: number; stagger: number; margin: string }) {
  const clear = (el: HTMLElement) => {
    el.removeAttribute('data-reveal');
    el.removeAttribute('data-reveal-from');
    el.style.removeProperty('--reveal-delay');
  };
  const ends: Array<() => void> = [];
  let first = true;
  const stop = watchVisibility(
    trigger,
    (entry) => {
      const top = entry.boundingClientRect.top;
      if (first) {
        first = false;
        // Below the screen: hidden until it is reached. Anything else is (or was) in view already.
        if (top >= window.innerHeight) {
          for (const el of targets) {
            el.setAttribute('data-reveal-from', variant);
            el.setAttribute('data-reveal', 'wait');
          }
          return;
        }
        stop();
        return;
      }
      if (top >= lineOf(entry)) return;
      stop();
      targets.forEach((el, i) => {
        el.style.setProperty('--reveal-delay', `${(delay + i * stagger).toFixed(2)}s`);
        el.setAttribute('data-reveal', 'in');
        const done = (e: AnimationEvent) => {
          if (e.target !== el) return;
          el.removeEventListener('animationend', done);
          clear(el);
        };
        el.addEventListener('animationend', done);
        ends.push(() => el.removeEventListener('animationend', done));
      });
    },
    margin,
  );
  return () => {
    stop();
    ends.forEach((end) => end());
    targets.forEach(clear);
  };
}

/**
 * Reveals its content once, as it scrolls into view. With `stagger`, the
 * elements matching that selector come in one after another instead. The
 * entrance fades with opacity only, never `visibility`: content waiting for its
 * reveal stays in the accessibility tree, so screen readers and AI agents read
 * the whole page, and Tab can reach it (focus scrolls it into view, which
 * reveals it). Nothing hides before the page's script runs, nor with reduced motion.
 */
export function Reveal({ children, variant = 'up', delay = 0, stagger, className }: { children: ReactNode; variant?: Variant; delay?: number; stagger?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const targets = stagger ? Array.from(el.querySelectorAll<HTMLElement>(stagger)) : [el];
    if (!targets.length) return;
    return revealOnce(el, targets, { variant, delay, stagger: stagger ? 0.08 : 0, margin: REVEAL_MARGIN });
  }, [variant, delay, stagger]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * The "How it works" rail: steps (`[data-step]`) rise in one after another and
 * light up (`data-active`) as they pass the lower third of the screen, and
 * go dark again when scrolled back below it. Without motion they are simply lit.
 */
export function StepsProgress({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const steps = Array.from(el.querySelectorAll<HTMLElement>('[data-step]'));
    if (reducedMotion()) {
      steps.forEach((s) => s.setAttribute('data-active', ''));
      return;
    }
    const entrance = revealOnce(el, steps, { variant: 'up', delay: 0, stagger: 0.12, margin: '0px 0px -18% 0px' });
    const lights = steps.map((step) =>
      watchVisibility(
        step,
        (entry) => {
          if (entry.boundingClientRect.top < lineOf(entry)) step.setAttribute('data-active', '');
          else step.removeAttribute('data-active');
        },
        STEP_MARGIN,
      ),
    );
    return () => {
      entrance();
      lights.forEach((stop) => stop());
    };
  }, []);

  return (
    <div ref={ref} className={cn('relative', className)}>
      {children}
    </div>
  );
}

/**
 * Moves decoration (mandalas, glows) at its own pace while the page scrolls: 15% of its height
 * down to 15% up as it crosses the screen. A CSS scroll-driven animation (`.parallax` in
 * globals.css), so the compositor moves it without any script; browsers without scroll
 * timelines, and reduced motion, keep it still.
 */
export function Parallax({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden="true" className={cn('parallax pointer-events-none', className)}>
      {children}
    </div>
  );
}
