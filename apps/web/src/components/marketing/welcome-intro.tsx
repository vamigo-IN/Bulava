'use client';

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Mandala } from '@bulava/template-engine/src/ornaments';

type IntroPhase = 'flourish' | 'welcome' | 'fade' | 'zoom' | 'done';
const SEEN_KEY = 'bulava-welcome-flowers-v4';
const SEQUENCE = {
  flourish: { delay: 1_200, next: 'welcome' },
  welcome: { delay: 3_600, next: 'fade' },
  fade: { delay: 1_000, next: 'zoom' },
  zoom: { delay: 2_400, next: 'done' },
} as const;

/** Deterministic positions keep server and client markup identical. CSS does the motion. */
function RosePetals() {
  return (
    <div className="bulava-intro__petals" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          className="bulava-intro__petal-fall"
          style={{
            '--petal-left': `${(i * 37 + 9) % 100}%`,
            '--petal-size': `${11 + (i % 5) * 3}px`,
            '--petal-duration': `${12 + (i % 6)}s`,
            '--petal-delay': `${-((i * 2.7) % 17)}s`,
            '--petal-drift': `${(i % 2 ? 1 : -1) * (24 + (i % 4) * 12)}px`,
            '--petal-turn': `${i * 47}deg`,
          } as CSSProperties}
        >
          <i className="bulava-intro__petal" />
        </span>
      ))}
    </div>
  );
}

/** Slim woven-style wedding bands: maroon fabric, gold diamonds and little leaves. */
function WeddingBands() {
  const id = useId().replace(/:/g, '');
  return (
    <div className="bulava-intro__bands" aria-hidden="true">
      {['left', 'right'].map((side) => (
        <svg key={side} className={`bulava-intro__band bulava-intro__band--${side}`} width="20" height="100%" focusable="false">
          <defs>
            <pattern id={`${id}-${side}`} width="20" height="64" patternUnits="userSpaceOnUse">
              <path d="M0 0H20V64H0Z" fill="#8d394d" />
              <path d="M2 0V64M18 0V64" stroke="#e4be73" strokeWidth="1" />
              <path d="M10 8L15 17L10 26L5 17Z" fill="none" stroke="#edce8d" />
              <circle cx="10" cy="17" r="2" fill="#edce8d" />
              <path d="M10 53V34M10 46Q2 43 6 38Q11 40 10 46ZM10 50Q18 47 14 42Q9 44 10 50Z" fill="#dfbb77" stroke="#dfbb77" strokeWidth="0.7" />
              <circle cx="10" cy="59" r="1" fill="#edce8d" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id}-${side})`} />
        </svg>
      ))}
    </div>
  );
}

/** Lightweight flower toran, drawn locally so the welcome needs no image downloads. */
function WeddingGarland() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="bulava-intro__garland" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <defs>
        <g id={`${id}-marigold`}>
          {Array.from({ length: 8 }, (_, i) => (
            <ellipse key={i} cx="0" cy="-7" rx="5.5" ry="8" fill={i % 2 ? '#e8a139' : '#f3c65c'} transform={`rotate(${i * 45})`} />
          ))}
          <circle r="7" fill="#cb8b36" />
          <circle r="3.5" fill="#f6d58b" />
        </g>
        <g id={`${id}-rose`}>
          {Array.from({ length: 6 }, (_, i) => (
            <ellipse key={i} cx="0" cy="-5" rx="7" ry="9" fill={i % 2 ? '#b84e6d' : '#d57b89'} transform={`rotate(${i * 60})`} />
          ))}
          <circle r="7" fill="#8c3d4c" />
          <path d="M-4 1 Q-4 -5 2 -3 Q6 1 0 4" fill="none" stroke="#d79c91" strokeWidth="2" />
        </g>
        <g id={`${id}-leaves`} fill="#718d66">
          <path d="M0 0 Q-23 -25 -28 -10 Q-25 7 0 0Z" />
          <path d="M0 0 Q23 -25 28 -10 Q25 7 0 0Z" />
        </g>
      </defs>
      <path d="M-10 20 Q240 224 480 20 Q720 224 960 20 Q1200 224 1450 20" fill="none" stroke="#ab8b50" strokeWidth="2" opacity="0.65" />
      {Array.from({ length: 37 }, (_, i) => {
        const x = i * 40;
        const t = (x % 480) / 480;
        const y = 20 + 408 * t * (1 - t);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {i % 2 === 0 ? <use href={`#${id}-leaves`} transform={`translate(0 9) rotate(${i % 4 ? -14 : 14})`} /> : null}
            <use href={`#${id}-${i % 6 === 3 ? 'rose' : 'marigold'}`} transform={`rotate(${i * 17}) scale(${i % 6 === 3 ? 1.12 : 0.9})`} />
          </g>
        );
      })}
      {[0, 480, 960, 1440].map((x) => (
        <g key={x} transform={`translate(${x} 20)`}>
          <path d="M0 0 V167" stroke="#b69855" strokeWidth="1.5" />
          {[32, 57, 82, 107].map((y, i) => <use key={y} href={`#${id}-${i === 2 ? 'rose' : 'marigold'}`} transform={`translate(0 ${y}) scale(0.7)`} />)}
          <use href={`#${id}-leaves`} transform="translate(0 133) rotate(180) scale(0.65)" />
          <circle cy="166" r="4" fill="#c69d50" />
        </g>
      ))}
    </svg>
  );
}

