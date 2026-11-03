import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { TEMPLATE_MOVED_TO, type Prisma, type TemplateTier, type TemplateType } from '@bulava/database';
import { designLook, familyLook, type Artboard, type ThemeColors } from '@bulava/template-schema';
import { FEATURE_KEYS, z } from '@bulava/validation';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AppError } from '../../common/errors/app-error';
import { PlatformSettingsService } from '../settings/settings.service';

/** A list with definitions is for a few templates (a type's films, a gallery's few without pre-rendered images). */
export const MAX_DEFINITIONS = 60;

export const TemplateListQuerySchema = z.object({
  type: z.enum(['WEBSITE', 'VIDEO', 'DIGITAL_CARD']).optional(),
  eventType: z.string().max(40).optional(),
  tag: z.string().max(40).optional(),
  tier: z.enum(['FREE', 'PREMIUM', 'SIGNATURE']).optional(),
  featured: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  q: z.string().trim().max(80).optional(),
  /** Only these templates (comma-separated keys). */
  keys: z.string().max(5000).optional(),
  /** Catalog cards do not display long descriptions; omit them from a large list response. */
  compact: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  include: z.enum(['definition']).optional(),
});
export type TemplateListQuery = z.infer<typeof TemplateListQuerySchema>;

const LIST_CACHE_KEY = 'cache:templates:published:v6';
const LIST_TTL_SECONDS = 600;
/** A published version never changes (Studio edits make a new draft), so its definition caches for long. */
const definitionKey = (versionId: string) => `cache:templates:definition:${versionId}`;
const DEFINITION_TTL_SECONDS = 86_400;

export interface TemplateSummary {
  id: string;
  key: string;
  name: string;
  description: string | null;
  category: string;
  style: string | null;
  tier: TemplateTier;
  badge: string | null;
  featured: boolean;
  tags: string[];
  eventTypes: string[];
  languages: string[];
  outputs: TemplateType[];
  version: number;
  templateVersionId: string;
  /**
   * What a gallery card shows without the definition: the theme's colours, the
   * hero section's variant, the opening section's kind ("canvas" templates can
   * also become digital cards), whether the template makes a digital card (a
   * canvas opening, or a phone board drawn for its card: docs/cards.md), and the
   * design's look (galleryLooks: templates sharing one read as the same
   * thumbnail, for different occasions; galleries show each look once).
   */
  preview: { colors: Record<string, string> | null; heroVariant: string | null; heroSection: string | null; card: boolean; look: string | null };
  definition?: unknown;
}

/** The parts of a definition a gallery card reads, selected in the database (whole definitions run to megabytes). */
export interface TemplateCardRow {
  colors: Record<string, string> | null;
  heroVariant: string | null;
  heroSection: string | null;
  /** The canvas opening's phone artboard: its background, size and illustrated layers (ornaments and scenes). */
  background: unknown;
  art: unknown[] | null;
  width: number | null;
  height: number | null;
  /** A phone board drawn for the template's card (definition.card.phone). */
  hasCardBoard?: boolean | null;
}

function boardOf(row: TemplateCardRow): Pick<Artboard, 'layers' | 'background' | 'width' | 'height'> | null {
  if (row.heroSection !== 'canvas' || !row.colors || !row.background || !row.art?.length || !row.width || !row.height) return null;
  return { layers: row.art as Artboard['layers'], background: row.background as Artboard['background'], width: row.width, height: row.height };
}

/**
 * What a thumbnail reads as: a canvas design's family (familyLook: its subject,
 * scenes and large art where they sit, on light or dark stock, whatever its
 * colours and trims), or a hand-made website's hero scene (every Signature 3D
 * stage is its own). Null: no look, always shown.
 */
function familyOf(row: TemplateCardRow): string | null {
  const board = boardOf(row);
  if (board) {
    try {
      const family = familyLook(board, row.colors as ThemeColors);
      return family ? `family:${family}` : null;
    } catch {
      return null;
    }
  }
  return row.heroSection === 'hero' && row.heroVariant && row.heroVariant !== 'stage' ? `hero:${row.heroVariant}` : null;
}

/** A canvas design's exact look (designLook): its illustrations where they sit. */
function designOf(row: TemplateCardRow): string | null {
  const board = boardOf(row);
  if (!board) return null;
  try {
    const design = designLook(board, row.colors as ThemeColors);
    return design ? `design:${design}` : null;
  } catch {
    return null;
  }
}

/**
 * Each template's gallery look (preview.look; the web shows each look once,
 * picking the version for the occasion asked for). Two templates of one
 * category never share a look: where their families meet (designs of other
 * faiths, different art the family reads alike, or two hand-made websites on
 * one hero, which the catalog tests allow), each keeps its exact design's look
 * (a hand-made website: none), so neither is hidden from its occasion.
 */
