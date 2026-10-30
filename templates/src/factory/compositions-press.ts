import type { ArtboardInput, CanvasSectionInput, IllustrationName, LayerInput } from '@bulava/template-schema';
import { at, b, cardButtons, eyebrows, lit, photo, sec, shape, text, widget, type Frame, type TextStyleInput } from '../canvas-kit';
import { emblemLayers } from '../faith';
import { timeline } from '../premium-cards';
import { art, BLESSINGS, CITY, crestOf, DATE, fit, fitCentre, MONOGRAM, NAMES, SCHEDULE, TIME_VENUE, type Art, type Composition, type Kit, type Occasion, type Press, type Tint } from './kit';

/**
 * Kaagaz: paper stationery as the template factory lays it out (docs/cards.md, docs/templates.md#template-factory).
 * Eight compositions made of paper layers: a laser-cut lace sheet over the card, a pocketfold, deckled handmade sheets
 * on a table, vellum over watercolour, a die-cut card on its liner, a scroll or palm-leaf manuscript, a card drawn
 * from an envelope, and a layered paper-cut scene. Each lays out the phone board by hand; the desktop board and the
 * 5 × 7 print board (`definition.card.portrait`) take the same stack, the print one without the table, the envelope
 * or the deckle at the trim (the paper is the board). Words stand on paper layers, so contrast is judged on the stock
 * they are printed on.
 */

type PaperInput = Extract<LayerInput, { kind: 'paper' }>;
type Layers = Array<LayerInput | LayerInput[] | false | null | undefined>;

const W = 390;
const H = 844;
const flat = (layers: Layers): LayerInput[] => layers.flatMap((l) => (Array.isArray(l) ? l : l ? [l] : []));
const fade = (delaySec = 0) => ({ animation: { entrance: 'fade' as const, delaySec } });
const up = (delaySec = 0) => ({ animation: { entrance: 'fadeUp' as const, delaySec } });

const paper = (id: string, frame: Frame, extra: Partial<PaperInput> = {}): LayerInput => ({ id, kind: 'paper', frame, ...extra }) as LayerInput;
const solid = (color: Tint) => ({ type: 'color' as const, color });
/** A stock deepening toward the text colour (a dark folder, a lace sheet, silk). */
const deep = (color: Tint, angle = 160) => ({ type: 'gradient' as const, gradient: { from: color, to: 'text' as const, angle } });
/** A light stock: the colour easing into the page's. */
const light = (color: Tint) => ({ type: 'gradient' as const, gradient: { kind: 'radial' as const, from: color, to: 'background' as const } });

const pressOf = (kit: Kit): Press => kit.press ?? { names: 'foil' };

// ─────────────────────────── The words ───────────────────────────

/** How the names are finished: foil with a sheen (contrast-corrected, so pale gold reads as antique gold on ivory), letterpress, or raised foil. */
function nameFinish(kit: Kit, dark: boolean): Partial<TextStyleInput> {
  const finish = pressOf(kit).names;
  if (finish === 'letterpress') return { color: dark ? 'accent' : 'primary', press: 'letterpress' };
  if (finish === 'raised') return { color: 'secondary', foil: true, sheen: true, press: 'raised' };
  return { color: 'secondary', foil: true, sheen: true, contrast: true };
}

/** A couple's names on two lines (the second after the ampersand); one person's name or the event's title as it is. */
const NAMES_TWO_LINES = { template: '{{couple.partnerOne}}\n& {{couple.partnerTwo}}', fallback: NAMES };

interface Words {
  /** The column the words stand in; they are centred in its height and come down in size (to 0.78) to fit. */
  box: Frame;
  dark?: boolean;
  /** The divider under the names (the kit's motif unless set). */
  divider?: Art;
  /** Leave out the blessing line (a palm leaf holds it). */
  noBlessings?: boolean;
  delay?: number;
}

/**
 * The words of every paper card: the invocation (Hindu designs), the occasion's eyebrow, the names, a foil divider,
 * the date, the time and venue, the city and the family's blessing line, centred in the box. Three families: the
 * body's capitals, the names' face and the heading.
 */
function words(kit: Kit, occ: Occasion, opts: Words): LayerInput[] {
  const { box } = opts;
  const dark = !!opts.dark;
  const two = occ.couple;
  const nameSize = kit.nameFont === 'script' ? 48 : 30;
  const scaledName = nameSize * (kit.titleScale ?? 1);
  const nameLines = two || occ.longTitle ? 2 : 1;
  const nameLH = kit.nameFont === 'script' ? 1.04 : 1.14;
  const rows: Array<{ h: number; gap: number; draw: (y: number, k: number) => LayerInput[] }> = [];
  if (kit.invocation) {
    rows.push({ h: 20, gap: 8, draw: (y, k) => [text('invocation', lit(kit.invocation!), at(box.x, y, box.w, 20 * k), { font: 'Tiro Devanagari Hindi', size: 13 * k, color: dark ? 'accent' : 'primary' }, { overflow: 'shrink', ...fade(0.1) })] });
  }
  rows.push({
    h: 16,
    gap: 10,
    draw: (y, k) => eyebrows('eyebrow', at(box.x, y, box.w, 16 * k), occ.eyebrows, { font: 'body', size: 10.5 * k, weight: 600, color: dark ? 'accent' : 'muted', letterSpacing: 0.32, transform: 'upper' }).map((l) => ({ ...l, overflow: 'shrink' }) as LayerInput),
  });
  const nameH = scaledName * nameLH * nameLines + 8;
  rows.push({
    h: nameH,
    gap: 8,
    draw: (y, k) => [
      text('names', two ? NAMES_TWO_LINES : NAMES, at(box.x - 6, y, box.w + 12, nameH * k), { font: kit.nameFont, size: Math.round(scaledName * k), weight: kit.nameFont === 'heading' ? 600 : 400, lineHeight: nameLH, letterSpacing: kit.nameFont === 'heading' ? 0.06 : 0, ...(kit.nameFont === 'heading' && pressOf(kit).names !== 'foil' ? { transform: 'upper' as const } : {}), ...nameFinish(kit, dark) }, { overflow: 'shrink', animation: { entrance: 'fadeUp', delaySec: sec((opts.delay ?? 0) + 0.25), ...(pressOf(kit).names !== 'letterpress' ? { motion: 'shimmer' as const } : {}) } }),
    ],
  });
  const divider = opts.divider ?? kit.motif;
  rows.push({ h: 24, gap: 10, draw: (y, k) => [art('divider', { ...divider, foil: divider.foil ?? true }, fitCentre(divider.name, box.x + box.w / 2, y + 12 * k, 120 * k, 24 * k), fade(0.4))] });
  rows.push({ h: 22, gap: 4, draw: (y, k) => [text('date', DATE, at(box.x, y, box.w, 22 * k), { font: 'heading', size: 14.5 * k, weight: 600, color: dark ? 'accent' : 'text', letterSpacing: 0.14, transform: 'upper' }, { overflow: 'shrink', ...up(0.45) })] });
  rows.push({ h: 40, gap: 2, draw: (y, k) => [text('time-venue', TIME_VENUE, at(box.x, y, box.w, 40 * k), { font: 'heading', size: 16 * k, italic: true, color: dark ? 'background' : 'text', lineHeight: 1.25 }, { overflow: 'shrink', ...up(0.5) })] });
  rows.push({ h: 16, gap: 8, draw: (y, k) => [text('city', CITY, at(box.x, y, box.w, 16 * k), { font: 'body', size: 9.5 * k, weight: 600, color: dark ? 'accent' : 'muted', letterSpacing: 0.3, transform: 'upper' }, { overflow: 'shrink', visibleWhen: { exists: 'venue.city' }, ...up(0.55) })] });
  if (!opts.noBlessings) {
    rows.push({ h: 34, gap: 0, draw: (y, k) => [text('blessings', BLESSINGS, at(box.x + 10, y, box.w - 20, 34 * k), { font: 'heading', size: 12.5 * k, italic: true, color: dark ? 'accent' : 'muted', lineHeight: 1.3 }, { overflow: 'shrink', visibleWhen: { exists: 'custom.blessings' }, ...fade(0.7) })] });
  }
  const height = (k: number) => rows.reduce((sum, r, i) => sum + r.h * k + (i < rows.length - 1 ? r.gap * k : 0), 0);
  let k = 1;
  while (k > 0.78 && height(k) > box.h) k = Math.round((k - 0.01) * 100) / 100;
  let y = box.y + Math.max(0, (box.h - height(k)) / 2);
  const out: LayerInput[] = [];
  rows.forEach((r) => {
    out.push(...r.draw(Math.round(y), k));
    y += (r.h + r.gap) * k;
  });
  return out;
}

