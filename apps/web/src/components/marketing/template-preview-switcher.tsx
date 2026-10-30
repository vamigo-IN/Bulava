'use client';

import { Monitor, Play, Smartphone } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { TemplateDefinition } from '@bulava/template-schema';
import { cn } from '@/lib/utils';

/** A segmented control: a pressed-in track with the chosen segment raised as a 3D button. */
const SEGMENTS = 'clay-inset inline-flex gap-1 rounded-full p-1.5';
const segment = (on: boolean) =>
  cn('inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-medium', on ? 'btn-3d' : 'text-stone-600 transition-colors duration-300 hover:text-ink');

const VideoPlayer = dynamic(() => import('./video-player').then((m) => m.VideoPlayer), { ssr: false, loading: () => <div className="skeleton h-full w-full" /> });

type Live = typeof import('./template-preview-live');

/** The template's definition from the public API, for the parts drawn in the browser (another language, the opening). */
async function loadDefinition(key: string): Promise<TemplateDefinition> {
  const res = await fetch(`/api/v1/public/templates/${encodeURIComponent(key)}`, { headers: { accept: 'application/json' } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { definition?: TemplateDefinition } } | null;
  if (!res.ok || !body?.success || !body.data?.definition) throw new Error(`Template ${key}: ${res.status}`);
  return body.data.definition;
}

/**
 * A template's preview with sample content, in a phone or a desktop frame. A
 * website's English preview is drawn by the server (`preview`), so the page
 * ships no template engine: the browser only moves it between the frames.
 * Hindi and the opening replay are drawn live, and their code (the engine)
 * and the template's definition load when a visitor first asks for them.
 * Films and cards (`definition`) play in the film player.
 */
export function TemplatePreviewSwitcher({
  templateKey,
  type,
  intro,
  eventType,
  tags,
  preview,
  definition,
  labels,
}: {
  templateKey: string;
  type: TemplateDefinition['type'];
  /** The website's opening ('none' without one). */
  intro: string;
  eventType: string;
  tags?: string[];
  /** A website's preview in English, drawn by the server. */
  preview?: ReactNode;
  /** Films and cards only: what the player draws. */
  definition?: TemplateDefinition;
  labels: { mobile: string; desktop: string; note: string; playOpening?: string };
}) {
  const [view, setView] = useState<'mobile' | 'desktop'>('mobile');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [opening, setOpening] = useState<number | null>(null);
  const [live, setLive] = useState<{ mod: Live; definition: TemplateDefinition } | null>(null);
  const [loading, setLoading] = useState(false);
  const isWebsite = type === 'WEBSITE';

  /** The engine and the definition, once. */
  const ensureLive = async () => {
    if (live) return live;
    setLoading(true);
    try {
      const [mod, full] = await Promise.all([import('./template-preview-live'), loadDefinition(templateKey)]);
      const next = { mod, definition: full };
      setLive(next);
      return next;
    } finally {
      setLoading(false);
    }
  };

  const chooseLanguage = (l: 'en' | 'hi') => {
    setLanguage(l);
    // Back to English if the Hindi preview cannot be drawn (offline, or the API is away).
    if (l !== 'en') ensureLive().catch(() => setLanguage('en'));
  };
  const playOpening = () => {
    ensureLive()
      .then(() => setOpening(Date.now()))
      .catch(() => undefined);
  };

  // Until the Hindi preview is ready the English one stays, marked busy.
  const content = language !== 'en' && live ? <live.mod.LivePreview definition={live.definition} eventType={eventType} tags={tags} language={language} /> : preview;
  const desktop = isWebsite && view === 'desktop';

  return (
    <div className="flex flex-col items-center">
      <div className="mb-7 flex flex-wrap items-center justify-center gap-3">
        {isWebsite ? (
          <div className={SEGMENTS}>
            {(['mobile', 'desktop'] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={segment(view === v)}>
                {v === 'mobile' ? <Smartphone aria-hidden className="size-4" /> : <Monitor aria-hidden className="size-4" />}
                {labels[v]}
              </button>
            ))}
          </div>
        ) : null}
        {isWebsite ? (
          <div className={SEGMENTS}>
            {(['en', 'hi'] as const).map((l) => (
              <button key={l} type="button" onClick={() => chooseLanguage(l)} aria-pressed={language === l} className={segment(language === l)}>
                {l === 'en' ? 'English' : 'हिन्दी'}
              </button>
            ))}
          </div>
        ) : null}
        {isWebsite && intro !== 'none' && labels.playOpening ? (
          <button type="button" onClick={playOpening} aria-busy={loading && opening === null ? true : undefined} className="btn-3d btn-3d-gold min-h-11 rounded-full px-5 text-sm">
            <Play aria-hidden className="size-3.5 fill-current" />
            {labels.playOpening}
          </button>
        ) : null}
      </div>

      {!isWebsite ? (
        <div className="phone-frame shadow-lift" style={{ width: 'min(324px, 100%)', height: type === 'DIGITAL_CARD' ? 419 : 590 }}>
          {definition ? <VideoPlayer definition={definition} eventType={eventType} label={definition.name} /> : null}
        </div>
      ) : (
        // One frame for both views, so the preview inside is moved, never drawn again.
        <div
          className={
            desktop
              ? 'w-full overflow-hidden rounded-2xl border-8 border-ink bg-ink shadow-[0_2px_6px_rgba(28,25,23,0.06),0_50px_90px_-30px_rgba(47,7,16,0.45)]'
              : 'phone-frame shadow-[0_2px_6px_rgba(28,25,23,0.06),0_50px_90px_-30px_rgba(47,7,16,0.45)]'
          }
          style={desktop ? undefined : { width: 'min(404px, 100%)', height: 820 }}
        >
          {desktop ? (
            <div className="flex h-8 items-center gap-1.5 bg-ink px-3" aria-hidden>
              <span className="size-2.5 rounded-full bg-red-400" />
              <span className="size-2.5 rounded-full bg-amber-400" />
              <span className="size-2.5 rounded-full bg-green-400" />
            </div>
          ) : null}
          <div className={cn('overflow-y-auto overscroll-contain bg-white', desktop ? 'h-[760px]' : 'h-full w-full')} aria-busy={loading && language !== 'en' ? true : undefined}>
            <DesktopZoom on={desktop}>{content}</DesktopZoom>
          </div>
        </div>
      )}
      <p className="mt-4 max-w-md text-center text-sm text-stone-500">{labels.note}</p>
      {opening !== null && live ? (
        <live.mod.OpeningReplay key={opening} definition={live.definition} eventType={eventType} tags={tags} language={language} play={opening} onClose={() => setOpening(null)} />
      ) : null}
    </div>
  );
}

/**
 * A desktop preview lays the page out at a laptop width and zooms it to the
 * frame, so desktop layouts (and canvas desktop artboards) show as a visitor
 * sees them rather than as a tablet. Off, it is a plain full-width box (the
 * same elements, so switching views never redraws the preview).
 */
function DesktopZoom({ on, width = 1280, children }: { on: boolean; width?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const fit = () => setZoom(Math.min(1, el.clientWidth / width));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [on, width]);
  return (
    <div ref={ref} className="w-full overflow-hidden">
      <div style={on ? { width, zoom } : undefined}>{children}</div>
    </div>
  );
}
