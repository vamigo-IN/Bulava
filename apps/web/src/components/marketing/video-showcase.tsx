'use client';

import { Play } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PlayerRef } from '@remotion/player';
import type { TemplateDefinition } from '@bulava/template-schema';
import { TiltCard } from '@/components/effects/tilt-card';
import { watchVisibility } from '@/lib/motion/observe';
import { cn } from '@/lib/utils';

// The player (Remotion, the film engine, its fonts and sample photos) loads only when a visitor taps play.
const VideoPlayer = dynamic(() => import('./video-player').then((m) => m.VideoPlayer), { ssr: false });

/** Where each phone starts its entrance: the outer two turned in from the sides. */
const ENTRANCE = [
  'motion-safe:[transform:translateY(48px)_rotateY(18deg)]',
  'motion-safe:[transform:translateY(48px)]',
  'motion-safe:[transform:translateY(48px)_rotateY(-18deg)]',
];

export interface ShowcaseFilm {
  key: string;
  name: string;
  eventType: string;
  definition: TemplateDefinition;
  /** Its poster, drawn on the server (`FilmPoster`): what the phone shows until it plays. */
  poster: ReactNode;
}

/**
 * Video templates in phones, each on its poster with a play button. A tap
 * loads the live player (the same Remotion composition the video worker
 * renders) for that film alone: one plays at a time, and it pauses while
 * scrolled off screen and goes on when it is back. Nothing about the films
 * loads until then. The phones turn in from the side as they come into view
 * (a CSS transition) and lean toward a mouse pointer.
 */
export function VideoShowcase({ templates, playLabel }: { templates: ShowcaseFilm[]; playLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const stop = watchVisibility(
      node,
      (entry) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        stop();
      },
      '-60px',
    );
    return stop;
  }, []);

  return (
    <div ref={ref} className="grid grid-cols-1 justify-items-center gap-10 min-[560px]:grid-cols-2 lg:grid-cols-3 [perspective:1400px]">
      {templates.map((tpl, i) => (
        <figure
          key={tpl.key}
          className={cn(
            'group flex flex-col items-center transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
            shown ? null : ['motion-safe:opacity-0', ENTRANCE[i % ENTRANCE.length]],
          )}
          style={{ transitionDelay: `${i * 120}ms` }}
        >
          <div className="relative">
            <span aria-hidden="true" className="absolute -bottom-6 left-1/2 h-10 w-4/5 -translate-x-1/2 rounded-[50%] bg-[rgba(70,40,26,0.4)] blur-2xl" />
            <TiltCard className="rounded-[2.2rem]" max={5} glare={false}>
              <div className="phone-frame shadow-[0_40px_80px_-32px_rgba(70,40,26,0.6)] transition-shadow duration-500 group-hover:shadow-[0_44px_90px_-28px_rgba(122,29,39,0.5)]" style={{ width: 244, height: 434 }}>
                {/* The poster stays underneath: the player draws over it once it has loaded. */}
                <div className="absolute inset-0">{tpl.poster}</div>
                {playing === tpl.key ? (
                  <FilmPlayer film={tpl} label={playLabel} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlaying(tpl.key)}
                    aria-label={`${playLabel}: ${tpl.name}`}
                    className="group/play absolute inset-0 z-10 flex items-end justify-center bg-gradient-to-t from-black/45 via-transparent to-transparent pb-8"
                  >
                    <span className="btn-3d btn-3d-gold min-h-12 gap-2 rounded-full px-5 text-sm transition-[translate,filter] duration-300 group-hover/play:-translate-y-0.5">
                      <Play aria-hidden className="size-4 fill-current" />
                      {playLabel}
                    </span>
                  </button>
                )}
              </div>
            </TiltCard>
          </div>
          <figcaption className="mt-7 font-display text-2xl text-ink transition-colors duration-300 group-hover:text-brand-700">{tpl.name}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** The film playing: paused while its phone is off screen, playing again when it comes back. */
function FilmPlayer({ film, label }: { film: ShowcaseFilm; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<PlayerRef | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // Only a film this paused goes on by itself (one the visitor paused with a click stays paused).
    let rested = false;
    return watchVisibility(el, (entry) => {
      const p = player.current;
      if (!p) return;
      if (!entry.isIntersecting && p.isPlaying()) {
        p.pause();
        rested = true;
      } else if (entry.isIntersecting && rested) {
        rested = false;
        p.play();
      }
    });
  }, []);

  return (
    <div ref={box} className="absolute inset-0 z-10">
      <VideoPlayer definition={film.definition} eventType={film.eventType} label={label} playerRef={player} />
    </div>
  );
}
