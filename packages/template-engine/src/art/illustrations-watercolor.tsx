import type { ReactNode } from 'react';
import { blend, blobPath, hex, lensPath, NATURE, onCubic, RAYS16, shade, taper, tint, useSafeId, WetEdges, type IllustrationProps, type Segment } from './kit';
import { r2, rand } from './motifs';

/**
 * Watercolour art for paper stationery (the Kaagaz collection, docs/cards.md): sprays painted in translucent washes
 * with the pigment pooling darker at their edges and one wet-edge filter per piece. Leaves take the tint; real flowers
 * keep their own colours (NATURE). Arithmetic, `rand()` and SVG rotations only, like every illustration.
 */

const f = r2;

/** A wash of paint: the fill at `alpha`, the same hue pooled darker along its edge. */
function paint(key: string, d: string, color: string, alpha: number, extra: Record<string, string | number> = {}): ReactNode {
  return <path key={key} d={d} fill={color} fillOpacity={f(alpha)} stroke={shade(color, 0.3)} strokeOpacity={0.25} strokeWidth={1.2} strokeLinejoin="round" {...extra} />;
}

/** A leaf along a stem: a lens turned to the stem's side, with its midrib. */
function leafAt(key: string, x: number, y: number, deg: number, length: number, half: number, color: string, alpha: number): ReactNode {
  return (
    <g key={key} transform={`translate(${f(x)} ${f(y)}) rotate(${f(deg)})`}>
      {paint('l', lensPath(length, half), color, alpha)}
      <path d={`M0 ${f(-length * 0.08)}C${f(half * 0.12)} ${f(-length * 0.4)} ${f(half * 0.08)} ${f(-length * 0.7)} 0 ${f(-length * 0.92)}`} fill="none" stroke={shade(color, 0.32)} strokeOpacity={0.35} strokeWidth={0.9} />
    </g>
  );
}

/** Two arching stems of silver-dollar eucalyptus (260 × 300): round leaves in opposite pairs, smaller toward the tips. */
export function WcEucalyptus({ color, className, style }: IllustrationProps) {
  const id = useSafeId();
  const sage = hex(color);
  const stemInk = shade(sage, 0.38);
  const stems: Segment[] = [
    [
      [92, 296],
      [70, 210],
      [150, 128],
      [222, 40],
    ],
    [
      [104, 298],
      [128, 226],
      [36, 176],
      [40, 86],
    ],
    [
      [112, 298],
      [140, 250],
      [200, 236],
      [238, 196],
    ],
  ];
  const discs: ReactNode[] = [];
  stems.forEach((seg, s) => {
    const nodes = s === 2 ? 4 : 7;
    for (let i = 0; i < nodes; i++) {
      const t = 0.16 + (i / (nodes - 1)) * 0.8;
      const at = onCubic(seg, t);
      const nx = -at.ty;
      const ny = at.tx;
      const pair = i === nodes - 1 ? [1] : [1, -1];
      pair.forEach((side, j) => {
        const k = s * 40 + i * 2 + j;
        const r = (11 + 8 * rand(k, 7)) * (1 - 0.42 * t);
        const cx = at.x + nx * side * r * 1.02;
        const cy = at.y + ny * side * r * 1.02 - r * 0.12;
        const shadeOf = rand(k, 9);
        const fill = shadeOf < 0.33 ? tint(sage, 0.18) : shadeOf < 0.66 ? sage : shade(sage, 0.12);
        discs.push(
          <g key={`d${k}`}>
            <path d={`M${f(at.x)} ${f(at.y)}L${f(cx)} ${f(cy)}`} stroke={stemInk} strokeOpacity={0.55} strokeWidth={0.9} />
            {paint('p', blobPath(cx, cy, r, r * 0.9, 0.05, k + 3), fill, 0.55 + 0.25 * rand(k, 11))}
            <ellipse cx={f(cx - r * 0.22)} cy={f(cy - r * 0.26)} rx={f(r * 0.46)} ry={f(r * 0.34)} fill={tint(sage, 0.45)} fillOpacity={0.3} />
          </g>,
        );
      });
    }
  });
  return (
    <svg viewBox="0 0 260 300" className={className} style={style} aria-hidden="true">
      <defs>
        <WetEdges id={`${id}w`} seed={4} />
      </defs>
      <g filter={`url(#${id}w)`}>
        {stems.map((seg, i) => (
          <path key={i} d={taper([seg], [2.6, 0.9])} fill={stemInk} fillOpacity={0.8} />
        ))}
        {discs}
      </g>
    </svg>
  );
}

