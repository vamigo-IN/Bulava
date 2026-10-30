import { z } from 'zod';
import { ConditionSchema, EFFECTS, FONT_FAMILIES, ORNAMENTS, PATTERNS, SCENE_NAMES, STAGE_META, STAGE_NAMES, ValueSchema, type StageNameValue } from './base';
import { mixHex } from './contrast';

/**
 * Canvas sections: free-form artboards designed by hand in the Studio's Canvas
 * editor (docs/templates.md#canvas-sections). An artboard is a fixed design
 * frame in design units (CSS px at the design width, e.g. 390 wide for phones);
 * every layer is placed absolutely inside it. The renderer scales the whole
 * artboard to the viewer's width, so a composition keeps its proportions on
 * every screen. A canvas section always has a mobile artboard; a desktop
 * artboard is optional (without one, the mobile artboard is shown centred).
 */

/** The palette's names, usable wherever a colour is expected (they follow the host's colour choices). */
export const PALETTE_KEYS = ['primary', 'secondary', 'accent', 'background', 'surface', 'text', 'muted'] as const;
export type PaletteKey = (typeof PALETTE_KEYS)[number];

const hex = z.string().regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/, 'Use a #RRGGBB or #RRGGBBAA colour');
const id = z.string().regex(/^[a-z0-9][a-z0-9-_]{0,63}$/i, 'Use letters, numbers, - and _');

/** A colour: a hex value, one of the palette's names, or none. */
export const ColorRefSchema = z.union([hex, z.enum(PALETTE_KEYS), z.literal('transparent')]);
export type ColorRef = z.infer<typeof ColorRefSchema>;

export const GradientSchema = z.object({
  /** Linear runs along `angle`; radial spreads from the centre (a glow, a spotlight, a vignette). */
  kind: z.enum(['linear', 'radial']).default('linear'),
  from: ColorRefSchema,
  /** An optional middle stop. */
  via: ColorRefSchema.optional(),
  to: ColorRefSchema,
  /** Degrees, CSS convention (180 = top to bottom). Linear only. */
  angle: z.number().min(0).max(360).default(180),
});

/** What fills an artboard or a shape. */
export const FillSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('none') }),
  z.object({ type: z.literal('color'), color: ColorRefSchema }),
  z.object({ type: z.literal('gradient'), gradient: GradientSchema }),
  z.object({
    type: z.literal('pattern'),
    pattern: z.enum(PATTERNS.filter((p) => p !== 'none') as [string, ...string[]]),
    color: ColorRefSchema,
    /** The colour under the pattern. */
    base: ColorRefSchema,
    /** Pattern strength, 0–1. */
    strength: z.number().min(0).max(1).default(0.25),
  }),
  z.object({
    type: z.literal('image'),
    /** A licensed image asset (listed in the definition's `assets`). */
    assetId: z.uuid(),
    fit: z.enum(['cover', 'contain']).default('cover'),
    /** A tint over the image, for readable text (a colour with alpha, e.g. #00000066). */
    overlay: ColorRefSchema.optional(),
  }),
]);
export type Fill = z.infer<typeof FillSchema>;

// ─────────────────────────── Layers ───────────────────────────

/** Position and size in design units; rotation in degrees around the centre. */
export const FrameSchema = z.object({
  x: z.number().min(-4000).max(8000),
  y: z.number().min(-4000).max(8000),
  w: z.number().min(1).max(8000),
  h: z.number().min(1).max(8000),
  rotate: z.number().min(-360).max(360).default(0),
});
export type Frame = z.infer<typeof FrameSchema>;

/** Entrances play once when the section scrolls into view (never for reduced-motion users). */
export const LAYER_ENTRANCES = ['none', 'fade', 'fadeUp', 'fadeDown', 'zoomIn', 'slideLeft', 'slideRight', 'blurIn', 'pop'] as const;
/** Ambient loops drawn from the engine's existing motion vocabulary; `shimmer` sweeps light across foil. */
export const LAYER_MOTIONS = ['none', 'float', 'sway', 'twinkle', 'spin', 'breathe', 'shimmer'] as const;

/** How a layer mixes with what is below it (CSS mix-blend-mode): textures, glows, inked looks. */
export const BLEND_MODES = ['normal', 'multiply', 'screen', 'overlay', 'soft-light'] as const;

export const LayerAnimationSchema = z.object({
  entrance: z.enum(LAYER_ENTRANCES).default('none'),
  delaySec: z.number().min(0).max(10).default(0),
  durationSec: z.number().min(0.1).max(6).default(0.8),
  motion: z.enum(LAYER_MOTIONS).default('none'),
});

