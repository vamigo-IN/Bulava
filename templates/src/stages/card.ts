import { CARD_FORMATS, contrastRatio, emblemSize, FAITH_EMBLEMS, STAGE_META, type CardFormat, type ColorRef, type FontFamily, type Fonts, type LayerInput, type StageNameValue, type TemplateCardInput, type ThemeColors, type Value } from '@bulava/template-schema';
import { EMBLEM_CATEGORIES, emblemLayers, faithOf } from '../faith';
import type { StageWebsiteSpec } from './types';

/**
 * The Signature venue cards (docs/cards.md): every stage template's digital card is a still of its own set at rest
 * (the `stage` layer, with its words veil) behind the card's words, drawn for the phone, the 5 × 7 print, the square
 * and the landscape (the story fits the phone board). The words stand where the set leaves room for them, under its
 * crown band (chandeliers, bells, a toran, bunting) and above its focal art (the mandap, the altar, the cake), in the
 * tradition's order: the emblem at the very top, the invocation, the occasion's eyebrow, the names, a foil flourish,
 * the date, the time and venue, the city. Dark sets print the names in foil with a sheen over the set's own night;
 * light ones letterpress them in the primary on the paper. Three families: the body's tracked capitals for the small
 * lines, the names' face, and the heading for the time and venue.
 */

type DrawnFormat = Exclude<CardFormat, 'story'>;

/** Where a set leaves room for words, in set units (its 1200 × 800 canvas), read off the rest pose's stills. */
interface Venue {
  /** The lowest point of the crown band over the words' column (0: open sky). */
  crown: number;
  /** The top of the focal art under the words' column: the names stay above it; the details may reach onto it, over their scrim. */
  art: number;
  /** The emblem on a seal disc: a crown band close above it (bells, a toran, a chandelier's drop). */
  seal?: boolean;
  /** The emblem's top (set units) when it hangs in the crown band itself, between its pieces (Thousand Pillars' bells). */
  crownEmblem?: number;
}

const VENUES: Record<StageNameValue, Venue> = {
  sheeshMahal: { crown: 122, art: 375 },
  chaarBagh: { crown: 0, art: 398 },
  causeway: { crown: 0, art: 415 },
  nave: { crown: 66, art: 445, seal: true },
  courtyard: { crown: 60, art: 418 },
  rooftop: { crown: 62, art: 375 },
  bigTop: { crown: 82, art: 390 },
  ballroom: { crown: 100, art: 402 },
  cloudNine: { crown: 90, art: 445 },
  aangan: { crown: 100, art: 436, seal: true },
  ghat: { crown: 0, art: 402 },
  mandapam: { crown: 48, art: 360, seal: true, crownEmblem: 12 },
  dwaar: { crown: 53, art: 412 },
  deepstambh: { crown: 0, art: 270 },
  bazaar: { crown: 105, art: 418 },
  auditorium: { crown: 0, art: 266 },
  quadrangle: { crown: 70, art: 336 },
  mela: { crown: 72, art: 370 },
  veranda: { crown: 0, art: 318 },
};

/** How a drawn format sits over the set (stage-layer.tsx: --u = max(H / 800, W / 1200), the horizon y 440 at 55%). */
interface Geometry {
  format: DrawnFormat;
  W: number;
  H: number;
  /** One set unit in board units. */
  u: number;
  /** The words' scale against the phone's sizes, and the least it may come down to. */
  k: number;
  kMin: number;
  /** A couple's names on one line (wide boards), else the second name under the first. */
  oneLine: boolean;
  /** The names' box width at k = 1 (the small lines a little narrower). */
  column: number;
}

const GEOMETRY: Record<DrawnFormat, Pick<Geometry, 'k' | 'kMin' | 'oneLine' | 'column'>> = {
  phone: { k: 1, kMin: 0.88, oneLine: false, column: 342 },
  portrait: { k: 1.04, kMin: 0.86, oneLine: false, column: 400 },
  square: { k: 1.06, kMin: 0.86, oneLine: true, column: 500 },
  landscape: { k: 1.36, kMin: 1.12, oneLine: true, column: 760 },
};

