'use client';

import { ChevronLeft, ChevronRight, Copy, Eraser, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Artboard, CardFormat, TemplateDefinition } from '@bulava/template-schema';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { cardOriginOf } from './card-boards';
import { pageBoard, sceneOf, sectionOf, type DesignPage } from './pages';

/** What a page is called on the strip: the opening, a function's card, a section, a scene with its length, a card's format. */
export function pageLabel(def: TemplateDefinition, page: DesignPage): string {
  if (page.kind === 'card') return t(`design.page.card.${page.refId as CardFormat}`);
  if (page.kind === 'scene') {
    const scene = sceneOf(def, page);
    return t('design.page.scene', { n: page.index + 1, seconds: scene?.durationSec ?? 0 });
  }
  if (page.index === 0) return t('design.page.opening');
  if (sectionOf(def, page)?.repeatPerFunction) return t('design.page.functionCard');
  return t('design.page.section', { id: page.refId });
}

/** A card page's state, for its title: drawn here, or fitted from another board. */
function cardState(def: TemplateDefinition, page: DesignPage): string {
  const origin = cardOriginOf(def, page.refId as CardFormat);
  if (origin === 'drawn') return t('design.card.drawn');
  if (origin === 'none') return t('design.card.empty');
  return t('design.card.fittedFrom', { source: t(`design.card.source.${origin}`) });
}

const THUMB_HEIGHT = 76;

/**
 * The pages along the foot of the Design Studio: every board of the template,
 * drawn small. Pick one to work on it; the current one can be copied, moved
 * or removed, and a new empty page added after it. A card's formats come last,
 * after a rule, in a fixed order: one not drawn for the card is outlined
 * dashed, and removing a drawn one fits it again.
 */
export function PagesStrip({
  definition,
  pages,
  current,
  draw,
  onPick,
  onAdd,
  onDuplicate,
  onMove,
  onRemove,
}: {
  definition: TemplateDefinition;
  pages: DesignPage[];
  current: string;
  draw: (board: Artboard, page: DesignPage) => ReactNode;
  onPick: (id: string) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const at = pages.findIndex((p) => p.id === current);
  const page = pages[at];
  const sameKind = page ? pages.filter((p) => p.kind === page.kind) : [];
  const kindAt = page ? sameKind.indexOf(page) : -1;
  const card = page?.kind === 'card';
  const firstCard = pages.find((p) => p.kind === 'card');
  const tile = (p: DesignPage) => {
    const board = pageBoard(definition, p, 'mobile');
    const width = board ? Math.round((THUMB_HEIGHT * board.width) / board.height) : 44;
    const fitted = p.kind === 'card' && !p.onCanvas;
    const label = pageLabel(definition, p);
    return (
      <button
        key={p.id}
        type="button"
        onClick={() => onPick(p.id)}
        aria-pressed={p.id === current}
        title={p.kind === 'card' ? `${label} · ${cardState(definition, p)}` : label}
        className={cn('group flex shrink-0 flex-col items-center gap-1 rounded-lg p-1 text-[10px]', p.id === current ? 'bg-brand-50 text-brand-800 ring-2 ring-brand-500' : 'text-stone-600 hover:bg-stone-100')}
      >
        <span className={cn('block overflow-hidden rounded border bg-white shadow-sm', fitted ? 'border-dashed border-stone-400' : 'border-stone-200')} style={{ width, height: THUMB_HEIGHT }}>
          {board ? <span className={cn('pointer-events-none block origin-top-left', fitted && 'opacity-60')} style={{ width: board.width, transform: `scale(${THUMB_HEIGHT / board.height})` }}>{draw(board, p)}</span> : null}
        </span>
        <span className="max-w-[110px] truncate">{label}</span>
      </button>
    );
  };
  return (
    <div className="flex items-center gap-3 border-t border-stone-200 bg-white px-3 py-2" aria-label={t('design.pages')}>
      <div className="flex min-w-0 flex-1 items-end gap-2 overflow-x-auto pb-1">
        {pages.filter((p) => p.kind !== 'card').map(tile)}
        <button type="button" onClick={onAdd} className="flex shrink-0 flex-col items-center gap-1 rounded-lg p-1 text-[10px] text-stone-600 hover:bg-stone-100" title={t('design.page.add')}>
          <span className="grid place-items-center rounded border border-dashed border-stone-300 bg-stone-50" style={{ width: 44, height: THUMB_HEIGHT }}>
            <Plus className="size-4" aria-hidden />
          </span>
          <span>{t('design.page.add')}</span>
        </button>
        {firstCard ? (
          <>
            <span className="mx-1 w-px shrink-0 self-stretch bg-stone-200" aria-hidden />
            <span role="group" aria-label={t('design.card.pages')} className="flex shrink-0 items-end gap-2">
              {pages.filter((p) => p.kind === 'card').map(tile)}
            </span>
          </>
        ) : null}
      </div>
      {page ? (
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" className="rounded p-1.5 text-stone-500 hover:bg-stone-100 disabled:opacity-40" aria-label={t('design.page.earlier')} title={t('design.page.earlier')} disabled={card || kindAt <= 0} onClick={() => onMove(-1)}>
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" className="rounded p-1.5 text-stone-500 hover:bg-stone-100 disabled:opacity-40" aria-label={t('design.page.later')} title={t('design.page.later')} disabled={card || kindAt === -1 || kindAt >= sameKind.length - 1} onClick={() => onMove(1)}>
            <ChevronRight className="size-4" />
          </button>
          <button type="button" className="rounded p-1.5 text-stone-500 hover:bg-stone-100 disabled:opacity-40" aria-label={t('design.page.duplicate')} title={t('design.page.duplicate')} disabled={card} onClick={onDuplicate}>
            <Copy className="size-4" />
          </button>
          {card ? (
            // A card's formats stay pages: their drawing goes, and the format is fitted again.
            <button type="button" className="rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-40" aria-label={t('design.card.remove')} title={t('design.card.remove')} disabled={!page.onCanvas} onClick={onRemove}>
              <Eraser className="size-4" />
            </button>
          ) : (
            <button type="button" className="rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-40" aria-label={t('design.page.remove')} title={t('design.page.remove')} disabled={pages.filter((p) => p.kind !== 'card').length <= 1} onClick={onRemove}>
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