/** One Madonna lily seen nearly face on (six tepals round a green throat, six stamens), painted. */
function lily(key: string, transform: string, petal: string): ReactNode {
  const tepal = (deg: number, length: number, half: number, fill: string, k: string) => (
    <g key={k} transform={`rotate(${deg})`}>
      {paint('t', lensPath(length, half * 0.78, 0.4), fill, 0.88)}
      <path d={`M0 ${f(-length * 0.12)}C${f(-half * 0.1)} ${f(-length * 0.45)} ${f(-half * 0.05)} ${f(-length * 0.7)} 0 ${f(-length * 0.9)}`} fill="none" stroke={NATURE.lilyCream} strokeWidth={1.1} />
    </g>
  );
  return (
    <g key={key} transform={transform}>
      {[30, 150, 270].map((deg, i) => tepal(deg, 50, 16, NATURE.lilyCream, `o${i}`))}
      {[90, 210, 330].map((deg, i) => tepal(deg, 54, 17, petal, `i${i}`))}
      <circle r="8" fill="#d6e3a6" fillOpacity={0.85} />
      {[15, 75, 135, 195, 255, 315].map((deg, i) => (
        <g key={i} transform={`rotate(${deg})`}>
          <path d="M0 -3 C1 -10 0.5 -18 0 -25" fill="none" stroke="#c8d6a0" strokeWidth="1" />
          <ellipse cx="0" cy="-27" rx="2" ry="4.2" fill={NATURE.pollen} />
        </g>
      ))}
    </g>
  );
}

/** Three Madonna lilies with two buds and lance leaves (240 × 300): white flowers with cream shading, leaves in the tint. */
export function WcLilySpray({ color, className, style }: IllustrationProps) {
  const id = useSafeId();
  const leaf = hex(color);
  const stem = shade(leaf, 0.3);
  const bud = (key: string, x: number, y: number, deg: number) => (
    <g key={key} transform={`translate(${x} ${y}) rotate(${deg})`}>
      {paint('b', lensPath(48, 7, 0.3), NATURE.ivory, 0.92)}
      <path d="M0 -4 V-42" stroke={NATURE.lilyCream} strokeWidth="1" />
      {paint('c', lensPath(14, 5), leaf, 0.6)}
    </g>
  );
  return (
    <svg viewBox="0 0 240 300" className={className} style={style} aria-hidden="true">
      <defs>
        <WetEdges id={`${id}w`} seed={6} />
      </defs>
      <g filter={`url(#${id}w)`}>
        <g fill="none" stroke={stem} strokeOpacity={0.8} strokeWidth="3" strokeLinecap="round">
          <path d="M118 296 C116 250 96 200 70 160" />
          <path d="M120 296 C120 240 122 180 124 116" />
          <path d="M122 296 C126 250 150 206 176 168" />
          <path d="M119 296 C112 240 100 196 96 82" />
          <path d="M121 296 C130 240 150 170 160 98" />
        </g>
        {leafAt('l1', 116, 262, -72, 62, 10, leaf, 0.7)}
        {leafAt('l2', 124, 250, 70, 64, 10, leaf, 0.66)}
        {leafAt('l3', 118, 222, -20, 58, 8, leaf, 0.72)}
        {leafAt('l4', 123, 208, 52, 46, 8, leaf, 0.62)}
        {leafAt('l5', 110, 180, -48, 40, 7, shade(leaf, 0.1), 0.6)}
        {bud('b1', 96, 84, -8)}
        {bud('b2', 160, 100, 10)}
      </g>
      {lily('f1', 'translate(68 160) rotate(-20) scale(0.86 0.74)', NATURE.ivory)}
      {lily('f2', 'translate(178 166) rotate(18) scale(0.86 0.74)', NATURE.ivory)}
      {lily('f3', 'translate(124 116) scale(0.95 0.82)', NATURE.ivory)}
    </svg>
  );
}