function geometry(format: DrawnFormat): Geometry {
  const { width: W, height: H } = CARD_FORMATS[format];
  return { format, W, H, u: Math.max(H / 800, W / 1200), ...GEOMETRY[format] };
}

/** A set height as a board y. */
const setY = (g: Geometry, s: number) => 0.55 * g.H + (s - 440) * g.u;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Families the apps load with a true italic (apps/web/src/app/fonts.ts): anything else in italic would be a slanted roman. */
const TRUE_ITALIC: ReadonlySet<FontFamily> = new Set<FontFamily>(['Cormorant Garamond', 'Lora']);
/** Families whose figures are old-style by default: small in a line of capitals, so their dates set in the body's capitals. */
const OLD_STYLE_FIGURES: ReadonlySet<FontFamily> = new Set<FontFamily>(['Cormorant Garamond', 'Playfair Display']);
/** Script faces: a pairing's `script` role in any other family is a serif, set in its italic when it has a true one. */
const SCRIPTS: ReadonlySet<FontFamily> = new Set<FontFamily>(['Great Vibes', 'Pinyon Script', 'Parisienne', 'Alex Brush', 'Imperial Script', 'Beau Rivage', 'Pacifico']);
/** Families loaded in one weight: a bolder weight would be synthesised. */
const ONE_WEIGHT: ReadonlySet<FontFamily> = new Set<FontFamily>(['Yeseva One', 'Tiro Devanagari Hindi', 'Marcellus', 'Yatra One', 'Rozha One', 'Italiana', 'Great Vibes', 'Pinyon Script', 'Parisienne', 'Alex Brush', 'Pacifico']);
const weightOf = (family: FontFamily, wanted: number) => (ONE_WEIGHT.has(family) ? 400 : wanted);

export interface StageCardOptions {
  /** The words above the names: the hero's eyebrow (the spec's own, else its layout's). withFaith rewords a wedding's. */
  eyebrow: Value;
  /** The template's type (fontsFor(spec.fonts)). */
  fonts: Fonts;
}

/** What the card says, and how, for one template. */
interface Words {
  stage: StageNameValue;
  dark: boolean;
  names: 'script' | 'caps' | 'italic';
  /** The event's own title instead of names (pujas, festivals, programmes). */
  title: boolean;
  couple: boolean;
  emblem: (typeof FAITH_EMBLEMS)[keyof typeof FAITH_EMBLEMS] | null;
  invocation: string | null;
  eyebrow: Value;
  /** The eyebrow runs to two lines (a long greeting in small capitals). */
  longEyebrow: boolean;
  /** An editable line under the honoree's name (Big Top: the age). */
  after: string | null;
  /** The invocation's ink on a light set: the primary where it holds 7:1 on the paper in every palette, else the text. */
  sacredInk: ColorRef;
  fonts: Fonts;
  venue: Venue;
}

const DEVANAGARI = /[\u0900-\u097F]/;
/** Greetings too long for one line of tracked capitals on a phone. */
const LONG_EYEBROWS: ReadonlySet<string> = new Set(['template.blessings']);

/** Small lines over a light set keep 7:1 against its paper (StageHero's rule), so they hold 4.5:1 over the set behind the scrim. */
const SMALL_ON_PAPER = 7;