/** A wax seal (or a bow) with the couple's monogram pressed into it, centred at (cx, cy). */
function seal(kit: Kit, cx: number, cy: number, size: number): LayerInput[] {
  const p = pressOf(kit);
  if (p.unsealed) return [];
  if (p.bow) return [art('bow', { name: 'satinBow', tint: p.ribbon ?? 'secondary' }, at(Math.round(cx - size * 0.75), Math.round(cy - size * 0.5), Math.round(size * 1.5), Math.round(size * 1.05)), { shadow: 'soft', ...fade(0.6) })];
  const wax = p.seal ?? 'primary';
  return [
    art('seal', { name: 'waxSeal', tint: wax }, at(Math.round(cx - size / 2), Math.round(cy - size / 2), size, size), { animation: { entrance: 'pop', delaySec: 0.7 } }),
    text('seal-monogram', MONOGRAM, at(Math.round(cx - size * 0.36), Math.round(cy - size * 0.2), Math.round(size * 0.72), Math.round(size * 0.4)), { font: 'heading', size: Math.round(size * 0.26), weight: 600, color: wax, press: 'letterpress', contrast: false }, { overflow: 'shrink', ...fade(0.8) }),
  ];
}

/** The faith emblem (faith.ts: one size per board, upright, the design's metal), at the very top of the stack. */
const emblem = (kit: Kit, cx: number, top: number, seal = false, width = W): LayerInput[] => (kit.emblem ? emblemLayers(kit.emblem.name as IllustrationName, { cx, top, seal }, { width, dark: kit.dark }) : []);

const board = (kit: Kit, background: ArtboardInput['background'], texture: ArtboardInput['texture'], strength: number, layers: Layers): ArtboardInput => ({
  width: W,
  height: H,
  background,
  texture,
  textureStrength: strength,
  layers: flat(layers),
});

// ─────────────────────────── The compositions (phone boards) ───────────────────────────

/** A window's place on the lace sheet, and the words' column inside it. */
function lacedWindow(shape: NonNullable<Press['window']>): { window: { x: number; y: number; w: number; h: number }; box: Frame } {
  if (shape === 'circle') return { window: { x: 10, y: 28.9, w: 80, h: 37 }, box: at(85, 276, 220, 248) };
  if (shape === 'oval') return { window: { x: 14, y: 20, w: 72, h: 60 }, box: at(84, 250, 222, 330) };
  return { window: { x: 18, y: 19, w: 64, h: 64 }, box: at(80, 256, 230, 304) };
}

/** Lasercut: a dark sheet laser-cut in lace with a window over the card, gilded at the edge; the words in the window. */
function lasercut(kit: Kit, occ: Occasion, print = false): ArtboardInput {
  const p = pressOf(kit);
  const shapeOf = p.window ?? 'mehrab';
  const { window, box } = lacedWindow(shapeOf);
  const round = shapeOf === 'circle' || shapeOf === 'oval';
  const foot = p.foot;
  return board(kit, light(p.inner ?? 'surface'), 'paper', 0.35, [
    shape('glow', 'ellipse', at(box.x - 40, box.y - 40, box.w + 80, box.h + 80), { fill: { type: 'gradient', gradient: { kind: 'radial', from: 'accent', to: 'transparent' } }, opacity: 0.32 }),
    // Printed on the card at the window's foot, faint, as a watermark the lace frames.
    foot && !round ? art('foot', { ...foot, foil: true }, fit(foot.name, 195, 690, 230, 104), { opacity: 0.35, ...fade(0.3) }) : null,
    words(kit, occ, { box }),
    paper('lace', at(0, 0, W, H), { fill: deep(p.outer ?? 'primary'), window: { shape: shapeOf, ...window }, lace: { pattern: p.lace ?? 'girih', size: p.laceSize ?? 22, rim: 16 }, elevation: 2, gild: p.gild ?? 'secondary', ...fade(0) }),
    art('frame', { name: 'hairlineFrame', tint: 'secondary', foil: true }, at(8, 8, 374, 828), fade(0.1)),
    // A round window keeps its foot on top of the lace, below the window.
    foot && round ? art('foot', { ...foot, foil: true }, fit(foot.name, 195, print ? 812 : 800, 260, 90), { ...fade(0.5) }) : null,
    emblem(kit, 195, round ? 112 : 70, true),
  ]);
}

