import type { Artboard, ColorRef, Fill } from './canvas';
import type { ThemeColors } from './definition';

/**
 * A design's look: which illustrations its phone artboard shows and where,
 * on light or dark stock. Palettes, fonts and words are left out on purpose:
 * customers change those, so two templates that differ only there are one
 * design (a wedding design and its anniversary version, or the same card in
 * two colourways). Galleries show each look once, and the catalog keeps one
 * template per look and occasion (templates/src/lookalikes.ts).
 */

/** Design units per step when comparing where art sits (a tenth of a phone's width). */
const GRID = 40;

/** Relative luminance of a #rrggbb colour, 0 (black) to 1 (white). */
function luminance(hex: string | undefined): number | null {
  const m = /^#([0-9a-f]{6})/i.exec(hex ?? '');
  if (!m) return null;
  const n = Number.parseInt(m[1]!, 16);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

const resolve = (color: ColorRef, colors: ThemeColors): string | undefined => (color.startsWith('#') ? color : (colors as Record<string, string>)[color]);

/** Light or dark stock, from the artboard's background in the template's palette: a preset recolours a card but does not turn a light card dark. */
function stock(fill: Fill, colors: ThemeColors): 'light' | 'dark' | 'image' {
  if (fill.type === 'image') return 'image';
  const refs = fill.type === 'color' ? [fill.color] : fill.type === 'gradient' ? [fill.gradient.from, fill.gradient.to] : fill.type === 'pattern' ? [fill.base] : [];
  const values = refs.map((c) => luminance(resolve(c, colors))).filter((v): v is number => v !== null);
  return values.length && values.reduce((a, b) => a + b, 0) / values.length < 0.2 ? 'dark' : 'light';
}

/** A short, stable hash (cyrb53) in base 36. */
function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Scattered specks that never make two designs different (a sky of stars, sparkles, confetti). */
const SPECKS = new Set<string>(['stars', 'sparkles', 'confetti']);

/**
 * A paper sheet's craft (its die-cut outline, window and lace): what makes a sheet art. A plain rectangle of stock is
 * not (two plain sheets never make two designs alike: their art and cuts decide). Null for a plain sheet.
 */
function paperCraft(l: Artboard['layers'][number]): string | null {
  if (l.kind !== 'paper' || (l.outline === 'rect' && !l.window && !l.lace)) return null;
  return `paper:${l.outline}/${l.window?.shape ?? 'none'}/${l.lace?.pattern ?? 'none'}`;
}

/** The look of an artboard (the template's phone artboard), or null when it shows no illustrations: text-only designs differ by their words. */
export function designLook(board: Pick<Artboard, 'layers' | 'background'>, colors: ThemeColors): string | null {
  const g = (n: number) => Math.round(n / GRID);
  const art = board.layers.flatMap((l) => {
    const craft = paperCraft(l);
    if (l.hidden || (l.kind !== 'ornament' && l.kind !== 'scene' && l.kind !== 'stage' && !craft)) return [];
    const name = l.kind === 'scene' ? `scene:${l.scene}` : l.kind === 'stage' ? `stage:${l.stage}` : l.kind === 'ornament' ? l.ornament : craft!;
    if (SPECKS.has(name)) return [];
    return [`${name}@${g(l.frame.x + l.frame.w / 2)},${g(l.frame.y + l.frame.h / 2)},${g(l.frame.w)}`];
  });
  if (!art.length) return null;
  return hash(`${stock(board.background, colors)} ${art.sort().join(' ')}`);
}

type Board = Pick<Artboard, 'layers' | 'background' | 'width' | 'height'>;

/**
 * Who or what a hero is about, as a customer would put it: any bride and groom
 * in Indian dress are "a couple", a church couple and a couple who have shared a
 * lifetime are their own, a girl and a boy differ, a unicorn is not a dinosaur.
 */
const SUBJECT_CLASS: Readonly<Record<string, string>> = {
  coupleHindu: 'couple',
  coupleVarmala: 'couple',
  coupleSikh: 'couple',
  coupleNikah: 'couple',
  coupleSouth: 'couple',
  coupleBengali: 'couple',
  brideBust: 'couple',
  groomBust: 'couple',
  coupleChristian: 'church couple',
  coupleElder: 'elders',
  kidGirl: 'girl',
  kidBoy: 'boy',
  babyCradle: 'baby',
  stork: 'baby',
  momToBe: 'mother',
  unicorn: 'unicorn',
  dino: 'dinosaur',
  teddyBear: 'teddy',
  rocket: 'rocket',
  cupcake: 'cupcake',
  cake: 'cake',
  giftBox: 'presents',
  house: 'house',
  kalash: 'kalash',
  haldiBowl: 'haldi',
  dhol: 'dhol',
  champagne: 'champagne',
  mehendiHand: 'mehendi',
  doli: 'doli',
  moonCloud: 'moon',
};

/**
 * What a hero shows, weighted by size: each illustration, scene and photo frame
 * once by name and once by where it sits (a sixth of the width, a tenth of the
 * height), large art weighing more than small, and its subject (the largest
 * figure or centrepiece) weighing most.
 */
function artWeights(board: Board): Map<string, number> {
  const out = new Map<string, number>();
  const add = (k: string, w: number) => out.set(k, (out.get(k) ?? 0) + w);
  let subject: { name: string; area: number } | null = null;
  for (const l of board.layers) {
    if (l.hidden || l.kind !== 'ornament') continue;
    const cls = SUBJECT_CLASS[l.ornament];
    const area = l.frame.w * l.frame.h;
    if (cls && (!subject || area > subject.area)) subject = { name: cls, area };
  }
  // A card's stage backdrop is the whole picture: its venue is the subject.
  for (const l of board.layers) if (!l.hidden && l.kind === 'stage' && !subject) subject = { name: `stage:${l.stage}`, area: l.frame.w * l.frame.h };
  if (subject) add(`subject:${subject.name}`, 3);
  for (const l of board.layers) {
    const craft = paperCraft(l);
    if (l.hidden || (l.kind !== 'ornament' && l.kind !== 'scene' && l.kind !== 'image' && l.kind !== 'stage' && !craft)) continue;
    const name = l.kind === 'scene' ? `scene:${l.scene}` : l.kind === 'stage' ? `stage:${l.stage}` : l.kind === 'image' ? `photo:${l.mask ?? 'none'}` : l.kind === 'ornament' ? l.ornament : craft!;
    if (SPECKS.has(name)) continue;
    // A sheet weighs as a medium illustration, whatever its size (it is the craft that reads, not the stock).
    const area = craft ? 0.1 : Math.min(1, (l.frame.w * l.frame.h) / (board.width * board.height));
    const w = 0.3 + Math.sqrt(area) * 3;
    add(name, w);
    add(`${name}@${Math.round((l.frame.x + l.frame.w / 2) / (board.width / 6))},${Math.round((l.frame.y + l.frame.h / 2) / (board.height / 10))}`, w);
  }
  return out;
}

/**
 * How alike two heroes look to a customer, 0 to 1, whatever their colours: the
 * overlap of their art and where it sits (weighted by size), a little less when
 * one is on dark stock and the other on light. Two templates of one occasion
 * at HERO_LOOKALIKE or above are one design in two colourways
 * (docs/templates.md#lookalikes).
 */
export function heroSimilarity(a: Board, b: Board, colorsA: ThemeColors, colorsB: ThemeColors): number {
  const x = artWeights(a);
  const y = artWeights(b);
  let inter = 0;
  let union = 0;
  for (const k of new Set([...x.keys(), ...y.keys()])) {
    const p = x.get(k) ?? 0;
    const q = y.get(k) ?? 0;
    inter += Math.min(p, q);
    union += Math.max(p, q);
  }
  const overlap = union ? inter / union : 0;
  return stock(a.background, colorsA) === stock(b.background, colorsB) ? overlap : overlap * 0.85;
}

/** At or above this, two heroes of one occasion read as the same design (heroSimilarity). */
export const HERO_LOOKALIKE = 0.72;

/**
 * A thumbnail's subject as a customer tells them apart at a glance: couples by
 * their tradition's dress (a Sikh couple is not a Bengali one), a girl, a boy,
 * a cradle, a stork, each mascot and centrepiece its own.
 */
const FAMILY_SUBJECT: Readonly<Record<string, string>> = {
  coupleHindu: 'couple:north',
  coupleVarmala: 'couple:north',
  brideBust: 'couple:north',
  groomBust: 'couple:north',
  coupleSouth: 'couple:south',
  coupleBengali: 'couple:bengali',
  coupleSikh: 'couple:sikh',
  coupleNikah: 'couple:nikah',
  coupleChristian: 'couple:church',
  coupleElder: 'elders',
  kidGirl: 'girl',
  kidBoy: 'boy',
  babyCradle: 'baby',
  stork: 'stork',
  momToBe: 'mother',
  unicorn: 'unicorn',
  dino: 'dino',
  teddyBear: 'teddy',
  rocket: 'rocket',
  cupcake: 'cupcake',
  cake: 'cake',
  giftBox: 'gift',
  house: 'house',
  kalash: 'kalash',
  haldiBowl: 'haldi',
  dhol: 'dhol',
  champagne: 'champagne',
  mehendiHand: 'mehendi',
  doli: 'doli',
  moonCloud: 'moon',
};

/** Ornaments covering this share of the board or more shape a thumbnail (an arch, a mandala, a wreath); smaller ones are trims. */
const FAMILY_BIG = 0.1;

/**
 * What a design's thumbnail reads as at a glance, coarser than designLook: its
 * subject (the largest figure or centrepiece, couples by tradition) and the cell
 * it sits in on a 3 × 4 grid, every scene, the cells of the ornaments that cover
 * a tenth of the board or more, and light or dark stock. Trims are left out (a
 * toran for a marigold strand, stars for a medallion, one couple ornament for
 * another), so a layout repeated in another theme's colours and trims is one
 * family. Galleries show each family once, and the catalog keeps one per
 * occasion and faith (docs/templates.md#lookalikes). Null when the board shows
 * no illustrations.
 */
export function familyLook(board: Board, colors: ThemeColors): string | null {
  const W = board.width;
  const H = board.height;
  const cell = (f: { x: number; y: number; w: number; h: number }) =>
    `${Math.min(2, Math.floor(((f.x + f.w / 2) / W) * 3))},${Math.min(3, Math.floor(((f.y + f.h / 2) / H) * 4))}`;
  const art = board.layers.filter((l) => !l.hidden && (l.kind === 'ornament' || l.kind === 'scene' || l.kind === 'stage'));
  let subject: (typeof art)[number] | null = null;
  for (const l of art) {
    if (l.kind === 'ornament' && FAMILY_SUBJECT[l.ornament] && (!subject || l.frame.w * l.frame.h > subject.frame.w * subject.frame.h)) subject = l;
  }
  const parts: string[] = [];
  if (subject?.kind === 'ornament') parts.push(`${FAMILY_SUBJECT[subject.ornament]}@${cell(subject.frame)}`);
  for (const l of art) if (l.kind === 'scene') parts.push(`scene:${l.scene}`);
  for (const l of art) if (l.kind === 'stage') parts.push(`stage:${l.stage}`);
  for (const l of board.layers) {
    const craft = !l.hidden ? paperCraft(l) : null;
    if (craft) parts.push(craft);
  }
  for (const l of art) {
    if (l !== subject && l.kind === 'ornament' && !FAMILY_SUBJECT[l.ornament] && (l.frame.w * l.frame.h) / (W * H) >= FAMILY_BIG) parts.push(`big@${cell(l.frame)}`);
  }
  if (!parts.length) return null;
  return hash(`${stock(board.background, colors)} ${[...new Set(parts)].sort().join(' ')}`);
}