function wordsOf(spec: StageWebsiteSpec, options: StageCardOptions): Words {
  const meta = STAGE_META[spec.stage];
  const faith = faithOf(spec);
  const title = spec.heroTitle === 'event';
  const palettes: ThemeColors[] = [spec.colors, ...(spec.presets ?? []).map((p) => p.colors)];
  const holds = (role: Exclude<keyof ThemeColors, 'deep'>) => palettes.every((c) => contrastRatio(c[role], c.background) >= SMALL_ON_PAPER);
  return {
    stage: spec.stage,
    dark: meta.dark,
    names: meta.names,
    title,
    couple: !title && ['WEDDING', 'ENGAGEMENT', 'ANNIVERSARY'].includes(spec.eventTypes[0] ?? ''),
    emblem: faith && EMBLEM_CATEGORIES.has(spec.category) ? FAITH_EMBLEMS[faith] : null,
    // Only a Hindu design's Devanagari invocation: the apps carry no Gurmukhi or Arabic type for the export yet.
    invocation: faith === 'hindu' && spec.invocation && DEVANAGARI.test(spec.invocation) ? spec.invocation : null,
    eyebrow: options.eyebrow,
    longEyebrow: 't' in options.eyebrow && LONG_EYEBROWS.has(options.eyebrow.t),
    after: spec.stage === 'bigTop' ? 'Turns 5' : null,
    sacredInk: holds('primary') ? 'primary' : 'text',
    fonts: options.fonts,
    venue: VENUES[spec.stage],
  };
}

// ─────────────────────────── The words ───────────────────────────

/**
 * One line of the words block: its height and the space above it at k = 1, and its layers once placed. Its group
 * says which scrim it stands on: the small lines above the names (head) and below them (tail) each have a pool of the
 * veil's colour; the names and the ornaments (art) keep the set behind them.
 */
interface Row {
  id: string;
  group: 'head' | 'names' | 'tail' | 'art';
  h: number;
  gap: number;
  /** The emblem keeps its one size at every scale. */
  fixed?: boolean;
  layers: (top: number, k: number) => LayerInput[];
}

const SOFT = 'soft' as const;

/** How far an emblem's seal disc stands out above and below the emblem (emblemLayers draws it 0.72 of the emblem's height across each way). */
const sealOverhang = (w: Words, emblemHeight: number) => (w.venue.seal ? Math.round(emblemHeight * 0.72) - emblemHeight / 2 + 2 : 0);

/** The faith's emblem (faith.ts: one size, the design's metal, a seal disc where the crown band is close above), still on a card. */
function emblem(w: Words, g: Geometry, top: number): LayerInput[] {
  return emblemLayers(w.emblem!, { cx: g.W / 2, top, seal: w.venue.seal }, { width: g.W, dark: w.dark }).map((layer) => {
    const { animation: _still, ...rest } = layer as LayerInput & { animation?: unknown };
    return rest as LayerInput;
  });
}

function namesValue(w: Words, oneLine: boolean): Value {
  if (w.title) return { binding: 'event.title' };
  const fallback: Value = { binding: 'honoree.name', fallback: { binding: 'event.title' } };
  if (!w.couple) return fallback;
  return { template: oneLine ? '{{couple.partnerOne}} & {{couple.partnerTwo}}' : '{{couple.partnerOne}}\n& {{couple.partnerTwo}}', fallback };
}