/** Pocket: an insert in a folder; a liner peeks over the pocket's (scalloped, gilded) edge, the functions listed on it; a satin band with a seal. */
function pocket(kit: Kit, occ: Occasion): ArtboardInput {
  const p = pressOf(kit);
  const outer = p.outer ?? 'primary';
  return board(kit, { type: 'gradient', gradient: { kind: 'radial', from: outer, to: 'text' } }, 'linen', 0.25, [
    paper('insert', at(40, 56, 310, 646), { fill: light(p.inner ?? 'surface'), elevation: 2, ...fade(0) }),
    art('insert-frame', { name: 'hairlineFrame', tint: 'secondary', foil: true }, at(50, 66, 290, 626), fade(0.1)),
    emblem(kit, 195, 84),
    words(kit, occ, { box: at(62, kit.emblem ? 146 : 110, 266, kit.emblem ? 306 : 340) }),
    paper('liner', at(-20, 548, 430, 316), { fill: { type: 'pattern', pattern: p.liner?.pattern ?? 'paisley', color: p.liner?.color ?? 'secondary', base: p.liner?.base ?? 'accent', strength: 0.9 }, elevation: 0 }),
    paper('pocket', at(-20, 572, 430, 292), { fill: deep(outer, 180), edge: p.edge ?? 'scallop', elevation: 2, gild: p.gild ?? 'secondary', ...up(0.2) }),
    p.border ? art('pocket-border', p.border, at(0, 598, W, 46), fade(0.3)) : null,
    timeline({ xs: [85, 195, 305], y: p.border ? 664 : 640, width: 104, metal: 'secondary', dot: 'accent', ink: 'accent', dateInk: 'accent', nameFont: 'heading', dateFont: 'heading', nameSize: 15, dateSize: 11.5, delay: 0.6 }),
    art('ribbon', { name: 'satinRibbon', tint: p.ribbon ?? 'secondary' }, at(0, 470, W, 30), { ...fade(0.5) }),
    seal(kit, 195, 485, 70),
  ]);
}

/** Deckle: two deckled cotton sheets on a table, a blind-embossed border, watercolour florals, a printed border band. */
function deckle(kit: Kit, occ: Occasion, print = false): ArtboardInput {
  const p = pressOf(kit);
  const spray = p.spray;
  const sheet = print ? at(0, 0, W, H) : at(18, 30, 352, 784);
  return board(kit, print ? light(p.inner ?? 'surface') : solid(p.table ?? 'text'), 'linen', print ? 0.15 : 0.4, [
    print ? null : paper('backing', at(26, 40, 344, 780, -2.2), { fill: solid(p.outer ?? 'accent'), edge: 'deckle', elevation: 1 }),
    paper('sheet', sheet, { fill: light(p.inner ?? 'surface'), edge: print ? 'straight' : 'deckle', grain: 0.6, emboss: 26, elevation: print ? 0 : 2, ...fade(0) }),
    p.backdrop ? art('backdrop', p.backdrop, at(sheet.x + 8, sheet.y + 8, sheet.w - 16, sheet.h - 16), { opacity: 0.9, ...fade(0.1) }) : null,
    p.blind ? art('blind', p.blind, fitCentre(p.blind.name, 195, 400, 250, 250), { press: 'emboss', color: 'surface', ...fade(0.1) }) : null,
    p.border ? art('border-top', p.border, at(sheet.x, sheet.y, sheet.w, 46), fade(0.1)) : null,
    p.border ? art('border-foot', p.border, at(sheet.x, sheet.y + sheet.h - 46, sheet.w, 46), { flipY: true, ...fade(0.1) }) : null,
    spray ? art('spray', spray, fit(spray.name, 300, 270, 170, 240), { ...fade(0.2) }) : null,
    spray ? art('spray-foot', spray, fit(spray.name, 92, 806, 120, 170), { flipX: true, flipY: true, ...fade(0.3) }) : null,
    p.bow ? art('bow', { name: 'satinBow', tint: p.ribbon ?? 'primary' }, at(140, sheet.y + 18, 110, 74), { shadow: 'soft', ...fade(0.4) }) : null,
    emblem(kit, 195, p.bow ? 112 : 104),
    words(kit, occ, { box: at(52, 250, 286, p.ribbon && !p.bow ? 380 : 410) }),
    p.ribbon && !p.bow ? art('ribbon', { name: 'satinRibbon', tint: p.ribbon }, at(sheet.x, 676, sheet.w, 30), fade(0.5)) : null,
    p.ribbon && !p.bow ? seal(kit, 195, 691, 66) : null,
  ]);
}

/** Vellum: a translucent sheet over a watercolour card, the words printed on the vellum; a satin band with a seal or a bow. */
function vellum(kit: Kit, occ: Occasion): ArtboardInput {
  const p = pressOf(kit);
  const spray = p.spray;
  const night = p.wash === 'primary' || p.wash === 'text';
  // Under the vellum: the emblem, then the crown art, then the words, each below the last.
  let y = 112;
  const emblemTop = y;
  if (kit.emblem) y += 58;
  const crownFrame = p.crown ? fitCentre(p.crown.name, 195, y + 52, 170, 104) : null;
  if (crownFrame) y += 114;
  const wordsTop = Math.max(186, y + 8);
  return board(kit, night ? deep(p.wash!, 180) : { type: 'gradient', gradient: { from: 'surface', to: 'background', angle: 180 } }, night ? 'none' : 'watercolor', 0.5, [
    night ? art('stars', { name: 'stars', tint: 'accent' }, at(0, 0, W, H), { opacity: 0.7, animation: { motion: 'twinkle' } }) : art('wash', { name: 'wcWash', tint: p.wash ?? 'accent' }, at(0, p.wash ? 0 : 420, W, p.wash ? H : 424), fade(0)),
    p.backdrop ? art('backdrop', p.backdrop, at(40, 104, 310, 572), { ...fade(0.05) }) : null,
    spray ? art('spray', spray, fit(spray.name, 195, 870, 420, 380), { ...fade(0.1) }) : null,
    kit.hang ? art('hang-l', kit.hang, fit(kit.hang.name, 58, 150, 60, 150), { shadow: 'glow', animation: { entrance: 'fadeDown', delaySec: 0.3, motion: 'sway' } }) : null,
    kit.hang ? art('hang-r', kit.hang, fit(kit.hang.name, 332, 130, 60, 130), { shadow: 'glow', animation: { entrance: 'fadeDown', delaySec: 0.35, motion: 'sway' } }) : null,
    paper('vellum', at(26, 90, 338, 600), { fill: solid('surface'), translucency: p.vellum ?? 0.35, elevation: 1, ...fade(0.2) }),
    emblem(kit, 195, emblemTop),
    p.crown && crownFrame ? art('crown', p.crown, crownFrame, { ...fade(0.3) }) : null,
    words(kit, occ, { box: at(52, wordsTop, 286, 596 - wordsTop) }),
    art('ribbon', { name: 'satinRibbon', tint: p.ribbon ?? 'secondary' }, at(0, 612, W, 34), { ...fade(0.5) }),
    p.tie ? null : seal(kit, 195, 629, 80),
  ]);
}

