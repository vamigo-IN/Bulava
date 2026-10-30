import type { ReactNode } from 'react';
import { hex, lensPath, Lit, Metal, NATURE, RAYS16, shade, smoothClosed, taper, tint, useSafeId, type IllustrationProps, type Segment } from './kit';
import { r2, rand } from './motifs';

/**
 * Press, haberdashery and regional pieces for paper stationery (the Kaagaz collection, docs/cards.md): silk tassels,
 * scroll rods, an olai palm leaf, envelopes, mirror-work and gota borders, glass bangles, the Bengali pair of fish, a
 * kite, a dove with an olive sprig, a baptism shell and a henna panel. The tint is each piece's own material (the silk,
 * the wood, the leaf, the paper, the band, the henna); the palette colours the rest. Arithmetic, `rand()` and SVG
 * rotations only, like every illustration.
 */

const f = r2;

/** A silk tassel (60 × 200): a cord loop, a gilded bead and cap, and a fringe of tapered threads, darker on its shaded side. */
export function Tassel({ color, colors, foil, className, style }: IllustrationProps) {
  const id = useSafeId();
  const silk = hex(color);
  const gold = hex(colors.secondary);
  const threads: ReactNode[] = [];
  // Back threads first (the shaded side), then the front.
  for (const pass of [0, 1]) {
    for (let i = 0; i < 40; i++) {
      if (i % 2 !== pass) continue;
      const u = i / 39;
      const x0 = 30 + (u - 0.5) * 22;
      const x1 = 30 + (u - 0.5) * 40 + (rand(i, 3) - 0.5) * 3;
      const y1 = 184 + rand(i, 5) * 12;
      const sway = (rand(i, 7) - 0.5) * 4;
      const seg: Segment = [
        [x0, 72],
        [x0 + sway, 110],
        [x1 - sway, y1 - 40],
        [x1, y1],
      ];
      const fill = pass === 0 ? shade(silk, 0.28) : u > 0.62 ? shade(silk, 0.14) : u < 0.3 ? tint(silk, 0.12) : silk;
      threads.push(<path key={`${pass}-${i}`} d={taper([seg], [1.7, 0.6])} fill={fill} />);
    }
  }
  return (
    <svg viewBox="0 0 60 200" className={className} style={style} aria-hidden="true">
      <defs>
        <Metal id={`${id}m`} base={gold} foil={foil !== false} x2={60} y2={70} />
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="30" cy="15" rx="6" ry="11.5" fill="none" stroke={shade(silk, 0.2)} strokeWidth="2.4" />
      {threads}
      <path d="M17 72 L43 72 L41 104 L19 104Z" fill={`url(#${id}h)`} />
      <rect x="17" y="66" width="26" height="8" rx="2.5" fill={shade(silk, 0.36)} />
      <path d="M17.5 70 H42.5" stroke={`url(#${id}m)`} strokeWidth="1.2" />
      <path d="M19 66 C19 52 23 44 30 44 C37 44 41 52 41 66Z" fill={`url(#${id}m)`} />
      <path d="M22 60 C24 52 27 48 30 48" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="30" cy="36" r="7" fill={`url(#${id}m)`} />
      <circle cx="28" cy="34" r="2" fill="#ffffff" fillOpacity="0.5" />
      <circle cx="30" cy="27" r="3" fill={`url(#${id}m)`} />
    </svg>
  );
}