function rows(w: Words, g: Geometry, withEmblem: boolean): Row[] {
  const dark = w.dark;
  const cx = g.W / 2;
  const box = (top: number, width: number, h: number) => {
    const wd = Math.min(width, g.W - 48);
    return { x: r1(cx - wd / 2), y: r1(top), w: r1(wd), h: r1(h) };
  };
  const smallInk = dark ? 'accent' : 'text';
  const shadow = dark ? SOFT : 'none';
  const heading = w.fonts.heading.family;
  const body = w.fonts.body.family;
  const out: Row[] = [];

  if (withEmblem && w.emblem) {
    const eh = emblemSize(g.W);
    out.push({ id: 'emblem', group: 'art', h: eh + 2 * sealOverhang(w, eh), gap: 0, fixed: true, layers: (top) => emblem(w, g, top + sealOverhang(w, eh)) });
  }
  if (w.invocation) {
    const om = Array.from(w.invocation).length <= 2;
    const h = om ? 26 : 18;
    out.push({
      id: 'invocation',
      group: 'head',
      h,
      gap: 10,
      layers: (top, k) => [
        {
          id: 'invocation',
          kind: 'text',
          frame: box(top, 260 * k, h * k),
          content: { literal: w.invocation! },
          style: { font: 'Tiro Devanagari Hindi', size: r1((om ? 22 : 13) * k), color: dark ? 'accent' : w.sacredInk, lineHeight: 1.25, shadow },
          overflow: 'shrink',
        },
      ],
    });
  }
  const eyebrowH = w.longEyebrow && g.oneLine === false ? 32 : 16;
  out.push({
    id: 'eyebrow',
    group: 'head',
    h: eyebrowH,
    gap: 10,
    layers: (top, k) => [
      {
        id: 'eyebrow',
        kind: 'text',
        frame: box(top, (eyebrowH > 16 ? 250 : g.column) * k, eyebrowH * k),
        content: w.eyebrow,
        style: { font: 'body', size: r1(10.5 * k), weight: weightOf(body, 600), color: smallInk, letterSpacing: 0.32, lineHeight: 1.5, transform: 'upper', shadow },
        overflow: 'shrink',
      },
    ],
  });

  // The names: the pairing's script (a serif script role in its true italic), grand capitals or the heading's italic.
  const scriptFamily = (w.fonts.script ?? w.fonts.heading).family;
  const serifScript = w.names === 'script' && !SCRIPTS.has(scriptFamily);
  const nameFamily = w.names === 'script' ? scriptFamily : heading;
  const titleScale = w.title ? 0.78 : 1;
  // Grand capitals in a face with old-style figures set its numbers small ("ANNUAL DAY 2026"): a title there is set as written.
  const caps = w.names === 'caps' && !(w.title && OLD_STYLE_FIGURES.has(heading));
  const nameSize = (w.names === 'script' ? (serifScript ? 46 : 50) : w.names === 'italic' ? 42 : caps ? 32 : 38) * titleScale;
  const lineHeight = w.names === 'script' && !serifScript ? 1.02 : caps ? 1.12 : 1.08;
  // A couple's names take two lines on narrow boards; an honoree's one (a long name shrinks); a title may wrap to two.
  const lines = w.title || (w.couple && !g.oneLine) ? 2 : 1;
  const pad = w.names === 'script' && !serifScript ? 16 : 8;
  const nameH = nameSize * lineHeight * lines + pad;
  out.push({
    id: 'names',
    group: 'names',
    h: nameH,
    gap: w.names === 'script' && !serifScript ? 6 : 10,
    layers: (top, k) => [
      {
        id: 'names',
        kind: 'text',
        frame: box(top, g.column * k, nameH * k),
        content: namesValue(w, g.oneLine),
        style: {
          font: w.names === 'script' ? 'script' : 'heading',
          size: r1(nameSize * k),
          weight: w.names === 'caps' ? weightOf(nameFamily, caps ? 600 : 500) : serifScript ? weightOf(nameFamily, 500) : 400,
          italic: w.names === 'italic' || (serifScript && TRUE_ITALIC.has(nameFamily)),
          lineHeight,
          letterSpacing: caps ? 0.06 : 0,
          transform: caps ? 'upper' : 'none',
          ...(dark ? { color: 'secondary', foil: true, sheen: true, shadow: SOFT } : { color: 'primary', press: 'letterpress' }),
        },
        overflow: 'shrink',
      },
    ],
  });
  if (w.after) {
    out.push({
      id: 'age',
      group: 'names',
      h: 18,
      gap: 4,
      layers: (top, k) => [
        {
          id: 'age',
          kind: 'text',
          frame: box(top, 260 * k, 18 * k),
          content: { literal: w.after! },
          style: { font: 'body', size: r1(12.5 * k), weight: weightOf(body, 700), color: smallInk, letterSpacing: 0.32, transform: 'upper', shadow },
          overflow: 'shrink',
        },
      ],
    });
  }
  out.push({
    id: 'rule',
    group: 'art',
    h: 24,
    gap: 8,
    layers: (top, k) => [{ id: 'rule', kind: 'ornament', ornament: 'flourish', frame: box(top, 120 * k, 24 * k), color: 'secondary', foil: true }],
  });
  // The date: the heading's capitals, or the body's where the heading's figures are old-style (small among capitals).
  const bodyDate = OLD_STYLE_FIGURES.has(heading);
  const dateH = bodyDate ? 19 : 22;
  out.push({
    id: 'date',
    group: 'tail',
    h: dateH,
    gap: 6,
    layers: (top, k) => [
      {
        id: 'date',
        kind: 'text',
        frame: box(top, (g.column - 12) * k, dateH * k),
        content: { binding: 'event.startDate', format: 'dateWithWeekday' },
        style: bodyDate
          ? { font: 'body', size: r1(12 * k), weight: weightOf(body, 600), color: smallInk, letterSpacing: 0.2, transform: 'upper', shadow }
          : { font: 'heading', size: r1(15 * k), weight: weightOf(heading, 600), color: smallInk, letterSpacing: 0.14, transform: 'upper', shadow },
        overflow: 'shrink',
      },
    ],
  });
  // The time and venue: the heading's italic where it has a true one, else its roman, as written.
  const italic = TRUE_ITALIC.has(heading);
  out.push({
    id: 'time-venue',
    group: 'tail',
    h: 22,
    gap: bodyDate ? 4 : 2,
    layers: (top, k) => [
      {
        id: 'time-venue',
        kind: 'text',
        frame: box(top, (g.column - 22) * k, 22 * k),
        content: { template: '{{custom.time}} · {{venue.name}}', fallback: { binding: 'venue.name' } },
        style: { font: 'heading', size: r1((italic ? 16 : 14) * k), italic, weight: weightOf(heading, 500), color: dark ? 'background' : 'text', letterSpacing: italic ? 0.01 : 0.03, shadow },
        overflow: 'shrink',
      },
    ],
  });
  out.push({
    id: 'city',
    group: 'tail',
    h: 16,
    gap: 3,
    layers: (top, k) => [
      {
        id: 'city',
        kind: 'text',
        frame: box(top, 280 * k, 16 * k),
        content: { binding: 'venue.city' },
        style: { font: 'body', size: r1(9.5 * k), weight: weightOf(body, 600), color: smallInk, letterSpacing: 0.3, transform: 'upper', shadow },
        overflow: 'shrink',
      },
    ],
  });
  return out;
}