/** Die-cut: a card cut to a shape (an arch, a door, a round, a bevelled card) on its liner, gilded, with a blind border. */
function diecut(kit: Kit, occ: Occasion): ArtboardInput {
  const p = pressOf(kit);
  const outline = p.outline ?? 'cusped';
  const liner = { type: 'pattern' as const, pattern: p.liner?.pattern ?? 'damask', color: p.liner?.color ?? 'secondary', base: p.liner?.base ?? 'primary', strength: 0.18 };
  const crown = p.crown;
  const foot = p.foot;
  const darkCard = p.inner === 'primary' || p.inner === 'text';
  const card = (frame: Frame) => paper('card', frame, { outline, fill: darkCard ? deep(p.inner!, 180) : light(p.inner ?? 'surface'), gild: p.gild ?? 'secondary', emboss: 12, elevation: 3, radius: outline === 'rect' ? 6 : 0, ...fade(0) });
  if (outline === 'circle' || outline === 'oval') {
    // A round card: the words inside it, the art (bangles, a jasmine ring) at its foot.
    return board(kit, liner, 'none', 0, [
      card(outline === 'circle' ? at(20, 226, 350, 350) : at(30, 150, 330, 500)),
      emblem(kit, 195, outline === 'circle' ? 150 : 96, true),
      words(kit, occ, { box: outline === 'circle' ? at(80, 268, 230, 266) : at(70, 214, 250, 372), dark: darkCard }),
      foot ? art('foot', foot, fit(foot.name, 195, 800, 300, 190), { shadow: 'soft', ...up(0.4) }) : null,
    ]);
  }
  if (outline === 'door') {
    // Double doors under a toran: the emblem on the lintel, the words on the leaves, a rangoli and kalash at the threshold.
    return board(kit, liner, 'none', 0, [
      card(at(34, 56, 322, 700)),
      crown ? art('crown', crown, at(40, 64, 310, 70), { ...fade(0.2), animation: { entrance: 'fadeDown', delaySec: 0.2, motion: 'sway' } }) : null,
      emblem(kit, 195, 150, true),
      words(kit, occ, { box: at(58, kit.emblem ? 236 : 200, 274, kit.emblem ? 330 : 360), dark: darkCard }),
      foot ? art('foot', foot, fitCentre(foot.name, 195, 790, 150, 90), { ...up(0.4) }) : null,
      art('kalash-l', { name: 'kalash', tint: 'secondary', foil: true }, fit('kalash', 74, 800, 46, 60), up(0.5)),
      art('kalash-r', { name: 'kalash', tint: 'secondary', foil: true }, fit('kalash', 316, 800, 46, 60), up(0.5)),
    ]);
  }
  if (outline === 'rect') {
    // A bevelled card: the crest (a wreath round the monogram, or the occasion's) and the words.
    const crest = crown ?? crestOf(kit, occ);
    return board(kit, liner, 'none', 0, [
      card(at(34, 56, 322, 732)),
      // A monogram card: the initial large and faint in foil behind the words.
      p.initial ? text('initial', MONOGRAM, at(54, 170, 282, 360), { font: kit.nameFont === 'script' ? 'script' : 'heading', size: 230, color: 'secondary', foil: true, contrast: false }, { opacity: 0.16, overflow: 'shrink', ...fade(0.1) }) : null,
      kit.emblem ? emblem(kit, 195, 96, true) : p.initial ? null : art('crest', crest, fitCentre(crest.name, 195, 160, 140, 120), { ...fade(0.2), ...(occ.couple || crown ? {} : { press: 'emboss' as const, color: darkCard ? 'primary' : 'surface' }) }),
      !kit.emblem && !p.initial && occ.couple ? text('monogram', MONOGRAM, at(135, 136, 120, 48), { font: 'heading', size: 26, weight: 600, color: 'secondary', foil: true, letterSpacing: 0.06 }, { overflow: 'shrink', ...fade(0.3) }) : null,
      words(kit, occ, { box: at(58, p.initial ? 210 : 250, 274, p.initial ? 500 : 470), dark: darkCard }),
      foot ? art('foot', foot, fit(foot.name, 195, 780, 280, 110), { ...up(0.4) }) : null,
    ]);
  }
  // An arch: the crown art in its apex under the emblem's seal, the photo (or the monogram) in a small arch, the words.
  return board(kit, liner, 'none', 0, [
    card(at(34, 56, 322, 732)),
    crown ? art('crown', crown, at(95, 112, 200, 120), { ...fade(0.2) }) : null,
    emblem(kit, 195, 90, true),
    occ.couple ? photoArch(at(130, 214, 130, 164)) : null,
    words(kit, occ, { box: at(58, occ.couple ? 392 : 260, 274, occ.couple ? 300 : 420) }),
    foot ? art('foot', foot, at(28, 708, 334, 112), { shadow: 'soft', ...up(0.4) }) : null,
  ]);
}

/** A small arch for the couple's photo: the monogram on the card's accent until a photo is added. */
function photoArch(frame: Frame): LayerInput[] {
  const size = Math.round(frame.w * 0.26);
  return [
    shape('photo-bg', 'arch', frame, { fill: { type: 'gradient', gradient: { from: 'accent', to: 'primary', angle: 160 } } }),
    text('photo-monogram', MONOGRAM, at(frame.x + 6, Math.round(frame.y + frame.h * 0.5), frame.w - 12, Math.round(size * 1.4)), { font: 'heading', size, weight: 600, color: 'surface', letterSpacing: 0.04, shadow: 'soft', contrast: false }, fade(0.3)),
    photo('photo', 'photo.cover', frame, { mask: 'arch', border: { width: 3, color: 'secondary' }, animation: { entrance: 'zoomIn', delaySec: 0.1 } }),
  ];
}