/** A turned wooden scroll rod with brass finials, drawn to the layer's width (`FRAME_SIZED`), lit from the upper left. */
export function ScrollRods({ color, colors, foil, w, h, className, style }: IllustrationProps) {
  const id = useSafeId();
  const wood = hex(color);
  const brass = hex(colors.secondary);
  const r = h * 0.26;
  const cy = h / 2;
  const fw = Math.min(h * 1.15, w * 0.2);
  const finial = (x: number, dir: 1 | -1, k: string) => (
    <g key={k}>
      <rect x={f(x + dir * fw * 0.6 - (dir > 0 ? 0 : fw * 0.16))} y={f(cy - r * 1.18)} width={f(fw * 0.16)} height={f(r * 2.36)} rx={f(r * 0.3)} fill={`url(#${id}m)`} />
      <circle cx={f(x + dir * fw * 0.36)} cy={f(cy)} r={f(r * 1.28)} fill={`url(#${id}m)`} />
      <circle cx={f(x + dir * fw * 0.36 - r * 0.4)} cy={f(cy - r * 0.45)} r={f(r * 0.32)} fill="#ffffff" fillOpacity="0.45" />
      <ellipse cx={f(x + dir * fw * 0.1)} cy={f(cy)} rx={f(fw * 0.1)} ry={f(r * 0.62)} fill={`url(#${id}m)`} />
    </g>
  );
  const x0 = fw * 0.6;
  const x1 = w - fw * 0.6;
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tint(wood, 0.3)} />
          <stop offset="0.35" stopColor={tint(wood, 0.08)} />
          <stop offset="0.7" stopColor={wood} />
          <stop offset="1" stopColor={shade(wood, 0.42)} />
        </linearGradient>
        <Metal id={`${id}m`} base={brass} foil={foil !== false} x2={f(w * 0.2)} y2={f(h)} />
      </defs>
      <rect x={f(x0)} y={f(cy - r)} width={f(x1 - x0)} height={f(r * 2)} fill={`url(#${id}w)`} />
      {[0.04, 0.07, 0.93, 0.96].map((t, i) => (
        <rect key={i} x={f(x0 + (x1 - x0) * t)} y={f(cy - r)} width={f(Math.max(1, r * 0.18))} height={f(r * 2)} fill={shade(wood, 0.4)} opacity="0.6" />
      ))}
      <rect x={f(x0)} y={f(cy - r * 0.62)} width={f(x1 - x0)} height={f(r * 0.22)} fill="#ffffff" opacity="0.18" />
      {finial(0, 1, 'l')}
      {finial(w, -1, 'r')}
    </svg>
  );
}

/** An olai palm leaf drawn to the layer (`FRAME_SIZED`): ribbed straw with rounded ends, two binding holes, a red thread through them and off the side. */
export function PalmLeaf({ color, w, h, className, style }: IllustrationProps) {
  const id = useSafeId();
  const straw = hex(color);
  const end = Math.min(h * 0.5, w * 0.08);
  const body = `M${f(end)} 0H${f(w - end)}C${f(w - end * 0.2)} 0 ${f(w)} ${f(h * 0.25)} ${f(w)} ${f(h * 0.5)}C${f(w)} ${f(h * 0.75)} ${f(w - end * 0.2)} ${f(h)} ${f(w - end)} ${f(h)}H${f(end)}C${f(end * 0.2)} ${f(h)} 0 ${f(h * 0.75)} 0 ${f(h * 0.5)}C0 ${f(h * 0.25)} ${f(end * 0.2)} 0 ${f(end)} 0Z`;
  const holes = [w * 0.06, w * 0.94];
  const hole = Math.max(2.4, h * 0.05);
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tint(straw, 0.24)} />
          <stop offset="0.5" stopColor={straw} />
          <stop offset="1" stopColor={shade(straw, 0.16)} />
        </linearGradient>
      </defs>
      <path d={body} fill={`url(#${id}s)`} stroke={shade(straw, 0.3)} strokeWidth="1" />
      {Array.from({ length: 7 }, (_, i) => {
        const y = h * (0.16 + i * 0.115);
        return <path key={i} d={`M${f(end * 0.6)} ${f(y)}C${f(w * 0.3)} ${f(y + (rand(i, 3) - 0.5) * 1.6)} ${f(w * 0.7)} ${f(y + (rand(i, 4) - 0.5) * 1.6)} ${f(w - end * 0.6)} ${f(y)}`} fill="none" stroke={shade(straw, 0.28)} strokeOpacity="0.2" strokeWidth="0.8" />;
      })}
      <path d={`M${f(end)} ${f(h * 0.36)}H${f(w - end)}`} stroke="#ffffff" strokeOpacity="0.1" strokeWidth={f(h * 0.12)} />
      {holes.map((x, i) => (
        <g key={i}>
          <circle cx={f(x)} cy={f(h * 0.5)} r={f(hole)} fill={shade(straw, 0.5)} />
          <circle cx={f(x)} cy={f(h * 0.5)} r={f(hole * 0.62)} fill={shade(straw, 0.72)} />
        </g>
      ))}
      {/* The binding thread through each hole, its tails falling off the leaf's ends. */}
      <path d={`M${f(holes[0]!)} ${f(h * 0.5)}C${f(-w * 0.01)} ${f(h * 0.62)} ${f(-w * 0.03)} ${f(h * 0.9)} ${f(-w * 0.05)} ${f(h * 1.25)}`} fill="none" stroke={NATURE.thread} strokeWidth={f(Math.max(1.4, h * 0.03))} strokeLinecap="round" />
      <path d={`M${f(holes[1]!)} ${f(h * 0.5)}C${f(w * 1.01)} ${f(h * 0.62)} ${f(w * 1.03)} ${f(h * 0.9)} ${f(w * 1.05)} ${f(h * 1.25)}`} fill="none" stroke={NATURE.thread} strokeWidth={f(Math.max(1.4, h * 0.03))} strokeLinecap="round" />
    </svg>
  );
}