/** The block's height at a scale, and where its names end. */
function measure(list: Row[], k: number): { height: number; namesEnd: number } {
  let y = 0;
  let namesEnd = 0;
  list.forEach((r, i) => {
    if (i) y += r.gap * k;
    y += r.fixed ? r.h : r.h * k;
    if (r.group === 'names') namesEnd = y;
  });
  return { height: y, namesEnd };
}

interface Placed {
  layers: LayerInput[];
  groups: Record<'head' | 'names' | 'tail', { top: number; bottom: number } | null>;
}

/**
 * The words, placed under the crown band and above the focal art: at the stage's own words line where they fit
 * there, raised toward the crown where they would not, and only then a little smaller. The names never reach the art;
 * the details may run onto its top over their scrim.
 */
function placeWords(w: Words, g: Geometry): Placed {
  const meta = STAGE_META[w.stage];
  const eh = emblemSize(g.W);
  // An emblem hung in the crown band keeps its seal inside the card; the words start under the seal.
  const crownEmblem = w.venue.crownEmblem !== undefined && w.emblem ? Math.max(setY(g, w.venue.crownEmblem), sealOverhang(w, eh) + 6) : null;
  const margin = 28;
  const ceiling = Math.max(margin, w.venue.crown ? setY(g, w.venue.crown) + 16 * g.u : 0, crownEmblem !== null ? crownEmblem + eh + sealOverhang(w, eh) + 10 : 0);
  const art = setY(g, w.venue.art) - 10 * g.u;
  const preferred = Math.max(ceiling, setY(g, meta.textTop * 800));
  // The details may reach this far onto the art; the names stop short of it.
  const tailRoom = 64 * g.u;
  const fit = (geo: Geometry) => {
    const list = rows(w, geo, crownEmblem === null);
    let k = geo.k;
    let size = measure(list, k);
    while (k > geo.kMin && (ceiling + size.namesEnd > art || ceiling + size.height > art + tailRoom)) {
      k = Math.round((k - 0.01) * 100) / 100;
      size = measure(list, k);
    }
    return { list, k, size, fits: ceiling + size.namesEnd <= art && ceiling + size.height <= art + tailRoom };
  };
  // Where a set leaves no room for a couple's names on two lines (a 5 × 7 of a tall mandap), they share one.
  let fitted = fit(g);
  if (!fitted.fits && w.couple && !g.oneLine && g.format !== 'phone') fitted = fit({ ...g, oneLine: true });
  const { list, k, size } = fitted;
  const top = Math.max(ceiling, Math.min(preferred, art - size.height));
  const layers: LayerInput[] = [];
  const groups: Placed['groups'] = { head: null, names: null, tail: null };
  if (crownEmblem !== null) {
    layers.push(...emblem(w, g, crownEmblem));
  }
  let y = top;
  list.forEach((row, i) => {
    if (i) y += row.gap * k;
    const h = row.fixed ? row.h : row.h * k;
    layers.push(...row.layers(y, k));
    if (row.group !== 'art') {
      const span = groups[row.group];
      groups[row.group] = { top: span ? span.top : y, bottom: y + h };
    }
    y += h;
  });
  return { layers, groups };
}

