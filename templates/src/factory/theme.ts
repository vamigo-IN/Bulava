import type { EffectName, IntroName, LookName, OrnamentNameValue, ThemeDress } from '@bulava/template-schema';
import { palette, type FontPreset } from '../builder';
import type { CanvasSpec } from '../canvas-kit';
import { arrangementOf, darkHero, middleFor } from './arrangements';
import { COMPOSITION_BLURB, COMPOSITIONS, type CompositionKey as DrawnKey } from './compositions';
import { PRESS_BLURB, PRESS_COMPOSITIONS, PRESS_KEYS, PRESS_TIER, type PressKey } from './compositions-press';
import { OCCASIONS, type Kit, type OccasionKey } from './kit';

export type Pal = ReturnType<typeof palette>;
/** A layout's composition: one of the drawn ones (compositions.ts) or a paper one (compositions-press.ts). */
export type CompositionKey = DrawnKey | PressKey;
const isPress = (key: CompositionKey): key is PressKey => PRESS_KEYS.has(key);
export type Tier = 'FREE' | 'PREMIUM' | 'SIGNATURE';

/** One template a theme makes: a composition, the second word of its name, and any change to the kit. */
export interface Layout {
  layout: CompositionKey;
  word: string;
  kit?: Partial<Kit>;
  tier?: Tier;
  featured?: boolean;
  /** Pieces of the theme's suite this layout swaps (over the composition's and the theme's). */
  dress?: ThemeDress;
}

/**
 * A theme: a look a graphic designer would name (Rajwada, Mor, Kovil…), with
 * its palette and presets, fonts, art kit and the layouts it suits. Each
 * layout becomes one template named "<word> <layout word>".
 */
export interface Theme {
  key: string;
  word: string;
  /** Opens every description: "Royal Rajasthani maroon and gold". */
  phrase: string;
  occasion: OccasionKey;
  /** The occasion's event types in another order: the first is the one previews show (MUNDAN for a mundan theme). */
  eventTypes?: string[];
  /**
   * The gallery category, when the theme's first event type has its own rather than the
   * occasion's shared one (a mundan theme: Mundan, as the hand-made and Signature 3D mundan
   * templates): one label per occasion.
   */
  category?: string;
  style: string;
  tags: string[];
  /** The default colours, named for the preset list. */
  colors: [string, Pal];
  presets: Array<[string, Pal]>;
  fonts: FontPreset;
  look: LookName;
  effect: EffectName;
  intro?: IntroName;
  kit: Kit;
  /**
   * The suite every section below the hero is dressed in (theme.ornament): the one that
   * matches the kit's art (a jharokha and elephants: mandala; a temple: temple; Kerala:
   * kasavu; a nikah: jaali; phulkari: bagh; marigolds: marigold; a church: chapel…).
   */
  suite?: OrnamentNameValue;
  /** Pieces of the suite this theme swaps, so it differs from another theme in the same suite. */
  dress?: ThemeDress;
  layouts: Layout[];
}

const TIER_OF: Record<DrawnKey, Tier> = {
  jharokha: 'SIGNATURE',
  portrait: 'SIGNATURE',
  mandap: 'SIGNATURE',
  temple: 'SIGNATURE',
  night: 'SIGNATURE',
  couple: 'PREMIUM',
  arch: 'PREMIUM',
  floral: 'PREMIUM',
  split: 'PREMIUM',
  home: 'PREMIUM',
  dream: 'PREMIUM',
  minimal: 'FREE',
  photo: 'FREE',
  party: 'FREE',
  // The faith compositions (a nikah's mehrab, the Golden Temple's darbar, a church's lancet window).
  mehrab: 'SIGNATURE',
  darbar: 'SIGNATURE',
  lancet: 'PREMIUM',
};

/** A layout entry: the composition, the second word of the name, changes to the kit, the tier, featured. */
export const L = (layout: CompositionKey, word: string, kit?: Partial<Kit>, tier?: Tier, featured?: boolean): Layout => ({
  layout,
  word,
  ...(kit ? { kit } : {}),
  ...(tier ? { tier } : {}),
  ...(featured ? { featured } : {}),
});

export const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The templates a theme makes. */
export function themeSpecs(theme: Theme): CanvasSpec[] {
  const occ = OCCASIONS[theme.occasion];
  return theme.layouts.map((l, i) => {
    // A composition the theme already used takes its second arrangement.
    const nth = theme.layouts.slice(0, i).filter((x) => x.layout === l.layout).length;
    const kit: Kit = { ...theme.kit, ...l.kit, ...(occ.longTitle ? { titleScale: 0.7 } : {}) };
    const press = isPress(l.layout);
    const built = press ? PRESS_COMPOSITIONS[l.layout as PressKey].build(kit, occ) : COMPOSITIONS[l.layout as DrawnKey].build(kit, occ);
    const name = `${theme.word} ${l.word}`;
    const blurb = press ? PRESS_BLURB[l.layout as PressKey](kit) : COMPOSITION_BLURB[l.layout as DrawnKey](kit);
    // The sections below the hero: the theme's suite, laid out by the composition (arrangements.ts).
    const arrangement = arrangementOf(l.layout, nth);
    const dress = { ...arrangement.dress, ...theme.dress, ...l.dress };
    return {
      key: `${slug(name)}-invite`,
      name,
      description: `${theme.phrase}: ${blurb}.`,
      category: theme.category ?? occ.category,
      style: theme.style,
      tier: l.tier ?? (press ? PRESS_TIER[l.layout as PressKey] : TIER_OF[l.layout as DrawnKey]),
      ...(l.featured ? { featured: true } : {}),
      tags: [...new Set([...theme.tags, 'illustrated', l.layout])],
      eventTypes: theme.eventTypes ?? occ.eventTypes,
      colors: theme.colors[1],
      presets: [theme.colors, ...theme.presets].map(([n, c]) => ({ name: n, colors: c })),
      fonts: theme.fonts,
      look: theme.look,
      effect: theme.effect,
      ...(theme.intro ? { intro: theme.intro } : {}),
      // A paper card prints the family's blessing line when the host writes one.
      slots: press ? [...new Set([...occ.slots, 'blessings' as const])] : occ.slots,
      photoSlots: occ.photoSlots,
      hero: built.hero,
      card: built.card,
      middle: middleFor(l.layout, occ, nth),
      ...(theme.suite ? { ornament: theme.suite } : {}),
      ...(theme.suite && Object.keys(dress).length ? { dress } : {}),
      heroTone: darkHero(l.layout, kit) ? 'dark' : 'light',
      closing: { rsvp: arrangement.rsvp, footer: arrangement.footer },
      ...(built.print ? { cardBoards: { portrait: built.print } } : {}),
    };
  });
}

export { palette };
