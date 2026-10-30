import { cubicBezier } from './camera';
import type { BuildIn, Motion, MotionKind } from './types';
import { clamp, num } from './units';

/**
 * Motion as data (final.md §3.9): one definition, two renderers. The web writes
 * each motion out as its own keyframes (`motionKeyframes`, every value literal,
 * lengths as percentages of the moving box), which StageView puts in the
 * stage's stylesheet; films evaluate `motionAt` from the same stops, frame by
 * frame, with the same easing per segment and the same transform-function
 * order. Only transform and opacity move.
 *
 * Build-in (§3.1.5) is the same idea for the set assembling after a stage
 * opening: on the web `.bulava-unbuilt` holds each building piece's from-state
 * and `.bulava-build` plays its `buildKeyframes` with a delay by depth; films
 * call `buildAt`.
 *
 * Why literal (ADR-082): Chrome runs an animation whose keyframes read custom
 * properties on the main thread, restyling the whole page every frame, and
 * re-rasters its layer as the camera moves. Written out, every motion and
 * build-in runs on the compositor.
 */

export type MotionChannel = 'x' | 'y' | 'rotate' | 'rotateY' | 'skewY' | 'scaleX' | 'scaleY' | 'opacity';
/** A channel's value at a stop: base + perAmp × amp (x and y in units, angles in degrees). */
export type MotionValue = readonly [base: number, perAmp: number];
export interface MotionStop {
  at: number;
  values: Readonly<Partial<Record<MotionChannel, MotionValue>>>;
}
export interface MotionDef {
  stops: readonly MotionStop[];
  /** Per segment, as CSS animation-timing-function. */
  timing: 'ease-in-out' | 'linear';
  /** The motion wrapper's transform-origin. */
  origin: string;
}

const s = (at: number, values: MotionStop['values']): MotionStop => ({ at, values });
const A = (perAmp: number, base = 0): MotionValue => [base, perAmp];
const C = (base: number): MotionValue => [base, 0];

/** The stops of every motion kind (the table in final.md §3.9). */
export const MOTION_TABLE: Readonly<Record<MotionKind, MotionDef>> = {
  sway: { timing: 'ease-in-out', origin: '50% 0', stops: [s(0, { rotate: A(-1) }), s(0.5, { rotate: A(1) }), s(1, { rotate: A(-1) })] },
  bob: { timing: 'ease-in-out', origin: '50% 50%', stops: [s(0, { y: C(0) }), s(0.5, { y: A(-1) }), s(1, { y: C(0) })] },
  flicker: {
    timing: 'ease-in-out',
    origin: '50% 100%',
    stops: [
      s(0, { scaleX: C(1), scaleY: C(1), opacity: C(1) }),
      s(0.25, { scaleX: A(-0.06, 1), scaleY: A(0.06, 1), opacity: A(-0.1, 1) }),
      s(0.5, { scaleX: A(0.04, 1), scaleY: A(-0.04, 1), opacity: C(1) }),
      s(0.75, { scaleX: A(-0.03, 1), scaleY: A(0.03, 1), opacity: A(-0.08, 1) }),
      s(1, { scaleX: C(1), scaleY: C(1), opacity: C(1) }),
    ],
  },
  drift: { timing: 'ease-in-out', origin: '50% 50%', stops: [s(0, { x: A(-1) }), s(0.5, { x: A(1) }), s(1, { x: A(-1) })] },
  // amp carries only the direction: the CSS gets its sign (motionAmp).
  spin: { timing: 'linear', origin: '50% 50%', stops: [s(0, { rotate: C(0) }), s(1, { rotate: A(360) })] },
  coin: { timing: 'linear', origin: '50% 50%', stops: [s(0, { rotateY: C(0) }), s(1, { rotateY: C(360) })] },
  shimmer: { timing: 'ease-in-out', origin: '50% 50%', stops: [s(0, { x: C(0), opacity: C(1) }), s(0.5, { x: A(4), opacity: A(-1, 1) }), s(1, { x: C(0), opacity: C(1) })] },
  twinkle: { timing: 'ease-in-out', origin: '50% 50%', stops: [s(0, { opacity: C(1) }), s(0.5, { opacity: A(-1, 1) }), s(1, { opacity: C(1) })] },
  flutter: { timing: 'ease-in-out', origin: '50% 50%', stops: [s(0, { skewY: C(0) }), s(0.25, { skewY: A(1) }), s(0.75, { skewY: A(-1) }), s(1, { skewY: C(0) })] },
  pulse: {
    timing: 'ease-in-out',
    origin: '50% 50%',
    stops: [s(0, { scaleX: C(1), scaleY: C(1), opacity: C(1) }), s(0.5, { scaleX: A(0.05, 1), scaleY: A(0.05, 1), opacity: A(-0.15, 1) }), s(1, { scaleX: C(1), scaleY: C(1), opacity: C(1) })],
  },
  fall: { timing: 'linear', origin: '50% 50%', stops: [s(0, { y: A(-1), opacity: C(0) }), s(0.1, { y: A(-0.8), opacity: C(1) }), s(0.9, { y: A(0.8), opacity: C(1) }), s(1, { y: A(1), opacity: C(0) })] },
  rise: { timing: 'linear', origin: '50% 50%', stops: [s(0, { y: A(1), opacity: C(0) }), s(0.1, { y: A(0.8), opacity: C(1) }), s(0.9, { y: A(-0.8), opacity: C(1) }), s(1, { y: A(-1), opacity: C(0) })] },
};