const base = {
  id,
  /** Shown in the editor's layer list. */
  name: z.string().max(60).optional(),
  frame: FrameSchema,
  opacity: z.number().min(0).max(1).default(1),
  /** Editor only: a locked layer cannot be moved by accident. */
  locked: z.boolean().default(false),
  /** Kept in the design but not rendered. */
  hidden: z.boolean().default(false),
  /** Editor only: layers that share a group are picked, moved and resized together. */
  group: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,40}$/)
    .optional(),
  visibleWhen: ConditionSchema.optional(),
  animation: LayerAnimationSchema.default({ entrance: 'none', delaySec: 0, durationSec: 0.8, motion: 'none' }),
  blend: z.enum(BLEND_MODES).default('normal'),
};

export const TEXT_SHADOWS = ['none', 'soft', 'glow', 'hard'] as const;
export const TEXT_TRANSFORMS = ['none', 'upper', 'lower', 'capitalize'] as const;
/**
 * Print finishes, drawn as shadows that follow the stock under them (canvas/colors.ts): letterpress (ink pressed
 * into the paper: a light lip below, a dark edge above), blind emboss and deboss (the stock itself raised or pressed,
 * no ink) and raised thermography. Blind finishes are decoration: never on a card's details, and never `contrast`.
 */
export const TEXT_PRESS = ['none', 'letterpress', 'emboss', 'deboss', 'raised'] as const;
export const ORNAMENT_PRESS = ['none', 'letterpress', 'emboss', 'deboss'] as const;

export const TextStyleSchema = z.object({
  /** A theme role (follows the host's font pairing) or a fixed family. */
  font: z.union([z.enum(['heading', 'body', 'script']), z.enum(FONT_FAMILIES)]).default('body'),
  /** In design units (scales with the artboard). */
  size: z.number().min(6).max(600).default(24),
  weight: z.number().int().min(100).max(900).default(400),
  italic: z.boolean().default(false),
  color: ColorRefSchema.default('text'),
  align: z.enum(['left', 'center', 'right']).default('center'),
  valign: z.enum(['top', 'middle', 'bottom']).default('middle'),
  /** In em. */
  letterSpacing: z.number().min(-0.2).max(1).default(0),
  lineHeight: z.number().min(0.7).max(3).default(1.2),
  transform: z.enum(TEXT_TRANSFORMS).default('none'),
  shadow: z.enum(TEXT_SHADOWS).default('none'),
  /**
   * Nudge the colour toward readable (WCAG AA) on the artboard's background,
   * as the engine does for every template text. Off for decorative lettering.
   */
  contrast: z.boolean().default(true),
  /** Metallic foil made from the colour (gold from a gold, silver from a grey…), like a foil-stamped card. */
  foil: z.boolean().default(false),
  /** A narrow band of light across foil (still in exports; the `shimmer` motion moves it on live pages). */
  sheen: z.boolean().default(false),
  press: z.enum(TEXT_PRESS).default('none'),
});

export const TextLayerSchema = z.object({
  ...base,
  kind: z.literal('text'),
  content: ValueSchema,
  style: TextStyleSchema.prefault({}),
  /** shrink: fit long names into the box; wrap: let lines grow; clip: cut off. */
  overflow: z.enum(['shrink', 'wrap', 'clip']).default('shrink'),
});

export const IMAGE_MASKS = ['none', 'rounded', 'circle', 'ellipse', 'arch', 'diamond', 'leaf'] as const;

export const ImageLayerSchema = z.object({
  ...base,
  kind: z.literal('image'),
  /** A licensed asset, or a photo the host placed (photo.*, photos[n]). */
  source: z.discriminatedUnion('type', [
    z.object({ type: z.literal('asset'), assetId: z.uuid() }),
    z.object({ type: z.literal('binding'), binding: z.string().regex(/^[a-zA-Z]\w*(\[\d+\])?(\.\w+(\[\d+\])?)*$/).max(120) }),
  ]),
  fit: z.enum(['cover', 'contain']).default('cover'),
  /** The crop: which point of the photo stays in view (0–100 % from the left and top) and how far it is zoomed in (1 = fills the frame). */
  focusX: z.number().min(0).max(100).default(50),
  focusY: z.number().min(0).max(100).default(50),
  zoom: z.number().min(1).max(4).default(1),
  mask: z.enum(IMAGE_MASKS).default('none'),
  /** Corner radius in design units (mask "rounded"). */
  radius: z.number().min(0).max(1000).default(0),
  border: z.object({ width: z.number().min(0).max(100), color: ColorRefSchema }).optional(),
  shadow: z.boolean().default(false),
  flipX: z.boolean().default(false),
  flipY: z.boolean().default(false),
  /** 0.2–2, 1 = unchanged. */
  brightness: z.number().min(0.2).max(2).default(1),
  saturate: z.number().min(0).max(2).default(1),
  /** Hide the layer rather than show a broken frame when a bound photo is missing (always true for bindings). */
  alt: z.string().max(120).optional(),
});

