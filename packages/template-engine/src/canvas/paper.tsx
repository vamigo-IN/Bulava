import type { CSSProperties, ReactNode } from 'react';
import { luminance, type PaperLayer, type RenderContext, type ThemeColors } from '@bulava/template-schema';
import { cuspedHead, hex, metalStops, onCubic, shade, tint, useSafeId, type Pt, type Segment } from '../art/kit';
import { r2, rand } from '../art/motifs';
import { artworkAssetUrl } from '../art/scenes';
import { patternTile } from '../ornaments';
import { resolveColor } from './colors';

/**
 * A sheet of paper (PaperLayerSchema, docs/cards.md): one inline SVG in the layer's own design units (a deckle is
 * never stretched), its outline die-cut and its edge deckled, torn, scalloped or pinked, a window cut through it,
 * laser-cut lace (an SVG mask from one pattern tile, kept clear of a rim), a gilded edge, a blind-embossed border and
 * the fibres of handmade paper; lifted off the board by drop-shadows that follow every hole and deckle, or frosting
 * what is below as vellum. Geometry is arithmetic, square roots and `rand()` (no trigonometry), so the server and the
 * browser draw the same markup.
 */

/** A quarter circle as a cubic Bézier: the control arm's share of the radius. */
const K = 0.5523;
const P = (x: number, y: number) => `${r2(x)} ${r2(y)}`;

/** A stable rand() salt from a layer id. */
function saltOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) % 100003;
}

// ─────────────────────────── Outlines (traced clockwise on screen from the bottom left, inside their box) ───────────────────────────

function rectPath(x: number, y: number, w: number, h: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  if (r === 0) return `M${P(x, y + h)}L${P(x, y)}L${P(x + w, y)}L${P(x + w, y + h)}Z`;
  const k = r * K;
  return (
    `M${P(x, y + h - r)}L${P(x, y + r)}C${P(x, y + r - k)} ${P(x + r - k, y)} ${P(x + r, y)}` +
    `L${P(x + w - r, y)}C${P(x + w - r + k, y)} ${P(x + w, y + r - k)} ${P(x + w, y + r)}` +
    `L${P(x + w, y + h - r)}C${P(x + w, y + h - r + k)} ${P(x + w - r + k, y + h)} ${P(x + w - r, y + h)}` +
    `L${P(x + r, y + h)}C${P(x + r - k, y + h)} ${P(x, y + h - r + k)} ${P(x, y + h - r)}Z`
  );
}

/** A round-topped arch (a half ellipse over the sides when the box is too short for a half circle). */
function archPath(x: number, y: number, w: number, h: number): string {
  const rx = w / 2;
  const ry = Math.min(rx, h);
  const cx = x + rx;
  return `M${P(x, y + h)}L${P(x, y + ry)}C${P(x, y + ry - ry * K)} ${P(cx - rx * K, y)} ${P(cx, y)}C${P(cx + rx * K, y)} ${P(x + w, y + ry - ry * K)} ${P(x + w, y + ry)}L${P(x + w, y + h)}Z`;
}

/** A pointed Mughal arch: shoulders that swell before they meet at the apex. */
function mehrabPath(x: number, y: number, w: number, h: number): string {
  const spring = Math.min(w * 0.62, h * 0.85);
  const q = spring / (w * 0.62);
  const cx = x + w / 2;
  return `M${P(x, y + h)}L${P(x, y + spring)}C${P(x, y + w * 0.25 * q)} ${P(cx - w * 0.12, y + w * 0.1 * q)} ${P(cx, y)}C${P(cx + w * 0.12, y + w * 0.1 * q)} ${P(x + w, y + w * 0.25 * q)} ${P(x + w, y + spring)}L${P(x + w, y + h)}Z`;
}

/** A Gothic lancet: two arcs that meet in a point, tall and narrow. */
function lancetPath(x: number, y: number, w: number, h: number): string {
  const spring = Math.min(w, h * 0.6);
  const cx = x + w / 2;
  return `M${P(x, y + h)}L${P(x, y + spring)}C${P(x, y + spring * 0.42)} ${P(x + w * 0.22, y + spring * 0.06)} ${P(cx, y)}C${P(x + w * 0.78, y + spring * 0.06)} ${P(x + w, y + spring * 0.42)} ${P(x + w, y + spring)}L${P(x + w, y + h)}Z`;
}

/** A Rajput cusped arch (the kit's own head, cuspedHead). */
function cuspedPath(x: number, y: number, w: number, h: number): string {
  const head = Math.min(h * 0.45, w * 0.42);
  return `M${P(x, y + h)}L${P(x, y + head)}${cuspedHead(x, y + head, w, head, false)}L${P(x + w, y + h)}Z`;
}

