'use client';

import { X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { INTRO_DONE_EVENT, IntroOverlay, TemplateRenderer, themeStyle } from '@bulava/template-engine';
import { createTranslator, formatEventDateWithWeekday } from '@bulava/localization';
import { isStageIntro, templateSampleContext, type TemplateDefinition } from '@bulava/template-schema';

/*
 * The template page's live parts, loaded only when a visitor asks for them
 * (TemplatePreviewSwitcher): the preview in another language, and the opening
 * replayed full screen. The page itself shows the preview the server drew, so
 * the template engine never loads with it.
 */

/** How long the names hold after a stage opening lands before the replay closes. */
const STAGE_HOLD_MS = 1900;

/** The preview drawn in the browser, in a language the server did not draw it in. */
export function LivePreview({ definition, eventType, tags, language }: { definition: TemplateDefinition; eventType: string; tags?: string[]; language: string }) {
  const ctx = useMemo(() => templateSampleContext(definition, { typeKey: eventType, language, tags }), [definition, eventType, language, tags]);
  return <TemplateRenderer definition={definition} context={ctx} mode="preview" language={language} lazySections />;
}

/** The opening replayed full screen, as a guest sees it on their phone; Escape or the close button leave. */
export function OpeningReplay({ definition, eventType, tags, language, play, onClose }: { definition: TemplateDefinition; eventType: string; tags?: string[]; language: string; play: number; onClose: () => void }) {
  const ctx = useMemo(() => templateSampleContext(definition, { typeKey: eventType, language, tags }), [definition, eventType, language, tags]);
  const intro = definition.website?.intro ?? 'none';
  if (intro === 'none') return null;
  const tr = createTranslator(language);
  return isStageIntro(intro) ? (
    <StagePreviewOpening definition={definition} language={language} ctx={ctx} play={play} closeLabel={tr('common.close')} onClose={onClose} />
  ) : (
    <PreviewOpening definition={definition} intro={intro} language={language} ctx={ctx} tr={tr} />
  );
}

/**
 * A stage opening replayed (final.md §3.2): the page's first section drawn live, so the real overlay drives the
 * real hero (its cover, camera and build-in), then the replay closes once the names have landed. Escape or the
 * close button leave at any time.
 */
function StagePreviewOpening({
  definition,
  language,
  ctx,
  play,
  closeLabel,
  onClose,
}: {
  definition: TemplateDefinition;
  language: string;
  ctx: ReturnType<typeof templateSampleContext>;
  play: number;
  closeLabel: string;
  onClose: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    let hold = 0;
    const done = () => {
      window.clearTimeout(hold);
      hold = window.setTimeout(() => setLeaving(true), STAGE_HOLD_MS);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    window.addEventListener(INTRO_DONE_EVENT, done);
    window.addEventListener('keydown', key);
    // Reduced motion: the opening never plays (nor says it is done), so the hero at rest is shown for the hold and the replay closes.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) done();
    return () => {
      window.clearTimeout(hold);
      window.removeEventListener(INTRO_DONE_EVENT, done);
      window.removeEventListener('keydown', key);
    };
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const out = window.setTimeout(() => close.current(), 450);
    return () => window.clearTimeout(out);
  }, [leaving]);

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden bg-black transition-opacity duration-[450ms]" style={{ opacity: leaving ? 0 : 1 }}>
      <TemplateRenderer definition={definition} context={ctx} mode="live" language={language} maxSections={1} introKey={`preview-${definition.templateKey}-${play}`} />
      <button
        type="button"
        onClick={() => close.current()}
        aria-label={closeLabel}
        className="absolute top-4 right-4 z-[70] inline-flex size-11 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/30 transition-colors hover:bg-black/65 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
      >
        <X aria-hidden className="size-5" />
      </button>
    </div>
  );
}

function PreviewOpening({
  definition,
  intro,
  language,
  ctx,
  tr,
}: {
  definition: TemplateDefinition;
  intro: Exclude<NonNullable<TemplateDefinition['website']>['intro'], 'none'>;
  language: string;
  ctx: ReturnType<typeof templateSampleContext>;
  tr: ReturnType<typeof createTranslator>;
}) {
  const names = ctx.couple ? `${ctx.couple.partnerOne} & ${ctx.couple.partnerTwo}` : (ctx.honoree?.name ?? ctx.event.title);
  const monogram = names
    .split(/\s+&\s+/)
    .map((p) => p.trim()[0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <div style={themeStyle(definition.theme, definition.theme.colors, definition.fonts)}>
      <IntroOverlay
        variant={intro}
        monogram={monogram || '♥'}
        labels={{
          open: tr('template.openInvite'),
          lanterns: tr('template.intro.lanterns'),
          seal: tr('template.intro.seal'),
          scratch: tr('template.intro.scratch'),
          reveal: tr('template.intro.reveal'),
          zipper: tr('template.intro.zipper'),
          ribbon: tr('template.intro.ribbon'),
        }}
        revealText={ctx.event.startDate ? formatEventDateWithWeekday(ctx.event.startDate, { language, timeZone: ctx.event.timezone }) : undefined}
        storageKey={`bulava-preview-intro:${definition.templateKey}:${Date.now()}`}
        colors={definition.theme.colors}
      />
    </div>
  );
}