/** A garden rose painted from blush outer petals to a deep heart, `r` across. */
function rose(key: string, cx: number, cy: number, r: number, turn: number): ReactNode {
  const petal = (deg: number, length: number, half: number, color: string, alpha: number, k: string) => (
    <g key={k} transform={`rotate(${deg})`}>
      {paint('p', `M0 0C${f(-half * 1.25)} ${f(-length * 0.15)} ${f(-half * 1.1)} ${f(-length * 1.02)} 0 ${f(-length)}C${f(half * 1.1)} ${f(-length * 1.02)} ${f(half * 1.25)} ${f(-length * 0.15)} 0 0Z`, color, alpha)}
    </g>
  );
  return (
    <g key={key} transform={`translate(${f(cx)} ${f(cy)}) rotate(${turn})`}>
      {[0, 72, 144, 216, 288].map((deg, i) => petal(deg, r, r * 0.62, NATURE.roseBlush, 0.72, `o${i}`))}
      {[36, 108, 180, 252, 324].map((deg, i) => petal(deg, r * 0.72, r * 0.48, NATURE.rose, 0.6, `m${i}`))}
      {paint('c', blobPath(0, 0, r * 0.42, r * 0.38, 0.12, 31), NATURE.roseDeep, 0.55)}
      <path d={`M${f(-r * 0.3)} ${f(r * 0.05)}C${f(-r * 0.28)} ${f(-r * 0.3)} ${f(r * 0.24)} ${f(-r * 0.32)} ${f(r * 0.26)} ${f(-r * 0.02)}C${f(r * 0.26)} ${f(r * 0.18)} ${f(-r * 0.06)} ${f(r * 0.2)} ${f(-r * 0.08)} ${f(r * 0.02)}`} fill="none" stroke={NATURE.roseDeep} strokeOpacity={0.55} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

/** Two garden roses and a bud with leaves in the tint (320 × 270). */
export function WcRoseSpray({ color, className, style }: IllustrationProps) {
  const id = useSafeId();
  const leaf = hex(color);
  const stem = shade(leaf, 0.32);
  return (
    <svg viewBox="0 0 320 270" className={className} style={style} aria-hidden="true">
      <defs>
        <WetEdges id={`${id}w`} seed={8} />
      </defs>
      <g filter={`url(#${id}w)`}>
        <g fill="none" stroke={stem} strokeOpacity={0.75} strokeWidth="2.6" strokeLinecap="round">
          <path d="M150 268 C150 220 130 180 112 150" />
          <path d="M152 268 C160 220 196 182 222 160" />
          <path d="M151 268 C150 210 166 120 186 64" />
        </g>
        {leafAt('l1', 140, 228, -60, 46, 13, leaf, 0.7)}
        {leafAt('l2', 136, 210, -100, 40, 11, shade(leaf, 0.1), 0.66)}
        {leafAt('l3', 168, 222, 64, 46, 13, leaf, 0.7)}
        {leafAt('l4', 182, 206, 104, 40, 11, tint(leaf, 0.12), 0.62)}
        {leafAt('l5', 162, 150, 40, 36, 10, leaf, 0.66)}
        {leafAt('l6', 158, 128, -50, 32, 9, shade(leaf, 0.08), 0.6)}
        {leafAt('l7', 100, 176, -128, 34, 10, leaf, 0.6)}
        {/* The bud, closed, on the tallest stem. */}
        <g transform="translate(186 70) rotate(14)">
          {paint('b', blobPath(0, -10, 11, 17, 0.08, 41), NATURE.rose, 0.72)}
          {paint('s1', lensPath(20, 5), leaf, 0.7, { transform: 'rotate(-28)' })}
          {paint('s2', lensPath(20, 5), leaf, 0.7, { transform: 'rotate(28)' })}
        </g>
      </g>
      <g filter={`url(#${id}w)`}>
        {rose('r1', 108, 140, 46, 8)}
        {rose('r2', 224, 152, 40, -24)}
      </g>
    </svg>
  );
}

/** A marigold head: ruffled rings from saffron to yellow round a deep heart, `r` across. */
function marigold(key: string, cx: number, cy: number, r: number, turn: number): ReactNode {
  const ring = (radius: number, lobe: number, color: string, alpha: number, offset: number, k: string) => (
    <g key={k}>
      {Array.from({ length: 16 }, (_, i) => (
        <circle key={i} cx="0" cy={f(-radius)} r={f(lobe * (0.9 + 0.2 * rand(i, offset)))} fill={color} fillOpacity={f(alpha)} stroke={shade(color, 0.3)} strokeOpacity={0.22} strokeWidth={1} transform={`rotate(${f(i * 22.5 + offset)})`} />
      ))}
    </g>
  );
  return (
    <g key={key} transform={`translate(${f(cx)} ${f(cy)}) rotate(${turn})`}>
      {ring(r * 0.72, r * 0.34, NATURE.marigold, 0.78, 0, 'a')}
      {ring(r * 0.5, r * 0.3, NATURE.marigoldLight, 0.75, 11, 'b')}
      {ring(r * 0.28, r * 0.24, NATURE.marigold, 0.7, 5, 'c')}
      <circle r={f(r * 0.16)} fill={NATURE.marigoldDeep} fillOpacity={0.75} />
      {RAYS16.filter((_, i) => i % 2 === 0).map(([dx, dy], i) => (
        <circle key={i} cx={f(dx * r * 0.1)} cy={f(dy * r * 0.1)} r={f(r * 0.035)} fill={shade(NATURE.marigoldDeep, 0.3)} fillOpacity={0.7} />
      ))}
    </g>
  );
}

/** A pinnate marigold leaf: leaflets along a midrib, in the tint. */
function featherLeaf(key: string, x: number, y: number, deg: number, length: number, color: string): ReactNode {
  return (
    <g key={key} transform={`translate(${f(x)} ${f(y)}) rotate(${f(deg)})`}>
      <path d={`M0 0V${f(-length)}`} stroke={shade(color, 0.3)} strokeOpacity={0.6} strokeWidth={1.1} />
      {Array.from({ length: 6 }, (_, i) => {
        const at = -length * (0.18 + i * 0.13);
        const side = i % 2 ? 1 : -1;
        return paint(`f${i}`, lensPath(length * 0.22 * (1 - i * 0.08), length * 0.05), color, 0.66, { transform: `translate(0 ${f(at)}) rotate(${side * 58})` });
      })}
    </g>
  );
}

/** Five marigold heads with feathery leaves in the tint (300 × 250). */
export function WcMarigoldSpray({ color, className, style }: IllustrationProps) {
  const id = useSafeId();
  const leaf = hex(color);
  return (
    <svg viewBox="0 0 300 250" className={className} style={style} aria-hidden="true">
      <defs>
        <WetEdges id={`${id}w`} seed={9} />
      </defs>
      <g filter={`url(#${id}w)`}>
        <g fill="none" stroke={shade(leaf, 0.3)} strokeOpacity={0.7} strokeWidth="2.4" strokeLinecap="round">
          <path d="M150 248 C148 200 118 160 84 128" />
          <path d="M152 248 C156 196 190 160 226 138" />
          <path d="M151 248 C150 190 150 120 152 70" />
          <path d="M150 248 C136 210 92 196 50 196" />
          <path d="M152 248 C170 214 214 206 258 208" />
        </g>
        {featherLeaf('l1', 140, 226, -64, 70, leaf)}
        {featherLeaf('l2', 162, 226, 62, 70, shade(leaf, 0.08))}
        {featherLeaf('l3', 146, 186, -22, 52, tint(leaf, 0.1))}
        {featherLeaf('l4', 158, 176, 30, 50, leaf)}
      </g>
      <g filter={`url(#${id}w)`}>
        {marigold('m1', 84, 124, 36, 0)}
        {marigold('m2', 226, 134, 34, 12)}
        {marigold('m3', 152, 66, 40, 6)}
        {marigold('m4', 50, 194, 28, 20)}
        {marigold('m5', 258, 204, 28, -8)}
      </g>
    </svg>
  );
}

/** A spiky holly leaf from the origin up to (0, -length). */
function hollyPath(length: number, half: number): string {
  const side = (s: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const t = (i + 1) / 10;
      const w = half * 4 * t * (1 - t) * (i % 2 ? 1.28 : 0.86);
      return [s * w, -length * t] as const;
    });
  const left = side(-1);
  const right = side(1).reverse();
  return `M0 0${left.map(([x, y]) => `L${f(x)} ${f(y)}`).join('')}L0 ${f(-length)}${right.map(([x, y]) => `L${f(x)} ${f(y)}`).join('')}Z`;
}

/** One poinsettia with holly leaves and berries (240 × 240): red bracts and yellow cyathia, leaves in the tint. */
export function WcPoinsettia({ color, className, style }: IllustrationProps) {
  const id = useSafeId();
  const holly = hex(color);
  const bract = (deg: number, length: number, half: number, fill: string, alpha: number, k: string) => (
    <g key={k} transform={`rotate(${deg})`}>
      {paint('b', lensPath(length, half, 0.36), fill, alpha)}
      <path d={`M0 -6V${f(-length * 0.88)}`} stroke={NATURE.poinsettiaDeep} strokeOpacity={0.5} strokeWidth={1} />
      <path d={`M0 ${f(-length * 0.36)}L${f(-half * 0.5)} ${f(-length * 0.56)}M0 ${f(-length * 0.36)}L${f(half * 0.5)} ${f(-length * 0.56)}`} stroke={NATURE.poinsettiaDeep} strokeOpacity={0.35} strokeWidth={0.8} />
    </g>
  );
  return (
    <svg viewBox="0 0 240 240" className={className} style={style} aria-hidden="true">
      <defs>
        <WetEdges id={`${id}w`} seed={11} />
      </defs>
      <g filter={`url(#${id}w)`}>
        <g transform="translate(96 190) rotate(-96)">{paint('h1', hollyPath(74, 19), holly, 0.78)}</g>
        <g transform="translate(144 190) rotate(96)">{paint('h2', hollyPath(74, 19), shade(holly, 0.1), 0.78)}</g>
        <g transform="translate(120 194) rotate(180)">{paint('h3', hollyPath(40, 12), tint(holly, 0.1), 0.7)}</g>
        {[
          [108, 200],
          [118, 208],
          [130, 201],
          [122, 194],
        ].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="6.5" fill={NATURE.berry} fillOpacity={0.88} />
            <circle cx={x! - 2} cy={y! - 2.4} r="1.8" fill="#ffffff" fillOpacity={0.6} />
          </g>
        ))}
      </g>
      <g transform="translate(120 112)" filter={`url(#${id}w)`}>
        {[0, 60, 120, 180, 240, 300].map((deg, i) => bract(deg, 86, 24, NATURE.poinsettia, 0.8, `o${i}`))}
        {[30, 90, 150, 210, 270, 330].map((deg, i) => bract(deg, 58, 17, shade(NATURE.poinsettia, 0.08), 0.85, `i${i}`))}
        {RAYS16.filter((_, i) => i % 2 === 0)
          .slice(0, 7)
          .map(([dx, dy], i) => (
            <circle key={i} cx={f(dx * 9)} cy={f(dy * 9)} r="4" fill="#d4c241" stroke={NATURE.poinsettiaDeep} strokeWidth="1" />
          ))}
        <circle r="4" fill="#c9b83a" stroke={NATURE.poinsettiaDeep} strokeWidth="1" />
      </g>
    </svg>
  );
}

