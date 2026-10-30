'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const MIN = 0.4;

/**
 * Shrinks its text (never grows it) until it fits the parent box: long names
 * must never break a canvas composition. Words stay whole: a word wider than
 * the box shrinks the text instead of breaking inside it (only a word too wide
 * even at the smallest size breaks, as the server renders it). The server
 * renders at full size; the browser measures once the fonts are in and
 * whenever the box resizes. The factor is a CSS variable, so the design's own
 * size stays the base.
 */
export function FitText({ children, lineHeight, singleLine }: { children: ReactNode; lineHeight: number; singleLine?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState(1);
  const [whole, setWhole] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    let frame = 0;
    const fits = () => el.scrollWidth <= box.clientWidth + 0.5 && el.scrollHeight <= box.clientHeight + 0.5;
    // Try full size first, then halve the gap until the text fits in both directions.
    const search = () => {
      el.style.setProperty('--fit', '1');
      if (fits()) return 1;
      let lo = MIN;
      let hi = 1;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        el.style.setProperty('--fit', String(mid));
        if (fits()) lo = mid;
        else hi = mid;
      }
      el.style.setProperty('--fit', String(lo));
      return lo;
    };
    const measure = () => {
      // A word that cannot break inside overflows the box when it is too wide, so the text shrinks for it.
      el.style.overflowWrap = 'normal';
      let next = search();
      const kept = fits();
      if (!kept) {
        // Too wide even at the smallest size (one very long word): it breaks rather than being cut off.
        el.style.overflowWrap = 'break-word';
        next = search();
      }
      setWhole(kept);
      setFit(next);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    schedule();
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    void fonts?.ready.then(schedule);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [children, singleLine]);

  // Never a transition on the size: with reduced motion the site gives every element a 0.01 ms
  // transition (globals.css), and a measurement right after a change would read the old size.
  return (
    <span ref={ref} style={{ display: 'block', width: '100%', whiteSpace: singleLine ? 'nowrap' : undefined, overflowWrap: whole ? 'normal' : undefined, fontSize: 'calc(1em * var(--fit, 1))', lineHeight, transitionProperty: 'none', ['--fit' as string]: String(fit) }}>
      {children}
    </span>
  );
}