export const SHAPES = ['rect', 'ellipse', 'line', 'arch', 'diamond', 'triangle', 'star', 'heart', 'scallop'] as const;

export const ShapeLayerSchema = z.object({
  ...base,
  kind: z.literal('shape'),
  shape: z.enum(SHAPES),
  fill: FillSchema.default({ type: 'color', color: 'primary' }),
  stroke: z.object({ width: z.number().min(0).max(100), color: ColorRefSchema, dash: z.number().min(0).max(100).default(0) }).optional(),
  /** Corner radius for rectangles, in design units. */
  radius: z.number().min(0).max(1000).default(0),
  shadow: z.boolean().default(false),
});

/**
 * Illustrations the engine draws in full colour (template-engine art/illustrations):
 * the tint is their main colour, the rest follows the palette. Frames, borders,
 * garlands and strings are drawn to the layer's own proportions.
 */
export const ILLUSTRATIONS = [
  'elephant',
  'royalPeacock',
  'jharokha',
  'ornateFrame',
  'filigreeCorner',
  'flourish',
  'medallion',
  'paisleyOrnate',
  'roseCluster',
  'floralGarland',
  'templeBells',
  'jasmineStrand',
  'bananaLeaf',
  'kolam',
  'mehendiHand',
  'domes',
  'arabesque',
  'doves',
  'rings',
  'cake',
  'balloonBunch',
  'bunting',
  'giftBox',
  'fairyLights',
  'moonCloud',
  'house',
  'diyaRow',
  'rangoliBloom',
  'coupleHindu',
  'coupleVarmala',
  'coupleSikh',
  'coupleNikah',
  'coupleSouth',
  'coupleChristian',
  'coupleBengali',
  'coupleElder',
  'kidBoy',
  'kidGirl',
  'babyCradle',
  'momToBe',
  'brideBust',
  'groomBust',
  'stork',
  'teddyBear',
  'unicorn',
  'dino',
  'rocket',
  'cupcake',
  'doli',
  'dhol',
  'haldiBowl',
  'champagne',
  'mandalaCrown',
  'mandalaHalf',
  'hairlineFrame',
  'goldVine',
  'sparkles',
  'prabhavali',
  'kuthuvilakku',
  'zariBand',
  'mihrab',
  'phulkari',
  'alpana',
  'marigoldSwag',
  'botanicalWreath',
  'decoFrame',
  'laalPaar',
  'marigoldWreath',
  'ghungroo',
  // Faith emblems for the very top of an invitation (FAITH_EMBLEMS).
  'ganesha',
  'crescentStar',
  'khanda',
  'cross',
  // Faith themes' art (illustrations-sacred.tsx): Islamic geometry, Sikh and church weddings.
  'girih',
  'jaaliArch',
  'fanoos',
  'goldenTemple',
  'phulkariBagh',
  'lancetWindow',
  'lilies',
  'weddingBells',
  // The atelier's haberdashery (illustrations-atelier.tsx, ADR-074): tactile invitations of linen, satin and wax.
  'zipper',
  'zipperPull',
  'scallopTag',
  'satinRibbon',
  'satinBow',
  'waxSeal',
  // Props from the Signature 3D stages (illustrations-stage.tsx, the stage kit's own art).
  'chandelier',
  'candelabra',
  'lampPost',
  'hangingLantern',
  'carvedPillar',
  'fountain',
  'pottedPalm',
  'bananaPlant',
  'sacredFire',
  'stall',
  // Set favourites promoted to the kit (stage/kit/favourites.tsx): Mela Chowk's Ferris wheel, Cloud Nine's balloon, Deepstambh's lamp tower.
  'ferrisWheel',
  'hotAirBalloon',
  'lampTower',
  // A Rajput palace (illustrations-palace.tsx, The Royal Heirloom): carved sandstone, a pavilion, a palace front, the mandap, flowers.
  'palaceArcade',
  'palacePillar',
  'chhatri',
  'palaceFacade',
  'mandapCanopy',
  'flowerBed',
  'floralStrand',
  'standingPeacock',
  // The Sacred Garden (illustrations-garden.tsx, garden-flowers.tsx, garden-hall.tsx; ADR-081): a Mughal garden arch over a
  // swan lake, the swans themselves, peonies and roses, and an inked domed hall.
  'gardenArch',
  'swanPair',
  'peony',
  'peonyBouquet',
  'peonyCorner',
  'roseVine',
  'domedHall',
  // Paper stationery (the Kaagaz collection, docs/cards.md): watercolour sprays and washes (illustrations-watercolor.tsx),
  // and press, haberdashery and regional pieces (illustrations-press.tsx).
  'wcEucalyptus',
  'wcLilySpray',
  'wcRoseSpray',
  'wcMarigoldSpray',
  'wcPoinsettia',
  'wcWash',
  'gulalSplash',
  'tassel',
  'scrollRods',
  'palmLeaf',
  'envelopeBack',
  'envelopeFront',
  'mirrorBorder',
  'gotaBorder',
  'bangles',
  'jodaMaach',
  'patang',
  'doveOlive',
  'baptismShell',
  'mehendiLace',
] as const;
export type IllustrationName = (typeof ILLUSTRATIONS)[number];

