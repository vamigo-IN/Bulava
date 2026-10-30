'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Tone = 'dark' | 'light';

/**
 * The sticky marketing header: a clay bar over the cream canvas. It follows the
 * section just below it (`data-header-tone="dark"` or `"light"`) and switches
 * to dark glass over the dark bands (pricing, footer). Pages that open on a
 * dark section pass `initialTone="dark"` so the first paint matches.
 *
 * An IntersectionObserver watches a one-pixel line under the bar, so nothing
 * is read while the page scrolls; it answers only when a section crosses that
 * line. Scrolled past the top (`data-scrolled`) comes from a sentinel the same
 * way. The glass blurs what is behind it only under a fine pointer: on touch
 * screens the blur was redrawn on every scrolled frame, and the bar is a
 * little more solid instead (globals.css).
 */
export function HeaderFrame({ children, initialTone = 'light' }: { children: ReactNode; initialTone?: Tone }) {
  const ref = useRef<HTMLElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [tone, setTone] = useState<Tone>(initialTone);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-header-tone]')).filter((node) => !el.contains(node));
    const under = new Set<HTMLElement>();
    let io: IntersectionObserver | null = null;

    const pick = () => {
      // The innermost toned section on the line wins; none: the cream canvas.
      const hits = [...under];
      const inner = hits.find((node) => !hits.some((other) => other !== node && node.contains(other)));
      setTone(inner?.dataset.headerTone === 'dark' ? 'dark' : 'light');
    };
    const watch = () => {
      io?.disconnect();
      under.clear();
      // A line one pixel tall, just under the bar (its height changes at the lg breakpoint).
      const line = Math.round(el.getBoundingClientRect().height);
      const below = Math.max(0, window.innerHeight - line - 1);
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) under.add(entry.target as HTMLElement);
            else under.delete(entry.target as HTMLElement);
          }
          pick();
        },
        { rootMargin: `-${line}px 0px -${below}px 0px` },
      );
      sections.forEach((node) => io!.observe(node));
    };
    watch();

    let resized = 0;
    const onResize = () => {
      window.clearTimeout(resized);
      resized = window.setTimeout(watch, 150);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const top = sentinel.current;
    const scroll = top ? new IntersectionObserver(([entry]) => setScrolled(!entry?.isIntersecting)) : null;
    if (top) scroll?.observe(top);

    return () => {
      io?.disconnect();
      scroll?.disconnect();
      window.clearTimeout(resized);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <>
      {/* The page's first 8 px: once they have scrolled away, the header is "scrolled". */}
      <div ref={sentinel} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-2 w-px" />
      <header
        ref={ref}
        data-tone={tone}
        data-scrolled={scrolled ? '' : undefined}
        className={cn(
          'site-header group/header sticky top-0 z-40 text-[var(--hdr-text)] transition-[background-color,box-shadow] duration-500',
          'bg-[var(--hdr-bg)] pointer-fine:backdrop-blur-xl pointer-fine:backdrop-saturate-150',
        )}
      >
        {children}
      </header>
    </>
  );
}