/** A gopuram: a temple tower stepping in tier by tier to a barrel vault with a kalash finial. */
function gopuramPath(x: number, y: number, w: number, h: number): string {
  const tiers = 5;
  const step = w * 0.075;
  const base = y + h * 0.42;
  const tier = h * 0.06;
  const vault = base - tiers * tier;
  const apex = y + h * 0.05;
  const cx = x + w / 2;
  const fw = w * 0.025;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i < tiers; i++) {
    const inset = (i + 1) * step;
    left.push(`L${P(x + inset, base - i * tier)}L${P(x + inset, base - (i + 1) * tier)}`);
    right.unshift(`L${P(x + w - inset, base - (i + 1) * tier)}L${P(x + w - inset, base - i * tier)}`);
  }
  const xl = x + tiers * step;
  const xr = x + w - tiers * step;
  return (
    `M${P(x, y + h)}L${P(x, base)}${left.join('')}` +
    `C${P(xl, vault - (vault - apex) * K)} ${P(cx - (cx - xl) * K, apex)} ${P(cx - fw, apex)}` +
    `C${P(cx - fw * 1.8, apex - h * 0.012)} ${P(cx - fw * 1.2, y + h * 0.008)} ${P(cx, y)}` +
    `C${P(cx + fw * 1.2, y + h * 0.008)} ${P(cx + fw * 1.8, apex - h * 0.012)} ${P(cx + fw, apex)}` +
    `C${P(cx + (xr - cx) * K, apex)} ${P(xr, vault - (vault - apex) * K)} ${P(xr, vault)}` +
    `${right.join('')}L${P(x + w, base)}L${P(x + w, y + h)}Z`
  );
}

/** An ellipse round (cx, cy), from its left point clockwise. */
function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  return (
    `M${P(cx - rx, cy)}C${P(cx - rx, cy - ry * K)} ${P(cx - rx * K, cy - ry)} ${P(cx, cy - ry)}` +
    `C${P(cx + rx * K, cy - ry)} ${P(cx + rx, cy - ry * K)} ${P(cx + rx, cy)}` +
    `C${P(cx + rx, cy + ry * K)} ${P(cx + rx * K, cy + ry)} ${P(cx, cy + ry)}` +
    `C${P(cx - rx * K, cy + ry)} ${P(cx - rx, cy + ry * K)} ${P(cx - rx, cy)}Z`
  );
}

/** cos and sin of k·20° (k = 0…9), for the scalloped head's nine lobes. */
const COS20 = [1, 0.9397, 0.766, 0.5, 0.1736, -0.1736, -0.5, -0.766, -0.9397, -1];
const SIN20 = [0, 0.342, 0.6428, 0.866, 0.9848, 0.9848, 0.866, 0.6428, 0.342, 0];

/**
 * A round arch whose head is nine lobes (a sweetshop's or a baby card's window). The lobes stand out from the head's
 * circle, so the circle is shrunk to keep them inside the box and the jambs meet the lowest lobes in a cusp.
 */