/** A simple liner pattern (accent diamonds and dots on the primary), for the envelope flap's lining. */
function liner(id: string, primary: string, accent: string, size: number): ReactNode {
  const s = Math.max(8, size);
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={f(s)} height={f(s)}>
      <rect width={f(s)} height={f(s)} fill={primary} />
      <path d={`M${f(s / 2)} ${f(s * 0.18)}L${f(s * 0.82)} ${f(s / 2)}L${f(s / 2)} ${f(s * 0.82)}L${f(s * 0.18)} ${f(s / 2)}Z`} fill={accent} fillOpacity="0.55" />
      <circle cx="0" cy="0" r={f(s * 0.08)} fill={accent} fillOpacity="0.7" />
      <circle cx={f(s)} cy="0" r={f(s * 0.08)} fill={accent} fillOpacity="0.7" />
      <circle cx="0" cy={f(s)} r={f(s * 0.08)} fill={accent} fillOpacity="0.7" />
      <circle cx={f(s)} cy={f(s)} r={f(s * 0.08)} fill={accent} fillOpacity="0.7" />
    </pattern>
  );
}

/**
 * An envelope's back with its flap open upward (`FRAME_SIZED`): the inside of the back panel in the paper (the tint),
 * a shade deeper, and the open flap above it lined in the palette's accent on its primary, inside a paper margin.
 */
export function EnvelopeBack({ color, colors, w, h, className, style }: IllustrationProps) {
  const id = useSafeId();
  const paper = hex(color);
  const fold = h * 0.38;
  const m = w * 0.05;
  const flap = `M0 ${f(fold)}L${f(w / 2 - w * 0.03)} ${f(h * 0.02)}Q${f(w / 2)} 0 ${f(w / 2 + w * 0.03)} ${f(h * 0.02)}L${f(w)} ${f(fold)}Z`;
  const lining = `M${f(m * 1.6)} ${f(fold - m * 0.3)}L${f(w / 2)} ${f(h * 0.02 + m * 1.2)}L${f(w - m * 1.6)} ${f(fold - m * 0.3)}Z`;
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        {liner(`${id}p`, hex(colors.primary), hex(colors.accent), w * 0.07)}
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(paper, 0.16)} />
          <stop offset="0.4" stopColor={shade(paper, 0.08)} />
          <stop offset="1" stopColor={shade(paper, 0.04)} />
        </linearGradient>
      </defs>
      <path d={flap} fill={tint(paper, 0.04)} stroke={shade(paper, 0.18)} strokeWidth="0.8" />
      <path d={lining} fill={`url(#${id}p)`} />
      <rect x="0" y={f(fold)} width={f(w)} height={f(h - fold)} fill={`url(#${id}b)`} />
      <path d={`M0 ${f(fold)}H${f(w)}`} stroke={shade(paper, 0.24)} strokeWidth="1" />
      <path d={`M0 ${f(fold + 1.5)}H${f(w)}`} stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />
    </svg>
  );
}

/**
 * An envelope's front (`FRAME_SIZED`), open at the top for the card to stand out of it: two side flaps and the pointed
 * bottom flap meeting under the seal (a quarter of the way down), soft shading along every crease. The tint is the paper.
 */
export function EnvelopeFront({ color, w, h, className, style }: IllustrationProps) {
  const id = useSafeId();
  const paper = hex(color);
  const apex = h * 0.27;
  const left = `M0 0L${f(w * 0.5)} ${f(apex + h * 0.06)}L0 ${f(h)}Z`;
  const right = `M${f(w)} 0L${f(w * 0.5)} ${f(apex + h * 0.06)}L${f(w)} ${f(h)}Z`;
  const bottom = `M0 ${f(h)}L${f(w * 0.47)} ${f(apex + h * 0.01)}Q${f(w * 0.5)} ${f(apex - h * 0.01)} ${f(w * 0.53)} ${f(apex + h * 0.01)}L${f(w)} ${f(h)}Z`;
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={paper} />
          <stop offset="1" stopColor={shade(paper, 0.14)} />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor={paper} />
          <stop offset="1" stopColor={shade(paper, 0.16)} />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={tint(paper, 0.06)} />
          <stop offset="1" stopColor={paper} />
        </linearGradient>
        <filter id={`${id}c`} x="-5%" y="-10%" width="110%" height="120%">
          <feDropShadow dx="0" dy={f(-h * 0.008)} stdDeviation={f(h * 0.012)} floodColor="#000000" floodOpacity="0.18" />
        </filter>
      </defs>
      <rect width={f(w)} height={f(h)} fill={shade(paper, 0.06)} />
      <path d={left} fill={`url(#${id}s)`} stroke={shade(paper, 0.2)} strokeOpacity="0.5" strokeWidth="0.8" />
      <path d={right} fill={`url(#${id}r)`} stroke={shade(paper, 0.2)} strokeOpacity="0.5" strokeWidth="0.8" />
      <path d={bottom} fill={`url(#${id}b)`} filter={`url(#${id}c)`} stroke={shade(paper, 0.16)} strokeOpacity="0.6" strokeWidth="0.8" />
      <path d={`M0 0H${f(w)}`} stroke={shade(paper, 0.22)} strokeWidth="1.2" />
    </svg>
  );
}