export function galleryLooks(templates: ReadonlyArray<{ category: string; row: TemplateCardRow | undefined }>): Array<string | null> {
  const families = templates.map((t) => (t.row ? familyOf(t.row) : null));
  const shared = new Map<string, number>();
  const where = (i: number) => `${templates[i]!.category}\n${families[i]}`;
  families.forEach((family, i) => {
    if (family) shared.set(where(i), (shared.get(where(i)) ?? 0) + 1);
  });
  return families.map((family, i) => {
    if (!family) return null;
    const row = templates[i]!.row!;
    return (shared.get(where(i)) ?? 0) > 1 ? designOf(row) : family;
  });
}

/**
 * Published template catalog (public). The list (without definitions, which
 * run to megabytes across the catalog) is cached in Redis and publishing
 * invalidates it; definitions are fetched per template and cached by version.
 */
@Injectable()
export class TemplatesService implements OnApplicationBootstrap {
  /** One load at a time: a cold cache under load would otherwise query once per request. */
  private loading: Promise<TemplateSummary[]> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly settings: PlatformSettingsService,
  ) {}

  /** A release's migrate job changes the catalog before the API starts: drop the list the previous release cached. */
  async onApplicationBootstrap(): Promise<void> {
    await this.invalidate();
  }

  private async summaries(): Promise<TemplateSummary[]> {
    const cached = await this.redis.client.get(LIST_CACHE_KEY).catch(() => null);
    if (cached) return JSON.parse(cached) as TemplateSummary[];
    this.loading ??= this.loadSummaries().finally(() => {
      this.loading = null;
    });
    return this.loading;
  }

  private async loadSummaries(): Promise<TemplateSummary[]> {
    const rows = await this.prisma.template.findMany({
      where: { status: 'PUBLISHED', currentVersionId: { not: null } },
      include: { currentVersion: { select: { id: true, version: true, status: true } } },
      orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
    const published = rows.filter((r) => r.currentVersion?.status === 'PUBLISHED');
    // Only the parts of each definition a card shows, read in the database.
    const ids = published.map((r) => r.currentVersion!.id);
    const looks = ids.length
      ? await this.prisma.$queryRaw<Array<TemplateCardRow & { id: string }>>`
          SELECT "id", "definition"->'theme'->'colors' AS "colors", "definition" #>> '{website,pages,0,sections,0,variant}' AS "heroVariant",
            "definition" #>> '{website,pages,0,sections,0,section}' AS "heroSection",
            "definition" #> '{website,pages,0,sections,0,canvas,mobile,background}' AS "background",
            ("definition" #>> '{website,pages,0,sections,0,canvas,mobile,width}')::float8 AS "width",
            ("definition" #>> '{website,pages,0,sections,0,canvas,mobile,height}')::float8 AS "height",
            jsonb_path_query_array("definition", '$.website.pages[0].sections[0].canvas.mobile.layers[*] ? (@.kind == "ornament" || @.kind == "scene")') AS "art",
            ("definition" #> '{card,phone}') IS NOT NULL AS "hasCardBoard"
          FROM "template_versions" WHERE "id" = ANY(${ids}::uuid[])`
      : [];
    const look = new Map(looks.map((l) => [l.id, l]));
    const galleryLook = galleryLooks(published.map((r) => ({ category: r.category, row: look.get(r.currentVersion!.id) })));
    const list: TemplateSummary[] = published.map((r, i) => ({
      id: r.id,
      key: r.key,
      name: r.name,
      description: r.description,
      category: r.category,
      style: r.style,
      tier: r.tier,
      badge: r.badge,
      featured: r.featured,
      tags: r.tags,
      eventTypes: r.eventTypes,
      languages: r.languages,
      outputs: r.outputs,
      version: r.currentVersion!.version,
      templateVersionId: r.currentVersion!.id,
      preview: {
        colors: look.get(r.currentVersion!.id)?.colors ?? null,
        heroVariant: look.get(r.currentVersion!.id)?.heroVariant ?? null,
        heroSection: look.get(r.currentVersion!.id)?.heroSection ?? null,
        card: look.get(r.currentVersion!.id)?.heroSection === 'canvas' || look.get(r.currentVersion!.id)?.hasCardBoard === true,
        look: galleryLook[i] ?? null,
      },
    }));
    await this.redis.client.set(LIST_CACHE_KEY, JSON.stringify(list), 'EX', LIST_TTL_SECONDS).catch(() => undefined);
    return list;
  }

  /** Definitions of published versions, from the cache or the database. */
  private async definitions(versionIds: string[]): Promise<Map<string, unknown>> {
    const out = new Map<string, unknown>();
    if (!versionIds.length) return out;
    const cached: Array<string | null> = await this.redis.client.mget(...versionIds.map(definitionKey)).catch(() => versionIds.map(() => null));
    const missing = versionIds.filter((id, i) => {
      const hit = cached[i];
      if (hit) out.set(id, JSON.parse(hit));
      return !hit;
    });
    if (missing.length) {
      const rows = await this.prisma.templateVersion.findMany({ where: { id: { in: missing } }, select: { id: true, definition: true } });
      const pipeline = this.redis.client.pipeline();
      for (const r of rows) {
        out.set(r.id, r.definition as Prisma.JsonValue);
        pipeline.set(definitionKey(r.id), JSON.stringify(r.definition), 'EX', DEFINITION_TTL_SECONDS);
      }
      await pipeline.exec().catch(() => undefined);
    }
    return out;
  }

  async invalidate(): Promise<void> {
    await this.redis.client.del(LIST_CACHE_KEY).catch(() => undefined);
  }

  async list(query: TemplateListQuery): Promise<TemplateSummary[]> {
    const q = query.q?.toLowerCase();
    const keys = query.keys ? new Set(query.keys.split(',').map((k) => k.trim()).filter(Boolean)) : null;
    const found = (await this.summaries())
      .filter((t) => !keys || keys.has(t.key))
      .filter((t) => !query.type || t.outputs.includes(query.type))
      .filter((t) => !query.eventType || t.eventTypes.length === 0 || t.eventTypes.includes(query.eventType))
      .filter((t) => !query.tag || t.tags.includes(query.tag))
      .filter((t) => !query.tier || t.tier === query.tier)
      .filter((t) => query.featured === undefined || t.featured === query.featured)
      .filter((t) => !q || `${t.name} ${t.category} ${t.style ?? ''} ${t.tags.join(' ')}`.toLowerCase().includes(q));
    const summary = query.compact ? found.map((t) => ({ ...t, description: null })) : found;
    if (query.include !== 'definition') return summary;
    if (found.length > MAX_DEFINITIONS) {
      throw new AppError('VALIDATION_FAILED', `Definitions come with at most ${MAX_DEFINITIONS} templates: narrow the list by type, event type or keys.`);
    }
    const defs = await this.definitions(summary.map((t) => t.templateVersionId));
    return summary.map((t) => ({ ...t, definition: defs.get(t.templateVersionId) }));
  }

  async getByKey(key: string): Promise<TemplateSummary> {
    const all = await this.summaries();
    const found = all.find((t) => t.key === key);
    if (!found) {
      // A template retired from the catalog as a lookalike leads to the one kept in its place, while that one is published (ADR-084).
      const movedTo = Object.hasOwn(TEMPLATE_MOVED_TO, key) ? TEMPLATE_MOVED_TO[key] : undefined;
      if (movedTo && all.some((t) => t.key === movedTo)) throw new AppError('TEMPLATE_MOVED', 'This design is now part of another template.', { movedTo });
      throw AppError.notFound('Template');
    }
    const defs = await this.definitions([found.templateVersionId]);
    return { ...found, definition: defs.get(found.templateVersionId) };
  }

  /** Real platform numbers for social proof (never fabricated). */
  async siteStats() {
    const [events, invitationsOpened, rsvps, templates, languages] = await Promise.all([
      this.prisma.event.count({ where: { deletedAt: null, status: { in: ['ACTIVE', 'COMPLETED', 'ARCHIVED'] } } }),
      this.prisma.invitation.count({ where: { openedAt: { not: null } } }),
      this.prisma.rSVP.count({ where: { status: { not: 'PENDING' } } }),
      this.prisma.template.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.language.count({ where: { enabled: true } }),
    ]);
    return { events, invitationsOpened, rsvps, templates, languages };
  }

  testimonials() {
    return this.prisma.testimonial.findMany({
      where: { published: true },
      select: { id: true, quote: true, authorName: true, location: true, eventLabel: true, rating: true },
      orderBy: { sortOrder: 'asc' },
      take: 12,
    });
  }

  /** Active public plans for pricing pages. WhatsApp allowances are listed only while WhatsApp sending is set up. */
  async plans() {
    return this.withoutUnusedWhatsApp(await this.activePlans('PLAN'));
  }

  /** Active add-ons, for the plans page and the dashboard (ADR-062). */
  async addOns() {
    return this.withoutUnusedWhatsApp(await this.activePlans('ADDON'));
  }

  private async withoutUnusedWhatsApp<T extends { features: Array<{ featureKey: string }> }>(plans: T[]): Promise<T[]> {
    const messaging = await this.settings.messaging();
    if (messaging.whatsappInvitations || messaging.whatsappReminders) return plans;
    return plans.map((p) => ({ ...p, features: p.features.filter((f) => f.featureKey !== FEATURE_KEYS.WHATSAPP_MESSAGES) }));
  }

  private activePlans(kind: 'PLAN' | 'ADDON') {
    return this.prisma.pricingPlan.findMany({
      where: { active: true, kind, visibility: 'PUBLIC' },
      select: {
        key: true,
        name: true,
        description: true,
        priceMinor: true,
        listPriceMinor: true,
        currency: true,
        interval: true,
        kind: true,
        badge: true,
        tagline: true,
        stackable: true,
        offeredTo: true,
        features: { select: { featureKey: true, enabled: true, limit: true } },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }
}
