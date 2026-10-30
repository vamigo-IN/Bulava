import { createTranslator } from '@bulava/localization';
import {
  ArtboardSchema,
  CARD_FORMATS,
  CARD_TIME_ZONE,
  cardBoardFor,
  cardOrigin,
  hasCardDesign,
  heroCanvas,
  isCardPhotoBinding,
  isCardTextValue,
  resolveValue,
  showsOn,
  templateSampleContext,
  templateStage,
  validateTemplateDefinition,
  widgetAsText,
  type Artboard,
  type CardFormat,
  type Condition,
  type Layer,
  type LayerInput,
  type StageLayer,
  type TemplateDefinition,
  type Value,
  type WidgetLayer,
} from '@bulava/template-schema';

/**
 * A template's digital card in the Design Studio (docs/cards.md): its formats
 * as pages, each showing the board drawn for it (`definition.card[format]`)
 * or, until one is, the board the card fits from another (`cardBoardFor`), as
 * a card holds it. Drawing a format copies that board into the definition;
 * removing the drawing goes back to fitting.
 */

/** The formats along the pages strip: the phone card (the others fit from it), the 5 × 7 for print, the square (fitted from the 5 × 7 once it is drawn), the landscape and the story. */
export const CARD_PAGE_FORMATS: readonly CardFormat[] = ['phone', 'portrait', 'square', 'landscape', 'story'];

/** A website that can make a card (a canvas opening, or a phone card drawn for it), or a Signature 3D template, whose card is drawn here (a stage is no canvas to fit). */
export function takesCard(def: TemplateDefinition): boolean {
  return def.type === 'WEBSITE' && (hasCardDesign(def) || templateStage(def) !== null);
}

/** The website section a card is made from while its formats are fitted: the opening, when it is a canvas. */
export function isCardSourceSection(def: TemplateDefinition, sectionId: string): boolean {
  return takesCard(def) && heroCanvas(def) !== null && def.website?.pages[0]?.sections[0]?.id === sectionId;
}

/** Where a format's board comes from: drawn for it, or fitted from the phone card, the 5 × 7, the website's phone or desktop opening, or nothing yet. */
export type CardOrigin = 'drawn' | 'phone' | 'portrait' | 'mobile' | 'desktop' | 'none';

/** A format's origin, as `cardBoardFor` fits it (template-schema's `cardOrigin`). */
export function cardOriginOf(def: Pick<TemplateDefinition, 'website' | 'card'>, format: CardFormat): CardOrigin {
  const origin = cardOrigin(def, format)?.origin;
  if (!origin) return 'none';
  if (origin === `card:${format}`) return 'drawn';
  return origin === 'card:phone' ? 'phone' : origin === 'card:portrait' ? 'portrait' : origin === 'desktop' ? 'desktop' : 'mobile';
}

/** Where a drawn format would fit from once its drawing is removed. */
export function originWithout(def: TemplateDefinition, format: CardFormat): CardOrigin {
  const { [format]: _drawn, ...rest } = def.card ?? {};
  return cardOriginOf({ website: def.website, card: rest }, format);
}

/** An empty card board: the format's size on the template's background, without paper texture (a stage backdrop takes none). */
export function blankCardBoard(format: CardFormat): Artboard {
  const { width, height } = CARD_FORMATS[format];
  return ArtboardSchema.parse({ width, height, background: { type: 'color', color: 'background' }, effect: 'none', texture: 'none', layers: [] });
}

/** A widget on a card, as `cardFromTemplate` turns it into words (template-schema's `widgetAsText`), keeping its occasion conditions. */
function widgetWords(layer: WidgetLayer): LayerInput[] {
  return widgetAsText(layer).map((words) => (layer.visibleWhen ? { ...words, visibleWhen: layer.visibleWhen } : words));
}

/** Whether a card made from a board keeps a layer (cardSafeBoard): not the website's own, its buttons, template sections or photos outside the card's spots. */
export function cardKeeps(layer: Layer): boolean {
  if (!showsOn(layer.visibleWhen, 'card')) return false;
  if (layer.kind === 'section') return false;
  if (layer.kind === 'widget') return layer.widget.type !== 'button';
  if (layer.kind === 'image') return layer.source.type === 'asset' || isCardPhotoBinding(layer.source.binding);
  return true;
}

/**
 * A board fitted for a card, holding only what a card may (the card rules of
 * `validateTemplateDefinition`), as `cardFromTemplate` makes a card from it:
 * the website's own layers (`visibleWhen.surfaces`) and buttons leave, a
 * countdown and the details rows become their words, text that shows more than
 * the card's details becomes the sample invitation's words, and photos stay
 * only in the card's photo spots. Conditions on the occasion stay, so one
 * board serves each of the template's event types.
 */
export function cardSafeBoard(def: TemplateDefinition, board: Artboard): Artboard {
  let words: ((value: Value) => string) | null = null;
  const sampleWords = (value: Value): string => {
    if (!words) {
      const language = def.languages[0] ?? 'en';
      const sample = templateSampleContext(def, { typeKey: def.eventTypes[0] ?? 'WEDDING', language, noPhotos: true });
      const opts = { t: createTranslator(language), language, timeZone: CARD_TIME_ZONE };
      words = (v) => {
        const out = resolveValue(v, sample, opts);
        return out === undefined ? '' : String(out);
      };
    }
    return words(value);
  };
  const layers: LayerInput[] = [];
  for (const layer of board.layers) {
    if (!cardKeeps(layer)) continue;
    // Every layer of a card board is the card's: its surfaces say nothing there.
    const { surfaces: _surfaces, ...when } = layer.visibleWhen ?? ({} as Condition);
    const own = { ...layer, visibleWhen: Object.keys(when).length ? when : undefined } as Layer;
    switch (own.kind) {
      case 'widget':
        layers.push(...widgetWords(own));
        break;
      case 'text': {
        if (isCardTextValue(own.content)) layers.push(own);
        else {
          const text = sampleWords(own.content);
          if (text) layers.push({ ...own, content: { literal: text } });
        }
        break;
      }
      default:
        layers.push(own);
    }
  }
  const parsed = ArtboardSchema.safeParse({ ...board, layers });
  return parsed.success ? parsed.data : board;
}