/** The kinds in a stable order (keyframes, tests). */
export const MOTION_KINDS = Object.keys(MOTION_TABLE) as MotionKind[];

/** The amplitude a kind runs with: spin keeps only its direction. */
export const motionAmp = (m: Pick<Motion, 'kind' | 'amp'>): number => (m.kind === 'spin' ? (m.amp < 0 ? -1 : 1) : m.amp);

/** The transform channels a kind moves, in the one order both renderers use. */
function channelsOf(def: MotionDef): { translate: boolean; rotate: boolean; rotateY: boolean; skewY: boolean; scale: boolean; opacity: boolean } {
  const has = (c: MotionChannel) => def.stops.some((st) => st.values[c] !== undefined);
  return { translate: has('x') || has('y'), rotate: has('rotate'), rotateY: has('rotateY'), skewY: has('skewY'), scale: has('scaleX') || has('scaleY'), opacity: has('opacity') };
}

// ─────────────────────────── CSS (the web) ───────────────────────────

/**
 * A short name for a piece of CSS: two 32-bit FNV-1a style hashes of it (about 64 bits, so keyframes with different
 * content never share a name), the same on the server and in the browser.
 */
export function cssKey(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x1b873593;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** A share as a CSS percentage, three decimals, no "-0". */
function percent(share: number): string {
  const r = Math.round(share * 100000) / 1000;
  return r === 0 ? '0' : `${r}%`;
}

/** Keyframes as the web runs them: their name (from their content), the rule, and the `animation` shorthand. */
export interface WebKeyframes {
  name: string;
  css: string;
}

/**
 * A motion as the web runs it (ADR-082): its own keyframes, every value written out, with lengths as percentages of
 * the moving box (`box`, units: the element the animation runs on), so the server writes the same string for every
 * screen. Pieces that move alike share keyframes by name. Returns the keyframes, the element's `animation` and its
 * transform-origin.
 */
export function motionKeyframes(m: Motion, box: { w: number; h: number }): WebKeyframes & { animation: string; origin: string } {
  const def = MOTION_TABLE[m.kind];
  const ch = channelsOf(def);
  const amp = motionAmp(m);
  const at = (st: MotionStop, c: MotionChannel, fallback: number) => {
    const v = st.values[c] ?? C(fallback);
    return v[0] + v[1] * amp;
  };
  const stops = def.stops
    .map((st) => {
      const parts: string[] = [];
      if (ch.translate) parts.push(`translate(${percent(at(st, 'x', 0) / Math.max(1, box.w))}, ${percent(at(st, 'y', 0) / Math.max(1, box.h))})`);
      if (ch.rotate) parts.push(`rotate(${num(at(st, 'rotate', 0))}deg)`);
      if (ch.rotateY) parts.push(`rotateY(${num(at(st, 'rotateY', 0))}deg)`);
      if (ch.skewY) parts.push(`skewY(${num(at(st, 'skewY', 0))}deg)`);
      if (ch.scale) parts.push(`scale(${num(at(st, 'scaleX', 1))}, ${num(at(st, 'scaleY', 1))})`);
      const decl = parts.length ? [`transform: ${parts.join(' ')}`] : [];
      if (ch.opacity) decl.push(`opacity: ${num(clamp(at(st, 'opacity', 1)))}`);
      return `${num(st.at * 100)}% { ${decl.join('; ')}; }`;
    })
    .join(' ');
  const name = `bulava-mk-${cssKey(stops)}`;
  const period = Math.max(0.1, m.period);
  const delay = -((((m.phase ?? 0) % 1) + 1) % 1) * period;
  return { name, css: `@keyframes ${name} { ${stops} }`, animation: `${name} ${num(period)}s ${def.timing} ${num(delay)}s infinite`, origin: def.origin };
}

// ─────────────────────────── Frames (films) ───────────────────────────

const easeInOut = cubicBezier(0.42, 0, 0.58, 1);
const easeOut = cubicBezier(0, 0, 0.58, 1);

/** A length in units as CSS (films set --u in px, so their strings match the web's). */
const unitLength = (n: number): string => (Math.round(n * 100) === 0 ? '0' : `calc(${num(n)} * var(--u))`);

/** Where a motion is at t seconds: the wrapper's transform and opacity, exactly as the CSS animation would draw them. */
export function motionAt(m: Motion, t: number): { transform: string; opacity: number; origin: string } {
  const def = MOTION_TABLE[m.kind];
  const period = Math.max(0.1, m.period);
  const phase = (((t / period + (m.phase ?? 0)) % 1) + 1) % 1;
  const stops = def.stops;
  let i = 0;
  while (i < stops.length - 2 && phase >= stops[i + 1]!.at) i++;
  const a = stops[i]!;
  const b = stops[i + 1]!;
  const span = b.at - a.at;
  const local = span > 0 ? clamp((phase - a.at) / span) : 1;
  const k = def.timing === 'linear' ? local : easeInOut(local);
  const amp = motionAmp(m);
  const at = (c: MotionChannel, fallback: number) => {
    const va = a.values[c] ?? C(fallback);
    const vb = b.values[c] ?? C(fallback);
    const x = va[0] + va[1] * amp;
    const y = vb[0] + vb[1] * amp;
    return x + (y - x) * k;
  };
  const ch = channelsOf(def);
  const parts: string[] = [];
  if (ch.translate) parts.push(`translate(${unitLength(at('x', 0))}, ${unitLength(at('y', 0))})`);
  if (ch.rotate) parts.push(`rotate(${num(at('rotate', 0))}deg)`);
  if (ch.rotateY) parts.push(`rotateY(${num(at('rotateY', 0))}deg)`);
  if (ch.skewY) parts.push(`skewY(${num(at('skewY', 0))}deg)`);
  if (ch.scale) parts.push(`scale(${num(at('scaleX', 1))}, ${num(at('scaleY', 1))})`);
  return { transform: parts.length ? parts.join(' ') : 'none', opacity: ch.opacity ? clamp(Math.round(at('opacity', 1) * 1000) / 1000) : 1, origin: def.origin };
}

// ─────────────────────────── Build-in ───────────────────────────

/** Each build-in's from-state (to: none, opacity 1). y is a fraction of the piece's height. */
export const BUILD_TABLE: Readonly<Record<BuildIn, { y?: number; scale?: number; opacity: number }>> = {
  rise: { y: 0.4, opacity: 0 },
  drop: { y: -0.6, opacity: 0 },
  light: { opacity: 0.15 },
  bloom: { scale: 0.6, opacity: 0 },
  fade: { opacity: 0 },
};
export const BUILD_KINDS = Object.keys(BUILD_TABLE) as BuildIn[];
/** Seconds each piece takes to build in (ease-out). */
export const BUILD_DURATION = 0.7;
/** The first piece's delay and the stagger across the set's depth (seconds). */
export const BUILD_START = 0.15;
export const BUILD_SPREAD = 1.2;

/** A piece's build-in delay: front to back over the set's build-in pieces (dMin..dMax). */
export function buildDelay(d: number, dMin: number, dMax: number): number {
  const t = dMax > dMin ? clamp((d - dMin) / (dMax - dMin)) : 0;
  return Math.round((BUILD_START + BUILD_SPREAD * t) * 100) / 100;
}

/** The build wrapper at progress q (0 = the from-state, 1 = built), eased as the CSS (ease-out). */
export function buildAt(kind: BuildIn, q: number): { transform: string; opacity: number } {
  const from = BUILD_TABLE[kind];
  const k = easeOut(clamp(q));
  const parts: string[] = [];
  if (from.y !== undefined) {
    const y = from.y * (1 - k) * 100;
    if (Math.abs(y) >= 0.005) parts.push(`translateY(${num(y)}%)`);
  }
  if (from.scale !== undefined) {
    const sc = from.scale + (1 - from.scale) * k;
    if (sc !== 1) parts.push(`scale(${num(sc)})`);
  }
  return { transform: parts.length ? parts.join(' ') : 'none', opacity: Math.round((from.opacity + (1 - from.opacity) * k) * 1000) / 1000 };
}

/**
 * A build-in as the web runs it (ADR-082), on the piece's own element, so no layer is made or dropped for it: the
 * `translate` and `scale` properties, which act in the world's space after the placement transform and leave it alone
 * (the element sits at the world's origin with transform-origin 0 0), and opacity, every value written out.
 *  - rise and drop move the piece by BUILD_TABLE's share of its drawn height (`height`, units); percentages are of the
 *    element's box (`box`, units), which a raster cap may have made smaller than the drawing;
 *  - bloom grows it from `origin` (world units: its foot for a standing prop, its centre otherwise), a scale about the
 *    world's origin with the shift that holds `origin` still (exact for an upright piece, as every building piece is);
 *  - light starts dim, fade from nothing. `opacity` is the piece's own (a sheer prop): every build ends on it.
 * Returns the keyframes and their from-state (`.bulava-unbuilt` holds the keyframes paused at it until
 * `.bulava-build` plays them).
 */
export function buildKeyframes(
  kind: BuildIn,
  o: { box: { w: number; h: number }; height: number; origin: { x: number; y: number }; opacity?: number },
): WebKeyframes & { from: { translate: string; scale: string; opacity: string } } {
  const spec = BUILD_TABLE[kind];
  const leaf = o.opacity ?? 1;
  const s = spec.scale ?? 1;
  const tx = s !== 1 ? ((1 - s) * o.origin.x) / Math.max(1, o.box.w) : 0;
  const ty = (s !== 1 ? ((1 - s) * o.origin.y) / Math.max(1, o.box.h) : 0) + (spec.y !== undefined ? (spec.y * o.height) / Math.max(1, o.box.h) : 0);
  const from = { translate: tx || ty ? `${percent(tx)} ${percent(ty)}` : 'none', scale: s !== 1 ? num(s) : 'none', opacity: num(spec.opacity * leaf) };
  const fromDecl = [from.translate !== 'none' ? `translate: ${from.translate}` : '', from.scale !== 'none' ? `scale: ${from.scale}` : '', `opacity: ${from.opacity}`].filter(Boolean).join('; ');
  const toDecl = [from.translate !== 'none' ? 'translate: 0 0' : '', from.scale !== 'none' ? 'scale: 1' : '', `opacity: ${num(leaf)}`].filter(Boolean).join('; ');
  const body = `from { ${fromDecl}; } to { ${toDecl}; }`;
  const name = `bulava-pb-${cssKey(body)}`;
  return { name, css: `@keyframes ${name} { ${body} }`, from };
}