/** Where a piece of section decor stands: a corner, or a side at mid-height. */
export const DECOR_PLACES = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'left', 'right'] as const;
export type DecorPlace = (typeof DECOR_PLACES)[number];

/**
 * A piece of art in a section's corner or side (`SectionInstance.decor`), behind its words: roses in a
 * corner, lanterns hanging from the top, a pavilion at the foot. Sizes are px on a 1440-wide page and
 * scale down with it; under 1100 px a piece moves into a strip above or below the words at `size × phone`,
 * or hides (0). Never an emblem (the faith emblem crowns the invitation, never decorates it).
 */
export const SectionDecorSchema = z
  .object({
    art: z.enum(ILLUSTRATIONS),
    at: z.enum(DECOR_PLACES),
    /** Height in px on a 1440-wide page. */
    size: z.number().int().min(24).max(560),
    /** Width ÷ height, for art drawn to its frame (strands, beds); else the art's own proportions. */
    aspect: z.number().min(0.05).max(8).optional(),
    /** Px in from the side edge (negative bleeds off the page). */
    x: z.number().int().min(-240).max(640).default(0),
    /** Px in from the top or bottom edge. */
    y: z.number().int().min(-240).max(640).default(0),
    flip: z.enum(['none', 'x', 'y', 'xy']).default('none'),
    /** The art's main colour (its metal, stone or leaves): a palette name or #hex. */
    tint: ColorRefSchema.default('secondary'),
    foil: z.boolean().default(false),
    /** A warm halo behind it (lanterns on a dark band). */
    glow: z.boolean().default(false),
    opacity: z.number().min(0.2).max(1).default(1),
    /** Sways gently from its top (strands, lanterns) on live pages. */
    sway: z.boolean().default(false),
    /** Under 1100 px: drawn in a strip at size × phone; 0 hides it. */
    phone: z.number().min(0).max(1).default(0),
  })
  .strict();
export type SectionDecor = z.infer<typeof SectionDecorSchema>;
export type SectionDecorInput = z.input<typeof SectionDecorSchema>;

/** Decorations the engine draws itself (no assets to license). */
export const ORNAMENT_LAYERS = [
  ...ORNAMENTS.filter((o) => o !== 'none'),
  'toran',
  'marigoldStrand',
  'diya',
  'kalash',
  'lantern',
  'crescent',
  'peacockFeather',
  'roseWindow',
  'gothicArch',
  'crest',
  'gateLeaf',
  'archFrame',
  'templeBorder',
  'seaWaves',
  ...ILLUSTRATIONS,
] as const;
export type OrnamentLayerName = (typeof ORNAMENT_LAYERS)[number];

/** A soft drop shadow, or a glow in the layer's colour (lanterns, foil on dark cards). */
export const ORNAMENT_SHADOWS = ['none', 'soft', 'glow'] as const;

