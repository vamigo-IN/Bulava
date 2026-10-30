'use client';

import { useEffect } from 'react';

/*
 * What a page does about the sections off screen. Below the first, sections are drawn only as they near the
 * screen (`content-visibility: auto` on `.bulava-lazy`, styles.tsx), and their looping decoration rests while
 * they are away.
 */

/**
 * Rests the page's looping decoration (glowing lamps, flickering flames, twinkling stars, swaying
 * garlands…) while a section is well off screen: `data-bulava-off` on the section pauses every
 * animation inside it (styles.tsx), as `.bulava-stage-off` does for a stage. Off screen, Chrome cannot
 * hand those animations to the compositor and ran them on the main thread, so a page at rest stayed busy.
 * A section wakes half a screen before it shows, so its entrance never waits. Nothing runs for reduced motion
 * (the loops are off then anyway).
 */
export function PauseOffscreen({ rootId }: { rootId: string }) {
  useEffect(() => {
    const page = document.getElementById(rootId)?.querySelector<HTMLElement>(':scope > .bulava-page');
    if (!page || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sections = Array.from(page.children) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.removeAttribute('data-bulava-off');
          else entry.target.setAttribute('data-bulava-off', '');
        }
      },
      { rootMargin: '50% 0px' },
    );
    sections.forEach((section) => io.observe(section));
    return () => {
      io.disconnect();
      sections.forEach((section) => section.removeAttribute('data-bulava-off'));
    };
  }, [rootId]);
  return null;
}

/** How long a jump keeps following its section, in ms. */
const FOLLOW_MS = 3000;

/**
 * Lands in-page links (the page menu's #venue, an address with #rsvp) on their section. The browser works
 * out where a section is from the stand-in heights of the sections above it that it has not drawn yet; as
 * the ones near the destination are drawn their real heights move it. So after a jump this follows the
 * section for a moment and scrolls on to where it really is (smoothly when the page scrolls smoothly),
 * until it holds still or the guest scrolls by themselves. Only on pages whose sections are drawn lazily.
 */
export function LandOnSections({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    const page = root?.querySelector<HTMLElement>(':scope > .bulava-lazy');
    if (!root || !page) return;
    let frame = 0;
    let target: HTMLElement | null = null;
    let until = 0;
    let last = Number.NaN;
    let still = 0;
    const smooth = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches && getComputedStyle(document.documentElement).scrollBehavior === 'smooth';
    const step = () => {
      frame = 0;
      if (!target || performance.now() > until) {
        target = null;
        return;
      }
      const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const top = target.getBoundingClientRect().top;
      const destination = Math.round(window.scrollY + top - margin);
      if (Number.isNaN(last) || Math.abs(destination - last) > 1) {
        last = destination;
        still = 0;
        window.scrollTo({ top: destination, behavior: smooth() ? 'smooth' : 'instant' });
      } else if (Math.abs(top - margin) <= 1 && ++still > 20) {
        target = null;
        return;
      }
      frame = requestAnimationFrame(step);
    };
    const land = (id: string) => {
      const el = id ? document.getElementById(id) : null;
      if (!el || !page.contains(el)) return;
      target = el;
      last = Number.NaN;
      still = 0;
      until = performance.now() + FOLLOW_MS;
      if (!frame) frame = requestAnimationFrame(step);
    };
    const fromHash = () => {
      try {
        land(decodeURIComponent(window.location.hash.slice(1)));
      } catch {
        // A malformed address: nothing to land on.
      }
    };
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (link) land(link.getAttribute('href')!.slice(1));
    };
    // The guest scrolling by themselves takes over.
    const release = () => {
      target = null;
    };
    if (window.location.hash) fromHash();
    window.addEventListener('hashchange', fromHash);
    root.addEventListener('click', onClick);
    window.addEventListener('wheel', release, { passive: true });
    window.addEventListener('touchstart', release, { passive: true });
    window.addEventListener('keydown', release);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', fromHash);
      root.removeEventListener('click', onClick);
      window.removeEventListener('wheel', release);
      window.removeEventListener('touchstart', release);
      window.removeEventListener('keydown', release);
    };
  }, [rootId]);
  return null;
}