/** The rods of a scroll and their tassels. */
const WOOD = '#6e4321';

/** Scroll: a torn parchment between turned rods with silk tassels on a silk ground, or three palm leaves bound with thread. */
function scroll(kit: Kit, occ: Occasion, print = false): ArtboardInput {
  const p = pressOf(kit);
  const silk = { type: 'pattern' as const, pattern: p.liner?.pattern ?? 'paisley', color: 'secondary' as const, base: p.outer ?? 'primary', strength: 0.12 };
  if (p.manuscript === 'palmLeaf') {
    // Three olai leaves, each on a straw paper so its words are judged on the leaf; bound by the thread through their holes.
    const leaf = (i: number, y: number) => [paper(`leaf-${i}`, at(30, y, 330, 150), { fill: solid('accent'), radius: 75, elevation: 2, ...fade(0.1 * i) }), art(`leaf-art-${i}`, { name: 'palmLeaf', tint: 'accent' }, at(30, y, 330, 150), fade(0.1 * i))];
    const ink = { font: 'heading' as const, color: 'text' as const, contrast: false };
    return board(kit, silk, 'none', 0, [
      emblem(kit, 195, 52, true),
      leaf(1, 116),
      eyebrows('eyebrow', at(70, 138, 250, 16), occ.eyebrows, { font: 'body', size: 10, weight: 700, color: 'text', letterSpacing: 0.3, transform: 'upper', contrast: false }),
      text('names', occ.couple ? NAMES_TWO_LINES : NAMES, at(64, 158, 262, 92), { ...ink, font: kit.nameFont, size: kit.nameFont === 'script' ? 40 : 26, lineHeight: 1.05 }, { overflow: 'shrink', ...up(0.3) }),
      leaf(2, 290),
      text('date', DATE, at(64, 318, 262, 22), { ...ink, size: 14, weight: 600, letterSpacing: 0.12, transform: 'upper' }, { overflow: 'shrink', ...up(0.4) }),
      text('time-venue', TIME_VENUE, at(64, 344, 262, 40), { ...ink, size: 15, italic: true, lineHeight: 1.22 }, { overflow: 'shrink', ...up(0.45) }),
      text('city', CITY, at(64, 392, 262, 16), { font: 'body', size: 9.5, weight: 700, color: 'text', letterSpacing: 0.3, transform: 'upper', contrast: false }, { overflow: 'shrink', visibleWhen: { exists: 'venue.city' } }),
      leaf(3, 464),
      art('leaf-divider', crestOf(kit, occ), fitCentre(crestOf(kit, occ).name, 195, 500, 60, 34), fade(0.5)),
      text('blessings', BLESSINGS, at(70, 524, 250, 54), { ...ink, size: 13, italic: true, lineHeight: 1.3 }, { overflow: 'shrink', visibleWhen: { exists: 'custom.blessings' }, ...fade(0.6) }),
      p.foot ? art('lamp-l', p.foot, fit(p.foot.name, 70, print ? 812 : 820, 90, 190), { shadow: 'glow', ...up(0.5) }) : null,
      p.foot ? art('lamp-r', p.foot, fit(p.foot.name, 320, print ? 812 : 820, 90, 190), { shadow: 'glow', ...up(0.55) }) : null,
    ]);
  }
  return board(kit, silk, 'none', 0, [
    paper('parchment', at(44, 76, 302, 692), { fill: { type: 'gradient', gradient: { from: p.inner ?? 'surface', to: 'background', angle: 180 } }, edge: 'torn', grain: 0.5, elevation: 2, ...fade(0) }),
    p.border ? art('border-top', p.border, at(54, 96, 282, 40), fade(0.1)) : null,
    p.border ? art('border-foot', p.border, at(54, 708, 282, 40), { flipY: true, ...fade(0.1) }) : null,
    art('rod-top', { name: 'scrollRods', tint: WOOD }, at(22, 50, 346, 46), { ...fade(0) }),
    art('rod-foot', { name: 'scrollRods', tint: WOOD }, at(22, 748, 346, 46), { ...fade(0) }),
    art('tassel-l', { name: 'tassel', tint: p.seal ?? 'primary' }, at(6, 76, 30, 110), { animation: { entrance: 'fadeDown', delaySec: 0.2, motion: 'sway' } }),
    art('tassel-r', { name: 'tassel', tint: p.seal ?? 'primary' }, at(354, 76, 30, 110), { animation: { entrance: 'fadeDown', delaySec: 0.25, motion: 'sway' } }),
    emblem(kit, 195, p.border ? 146 : 128),
    words(kit, occ, { box: at(64, p.border ? 206 : 190, 262, p.border ? 486 : 500), divider: crestOf(kit, occ) }),
  ]);
}

/** Envelope: the card drawn half out of a lined envelope on a table; a wax seal (or a jasmine tie) on the flap; the city and date on its front. */
function envelope(kit: Kit, occ: Occasion, print = false): ArtboardInput {
  const p = pressOf(kit);
  const outer = p.outer ?? 'primary';
  // The ink written on the envelope: light on a dark envelope (a primary), dark on a pale one.
  const onEnvelope = outer === 'primary' || outer === 'text' ? 'accent' : 'primary';
  if (print) {
    return board(kit, light(p.inner ?? 'surface'), 'paper', 0.3, [
      paper('card', at(0, 0, W, H), { fill: light(p.inner ?? 'surface'), elevation: 0 }),
      art('frame', { name: 'hairlineFrame', tint: 'secondary', foil: true }, at(22, 22, 346, 800)),
      emblem(kit, 195, 64),
      words(kit, occ, { box: at(48, kit.emblem ? 130 : 96, 294, kit.emblem ? 520 : 554) }),
      p.border ? art('border', p.border, at(0, 756, W, 46), fade(0.2)) : null,
    ]);
  }
  return board(kit, solid('background'), 'linen', 0.5, [
    art('envelope-back', { name: 'envelopeBack', tint: outer }, at(14, 330, 362, 470), fade(0)),
    paper('card', at(44, 80, 302, 560), { fill: light(p.inner ?? 'surface'), elevation: 2, ...up(0.1) }),
    art('card-frame', { name: 'hairlineFrame', tint: 'secondary', foil: true }, at(54, 90, 282, 540), fade(0.2)),
    emblem(kit, 195, 102),
    words(kit, occ, { box: at(62, kit.emblem ? 160 : 112, 266, kit.emblem ? 344 : 392) }),
    // The front, on a paper of the envelope's own colour (its words are judged on it).
    paper('front', at(14, 520, 362, 300), { fill: solid(outer), elevation: 2 }),
    art('envelope-front', { name: 'envelopeFront', tint: outer }, at(14, 520, 362, 300), fade(0)),
    p.border ? art('front-border', p.border, at(14, 520, 362, 34), fade(0.2)) : null,
    p.tie ? art('tie', p.tie, at(181, 404, 28, 400, 90), { ...fade(0.5) }) : seal(kit, 195, 597, 74),
    p.foot ? art('lamp-l', p.foot, fit(p.foot.name, 34, 836, 60, 150), { shadow: 'glow', ...up(0.6) }) : null,
    p.foot ? art('lamp-r', p.foot, fit(p.foot.name, 356, 836, 60, 150), { shadow: 'glow', ...up(0.65) }) : null,
    text('address-date', b('event.startDate', { format: 'date' }), at(60, 690, 270, 30), { font: 'script', size: 24, color: onEnvelope, contrast: false }, { overflow: 'shrink', ...fade(0.7) }),
    text('address-city', CITY, at(60, 722, 270, 22), { font: 'body', size: 11, weight: 600, color: onEnvelope, letterSpacing: 0.3, transform: 'upper', contrast: false }, { overflow: 'shrink', visibleWhen: { exists: 'venue.city' }, ...fade(0.75) }),
  ]);
}