export const OrnamentLayerSchema = z.object({
  ...base,
  kind: z.literal('ornament'),
  ornament: z.enum(ORNAMENT_LAYERS),
  color: ColorRefSchema.default('secondary'),
  flipX: z.boolean().default(false),
  flipY: z.boolean().default(false),
  /** Metallic foil made from the colour, on line ornaments and the metal of illustrations. */
  foil: z.boolean().default(false),
  /** A narrow band of light across the foil. */
  sheen: z.boolean().default(false),
  shadow: z.enum(ORNAMENT_SHADOWS).default('none'),
  press: z.enum(ORNAMENT_PRESS).default('none'),
});

/** Scenes a canvas can place (the noir scene needs the hero's monogram and photo, so it stays a hero backdrop). */
export const CANVAS_SCENES = SCENE_NAMES.filter((s) => s !== 'noir') as Exclude<(typeof SCENE_NAMES)[number], 'noir'>[];

/**
 * An illustrated scene (a palace at dusk, a lotus pond, a temple gateway…)
 * inside a frame, anchored at its bottom centre like a hero, in the palette's
 * colours. Without `sky` only the drawn layers show, over what is below.
 */
export const SceneLayerSchema = z.object({
  ...base,
  kind: z.literal('scene'),
  scene: z.enum(CANVAS_SCENES as [Exclude<(typeof SCENE_NAMES)[number], 'noir'>, ...Exclude<(typeof SCENE_NAMES)[number], 'noir'>[]]),
  sky: z.boolean().default(true),
});

/** Small line icons for detail rows and buttons (drawn by the engine). */
export const ICONS = ['calendar', 'clock', 'pin', 'heart', 'rings', 'music', 'camera', 'gift', 'phone', 'mail', 'sparkle', 'star', 'car', 'bed', 'dinner', 'flower', 'bell', 'diya', 'navigation', 'plane', 'cloche', 'map'] as const;
export type IconName = (typeof ICONS)[number];

export const IconLayerSchema = z.object({
  ...base,
  kind: z.literal('icon'),
  icon: z.enum(ICONS),
  color: ColorRefSchema.default('primary'),
  /** A filled circle behind the icon (the detail-row look). */
  circle: ColorRefSchema.optional(),
  /** Stroke width in design units at a 24-unit icon (1–3). */
  weight: z.number().min(1).max(3).default(1.75),
});

export const BUTTON_ACTIONS = ['directions', 'calendar', 'rsvp', 'link', 'top'] as const;

/** Readymade pieces: the live countdown, buttons and the date/time/venue rows. */
export const WidgetLayerSchema = z.object({
  ...base,
  kind: z.literal('widget'),
  widget: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('countdown'),
      variant: z.enum(['boxes', 'flip', 'inline']).default('boxes'),
      /** Text and label colours; boxes take the surface colour. */
      color: ColorRefSchema.default('primary'),
      labelColor: ColorRefSchema.default('muted'),
      boxColor: ColorRefSchema.default('surface'),
      size: z.number().min(10).max(200).default(28),
      font: z.union([z.enum(['heading', 'body', 'script']), z.enum(FONT_FAMILIES)]).default('heading'),
    }),
    z.object({
      type: z.literal('button'),
      label: ValueSchema,
      action: z.enum(BUTTON_ACTIONS).default('directions'),
      /** For action "link": the address, or a binding such as venue.mapUrl. */
      url: ValueSchema.optional(),
      /** For action "rsvp": the id of the section to scroll to (default: the first RSVP section). */
      target: z.string().max(64).optional(),
      icon: z.enum(ICONS).optional(),
      fill: ColorRefSchema.default('primary'),
      color: ColorRefSchema.default('background'),
      font: z.union([z.enum(['heading', 'body', 'script']), z.enum(FONT_FAMILIES)]).default('body'),
      size: z.number().min(8).max(120).default(15),
      weight: z.number().int().min(100).max(900).default(600),
      radius: z.number().min(0).max(999).default(999),
      border: z.object({ width: z.number().min(0).max(20), color: ColorRefSchema }).optional(),
      shadow: z.boolean().default(true),
    }),
    z.object({
      type: z.literal('details'),
      rows: z.array(z.enum(['date', 'time', 'venue', 'address', 'city'])).min(1).max(5).default(['date', 'time', 'venue']),
      icons: z.boolean().default(true),
      iconColor: ColorRefSchema.default('primary'),
      iconCircle: ColorRefSchema.optional(),
      labelColor: ColorRefSchema.default('muted'),
      valueColor: ColorRefSchema.default('text'),
      labelSize: z.number().min(6).max(60).default(10),
      valueSize: z.number().min(8).max(120).default(15),
      font: z.union([z.enum(['heading', 'body', 'script']), z.enum(FONT_FAMILIES)]).default('body'),
      /** A hairline between rows. */
      dividers: z.boolean().default(true),
      dividerColor: ColorRefSchema.default('muted'),
    }),
  ]),
});