/** Boards card pages show, per definition (a draft is never changed once the Studio holds it). */
const shown = new WeakMap<TemplateDefinition, Map<CardFormat, Artboard>>();

/** What a card page shows: the board drawn for its format, else the board fitted from its source (as a card holds it), else an empty board. */
export function cardPageBoard(def: TemplateDefinition, format: CardFormat): Artboard {
  const own = def.card?.[format];
  if (own) return own;
  let byFormat = shown.get(def);
  if (!byFormat) shown.set(def, (byFormat = new Map()));
  let board = byFormat.get(format);
  if (!board) {
    const fitted = cardBoardFor(def, format);
    board = fitted ? cardSafeBoard(def, fitted) : blankCardBoard(format);
    byFormat.set(format, board);
  }
  return board;
}

/** Draws a format: the board its page shows (fitted, or empty) becomes the card's own for it. */
export function drawCardFormat(draft: TemplateDefinition, format: CardFormat): void {
  if (draft.card?.[format]) return;
  draft.card = { ...draft.card, [format]: structuredClone(cardPageBoard(draft, format)) };
}

/** Writes a card page's board: drawing the format, when it was fitted. */
export function writeCardBoard(draft: TemplateDefinition, format: CardFormat, board: Artboard): void {
  draft.card = { ...draft.card, [format]: board };
}

/** Removes a format's drawing (it is fitted again); false when it had none. */
export function removeCardFormat(draft: TemplateDefinition, format: CardFormat): boolean {
  if (!draft.card?.[format]) return false;
  const { [format]: _drawn, ...rest } = draft.card;
  if (Object.values(rest).some(Boolean)) draft.card = rest;
  else delete draft.card;
  return true;
}

/** Every board drawn for the card. */
export const cardBoards = (def: Pick<TemplateDefinition, 'card'>): Artboard[] => Object.values(def.card ?? {}).filter((b): b is Artboard => !!b);

// ─────────────────────────── Stage backdrops ───────────────────────────

/** The stage backdrop a board shows, if it has one. */
export function stageLayerOf(board: Pick<Artboard, 'layers'>): StageLayer | null {
  return (board.layers.find((l) => l.kind === 'stage') as StageLayer | undefined) ?? null;
}

/**
 * Pasted layers settled on their board: a stage backdrop stays only on a card
 * page that has none, filling it under everything (template-schema's
 * `stageBackdropIssues`); elsewhere it is left out.
 */
export function settlePastedStages(out: { board: Artboard; ids: string[] }, card: boolean): { board: Artboard; ids: string[] } {
  const pasted = new Set(out.ids);
  const stages = out.board.layers.filter((l) => l.kind === 'stage' && pasted.has(l.id));
  if (!stages.length) return out;
  const kept = card && !out.board.layers.some((l) => l.kind === 'stage' && !pasted.has(l.id)) ? stages[0]! : null;
  const rest = out.board.layers.filter((l) => l.kind !== 'stage' || !pasted.has(l.id));
  const board = kept
    ? { ...out.board, texture: 'none' as const, layers: [{ ...kept, frame: { x: 0, y: 0, w: out.board.width, h: out.board.height, rotate: 0 } }, ...rest] }
    : { ...out.board, layers: rest };
  return { board, ids: out.ids.filter((id) => id === kept?.id || !stages.some((s) => s.id === id)) };
}

// ─────────────────────────── The card rules ───────────────────────────

/**
 * The card rules a definition breaks, counted by board and rule: everything
 * `validateTemplateDefinition` finds on the card's boards (their sizes, what a
 * card holds, its stage backdrop) and blind finishes on any board. The
 * Studio's `edit` checks structure only; a card board breaking these would
 * make no card, so the Design Studio refuses a change that breaks one more.
 */
export function cardRuleCounts(def: TemplateDefinition): Map<string, { count: number; message: string }> {
  const counts = new Map<string, { count: number; message: string }>();
  const result = validateTemplateDefinition(def);
  if (result.ok) return counts;
  for (const issue of result.issues) {
    if (!issue.path.startsWith('card.') && !issue.path.endsWith('.style.press')) continue;
    // By board, not by layer: adding a layer below renumbers the ones above.
    const key = `${issue.path.replace(/\.layers\.\d+(\..*)?$/, '')}|${issue.message}`;
    const seen = counts.get(key);
    counts.set(key, { count: (seen?.count ?? 0) + 1, message: issue.message });
  }
  return counts;
}

/** The first card rule `after` breaks more often than the definition it came from (`before`, its counts), or null. */
export function brokenCardRule(before: Map<string, { count: number }>, after: TemplateDefinition): string | null {
  for (const [key, now] of cardRuleCounts(after)) {
    if (now.count > (before.get(key)?.count ?? 0)) return now.message;
  }
  return null;
}