/** Papercut: layered paper hills (or waves) and clouds under a sky, the theme's art floating between the layers. */
function papercut(kit: Kit, occ: Occasion): ArtboardInput {
  const p = pressOf(kit);
  const ground = p.outline === 'waves' ? 'waves' : 'hills';
  const float = kit.float;
  const kite = p.crown;
  const night = kit.dark;
  return board(kit, night ? deep('primary', 180) : { type: 'gradient', gradient: { from: 'surface', to: 'accent', angle: 180 } }, 'paper', 0.25, [
    night ? art('stars', kit.sky ?? { name: 'stars', tint: 'accent' }, at(0, 0, W, 210), { opacity: 0.75, animation: { motion: 'twinkle' } }) : null,
    night ? null : paper('cloud-1', at(-30, 110, 240, 90), { outline: 'clouds', fill: solid('surface'), elevation: 1, ...fade(0) }),
    night ? null : paper('cloud-2', at(210, 60, 230, 80), { outline: 'clouds', fill: solid('surface'), elevation: 1, ...fade(0.1) }),
    kit.top ? art('top', kit.top, at(-14, -8, W + 28, 92), { animation: { entrance: 'fadeDown', motion: 'sway' } }) : null,
    float ? art('float', float, fitCentre(float.name, 316, 196, 96, 120), { shadow: 'soft', animation: { entrance: 'fadeDown', delaySec: 0.3, motion: 'float' } }) : null,
    kite ? art('kite-1', kite, fitCentre(kite.name, 62, 230, 60, 86, -14), { shadow: 'soft', animation: { entrance: 'fadeDown', delaySec: 0.35, motion: 'sway' } }) : null,
    kite ? art('kite-2', { ...kite, tint: 'secondary' }, fitCentre(kite.name, 344, 498, 46, 66, 12), { shadow: 'soft', animation: { entrance: 'fadeDown', delaySec: 0.4, motion: 'sway' } }) : null,
    emblem(kit, 195, kit.top ? 96 : 40, true),
    words(kit, occ, { box: at(36, 244, 318, 280), dark: night }),
    paper('far', at(-10, 540, 410, 320), { outline: ground, fill: { type: 'gradient', gradient: { from: 'accent', to: 'surface', angle: 180 } }, elevation: 1, ...up(0.1) }),
    kit.skyline ? art('skyline', kit.skyline, fit(kit.skyline.name, 195, 600, 300, 90), { ...up(0.2) }) : null,
    paper('mid', at(0, 610, W, 234), { outline: ground, fill: { type: 'gradient', gradient: { from: 'secondary', to: 'accent', angle: 180 } }, elevation: 2, ...up(0.2) }),
    kit.pair ? art('pair-l', kit.pair, fit(kit.pair.name, 84, 700, 110, 110), { shadow: 'soft', ...up(0.3) }) : null,
    kit.pair ? art('pair-r', kit.pair, fit(kit.pair.name, 306, 700, 110, 110), { shadow: 'soft', flipX: true, ...up(0.35) }) : null,
    paper('near', at(0, 680, W, 164), { outline: ground, fill: { type: 'gradient', gradient: { from: 'primary', to: 'secondary', angle: 180 } }, elevation: 3, ...up(0.3) }),
    kit.hero ? art('hero', kit.hero, fit(kit.hero.name, 195, 826, 200, 150), { shadow: 'soft', ...up(0.45) }) : null,
  ]);
}

// ─────────────────────────── Desktop and print boards ───────────────────────────

const EMBLEM_IDS = new Set(['emblem-seal', 'emblem-ring', 'emblem']);

/** Numeric sizes inside a layer, scaled with its frame. */
function scaleInside(layer: LayerInput, k: number): LayerInput {
  const l = layer as Record<string, unknown> & { kind: string };
  const r = (n: number) => Math.round(n * k * 100) / 100;
  if (l.kind === 'text') {
    const style = l.style as Record<string, unknown>;
    return { ...l, style: { ...style, size: r(style.size as number) } } as LayerInput;
  }
  if (l.kind === 'paper') {
    const lace = l.lace as { pattern: string; size?: number; rim?: number } | undefined;
    return {
      ...l,
      ...(typeof l.radius === 'number' ? { radius: r(l.radius) } : {}),
      ...(typeof l.emboss === 'number' ? { emboss: Math.min(80, r(l.emboss)) } : {}),
      ...(lace ? { lace: { ...lace, size: Math.min(80, Math.max(8, r(lace.size ?? 22))), rim: Math.min(80, r(lace.rim ?? 16)) } } : {}),
    } as LayerInput;
  }
  if (l.kind === 'shape' && l.stroke) {
    const stroke = l.stroke as { width: number };
    return { ...l, stroke: { ...stroke, width: r(stroke.width) } } as LayerInput;
  }
  if (l.kind === 'image' && l.border) {
    const border = l.border as { width: number };
    return { ...l, border: { ...border, width: r(border.width) } } as LayerInput;
  }
  return layer;
}