/** Mirror-work (sheesha) along a band (`FRAME_SIZED`, a strip): silvered discs ringed in chain stitch, leaf stitches between, on the tint's cloth. */
export function MirrorBorder({ color, colors, w, h, className, style }: IllustrationProps) {
  const id = useSafeId();
  const cloth = hex(color);
  const r = h * 0.28;
  const pitch = h * 1.25;
  const count = Math.max(2, Math.round(w / pitch));
  const step = w / count;
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}g`} cx="38%" cy="34%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#dfe4ea" />
          <stop offset="0.8" stopColor="#a3acb7" />
          <stop offset="1" stopColor="#7d8794" />
        </radialGradient>
      </defs>
      <rect width={f(w)} height={f(h)} fill={cloth} />
      <path d={`M0 ${f(h * 0.08)}H${f(w)}M0 ${f(h * 0.92)}H${f(w)}`} stroke={hex(colors.secondary)} strokeWidth={f(h * 0.035)} strokeDasharray={`${f(h * 0.08)} ${f(h * 0.05)}`} />
      {Array.from({ length: count }, (_, i) => {
        const cx = step * (i + 0.5);
        return (
          <g key={i}>
            <circle cx={f(cx)} cy={f(h / 2)} r={f(r * 1.32)} fill="none" stroke={hex(colors.accent)} strokeWidth={f(r * 0.22)} strokeDasharray={`${f(r * 0.24)} ${f(r * 0.12)}`} />
            <circle cx={f(cx)} cy={f(h / 2)} r={f(r * 1.08)} fill="none" stroke={hex(colors.secondary)} strokeWidth={f(r * 0.14)} />
            <circle cx={f(cx)} cy={f(h / 2)} r={f(r)} fill={`url(#${id}g)`} />
            <path d={`M${f(cx - r * 0.5)} ${f(h / 2 - r * 0.2)}Q${f(cx - r * 0.3)} ${f(h / 2 - r * 0.6)} ${f(cx + r * 0.1)} ${f(h / 2 - r * 0.62)}`} fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth={f(r * 0.12)} strokeLinecap="round" />
            {i < count - 1
              ? [-1, 1].map((side) => (
                  <path key={side} d={lensPath(h * 0.2, h * 0.05)} fill={hex(colors.accent)} transform={`translate(${f(cx + step / 2)} ${f(h / 2)}) rotate(${side > 0 ? 40 : -40})`} />
                ))
              : null}
          </g>
        );
      })}
    </svg>
  );
}

/** Gota-patti along a band (`FRAME_SIZED`, a strip): metallic leaves and dots appliquéd on the tint's ribbon, scalloped metal along both edges. */
export function GotaBorder({ color, colors, foil, w, h, className, style }: IllustrationProps) {
  const id = useSafeId();
  const ribbon = hex(color);
  const pitch = h * 0.9;
  const count = Math.max(3, Math.round(w / pitch));
  const step = w / count;
  const scallop = h * 0.14;
  const edge = (y: number, dir: 1 | -1) => {
    let d = `M0 ${f(y)}`;
    const n = Math.max(4, Math.round(w / (scallop * 2)));
    const sw = w / n;
    for (let i = 0; i < n; i++) d += `Q${f(sw * (i + 0.5))} ${f(y + dir * scallop * 1.4)} ${f(sw * (i + 1))} ${f(y)}`;
    return d;
  };
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        <Metal id={`${id}m`} base={hex(colors.secondary)} foil={foil !== false} x2={f(w * 0.25)} y2={f(h)} />
      </defs>
      <rect width={f(w)} height={f(h)} fill={ribbon} />
      <path d={`${edge(scallop * 0.2, 1)}V0H0Z`} fill={`url(#${id}m)`} />
      <path d={`${edge(h - scallop * 0.2, -1)}V${f(h)}H0Z`} fill={`url(#${id}m)`} />
      <path d={`M0 ${f(h / 2)}H${f(w)}`} stroke={`url(#${id}m)`} strokeWidth={f(h * 0.03)} />
      {Array.from({ length: count }, (_, i) => {
        const cx = step * (i + 0.5);
        const up = i % 2 === 0;
        return (
          <g key={i}>
            <path d={lensPath(h * 0.3, h * 0.08)} fill={`url(#${id}m)`} transform={`translate(${f(cx)} ${f(h / 2)}) rotate(${up ? 40 : 140})`} />
            <path d={lensPath(h * 0.3, h * 0.08)} fill={`url(#${id}m)`} transform={`translate(${f(cx)} ${f(h / 2)}) rotate(${up ? -40 : -140})`} />
            <circle cx={f(cx + step / 2)} cy={f(h / 2)} r={f(h * 0.05)} fill={`url(#${id}m)`} />
          </g>
        );
      })}
    </svg>
  );
}