/**
 * A soft wash panel in the tint, drawn to the layer (`FRAME_SIZED`): three to five blooms of paint, lighter toward the
 * top, with the granulation of pigment settling in cotton paper. For vellum and deckle stocks.
 */
export function WcWash({ color, colors, w, h, className, style }: IllustrationProps) {
  const id = useSafeId();
  const base = hex(color);
  const accent = blend(base, colors.accent, 0.35);
  // Pools of paint laid wet into wet: small and many, each translucent, darker where they overlap.
  const blooms = Array.from({ length: 16 }, (_, i) => {
    const x = 0.08 + 0.84 * rand(i, 61);
    const y = 0.25 + 0.72 * rand(i, 62);
    return [x, y, 0.1 + 0.12 * rand(i, 63), 0.05 + 0.08 * rand(i, 64), i % 3 === 0 ? accent : base, 0.12 + 0.1 * rand(i, 65)] as const;
  });
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        <filter id={`${id}w`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={2} seed={2} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={f(Math.min(w, h) * 0.05)} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={f(Math.min(w, h) * 0.008)} result="soft" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={5} result="g" />
          <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.05 0" result="grain" />
          <feComposite in="grain" in2="soft" operator="in" result="settled" />
          <feMerge>
            <feMergeNode in="soft" />
            <feMergeNode in="settled" />
          </feMerge>
        </filter>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="1" />
        </linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width={f(w)} height={f(h)}>
          <rect width={f(w)} height={f(h)} fill={`url(#${id}f)`} />
        </mask>
      </defs>
      <g mask={`url(#${id}m)`} filter={`url(#${id}w)`}>
        {blooms.map(([x, y, rx, ry, c, a], i) => (
          <path key={i} d={blobPath(w * x, h * y, w * rx, h * ry, 0.22, 60 + i)} fill={c} fillOpacity={f(a)} stroke={shade(c, 0.2)} strokeOpacity={0.18} strokeWidth={f(Math.min(w, h) * 0.004)} />
        ))}
      </g>
    </svg>
  );
}

