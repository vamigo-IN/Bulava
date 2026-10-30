import type { SetContext, StageName, StageSet, StageSetFactory } from '../types';

/**
 * Each set's factory loaded only when a page shows it: a card's stage backdrop and the editors that draw one bundle
 * the one set they need, not all nineteen (the static registry, `sets/index.ts`, is for server pages, films and stills).
 */
export const STAGE_SET_LOADERS: Readonly<Record<StageName, () => Promise<StageSetFactory>>> = {
  sheeshMahal: () => import('./sheesh-mahal').then((m) => m.sheeshMahal),
  chaarBagh: () => import('./chaar-bagh').then((m) => m.chaarBagh),
  causeway: () => import('./causeway').then((m) => m.causeway),
  nave: () => import('./nave').then((m) => m.nave),
  courtyard: () => import('./courtyard').then((m) => m.courtyard),
  rooftop: () => import('./rooftop').then((m) => m.rooftop),
  bigTop: () => import('./big-top').then((m) => m.bigTop),
  ballroom: () => import('./ballroom').then((m) => m.ballroom),
  cloudNine: () => import('./cloud-nine').then((m) => m.cloudNine),
  aangan: () => import('./aangan').then((m) => m.aangan),
  ghat: () => import('./ghat').then((m) => m.ghat),
  mandapam: () => import('./mandapam').then((m) => m.mandapam),
  dwaar: () => import('./dwaar').then((m) => m.dwaar),
  deepstambh: () => import('./deepstambh').then((m) => m.deepstambh),
  bazaar: () => import('./bazaar').then((m) => m.bazaar),
  auditorium: () => import('./auditorium').then((m) => m.auditorium),
  quadrangle: () => import('./quadrangle').then((m) => m.quadrangle),
  mela: () => import('./mela').then((m) => m.mela),
  veranda: () => import('./veranda').then((m) => m.veranda),
};

const factories = new Map<StageName, StageSetFactory>();
const pending = new Map<StageName, Promise<StageSetFactory>>();
const MEMO_MAX = 64;
const memo = new Map<string, StageSet>();

const keyOf = (name: StageName, ctx: SetContext) => {
  const c = ctx.colors;
  return [name, c.primary, c.secondary, c.accent, c.background, c.surface, c.text, c.muted, ctx.monogram, ctx.detail].join('|');
};

function build(name: StageName, factory: StageSetFactory, ctx: SetContext): StageSet {
  const key = keyOf(name, ctx);
  const hit = memo.get(key);
  if (hit) return hit;
  const set = factory(ctx);
  if (memo.size >= MEMO_MAX) memo.clear();
  memo.set(key, set);
  return set;
}

/** A stage's set if its factory has loaded already (memoised as `stageSet` is), else null. */
export function loadedStageSet(name: StageName, ctx: SetContext): StageSet | null {
  const factory = factories.get(name);
  return factory ? build(name, factory, ctx) : null;
}

/** A stage's set, loading its factory first if it has not been. */
export async function loadStageSet(name: StageName, ctx: SetContext): Promise<StageSet> {
  let factory = factories.get(name);
  if (!factory) {
    let load = pending.get(name);
    if (!load) {
      load = STAGE_SET_LOADERS[name]();
      pending.set(name, load);
    }
    try {
      factory = await load;
    } finally {
      pending.delete(name);
    }
    factories.set(name, factory);
  }
  return build(name, factory, ctx);
}