/**
 * One of the template's own sections drawn as the template draws it (ADR-065):
 * the art behind a section the host redrew, its words hidden while the host's
 * text layers carry them. It names the section by id and draws the template's
 * own version of it, so a saved design carries none of the section's content.
 * Only a redrawn section of a website takes one, for the section it stands in
 * for (never cards, films or a template's own canvases). It lays out at the
 * board's width on a phone's screen and scales with the board.
 */
export const SectionLayerSchema = z.object({
  ...base,
  kind: z.literal('section'),
  /** The template section's id. */
  section: z.string().regex(/^[a-z0-9][a-z0-9-_]{0,63}$/i),
  /** Its words are the host's own text layers: the section's are not drawn (they still take their space). */
  hideText: z.boolean().default(true),
});

/** Where a card's stage backdrop stands: the set's rest pose, a step in, or a step back (posesOf). */
export const STAGE_LAYER_POSES = ['rest', 'close', 'far'] as const;

/**
 * A Signature 3D set behind a card's words (docs/cards.md): the template's own stage drawn still at a pose, with its
 * words veil. Cards only: a card board of a stage template (`definition.card`) or a card design made from one, never a
 * website or film board or a host's canvas. One per board, filling it, opaque and still, under a board without texture.
 */
export const StageLayerSchema = z.object({
  ...base,
  kind: z.literal('stage'),
  stage: z.enum(STAGE_NAMES),
  pose: z.enum(STAGE_LAYER_POSES).default('rest'),
  /** The set's words veil (stageVeil): the top darkened on a dark stage, lightened on a light one. */
  veil: z.boolean().default(true),
});

/** A paper sheet's shape: a card, die-cut arches and doors, a round card, or a paper-cut silhouette along its top. */
export const PAPER_OUTLINES = ['rect', 'arch', 'cusped', 'mehrab', 'lancet', 'gopuram', 'door', 'circle', 'oval', 'scallopArch', 'hills', 'clouds', 'waves'] as const;
/** How the sheet's edge is cut: clean, deckled (handmade), torn, scalloped or pinked. */
export const PAPER_EDGES = ['straight', 'deckle', 'torn', 'scallop', 'pinked'] as const;
/** A window cut through the sheet. */
export const PAPER_WINDOWS = ['arch', 'cusped', 'mehrab', 'lancet', 'gopuram', 'door', 'circle', 'oval', 'scallopArch', 'rect'] as const;
/** Laser-cut lace patterns (one tile each). */
export const PAPER_LACES = ['girih', 'jaali', 'lace', 'mandala', 'phulkari', 'kolam', 'paisley', 'stars'] as const;

const share = z.number().min(0).max(100);

/**
 * A sheet of paper (docs/cards.md): layered stock, die-cut outlines and windows, deckled, torn, scalloped or pinked
 * edges, laser-cut lace, vellum, gilded edges, a blind-embossed border and the fibres of handmade paper, lifted off
 * the board by its elevation. Drawn by the engine (canvas/paper.tsx) in the layer's own design units, so a deckle is
 * never stretched. Cards and websites alike.
 */
export const PaperLayerSchema = z.object({
  ...base,
  kind: z.literal('paper'),
  /** The stock: a colour, a gradient, a pattern (a liner) or a licensed image. */
  fill: FillSchema.default({ type: 'color', color: 'surface' }),
  outline: z.enum(PAPER_OUTLINES).default('rect'),
  edge: z.enum(PAPER_EDGES).default('straight'),
  /** Corner radius of a rectangular sheet, in design units. */
  radius: z.number().min(0).max(200).default(0),
  /** A window cut through the sheet, in % of the sheet: what is below shows through. */
  window: z.object({ shape: z.enum(PAPER_WINDOWS), x: share, y: share, w: share, h: share }).optional(),
  /** Laser-cut lace over the sheet, kept clear of a rim (design units) along the outline and the window. */
  lace: z.object({ pattern: z.enum(PAPER_LACES), size: z.number().min(8).max(80).default(22), rim: z.number().min(0).max(80).default(16) }).optional(),
  /** 0 printed flat, 1 a card, 2 an insert or pocket, 3 a raised layer. */
  elevation: z.number().int().min(0).max(3).default(1),
  /** Vellum: see-through stock that frosts what is below (0 opaque). */
  translucency: z.number().min(0).max(0.8).default(0),
  /** A gilded edge in this colour along the outline and the window. */
  gild: ColorRefSchema.optional(),
  /** A blind-embossed border this far in from the edge (design units; 0 none). */
  emboss: z.number().min(0).max(80).default(0),
  /** Fibres of handmade paper, 0–1. */
  grain: z.number().min(0).max(1).default(0),
});