/** Holi's gulal, drawn to the layer (`FRAME_SIZED`): four to six powder clouds in the palette, granulated, with drifting specks. */
export function GulalSplash({ colors, w, h, className, style }: IllustrationProps) {
  const id = useSafeId();
  const hues = [colors.primary, colors.accent, colors.secondary];
  const clouds = [
    [0.22, 0.3, 0.3, 0.2],
    [0.74, 0.24, 0.28, 0.18],
    [0.5, 0.56, 0.34, 0.2],
    [0.18, 0.78, 0.26, 0.16],
    [0.82, 0.74, 0.26, 0.17],
  ] as const;
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        <WetEdges id={`${id}w`} scale={f(Math.min(w, h) * 0.035)} blur={f(Math.min(w, h) * 0.005)} frequency={0.03} seed={13} />
        {hues.map((c, i) => (
          <radialGradient key={i} id={`${id}g${i}`}>
            <stop offset="0" stopColor={hex(c)} stopOpacity="0.75" />
            <stop offset="0.6" stopColor={hex(c)} stopOpacity="0.45" />
            <stop offset="1" stopColor={hex(c)} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <g filter={`url(#${id}w)`}>
        {clouds.map(([x, y, rx, ry], i) => (
          <path key={i} d={blobPath(w * x, h * y, w * rx, h * ry, 0.26, 80 + i)} fill={`url(#${id}g${i % 3})`} />
        ))}
      </g>
      {Array.from({ length: 70 }, (_, i) => {
        const cloud = clouds[i % clouds.length]!;
        const x = w * (cloud[0] + (rand(i, 91) - 0.5) * cloud[2] * 2.4);
        const y = h * (cloud[1] + (rand(i, 92) - 0.5) * cloud[3] * 2.6);
        return <circle key={i} cx={f(x)} cy={f(y)} r={f(Math.min(w, h) * (0.003 + 0.006 * rand(i, 93)))} fill={hex(hues[i % 3]!)} fillOpacity={f(0.35 + 0.45 * rand(i, 94))} />;
      })}
    </svg>
  );
}