/** A short, once-per-tab welcome that opens into the home page. */
export function WelcomeIntro() {
  const [phase, setPhase] = useState<IntroPhase>('flourish');
  const skipRef = useRef<HTMLButtonElement>(null);
  const isDone = phase === 'done';

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('done');
      return;
    }
    try {
      if (window.sessionStorage.getItem(SEEN_KEY) === '1') {
        setPhase('done');
        return;
      }
      window.sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Private browsing can disable storage; the intro still completes normally.
    }
  }, []);

  useEffect(() => {
    if (phase === 'done') return;
    const { delay, next } = SEQUENCE[phase];
    const timer = window.setTimeout(() => setPhase(next), delay);
    return () => window.clearTimeout(timer);
  }, [isDone, phase]);

  useEffect(() => {
    if (isDone) return;
    const background = [...document.querySelectorAll<HTMLElement>('header, main, footer')].map((element) => ({ element, inert: element.inert }));
    for (const { element } of background) element.inert = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPhase('done');
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      for (const { element, inert } of background) element.inert = inert;
      document.body.style.overflow = previousOverflow;
    };
  }, [isDone]);

  useEffect(() => {
    if (phase === 'flourish') skipRef.current?.focus({ preventScroll: true });
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div className={`bulava-intro bulava-intro--${phase}`} role="dialog" aria-modal="true" aria-labelledby="bulava-intro-title">
      <div className="bulava-intro__wash" aria-hidden="true" />
      <div className="bulava-intro__garden" aria-hidden="true">
        {['center', 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'left', 'right'].map((position) => (
          <div key={position} className={`bulava-intro__flower bulava-intro__flower--${position}`}>
            <Mandala />
          </div>
        ))}
      </div>

      <RosePetals />
      <WeddingBands />
      <WeddingGarland />
      <div className="bulava-intro__message">
        <p className="bulava-intro__eyebrow">For every beautiful beginning</p>
        <p className="bulava-intro__welcome">Welcome to</p>
        <h1 id="bulava-intro-title">Bulava<span>.</span></h1>
        <p className="bulava-intro__tagline">Digital invitations for every Indian celebration.</p>
      </div>

      <button ref={skipRef} type="button" className="bulava-intro__skip" onClick={() => setPhase('done')}>
        Skip intro <span aria-hidden="true">↗</span>
      </button>
      <span className="sr-only" aria-live="polite">{phase === 'welcome' ? 'Welcome to Bulava. Digital invitations for every Indian celebration.' : ''}</span>
    </div>
  );
}