export const LayerSchema = z.discriminatedUnion('kind', [TextLayerSchema, ImageLayerSchema, ShapeLayerSchema, OrnamentLayerSchema, IconLayerSchema, WidgetLayerSchema, SceneLayerSchema, SectionLayerSchema, StageLayerSchema, PaperLayerSchema]);
export type Layer = z.infer<typeof LayerSchema>;
export type LayerInput = z.input<typeof LayerSchema>;
export type TextLayer = z.infer<typeof TextLayerSchema>;
export type ImageLayer = z.infer<typeof ImageLayerSchema>;
export type ShapeLayer = z.infer<typeof ShapeLayerSchema>;
export type OrnamentLayer = z.infer<typeof OrnamentLayerSchema>;
export type IconLayer = z.infer<typeof IconLayerSchema>;
export type WidgetLayer = z.infer<typeof WidgetLayerSchema>;
export type SceneLayer = z.infer<typeof SceneLayerSchema>;
export type SectionLayer = z.infer<typeof SectionLayerSchema>;
export type StageLayer = z.infer<typeof StageLayerSchema>;
export type PaperLayer = z.infer<typeof PaperLayerSchema>;
export type LayerKind = Layer['kind'];

// ─────────────────────────── Artboards ───────────────────────────

/** A surface over the whole artboard, like the stock a card is printed on. */
export const TEXTURES = ['none', 'paper', 'linen', 'grain', 'watercolor'] as const;

export const ArtboardSchema = z.object({
  /** Design units; the phone artboard is usually 390 wide, the desktop one 1440. */
  width: z.number().int().min(200).max(4000),
  height: z.number().int().min(100).max(8000),
  background: FillSchema.default({ type: 'color', color: 'background' }),
  /** Ambient particles over this artboard (website only). */
  effect: z.enum(EFFECTS).default('none'),
  texture: z.enum(TEXTURES).default('none'),
  /** 0–1. */
  textureStrength: z.number().min(0).max(1).default(0.5),
  /** Bottom to top. */
  layers: z.array(LayerSchema).max(120).default([]),
});
export type Artboard = z.infer<typeof ArtboardSchema>;
export type ArtboardInput = z.input<typeof ArtboardSchema>;

export const CanvasSectionSchema = z.object({
  mobile: ArtboardSchema,
  /** A separate composition for wide screens; without it the mobile artboard is shown centred. */
  desktop: ArtboardSchema.optional(),
  /** Without a desktop artboard: how wide the mobile artboard may grow on wide screens (CSS px). */
  desktopMaxWidth: z.number().int().min(320).max(1200).default(480),
  /** Render the artboard once per function the viewer may see, with function.* bound to each. */
  repeatPerFunction: z.boolean().default(false),
});
export type CanvasSection = z.infer<typeof CanvasSectionSchema>;
export type CanvasSectionInput = z.input<typeof CanvasSectionSchema>;

/** The phone artboard most designs start from (CSS px of a common phone). */
export const DEFAULT_MOBILE_ARTBOARD = { width: 390, height: 844 } as const;
export const DEFAULT_DESKTOP_ARTBOARD = { width: 1440, height: 900 } as const;

/** Every licensed asset an artboard shows (image layers and image backgrounds). */
export function artboardAssetIds(board: Artboard): string[] {
  const ids: string[] = [];
  if (board.background.type === 'image') ids.push(board.background.assetId);
  for (const layer of board.layers) {
    if (layer.kind === 'image' && layer.source.type === 'asset') ids.push(layer.source.assetId);
    if ((layer.kind === 'shape' || layer.kind === 'paper') && layer.fill.type === 'image') ids.push(layer.fill.assetId);
  }
  return ids;
}

export function canvasAssetIds(canvas: CanvasSection): string[] {
  return [...new Set([...artboardAssetIds(canvas.mobile), ...(canvas.desktop ? artboardAssetIds(canvas.desktop) : [])])];
}