// ─────────────────────────── The board ───────────────────────────

/**
 * A pool of the veil's colour behind a group of lines (the stage hero's words scrim): a radial fade that is clear
 * well inside its box, so it never shows an edge. The gradient reaches nothing at half its ray, 0.71 of the box's
 * half sizes: the pool's clear edge stands `reach` beyond the lines.
 */
function scrim(id: string, g: Geometry, w: Words, span: { top: number; bottom: number }, width: number, reach: number, opacity: number): LayerInput {
  const cy = (span.top + span.bottom) / 2;
  const hw = (width / 2 + reach * 1.6) * Math.SQRT2;
  const hh = ((span.bottom - span.top) / 2 + reach) * Math.SQRT2;
  return {
    id,
    kind: 'shape',
    shape: 'rect',
    frame: { x: r1(g.W / 2 - hw), y: r1(cy - hh), w: r1(2 * hw), h: r1(2 * hh) },
    fill: { type: 'gradient', gradient: { kind: 'radial', from: w.dark ? 'text' : 'background', via: 'transparent', to: 'transparent' } },
    opacity,
  };
}

function board(w: Words, format: DrawnFormat): NonNullable<TemplateCardInput['phone']> {
  const g = geometry(format);
  const placed = placeWords(w, g);
  const strength = w.dark ? 0.62 : 0.72;
  const reach = 46 * g.u;
  const scrims = (['head', 'tail'] as const).flatMap((group) => {
    const span = placed.groups[group];
    if (!span) return [];
    // The tail's last line (the city) may stand on the horizon's glow: its pool reaches a little further down.
    const pool = group === 'tail' ? { top: span.top, bottom: span.bottom + 12 * g.u } : span;
    return [scrim(`scrim-${group}`, g, w, pool, Math.min(g.column, g.W) * (group === 'head' ? 0.8 : 0.9), reach, strength)];
  });
  return {
    width: g.W,
    height: g.H,
    background: { type: 'none' },
    texture: 'none',
    layers: [{ id: 'stage', kind: 'stage', stage: w.stage, pose: 'rest', veil: true, frame: { x: 0, y: 0, w: g.W, h: g.H } }, ...scrims, ...placed.layers],
  };
}

/** The template's card boards: the phone (the story fits it), the 5 × 7, the square and the landscape, each drawn. */
export function stageCard(spec: StageWebsiteSpec, options: StageCardOptions): TemplateCardInput {
  const w = wordsOf(spec, options);
  return { phone: board(w, 'phone'), portrait: board(w, 'portrait'), square: board(w, 'square'), landscape: board(w, 'landscape') };
}