/** A stack of seven glass bangles (280 × 200) in the palette with gilded kundan bands, the glass catching the light. */
export function Bangles({ color, colors, foil, className, style }: IllustrationProps) {
  const id = useSafeId();
  const glass = [hex(color), hex(colors.primary), hex(colors.accent), hex(color), 'band', hex(colors.primary), hex(colors.accent)];
  return (
    <svg viewBox="0 0 280 200" className={className} style={style} aria-hidden="true">
      <defs>
        <Metal id={`${id}m`} base={hex(colors.secondary)} foil={foil !== false} x2={280} y2={60} />
      </defs>
      <ellipse cx="140" cy="176" rx="122" ry="18" fill="#000000" opacity="0.12" />
      {glass.map((c, i) => {
        const cy = 150 - i * 15;
        const band = c === 'band';
        const fill = band ? `url(#${id}m)` : c;
        const ring = `M18 ${cy}A122 34 0 1 0 262 ${cy}A122 34 0 1 0 18 ${cy}ZM34 ${cy - 2}A106 24 0 1 1 246 ${cy - 2}A106 24 0 1 1 34 ${cy - 2}Z`;
        return (
          <g key={i}>
            <path d={ring} fill={fill} fillRule="evenodd" opacity={band ? 1 : 0.92} />
            {band
              ? Array.from({ length: 11 }, (_, k) => {
                  // Kundan stones along the band's front.
                  const t = (k + 0.5) / 11;
                  const x = 26 + t * 228;
                  const y = cy + 4 + 26 * 4 * t * (1 - t);
                  return <circle key={k} cx={f(x)} cy={f(y)} r="3.4" fill={k % 2 ? '#ffffff' : hex(colors.accent)} stroke={shade(hex(colors.secondary), 0.3)} strokeWidth="0.8" />;
                })
              : null}
            <path d={`M44 ${cy + 12}Q140 ${cy + 40} 236 ${cy + 12}`} fill="none" stroke="#ffffff" strokeOpacity={band ? 0.35 : 0.5} strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}

/** The Bengali pair of fish face to face (300 × 150), alpana style: line work in the tint with dotted borders and scales. */
export function JodaMaach({ color, className, style }: IllustrationProps) {
  const ink = hex(color);
  const fish = (mirror: boolean, k: string) => (
    <g key={k} transform={mirror ? 'translate(300 0) scale(-1 1)' : undefined} fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round">
      {/* Body, tail and fins. */}
      <path d="M28 76 C52 30 108 30 140 70 C112 112 54 118 28 76Z" strokeWidth="2.6" />
      <path d="M28 76 L8 50 C16 66 16 86 8 104 Z" strokeWidth="2.4" />
      <path d="M70 40 C78 22 98 20 108 34" strokeWidth="2" />
      <path d="M76 108 C82 124 98 126 104 112" strokeWidth="2" />
      {/* Gill, eye and a row of scales. */}
      <path d="M118 52 C112 66 112 82 120 94" strokeWidth="1.8" />
      <circle cx="128" cy="66" r="4.2" strokeWidth="1.8" />
      <circle cx="128" cy="66" r="1.4" fill={ink} stroke="none" />
      {Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: [4, 5, 5, 4][row]! }, (_, i) => {
          const x = 48 + i * 14 + (row % 2) * 7;
          const y = 56 + row * 12;
          return <path key={`${row}-${i}`} d={`M${x} ${y} Q${x + 7} ${y + 8} ${x + 14} ${y}`} strokeWidth="1.3" />;
        }),
      )}
      {/* The alpana's dotted border round the body. */}
      {Array.from({ length: 14 }, (_, i) => {
        const t = i / 13;
        const x = 34 + t * 100;
        const y = 36 + (1 - 4 * (t - 0.5) * (t - 0.5)) * -6;
        return <circle key={`d${i}`} cx={f(x)} cy={f(y)} r="1.5" fill={ink} stroke="none" />;
      })}
    </g>
  );
  return (
    <svg viewBox="0 0 300 150" className={className} style={style} aria-hidden="true">
      {fish(false, 'a')}
      {fish(true, 'b')}
      <path d="M150 20 V40 M150 110 V130" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="150" cy="75" r="5" fill="none" stroke={ink} strokeWidth="1.6" />
    </svg>
  );
}

/** An Indian kite (140 × 200): a diamond with its spine and bow spar, colour-blocked in the palette, a tail and its manja string. */
export function Patang({ color, colors, className, style }: IllustrationProps) {
  const main = hex(color);
  const other = hex(colors.accent);
  const patch = hex(colors.secondary);
  return (
    <svg viewBox="0 0 140 200" className={className} style={style} aria-hidden="true">
      <path d="M70 92 C64 132 40 168 10 198" fill="none" stroke={hex(colors.text)} strokeOpacity="0.55" strokeWidth="1.1" />
      <path d="M70 8 L130 66 L70 140 Z" fill={main} />
      <path d="M70 8 L10 66 L70 140 Z" fill={other} />
      <path d="M70 40 L96 66 L70 98 L44 66 Z" fill={patch} />
      <path d="M70 140 L56 166 L84 166 Z" fill={main} />
      <path d="M70 152 L62 166 L78 166 Z" fill={other} />
      <path d="M70 8 V140" stroke={shade(main, 0.4)} strokeWidth="1.6" />
      <path d="M10 66 Q70 40 130 66" fill="none" stroke={shade(main, 0.4)} strokeWidth="1.6" />
      <path d="M70 8 L130 66 L70 140 L10 66 Z" fill="none" stroke={shade(main, 0.35)} strokeWidth="1.2" />
    </svg>
  );
}

/** A dove in flight with an olive sprig (260 × 200): solid shapes in the tint that take foil cleanly, feathers drawn in a lighter line. */
export function DoveOlive({ color, className, style }: IllustrationProps) {
  const id = useSafeId();
  const body = hex(color);
  const line = tint(body, 0.55);
  return (
    <svg viewBox="0 0 260 200" className={className} style={style} aria-hidden="true">
      <defs>
        <Lit id={`${id}b`} base={body} light={0.3} dark={0.16} />
      </defs>
      {/* The far wing, raised behind the body. */}
      <path d="M118 96 C110 60 128 22 170 8 C160 34 162 52 150 72 C142 84 132 92 118 96Z" fill={shade(body, 0.12)} />
      {/* The body, head and tail. */}
      <path d="M40 132 C70 104 110 92 150 98 C176 100 196 90 206 78 C214 70 226 72 230 80 C234 88 228 96 220 100 C204 110 192 126 168 136 C140 148 104 150 76 146 C62 144 50 140 40 132Z" fill={`url(#${id}b)`} />
      <path d="M40 132 L8 120 L22 138 L6 150 L46 142Z" fill={body} />
      <circle cx="221" cy="84" r="2.6" fill={shade(body, 0.6)} />
      <path d="M230 84 L244 88 L230 92Z" fill={shade(body, 0.25)} />
      {/* The near wing, sweeping up. */}
      <path d="M120 112 C100 76 104 34 132 6 C134 36 146 60 168 74 C152 92 138 104 120 112Z" fill={`url(#${id}b)`} />
      <g fill="none" stroke={line} strokeWidth="1.3" strokeLinecap="round">
        <path d="M126 92 C120 74 120 50 130 26" />
        <path d="M136 90 C134 72 138 56 146 44" />
        <path d="M146 86 C148 74 154 66 160 60" />
        <path d="M60 134 C90 126 120 124 150 126" />
      </g>
      {/* The olive sprig in its beak. */}
      <path d="M240 90 C236 106 228 120 214 132" fill="none" stroke={shade(body, 0.3)} strokeWidth="1.4" />
      {[
        [236, 102, 30],
        [230, 114, 60],
        [222, 124, 20],
        [228, 108, 120],
      ].map(([x, y, deg], i) => (
        <path key={i} d={lensPath(13, 3.4)} fill={body} transform={`translate(${x} ${y}) rotate(${deg})`} />
      ))}
    </svg>
  );
}

/** The scallop's fan: ribs from the hinge (0, 40) out to 92 units, the rim bulging between them (SVG rotations place the points). */
function shellFan(): string {
  // Rim points at every 15° from -60° to 60° about the hinge, as fixed coordinates (92 units out, rotated about (0, 40)).
  const rim: ReadonlyArray<readonly [number, number]> = [
    [-79.67, -6],
    [-65.05, -25.05],
    [-46, -39.67],
    [-23.81, -48.86],
    [0, -52],
    [23.81, -48.86],
    [46, -39.67],
    [65.05, -25.05],
    [79.67, -6],
  ];
  let d = `M-6 40L${rim[0]![0]} ${rim[0]![1]}`;
  for (let i = 0; i < rim.length - 1; i++) {
    const [ax, ay] = rim[i]!;
    const [bx, by] = rim[i + 1]!;
    // Bulge outward from the hinge between two rib ends.
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const len = Math.sqrt(mx * mx + (my - 40) * (my - 40)) || 1;
    d += `Q${f(mx + (mx / len) * 10)} ${f(my + ((my - 40) / len) * 10)} ${bx} ${by}`;
  }
  return `${d}L6 40Z`;
}

/** A scallop shell pouring three drops of water (200 × 200): line work in the tint for foil. */
export function BaptismShell({ color, className, style }: IllustrationProps) {
  const ink = hex(color);
  const ribs = [-60, -45, -30, -15, 0, 15, 30, 45, 60];
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden="true">
      <g transform="translate(96 96) rotate(-24)" fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round">
        {/* The fan: from the hinge out to a rim scalloped at every rib. */}
        <path d={shellFan()} fill={ink} fillOpacity="0.14" strokeWidth="3" />
        {ribs.map((deg) => (
          <path key={deg} d="M0 40 L0 -52" transform={`rotate(${deg} 0 40)`} strokeWidth="1.6" />
        ))}
        {/* The ears at the hinge. */}
        <path d="M-6 40 L-26 30 L-24 46 Z M6 40 L26 30 L24 46 Z" fill={ink} fillOpacity="0.3" strokeWidth="2" />
      </g>
      {[
        [134, 136, 1],
        [142, 160, 0.85],
        [150, 182, 0.7],
      ].map(([x, y, s], i) => (
        <path key={i} d={`M${x} ${y! - 12 * s!} C${x! - 6 * s!} ${y! - 2 * s!} ${x! - 6 * s!} ${y! + 6 * s!} ${x} ${y! + 6 * s!} C${x! + 6 * s!} ${y! + 6 * s!} ${x! + 6 * s!} ${y! - 2 * s!} ${x} ${y! - 12 * s!}Z`} fill={ink} />
      ))}
    </svg>
  );
}

/** A henna panel drawn to the layer (`FRAME_SIZED`): a lotus at its heart, paisleys in the four quarters, vines, leaves and dots, in fine tint lines. */
export function MehendiLace({ color, w, h, className, style }: IllustrationProps) {
  const ink = hex(color);
  const s = Math.min(w, h);
  const line = Math.max(0.8, s * 0.006);
  const cx = w / 2;
  const cy = h / 2;
  const lotus = (
    <g transform={`translate(${f(cx)} ${f(cy)})`}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <path key={deg} d={lensPath(s * 0.16, s * 0.045)} fill="none" stroke={ink} strokeWidth={f(line * 1.2)} transform={`rotate(${deg})`} />
      ))}
      {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((deg) => (
        <path key={deg} d={lensPath(s * 0.1, s * 0.03)} fill="none" stroke={ink} strokeWidth={f(line)} transform={`rotate(${deg})`} />
      ))}
      <circle r={f(s * 0.035)} fill="none" stroke={ink} strokeWidth={f(line)} />
      <circle r={f(s * 0.012)} fill={ink} />
      {/* A scalloped ring of small arcs round the lotus, and dots beyond it. */}
      {RAYS16.map((_, i) => (
        <path key={`a${i}`} d={`M0 ${f(-s * 0.19)}Q${f(s * 0.037)} ${f(-s * 0.215)} ${f(s * 0.074)} ${f(-s * 0.176)}`} fill="none" stroke={ink} strokeWidth={f(line)} transform={`rotate(${f(i * 22.5)})`} />
      ))}
      {RAYS16.map(([dx, dy], i) => (
        <circle key={i} cx={f(dx * s * 0.235)} cy={f(dy * s * 0.235)} r={f(line * 1.2)} fill={ink} />
      ))}
      {RAYS16.filter((_, i) => i % 2 === 0).map(([dx, dy], i) => (
        <path key={`l${i}`} d={lensPath(s * 0.05, s * 0.014)} fill="none" stroke={ink} strokeWidth={f(line * 0.9)} transform={`translate(${f(dx * s * 0.26)} ${f(dy * s * 0.26)}) rotate(${f(i * 45 + 90)})`} />
      ))}
    </g>
  );
  // A paisley (buta) with a curled tip, its inner line and dots, for one quarter; mirrored into the others.
  const buta = (sx: 1 | -1, sy: 1 | -1, k: string) => {
    const bx = cx + sx * w * 0.28;
    const by = cy + sy * h * 0.28;
    const r = s * 0.15;
    const outline = smoothClosed([
      [bx, by + r],
      [bx - r * 0.85, by + r * 0.2],
      [bx - r * 0.55, by - r * 0.7],
      [bx + r * 0.2, by - r * 1.05],
      [bx + r * 0.7, by - r * 0.6],
      [bx + r * 0.75, by + r * 0.35],
    ]);
    return (
      <g key={k} transform={`translate(${f(bx)} ${f(by)}) scale(${sx} ${sy}) translate(${f(-bx)} ${f(-by)})`} fill="none" stroke={ink} strokeLinecap="round">
        <path d={outline} strokeWidth={f(line * 1.2)} />
        <path d={outline} strokeWidth={f(line * 0.8)} transform={`translate(${f(bx)} ${f(by)}) scale(0.72) translate(${f(-bx)} ${f(-by)})`} />
        <path d={outline} strokeWidth={f(line * 0.7)} strokeDasharray={`${f(line * 0.1)} ${f(line * 2.2)}`} transform={`translate(${f(bx)} ${f(by)}) scale(0.5) translate(${f(-bx)} ${f(-by)})`} />
        <path d={`M${f(bx)} ${f(by + r * 0.55)}C${f(bx - r * 0.5)} ${f(by + r * 0.1)} ${f(bx - r * 0.2)} ${f(by - r * 0.6)} ${f(bx + r * 0.25)} ${f(by - r * 0.55)}`} strokeWidth={f(line)} />
        <path d={`M${f(bx + r * 0.2)} ${f(by - r * 1.05)}C${f(bx + r * 0.65)} ${f(by - r * 1.35)} ${f(bx + r * 1.05)} ${f(by - r * 1.1)} ${f(bx + r * 0.85)} ${f(by - r * 0.85)}`} strokeWidth={f(line)} />
        {Array.from({ length: 5 }, (_, i) => (
          <circle key={i} cx={f(bx - r * 0.05 + i * r * 0.12)} cy={f(by + r * 0.15 - i * r * 0.14)} r={f(line * 0.9)} fill={ink} stroke="none" />
        ))}
      </g>
    );
  };
  const vine = (y: number, k: string) => (
    <g key={k} fill="none" stroke={ink} strokeLinecap="round">
      <path d={`M${f(w * 0.06)} ${f(y)}C${f(w * 0.25)} ${f(y - s * 0.05)} ${f(w * 0.4)} ${f(y + s * 0.05)} ${f(w * 0.5)} ${f(y)}C${f(w * 0.6)} ${f(y - s * 0.05)} ${f(w * 0.75)} ${f(y + s * 0.05)} ${f(w * 0.94)} ${f(y)}`} strokeWidth={f(line)} />
      {Array.from({ length: 8 }, (_, i) => {
        const x = w * (0.1 + i * 0.115);
        return <path key={i} d={lensPath(s * 0.04, s * 0.012)} strokeWidth={f(line * 0.9)} transform={`translate(${f(x)} ${f(y)}) rotate(${i % 2 ? 50 : -130})`} />;
      })}
    </g>
  );
  return (
    <svg viewBox={`0 0 ${f(w)} ${f(h)}`} preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <rect x={f(line * 2)} y={f(line * 2)} width={f(w - line * 4)} height={f(h - line * 4)} fill="none" stroke={ink} strokeWidth={f(line)} strokeDasharray={`${f(line * 0.1)} ${f(line * 3)}`} strokeLinecap="round" />
      <rect x={f(s * 0.03)} y={f(s * 0.03)} width={f(w - s * 0.06)} height={f(h - s * 0.06)} fill="none" stroke={ink} strokeWidth={f(line)} />
      {vine(h * 0.12, 'top')}
      {vine(h * 0.88, 'foot')}
      {buta(-1, -1, 'a')}
      {buta(1, -1, 'b')}
      {buta(-1, 1, 'c')}
      {buta(1, 1, 'd')}
      {lotus}
    </svg>
  );
}