// ─────────────────────────── Colours behind text ───────────────────────────

/** The palette, by role (structurally the theme's colours). */
export type PaletteColors = Record<PaletteKey, string>;

/** A colour reference as #rrggbb, or null when it has no single solid colour (transparent, or alpha). */
export function solidColorOf(ref: ColorRef, colors: PaletteColors): string | null {
  if (ref === 'transparent') return null;
  if (ref.startsWith('#')) return ref.length === 7 ? ref : ref.length === 9 && ref.slice(7).toLowerCase() === 'ff' ? ref.slice(0, 7) : null;
  return colors[ref as PaletteKey] ?? null;
}

/** The solid colours a fill paints, or null when text over it cannot be checked (images, see-through fills). */
export function fillSolidColors(fill: Fill, colors: PaletteColors): string[] | null {
  switch (fill.type) {
    case 'color': {
      const c = solidColorOf(fill.color, colors);
      return c ? [c] : null;
    }
    case 'gradient': {
      const stops = [fill.gradient.from, ...(fill.gradient.via ? [fill.gradient.via] : []), fill.gradient.to].map((ref) => solidColorOf(ref, colors));
      return stops.every((c): c is string => c !== null) ? stops : null;
    }
    case 'pattern': {
      const c = solidColorOf(fill.base, colors);
      return c ? [c] : null;
    }
    default:
      return null;
  }
}

/** The colour of a stage's words veil (the engine's stageVeil): the primary in deep shade on a dark stage, the page's paper on a light one. */
export function stageVeilColor(stage: StageNameValue, colors: Pick<PaletteColors, 'primary' | 'background'>): string {
  return STAGE_META[stage].dark ? mixHex(colors.primary, '#000000', 0.55) : colors.background;
}

/** Whether a frame lies inside a paper layer's window (the window is in % of the sheet). */
function inWindow(paper: Pick<PaperLayer, 'frame' | 'window'>, f: Frame): boolean {
  const w = paper.window;
  if (!w) return false;
  const x = paper.frame.x + (paper.frame.w * w.x) / 100;
  const y = paper.frame.y + (paper.frame.h * w.y) / 100;
  return f.x >= x - 2 && f.y >= y - 2 && f.x + f.w <= x + (paper.frame.w * w.w) / 100 + 2 && f.y + f.h <= y + (paper.frame.h * w.h) / 100 + 2;
}

const covers = (a: Frame, b: Frame, tolerance = 2) => a.x - tolerance <= b.x && a.y - tolerance <= b.y && a.x + a.w + tolerance >= b.x + b.w && a.y + a.h + tolerance >= b.y + b.h;

/**
 * What is behind a layer, for contrast: the nearest lower layer that covers its
 * frame (a solid shape gives its colours; a photo or image fill means unknown),
 * else the artboard's own fill. Text on a card or a date pill is checked against
 * the card, not the page.
 */
export function layerBackdrop(board: Pick<Artboard, 'background' | 'layers'>, index: number, colors: PaletteColors): string[] | null {
  const target = board.layers[index];
  if (!target) return fillSolidColors(board.background, colors);
  for (let i = index - 1; i >= 0; i--) {
    const below = board.layers[i]!;
    if (below.hidden || !covers(below.frame, target.frame)) continue;
    // Photos and illustrated scenes have no single colour to check against.
    // A template section drawn behind (ADR-065): its words were measured against the artboard's fill.
    if (below.kind === 'section') continue;
    if (below.kind === 'image' || below.kind === 'scene') return null;
    // A card's stage backdrop: its words sit under the veil, judged against the veil's colour (the browser check measures the pixels).
    if (below.kind === 'stage') return below.veil ? [stageVeilColor(below.stage, colors)] : null;
    // A sheet of paper: its stock, unless the words sit in its window (the layer below shows there); vellum past 0.35 is unknown.
    if (below.kind === 'paper') {
      if (below.window && inWindow(below, target.frame)) continue;
      if (below.translucency > 0.35 || below.fill.type === 'image') return null;
      if (below.fill.type === 'none') continue;
      const solid = fillSolidColors(below.fill, colors);
      if (solid) return solid;
      continue;
    }
    if (below.kind === 'shape' && below.shape !== 'line' && below.opacity >= 0.85) {
      if (below.fill.type === 'none') continue;
      if (below.fill.type === 'image') return null;
      const solid = fillSolidColors(below.fill, colors);
      if (solid) return solid;
    }
  }
  return fillSolidColors(board.background, colors);
}