function scallopArchPath(x: number, y: number, w: number, h: number): string {
  const rho = Math.min(w / 2 / 1.135, h / 1.15);
  const bulge = rho * 0.16;
  const cx = x + w / 2;
  const cy = y + rho * 1.1426;
  const pts = COS20.map((c, i) => [cx - c * rho, cy - SIN20[i]! * rho] as const);
  let d = `M${P(cx - rho, y + h)}L${P(pts[0]![0], pts[0]![1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const na = [(a[0] - cx) / rho, (a[1] - cy) / rho];
    const nb = [(b[0] - cx) / rho, (b[1] - cy) / rho];
    d += `C${P(a[0] + na[0]! * bulge * 1.33, a[1] + na[1]! * bulge * 1.33)} ${P(b[0] + nb[0]! * bulge * 1.33, b[1] + nb[1]! * bulge * 1.33)} ${P(b[0], b[1])}`;
  }
  return `${d}L${P(cx + rho, y + h)}Z`;
}

/** A sheet whose top edge is a paper-cut silhouette: rolling hills, a bank of clouds or waves, seeded by the layer. */
function silhouettePath(kind: 'hills' | 'clouds' | 'waves', x: number, y: number, w: number, h: number, salt: number): string {
  if (kind === 'clouds') {
    // Puffs on a base line, the tallest in the middle; the two ends come down to the flat bottom.
    const n = Math.max(3, Math.round(w / 60));
    const base = y + h * 0.5;
    const weights = Array.from({ length: n }, (_, i) => 0.7 + 0.6 * rand(i, salt));
    const total = weights.reduce((a, b) => a + b, 0);
    let at = x;
    let d = `M${P(x, y + h)}`;
    weights.forEach((weight, i) => {
      const next = i === n - 1 ? x + w : at + (w * weight) / total;
      const bell = 1 - Math.abs((2 * (i + 0.5)) / n - 1);
      // A puff stands no taller than about half its width: a narrow bank stays a cloud, never a flame.
      const lift = Math.min((base - y) * (0.5 + 0.5 * bell) * (0.82 + 0.18 * rand(i + 11, salt)), (next - at) * 0.55) * 1.33;
      const from = i === 0 ? y + h : base;
      const to = i === n - 1 ? y + h : base;
      d += `C${P(at, from - lift - (from - base))} ${P(next, to - lift - (to - base))} ${P(next, to)}`;
      at = next;
    });
    return `${d}Z`;
  }
  if (kind === 'waves') {
    const k = 4 + Math.floor(rand(3, salt) * 3);
    const period = w / k;
    const amp = Math.min(9, h * 0.06) * (0.8 + 0.4 * rand(5, salt));
    const base = y + amp;
    const first = rand(7, salt) < 0.5 ? -1 : 1;
    let top = `L${P(x, base)}`;
    for (let i = 0; i < 2 * k; i++) {
      const x0 = x + (i * period) / 2;
      const lift = (i % 2 ? -first : first) * amp * 1.33;
      top += `C${P(x0 + period / 6, base + lift)} ${P(x0 + period / 3, base + lift)} ${P(x0 + period / 2, base)}`;
    }
    return `M${P(x, y + h)}${top}L${P(x + w, y + h)}Z`;
  }
  // Hills: valleys this far below the box's top, peaks near it; each hill its own width and height, leaning its own way.
  const n = Math.max(2, Math.round(w / 150));
  const amp = Math.min(h * 0.32, 64);
  const widths = Array.from({ length: n }, (_, i) => 0.6 + 0.8 * rand(i + 50, salt));
  const total = widths.reduce((a, b) => a + b, 0);
  let prev = y + amp * (0.45 + 0.4 * rand(0, salt));
  let x0 = x;
  let top = `L${P(x, prev)}`;
  widths.forEach((width, i) => {
    const dx = (w * width) / total;
    const peak = y + 2 + amp * 0.45 * rand(i + 1, salt);
    const end = i === n - 1 ? y + amp * (0.4 + 0.45 * rand(i + 20, salt)) : y + amp * (0.62 + 0.38 * rand(i + 9, salt));
    const lift = (peak - 0.125 * (prev + end)) / 0.75;
    const lean = 0.25 * (rand(i + 30, salt) - 0.5);
    top += `C${P(x0 + dx * (0.22 + lean), lift)} ${P(x0 + dx * (0.66 + lean), lift)} ${P(x0 + dx, end)}`;
    prev = end;
    x0 += dx;
  });
  return `M${P(x, y + h)}${top}L${P(x + w, y + h)}Z`;
}

/** A sheet's or a window's outline in a box. */
export function outlinePath(shape: PaperLayer['outline'], x: number, y: number, w: number, h: number, radius: number, salt: number): string {
  switch (shape) {
    case 'arch':
    case 'door':
      return archPath(x, y, w, h);
    case 'mehrab':
      return mehrabPath(x, y, w, h);
    case 'lancet':
      return lancetPath(x, y, w, h);
    case 'cusped':
      return cuspedPath(x, y, w, h);
    case 'gopuram':
      return gopuramPath(x, y, w, h);
    case 'circle': {
      const r = Math.min(w, h) / 2;
      return ellipsePath(x + w / 2, y + h / 2, r, r);
    }
    case 'oval':
      return ellipsePath(x + w / 2, y + h / 2, w / 2, h / 2);
    case 'scallopArch':
      return scallopArchPath(x, y, w, h);
    case 'hills':
    case 'clouds':
    case 'waves':
      return silhouettePath(shape, x, y, w, h, salt);
    default:
      return rectPath(x, y, w, h, radius);
  }
}

// ─────────────────────────── Edges ───────────────────────────

/** A path's subpaths as cubic segments (absolute M, L, C and Z, as this file and the kit write them). */
export function subpathsOf(d: string): Segment[][] {
  const tokens = d.match(/[MLCZ]|-?\d*\.?\d+/gi) ?? [];
  const paths: Segment[][] = [];
  let segs: Segment[] = [];
  const straight = (a: Pt, b: Pt): Segment => [a, [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3], [a[0] + (2 * (b[0] - a[0])) / 3, a[1] + (2 * (b[1] - a[1])) / 3], b];
  let cur: Pt = [0, 0];
  let start: Pt = [0, 0];
  let cmd = '';
  let i = 0;
  const n = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const t = tokens[i]!;
    if (/^[MLCZ]$/i.test(t)) {
      cmd = t.toUpperCase();
      i++;
      if (cmd === 'Z') {
        if (cur[0] !== start[0] || cur[1] !== start[1]) segs.push(straight(cur, start));
        cur = start;
      }
      continue;
    }
    if (cmd === 'M') {
      if (segs.length) paths.push(segs);
      segs = [];
      cur = [n(), n()];
      start = cur;
      cmd = 'L';
    } else if (cmd === 'L') {
      const p: Pt = [n(), n()];
      if (p[0] !== cur[0] || p[1] !== cur[1]) segs.push(straight(cur, p));
      cur = p;
    } else if (cmd === 'C') {
      const c1: Pt = [n(), n()];
      const c2: Pt = [n(), n()];
      const p: Pt = [n(), n()];
      segs.push([cur, c1, c2, p]);
      cur = p;
    } else i++;
  }
  if (segs.length) paths.push(segs);
  return paths;
}

/** Arc length along a segment (32 chords), for spacing samples evenly. */
function arcTable(seg: Segment): number[] {
  const table = [0];
  let prev = onCubic(seg, 0);
  for (let k = 1; k <= 32; k++) {
    const p = onCubic(seg, k / 32);
    table.push(table[k - 1]! + Math.sqrt((p.x - prev.x) ** 2 + (p.y - prev.y) ** 2));
    prev = p;
  }
  return table;
}

/** The Bézier parameter at a length along the segment. */
function tAt(table: number[], length: number): number {
  let k = 1;
  while (k < 32 && table[k]! < length) k++;
  const a = table[k - 1]!;
  const b = table[k]!;
  return (k - 1 + (b > a ? (length - a) / (b - a) : 0)) / 32;
}

/** Interpolated noise along an edge (knots `every` units apart), 0..1. */
function smooth(s: number, every: number, salt: number): number {
  const k = Math.floor(s / every);
  const f = s / every - k;
  const e = f * f * (3 - 2 * f);
  return rand(k, salt) * (1 - e) + rand(k + 1, salt) * e;
}

/** A scallop's and a pinking tooth's width (design units; a whole number of them fits each side). */
const PERIOD = { scallop: 39, pinked: 10 } as const;

/**
 * The outline with its edge cut, sampled evenly along each side and moved in (never out, so the sheet keeps to its
 * `w` × `h` frame): a deckle frays by up to 1.6 units every 3 with a fibre bite now and then, a torn edge wanders by
 * up to 3.5, a scalloped edge is a row of lobes and a pinked one a row of teeth, a whole number to a side with a lobe
 * or a tooth at every corner.
 */
export function edgedPath(d: string, edge: PaperLayer['edge'], salt: number, w: number, h: number): string {
  if (edge === 'straight') return d;
  const out: string[] = [];
  let index = 0;
  let along = 0;
  for (const segs of subpathsOf(d)) {
    const pts: string[] = [];
    for (const seg of segs) {
      const table = arcTable(seg);
      const len = table[32]!;
      if (len < 0.05) continue;
      const periodic = edge === 'scallop' || edge === 'pinked';
      const count = periodic ? Math.max(1, Math.round(len / PERIOD[edge])) : 0;
      const n = periodic ? count * (edge === 'scallop' ? 12 : 2) : Math.max(1, Math.round(len / 3));
      for (let i = 0; i < n; i++) {
        const at = onCubic(seg, tAt(table, (i / n) * len));
        // How far into one period this sample is: 0 at a lobe's crown or a tooth's tip.
        const u = periodic ? ((i * count) / n) % 1 : 0;
        let inward: number;
        if (edge === 'deckle') {
          inward = Math.abs((rand(index, salt) - 0.5) * 3.2) + (rand(index, salt + 1) < 0.06 ? 2.56 * rand(index, salt + 2) : 0);
        } else if (edge === 'torn') {
          inward = 3.5 * (0.65 * smooth(along + (i / n) * len, 12, salt) + 0.35 * rand(index, salt + 3));
        } else if (edge === 'scallop') {
          const v = (u + 0.5) % 1;
          inward = (len / count) * 0.3 * (1 - Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)));
        } else {
          inward = (len / count) * 0.4 * (1 - Math.abs(2 * u - 1));
        }
        // The outward normal of a path traced clockwise on screen is (ty, -tx); a tooth on a curve's turn stays in the frame.
        const px = Math.min(w, Math.max(0, at.x - at.ty * inward));
        const py = Math.min(h, Math.max(0, at.y + at.tx * inward));
        pts.push(`${Math.round(px * 10) / 10} ${Math.round(py * 10) / 10}`);
        index++;
      }
      along += len;
    }
    if (pts.length) out.push(`M${pts.join('L')}Z`);
  }
  return out.join('');
}

// ─────────────────────────── Lace ───────────────────────────

/** cos and sin of 22.5° without trigonometry. */
const C225 = Math.sqrt(2 + Math.SQRT2) / 2;
const S225 = Math.sqrt(2 - Math.SQRT2) / 2;
const H = Math.SQRT1_2;
/** Unit directions at every 22.5°, for 8- and 16-fold motifs. */
const RAYS16: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [C225, S225],
  [H, H],
  [S225, C225],
  [0, 1],
  [-S225, C225],
  [-H, H],
  [-C225, S225],
  [-1, 0],
  [-C225, -S225],
  [-H, -H],
  [-S225, -C225],
  [0, -1],
  [S225, -C225],
  [H, -H],
  [C225, -S225],
];

/** A star of 8 points (16 vertices, alternately at r and r·inner) round (cx, cy). */
function star8(cx: number, cy: number, r: number, inner: number): string {
  return `M${RAYS16.map(([dx, dy], i) => P(cx + dx * r * (i % 2 ? inner : 1), cy + dy * r * (i % 2 ? inner : 1))).join('L')}Z`;
}

const diamond = (cx: number, cy: number, r: number) => `M${P(cx, cy - r)}L${P(cx + r, cy)}L${P(cx, cy + r)}L${P(cx - r, cy)}Z`;

/** A diamond whose sides are stairs, as a darned phulkari motif's are. */
function steppedDiamond(cx: number, cy: number, r: number, steps: number): string {
  const q = r / steps;
  const pts: string[] = [P(cx, cy - r)];
  for (let i = 1; i <= steps; i++) pts.push(P(cx + i * q, cy - r + (i - 1) * q), P(cx + i * q, cy - r + i * q));
  for (let i = 1; i <= steps; i++) pts.push(P(cx + r - (i - 1) * q, cy + i * q), P(cx + r - i * q, cy + i * q));
  for (let i = 1; i <= steps; i++) pts.push(P(cx - i * q, cy + r - (i - 1) * q), P(cx - i * q, cy + r - i * q));
  for (let i = 1; i < steps; i++) pts.push(P(cx - r + (i - 1) * q, cy - i * q), P(cx - r + i * q, cy - i * q));
  pts.push(P(cx - q, cy - r));
  return `M${pts.join('L')}Z`;
}

/** A pointed petal from `c - u` to `c + u`, `q` wide at its middle. */
function lens(cx: number, cy: number, ux: number, uy: number, q: number): string {
  const vx = (-uy / Math.sqrt(ux * ux + uy * uy)) * (q / 0.75);
  const vy = (ux / Math.sqrt(ux * ux + uy * uy)) * (q / 0.75);
  return `M${P(cx - ux, cy - uy)}C${P(cx - 0.4 * ux + vx, cy - 0.4 * uy + vy)} ${P(cx + 0.4 * ux + vx, cy + 0.4 * uy + vy)} ${P(cx + ux, cy + uy)}C${P(cx + 0.4 * ux - vx, cy + 0.4 * uy - vy)} ${P(cx - 0.4 * ux - vx, cy - 0.4 * uy - vy)} ${P(cx - ux, cy - uy)}Z`;
}

const circle = (cx: number, cy: number, r: number) => ellipsePath(cx, cy, r, r);

/** Holes smaller than this are left uncut. */
const MIN_HOLE = 0.8;

/**
 * One lace tile `s` design units square: the holes the laser cuts, as separate shapes (no paper island ever falls
 * out). Holes keep `m` off the tile's sides, or are shared with the next tile whole (at its corners and sides), and
 * every bar of paper between two holes is at least 2.6 units wide however small the lace, so a laser could cut it.
 */
export function laceTile(pattern: NonNullable<PaperLayer['lace']>['pattern'], s: number): string {
  const c = s / 2;
  const m = Math.max(0.12 * s, 1.3);
  const g = Math.max(0.12 * s, 2.6);
  const R = c - m;
  const corners = (draw: (x: number, y: number) => string) => [0, s].flatMap((x) => [0, s].map((y) => draw(x, y))).join('');
  switch (pattern) {
    case 'girih': {
      // A khatam star with roundels between.
      const rc = Math.min(0.22 * R, (Math.SQRT2 - 1) * c + m - g);
      return star8(c, c, R, 0.72) + (rc >= MIN_HOLE ? corners((x, y) => circle(x, y, rc)) : '');
    }
    case 'jaali': {
      // A trellis: diamonds edge to edge, the bars between them all one width.
      const bar = Math.max(0.16 * s, 2.6);
      const r = c - bar / Math.SQRT2;
      return diamond(c, c, r) + corners((x, y) => diamond(x, y, r));
    }
    case 'lace': {
      // An eyelet: a round heart, four petals, roundels at the corners.
      const avail = R - g;
      if (avail < 2.2) return circle(c, c, R * 0.62);
      const a = 0.375 * avail;
      const p = 0.3125 * avail;
      const d = R - p;
      const rc = Math.min(0.35 * avail, Math.sqrt((c - d) ** 2 + c * c) - p - g);
      const petals = ellipsePath(c + d, c, p, p * 0.7) + ellipsePath(c - d, c, p, p * 0.7) + ellipsePath(c, c + d, p * 0.7, p) + ellipsePath(c, c - d, p * 0.7, p);
      return circle(c, c, a) + petals + (rc >= MIN_HOLE ? corners((x, y) => circle(x, y, rc)) : '');
    }
    case 'mandala': {
      // Eight pointed petals round a hub.
      const p = 0.2 * R;
      const rho = R - p;
      // Neighbours sit 2·sin 22.5°·rho apart; pointed petals come a little closer than their middles do.
      const q = Math.min(0.75 * p, (2 * S225 * rho - g * 1.1) / 2);
      if (q < 0.4) return star8(c, c, R, 0.62);
      const hub = Math.min(0.22 * R, rho - p - g);
      const petals = [0, 2, 4, 6, 8, 10, 12, 14].map((k) => {
        const [dx, dy] = RAYS16[k]!;
        return lens(c + dx * rho, c + dy * rho, dx * p, dy * p, q);
      });
      return petals.join('') + (hub >= MIN_HOLE ? circle(c, c, hub) : '');
    }
    case 'phulkari': {
      // Punjab's bagh in cut paper: a stepped diamond, lozenges between.
      const steps = R >= 12 ? 4 : 3;
      const r2 = Math.min(0.36 * R, c + m - R / steps - Math.SQRT2 * g);
      return steppedDiamond(c, c, R, steps) + (r2 >= MIN_HOLE ? corners((x, y) => diamond(x, y, r2)) : '');
    }
    case 'kolam': {
      // A pulli kolam's dots: the heart's and the corners', the sides' smaller.
      const a = Math.min(0.3 * c, (Math.SQRT2 * c - g) / 2);
      const re = Math.min(0.16 * c, c - g - a);
      const sides = re >= MIN_HOLE / 2 ? circle(c, 0, re) + circle(c, s, re) + circle(0, c, re) + circle(s, c, re) : '';
      return circle(c, c, a) + corners((x, y) => circle(x, y, a)) + sides;
    }
    case 'paisley': {
      const x = (v: number) => m + v * (s - 2 * m);
      const y = (v: number) => m + v * (s - 2 * m);
      return `M${P(x(0.45), y(1))}C${P(x(0.1), y(1))} ${P(x(0.02), y(0.56))} ${P(x(0.3), y(0.36))}C${P(x(0.48), y(0.22))} ${P(x(0.66), y(0.16))} ${P(x(0.6), y(0))}C${P(x(0.86), y(0.12))} ${P(x(1), y(0.4))} ${P(x(0.92), y(0.64))}C${P(x(0.84), y(0.86))} ${P(x(0.7), y(1))} ${P(x(0.45), y(1))}Z`;
    }
    default:
      return star8(c, c, R, 0.45);
  }
}

// ─────────────────────────── The sheet ───────────────────────────

/** The elevation's shadows, in design units: [y offset, blur, alpha]. They follow every hole, deckle and lobe. */
const ELEVATION: Record<number, ReadonlyArray<readonly [number, number, number]>> = {
  1: [
    [0.5, 0.6, 0.27],
    [3, 6, 0.13],
  ],
  2: [
    [1, 1, 0.33],
    [8, 16, 0.2],
  ],
  3: [
    [2, 2, 0.33],
    [14, 26, 0.27],
  ],
};

const SILHOUETTES = new Set<PaperLayer['outline']>(['hills', 'clouds', 'waves']);

export function PaperView({ layer, colors, ctx, u }: { layer: PaperLayer; colors: ThemeColors; ctx: RenderContext; u: (n: number) => string }) {
  const uid = useSafeId();
  const w = r2(layer.frame.w);
  const h = r2(layer.frame.h);
  const salt = saltOf(layer.id);
  const outline = outlinePath(layer.outline, 0, 0, w, h, layer.radius, salt);
  const edge = edgedPath(outline, layer.edge, salt, w, h);
  const win = layer.window ? outlinePath(layer.window.shape, (w * layer.window.x) / 100, (h * layer.window.y) / 100, (w * layer.window.w) / 100, (h * layer.window.h) / 100, Math.min(w, h) * 0.04, salt + 7) : null;
  const sheet = win ? `${edge}${win}` : edge;
  const fill = layer.fill;
  const defs: ReactNode[] = [];
  // The stock's paint, and its own colour (a blind emboss, the door's seam, a torn edge's fibres).
  let paint = 'none';
  let stock = colors.surface;
  if (fill.type === 'color') {
    paint = resolveColor(fill.color, colors, colors.surface);
    stock = paint;
  } else if (fill.type === 'gradient') {
    const g = fill.gradient;
    const stops = [g.from, ...(g.via ? [g.via] : []), g.to].map((ref, i, all) => <stop key={i} offset={i / (all.length - 1)} stopColor={resolveColor(ref, colors)} />);
    defs.push(
      g.kind === 'radial' ? (
        <radialGradient key="g" id={`${uid}g`} cx="0.5" cy="0.5" r="0.6">
          {stops}
        </radialGradient>
      ) : (
        <linearGradient key="g" id={`${uid}g`} gradientTransform={`rotate(${g.angle - 90} 0.5 0.5)`}>
          {stops}
        </linearGradient>
      ),
    );
    paint = `url(#${uid}g)`;
    stock = resolveColor(g.from, colors, colors.surface);
  } else if (fill.type === 'pattern') {
    const base = resolveColor(fill.base, colors, colors.surface);
    const tile = patternTile(fill.pattern, resolveColor(fill.color, colors, colors.primary), fill.strength);
    const tw = tile?.width ?? 24;
    const th = tile?.height ?? 24;
    defs.push(
      <pattern key="p" id={`${uid}p`} patternUnits="userSpaceOnUse" width={tw} height={th}>
        <rect width={tw} height={th} fill={base} />
        {tile ? <image href={tile.href} width={tw} height={th} /> : null}
      </pattern>,
    );
    paint = `url(#${uid}p)`;
    stock = base;
  } else if (fill.type === 'image') {
    defs.push(
      <pattern key="i" id={`${uid}i`} patternUnits="userSpaceOnUse" width={w} height={h}>
        <image href={artworkAssetUrl(fill.assetId, w > 700 ? 2400 : 1200, ctx)} width={w} height={h} preserveAspectRatio={fill.fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'} />
        {fill.overlay ? <rect width={w} height={h} fill={resolveColor(fill.overlay, colors)} /> : null}
      </pattern>,
    );
    paint = `url(#${uid}i)`;
  }
  const dark = luminance(hex(stock)) < 0.18;
  // Laser-cut lace: a white sheet, black holes from one tile centred on the sheet, white rims along the outline and the window.
  const lace = layer.lace;
  if (lace) {
    defs.push(
      <pattern key="l" id={`${uid}l`} patternUnits="userSpaceOnUse" x={r2(w / 2 - lace.size / 2)} y={r2(h / 2 - lace.size / 2)} width={lace.size} height={lace.size}>
        <path d={laceTile(lace.pattern, lace.size)} fill="#000" />
      </pattern>,
      <mask key="m" id={`${uid}m`} maskUnits="userSpaceOnUse" x={-4} y={-4} width={w + 8} height={h + 8}>
        <rect x={-4} y={-4} width={w + 8} height={h + 8} fill="#fff" />
        <rect width={w} height={h} fill={`url(#${uid}l)`} />
        {lace.rim > 0 ? <path d={outline} fill="none" stroke="#fff" strokeWidth={lace.rim * 2} strokeLinejoin="round" /> : null}
        {win && lace.rim > 0 ? <path d={win} fill="none" stroke="#fff" strokeWidth={lace.rim * 2} strokeLinejoin="round" /> : null}
      </mask>,
    );
  }
  if (layer.gild) {
    defs.push(
      <linearGradient key="d" id={`${uid}d`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
        {metalStops(hex(resolveColor(layer.gild, colors, colors.secondary))).map(([offset, stop], i) => (
          <stop key={i} offset={offset} stopColor={stop} />
        ))}
      </linearGradient>,
    );
  }
  const inset = layer.emboss;
  const embossed = inset > 0 && inset * 2 < Math.min(w, h) && !SILHOUETTES.has(layer.outline);
  if (embossed) {
    // A blind emboss: the stock itself, lit from the top left.
    defs.push(
      <filter key="e" id={`${uid}e`} x="-5%" y="-5%" width="110%" height="110%">
        <feDropShadow dx={-0.7} dy={-0.7} stdDeviation={0} floodColor="#ffffff" floodOpacity={dark ? 0.35 : 1} />
        <feDropShadow dx={0.9} dy={0.9} stdDeviation={0.35} floodColor="#3c321e" floodOpacity={dark ? 0.5 : 0.28} />
      </filter>,
    );
  }
  if (layer.grain > 0) {
    // Handmade paper's fibres: one turbulence for the sheet, a warm grey multiplied into the stock.
    const k = r2(layer.grain * 0.15);
    defs.push(
      <filter key="f" id={`${uid}f`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={salt % 97} />
        <feColorMatrix values={`0 0 0 0 0.5 0 0 0 0 0.48 0 0 0 0 0.44 0 0 0 ${k} 0`} />
        <feComposite in2="SourceGraphic" operator="in" />
        <feBlend in2="SourceGraphic" mode="multiply" />
      </filter>,
    );
  }
  const vellum = layer.translucency > 0 && layer.outline === 'rect' && (layer.edge === 'straight' || layer.edge === 'deckle');
  const shadows = ELEVATION[layer.elevation];
  // Vellum lifts by a box shadow on its frosting: a box shadow stays outside the sheet, where a drop-shadow would show through it.
  const style: CSSProperties = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    overflow: 'visible',
    filter: shadows && !vellum ? shadows.map(([dy, blur, alpha]) => `drop-shadow(0 ${u(dy)} ${u(blur)} rgba(0, 0, 0, ${alpha}))`).join(' ') : undefined,
  };
  const masked = lace ? `url(#${uid}m)` : undefined;
  const crease = dark ? tint(stock, 0.3) : shade(stock, 0.25);
  return (
    <div aria-hidden="true" style={{ position: 'relative', width: '100%', height: '100%' }}>
      {vellum ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: u(layer.radius),
            backdropFilter: `blur(${u(3.5)}) saturate(0.92)`,
            WebkitBackdropFilter: `blur(${u(3.5)}) saturate(0.92)`,
            boxShadow: shadows ? shadows.map(([dy, blur, alpha]) => `0 ${u(dy)} ${u(blur)} rgba(0, 0, 0, ${alpha})`).join(', ') : undefined,
          }}
        />
      ) : null}
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={style}>
        {defs.length ? <defs>{defs}</defs> : null}
        <path d={sheet} fill={paint} fillRule="evenodd" fillOpacity={layer.translucency ? r2(1 - layer.translucency) : undefined} mask={masked} filter={layer.grain > 0 ? `url(#${uid}f)` : undefined} />
        {embossed ? (
          <path
            d={outlinePath(layer.outline, inset, inset, w - inset * 2, h - inset * 2, layer.outline === 'rect' ? Math.max(3, layer.radius - inset) : 0, salt)}
            fill="none"
            stroke={paint === 'none' ? stock : paint}
            strokeWidth={3}
            filter={`url(#${uid}e)`}
            mask={masked}
          />
        ) : null}
        {layer.edge === 'torn' ? <path d={edge} fill="none" stroke={tint(stock, 0.55)} strokeOpacity={0.55} strokeWidth={1.4} strokeLinejoin="round" mask={masked} /> : null}
        {layer.outline === 'door' ? (
          <g>
            {/* The seam between the leaves above and below the middle panel (where a card's words go), the handles under it. */}
            <path d={`M${P(w / 2, 0)}L${P(w / 2, h * 0.24)}M${P(w / 2, h * 0.79)}L${P(w / 2, h)}`} stroke={crease} strokeWidth={1} />
            <path d={`M${P(w / 2 + 0.9, 0)}L${P(w / 2 + 0.9, h * 0.24)}M${P(w / 2 + 0.9, h * 0.79)}L${P(w / 2 + 0.9, h)}`} stroke={dark ? shade(stock, 0.3) : tint(stock, 0.5)} strokeOpacity={0.6} strokeWidth={0.7} />
            {[-1, 1].map((side) => (
              <circle key={side} cx={r2(w / 2 + side * w * 0.05)} cy={r2(h * 0.84)} r={r2(Math.max(1.6, w * 0.012))} fill={layer.gild ? `url(#${uid}d)` : crease} />
            ))}
          </g>
        ) : null}
        {layer.gild ? (
          <>
            <path d={edge} fill="none" stroke={`url(#${uid}d)`} strokeWidth={1.2} strokeLinejoin="round" />
            {win ? <path d={win} fill="none" stroke={`url(#${uid}d)`} strokeWidth={1.4} strokeLinejoin="round" /> : null}
          </>
        ) : null}
        {vellum ? (
          <>
            <path d={edge} fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={1} />
            <path d={`M${P(Math.min(layer.radius, w / 2) + 1, 1)}L${P(w - Math.min(layer.radius, w / 2) - 1, 1)}`} stroke="#ffffff" strokeOpacity={0.85} strokeWidth={1} />
          </>
        ) : null}
      </svg>
    </div>
  );
}