/**
 * The phone board's stack on another board: scaled by `k` and centred, pieces that run edge to edge (a lace sheet, a
 * band, hills, a frame) stretched across it, a sheet's window kept where it was, and the emblem drawn afresh at the
 * board's one emblem size.
 */
function restack(phone: ArtboardInput, width: number, height: number, kit: Kit): ArtboardInput {
  const k = height / H;
  const dx = (width - W * k) / 2;
  const layers: LayerInput[] = [];
  let emblemAt: { cx: number; top: number; seal: boolean } | null = null;
  for (const layer of phone.layers ?? []) {
    const id = (layer as { id: string }).id;
    const f = layer.frame as Frame & { rotate?: number };
    if (EMBLEM_IDS.has(id)) {
      if (id === 'emblem') emblemAt = { cx: dx + (f.x + f.w / 2) * k, top: f.y * k, seal: (phone.layers ?? []).some((l) => (l as { id: string }).id === 'emblem-seal') };
      continue;
    }
    const edgeToEdge = layer.kind !== 'text' && f.x <= 12 && f.x + f.w >= W - 12 && !f.rotate;
    let frame: Frame = { ...f, x: Math.round(dx + f.x * k), y: Math.round(f.y * k), w: Math.round(f.w * k), h: Math.round(f.h * k) };
    let next = scaleInside(layer, k);
    if (edgeToEdge) {
      const left = Math.round(f.x * k);
      const right = Math.round((W - f.x - f.w) * k);
      frame = { ...frame, x: left, w: width - left - right };
      const win = (layer as PaperInput).window;
      if (layer.kind === 'paper' && win) {
        // The window keeps its place on the board: its share of the wider sheet.
        const wx = dx + (f.x + (f.w * win.x) / 100) * k;
        const ww = ((f.w * win.w) / 100) * k;
        next = { ...next, window: { ...win, x: Math.round(((wx - frame.x) / frame.w) * 1000) / 10, w: Math.round((ww / frame.w) * 1000) / 10 } } as LayerInput;
      }
    }
    layers.push({ ...next, frame } as LayerInput);
  }
  if (emblemAt && kit.emblem) layers.push(...emblemLayers(kit.emblem.name as IllustrationName, emblemAt, { width, dark: kit.dark }));
  return { ...phone, width, height, layers };
}

// ─────────────────────────── Function cards ───────────────────────────

/** A card for every function, in the composition's craft: the same paper, at card size. */
function pressCard(kit: Kit, key: PressKey): CanvasSectionInput {
  const p = pressOf(kit);
  const outer = p.outer ?? 'primary';
  const inner = light(p.inner === 'primary' || p.inner === 'text' ? 'surface' : (p.inner ?? 'surface'));
  const cw = 390;
  const ch = 640;
  const sheet = (frame: Frame, extra: Partial<PaperInput> = {}) => paper('sheet', frame, { fill: inner, elevation: 2, ...extra });
  let base: ArtboardInput['background'] = solid('surface');
  let texture: ArtboardInput['texture'] = 'paper';
  let craft: Layers = [];
  let top = 54;
  switch (key) {
    case 'lasercut':
      base = inner;
      craft = [paper('lace', at(0, 0, cw, ch), { fill: deep(outer), window: { shape: 'rect', x: 7, y: 6, w: 86, h: 88 }, lace: { pattern: p.lace ?? 'girih', size: p.laceSize ?? 22, rim: 10 }, elevation: 2, gild: p.gild ?? 'secondary' })];
      break;
    case 'pocket':
      base = { type: 'gradient', gradient: { kind: 'radial', from: outer, to: 'text' } };
      texture = 'linen';
      craft = [sheet(at(24, 24, 342, 520)), paper('pocket', at(-20, 556, 430, 104), { fill: deep(outer, 180), edge: p.edge ?? 'scallop', elevation: 2, gild: p.gild ?? 'secondary' })];
      top = 48;
      break;
    case 'deckle':
      base = solid(p.table ?? 'text');
      texture = 'linen';
      craft = [sheet(at(16, 16, 358, 608), { edge: 'deckle', grain: 0.6, emboss: 18 })];
      break;
    case 'vellum':
      craft = [art('wash', { name: 'wcWash', tint: 'accent' }, at(0, 300, cw, 340)), paper('vellum', at(20, 24, 350, 592), { fill: solid('surface'), translucency: 0.35, elevation: 1 })];
      break;
    case 'diecut':
      base = { type: 'pattern', pattern: p.liner?.pattern ?? 'damask', color: p.liner?.color ?? 'secondary', base: p.liner?.base ?? 'primary', strength: 0.18 };
      texture = 'none';
      craft = [sheet(at(20, 20, 350, 600), { outline: p.outline === 'circle' || p.outline === 'oval' || p.outline === 'door' ? 'rect' : (p.outline ?? 'rect'), radius: 8, gild: p.gild ?? 'secondary', emboss: 10, elevation: 3 })];
      top = p.outline === 'rect' || p.outline === 'circle' || p.outline === 'oval' || p.outline === 'door' ? 54 : 128;
      break;
    case 'scroll':
      base = { type: 'pattern', pattern: p.liner?.pattern ?? 'paisley', color: 'secondary', base: outer, strength: 0.12 };
      texture = 'none';
      craft = [sheet(at(34, 40, 322, 560), { edge: 'torn', grain: 0.5 }), art('rod-top', { name: 'scrollRods', tint: WOOD }, at(16, 18, 358, 40)), art('rod-foot', { name: 'scrollRods', tint: WOOD }, at(16, 582, 358, 40))];
      top = 70;
      break;
    case 'envelope':
      base = solid('background');
      texture = 'linen';
      craft = [sheet(at(24, 24, 342, 592))];
      break;
    case 'papercut':
      base = { type: 'gradient', gradient: { from: 'surface', to: 'accent', angle: 180 } };
      craft = [paper('hills', at(-10, 540, 410, 100), { outline: p.outline === 'waves' ? 'waves' : 'hills', fill: { type: 'gradient', gradient: { from: 'secondary', to: 'accent', angle: 180 } }, elevation: 2 })];
      break;
  }
  const mobile: ArtboardInput = {
    width: cw,
    height: ch,
    background: base,
    texture,
    textureStrength: 0.3,
    layers: flat([
      ...craft,
      text('eyebrow', SCHEDULE, at(48, top, 294, 18), { font: 'body', size: 10, weight: 600, color: 'muted', letterSpacing: 0.3, transform: 'upper' }, fade()),
      text('name', b('function.name'), at(40, top + 20, 310, 64), { font: kit.nameFont, size: kit.nameFont === 'heading' ? 30 : 40, weight: kit.nameFont === 'heading' ? 600 : 400, color: 'primary', lineHeight: 1.06 }, { overflow: 'shrink', ...up(0.1) }),
      art('divider', { ...kit.motif, foil: true }, fitCentre(kit.motif.name, 195, top + 98, 120, 22), fade(0.2)),
      text('description', b('function.description'), at(56, top + 116, 278, 38), { font: 'body', size: 12.5, color: 'muted', lineHeight: 1.4 }, { overflow: 'clip', visibleWhen: { exists: 'function.description' } }),
      widget(
        'details',
        { type: 'details', rows: ['date', 'time', 'venue', 'address'], icons: true, iconColor: 'surface', iconCircle: 'primary', labelColor: 'muted', valueColor: 'text', labelSize: 9, valueSize: 14, font: 'body', dividers: true, dividerColor: 'secondary' },
        at(52, top + 160, 286, 214),
        up(0.2),
      ),
      cardButtons(top + 386, 52, 286, { fill: 'primary', color: 'surface', outline: 'primary', radius: 10 }),
    ]),
  };
  return { mobile, desktopMaxWidth: 520, repeatPerFunction: true };
}

