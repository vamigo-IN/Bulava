'use client';

import { useEffect } from 'react';
import { CursorFollower } from '@/components/effects/cursor-follower';
import { pauseOffscreen } from '@/lib/motion/observe';

/**
 * The marketing site's feel: the trailing cursor, and looping decoration that rests while it is
 * off screen (lib/motion/observe). Scrolling is the browser's own. Mounted by the site header.
 */
export function MarketingEffects({ viewLabel }: { viewLabel: string }) {
  useEffect(() => {
    // The whole page must have arrived (it can still be streaming while the header wakes up).
    let stop: (() => void) | null = null;
    const start = () => (stop = pauseOffscreen());
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
    return () => {
      document.removeEventListener('DOMContentLoaded', start);
      stop?.();
    };
  }, []);
  return <CursorFollower viewLabel={viewLabel} />;
}