// ─────────────────────────── Registration ───────────────────────────

const PHONE = { lasercut, pocket, deckle, vellum, diecut, scroll, envelope, papercut } as const;
export type PressKey = keyof typeof PHONE;
/** Compositions whose print board leaves out a flat-lay table, an envelope or a deckle at the trim. */
const FLAT_LAY = new Set<PressKey>(['deckle', 'envelope']);

function pressComposition(key: PressKey): Composition {
  return {
    key,
    build(kit, occ) {
      const phone = emblemLast(PHONE[key](kit, occ));
      const desktop = restack(phone, 1440, 900, kit);
      // The 5 × 7 print: the paper itself (no table, envelope or deckle at the trim), the same stack.
      const printPhone = FLAT_LAY.has(key) || key === 'lasercut' || key === 'scroll' ? (PHONE[key] as (k: Kit, o: Occasion, print?: boolean) => ArtboardInput)(kit, occ, true) : phone;
      const print = withoutMotion(restack(printPhone, 500, 700, kit));
      return { hero: { mobile: phone, desktop }, card: pressCard(kit, key), print };
    },
  };
}

/** The faith emblem (and its seal) drawn last, over every piece, as every composition draws it (compositions.ts emblemOnTop). */
function emblemLast(board: ArtboardInput): ArtboardInput {
  const layers = board.layers ?? [];
  const isEmblem = (l: LayerInput) => EMBLEM_IDS.has((l as { id: string }).id);
  return { ...board, layers: [...layers.filter((l) => !isEmblem(l)), ...layers.filter(isEmblem)] };
}

/** A print board is still: no entrances or motion (a card has none; validation keeps cards still). */
function withoutMotion(board: ArtboardInput): ArtboardInput {
  return {
    ...board,
    layers: (board.layers ?? []).map((l) => {
      const { animation: _still, ...rest } = l as LayerInput & { animation?: unknown };
      return rest as LayerInput;
    }),
  };
}

export const PRESS_COMPOSITIONS: Record<PressKey, Composition> = {
  lasercut: pressComposition('lasercut'),
  pocket: pressComposition('pocket'),
  deckle: pressComposition('deckle'),
  vellum: pressComposition('vellum'),
  diecut: pressComposition('diecut'),
  scroll: pressComposition('scroll'),
  envelope: pressComposition('envelope'),
  papercut: pressComposition('papercut'),
};

export const PRESS_TIER: Record<PressKey, 'FREE' | 'PREMIUM' | 'SIGNATURE'> = {
  lasercut: 'SIGNATURE',
  pocket: 'SIGNATURE',
  diecut: 'SIGNATURE',
  deckle: 'PREMIUM',
  vellum: 'PREMIUM',
  scroll: 'PREMIUM',
  envelope: 'PREMIUM',
  papercut: 'FREE',
};

const described = (a?: Art) => (a ? a.name.replace(/^wc/, 'watercolour ').replace(/([A-Z])/g, ' $1').toLowerCase().trim() : '');

/** One line about what each paper composition shows, for template descriptions. */
export const PRESS_BLURB: Record<PressKey, (k: Kit) => string> = {
  lasercut: (k) => `a sheet laser-cut in ${k.press?.lace ?? 'girih'} lace with a ${k.press?.window ?? 'mehrab'} window over the card, its edge gilded`,
  pocket: (k) => `an insert in a pocketfold, a ${k.press?.liner?.pattern ?? 'patterned'} liner over the pocket's ${k.press?.edge === 'straight' ? 'clean' : 'scalloped'} edge, your functions on the pocket and a satin band with a ${k.press?.bow ? 'bow' : 'wax seal'}`,
  deckle: (k) => `deckled handmade paper with a blind-embossed border${k.press?.spray ? `, ${described(k.press.spray)}` : ''}${k.press?.border ? ` and a printed ${described(k.press.border)}` : ''}, your names ${k.press?.names === 'letterpress' ? 'letterpressed' : 'in foil'}`,
  vellum: (k) => `a vellum sheet over ${k.press?.spray ? described(k.press.spray) : 'a watercolour wash'}, the words printed on the vellum, a satin band with a ${k.press?.bow ? 'bow' : 'wax seal'}`,
  diecut: (k) => `a card die-cut as ${k.press?.outline === 'door' ? 'a carved double door' : k.press?.outline === 'circle' ? 'a round' : k.press?.outline === 'rect' ? 'a bevelled card' : `a ${k.press?.outline ?? 'cusped'} arch`} with a gilded edge on its liner`,
  scroll: (k) => (k.press?.manuscript === 'palmLeaf' ? 'your words incised on three palm leaves bound with red thread' : 'a parchment scroll between turned rods with silk tassels'),
  envelope: () => 'your card drawn from a lined envelope, sealed with wax, the city and date on its front',
  papercut: (k) => `layered paper-cut ${k.press?.outline === 'waves' ? 'waves' : 'hills'} and clouds${k.float ? ` with ${described(k.float)}` : ''}`,
};

/** The paper compositions' keys (their templates take the family's blessing line). */
export const PRESS_KEYS: ReadonlySet<string> = new Set(Object.keys(PHONE));
