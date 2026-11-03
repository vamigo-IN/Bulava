import type { TemplateDefinition, ThemeColors } from '@bulava/template-schema';
import { cardPreview, posterPreview } from './template-previews';
import type { PublicShowcase, PublicSitePage, PublicSitePageLink } from '@bulava/validation';

const API = process.env.API_INTERNAL_URL || 'http://127.0.0.1:4000';

// A local API can be stopped while the web dev server is still running. Do not
// leave a page render or navigation waiting on a TCP timeout in that case.
// This is deliberately shorter than the middleware timeout: these calls have
// fallbacks, so showing the fallback is better than holding the UI hostage.
const SERVER_API_TIMEOUT_MS = Number(process.env.SERVER_API_TIMEOUT_MS || 2_500);

function requestSignal() {
  return AbortSignal.timeout(Number.isFinite(SERVER_API_TIMEOUT_MS) && SERVER_API_TIMEOUT_MS > 0 ? SERVER_API_TIMEOUT_MS : 2_500);
}

/**
 * Server-side API access for public/marketing pages. Uses Next's data cache
 * (`revalidate` seconds). Returns null instead of throwing so marketing pages
 * degrade gracefully if the API is briefly unavailable.
 *
 * `next build` pre-renders with the fallbacks and never calls the API: inside
 * a Docker image build the API's host name does not exist yet, and waiting on
 * it pushed pages past Next's 60-second limit. The pages fill in when they
 * first revalidate at runtime.
 */
export async function serverApi<T>(path: string, options: { revalidate?: number | false; headers?: Record<string, string> } = {}): Promise<T | null> {
  if (process.env.NEXT_PHASE === 'phase-production-build') return null;
  try {
    const res = await fetch(`${API}/api/v1${path}`, {
      headers: { accept: 'application/json', ...(options.headers ?? {}) },
      signal: requestSignal(),
      ...(options.revalidate === false ? { cache: 'no-store' as const } : { next: { revalidate: options.revalidate ?? 60 } }),
    });
    const body = (await res.json().catch(() => null)) as { success: boolean; data: T } | null;
    return body?.success ? body.data : null;
  } catch {
    return null;
  }
}

/** Published site pages for the footer and sitemap; the built-in ones while the API can't be reached (and at build time). */
export const FALLBACK_SITE_PAGES: PublicSitePageLink[] = [
  { slug: 'about', title: 'About Bulava', footerGroup: 'COMPANY', sortOrder: 0, updatedAt: '2026-10-07T00:00:00.000Z' },
  { slug: 'contact', title: 'Contact us', footerGroup: 'COMPANY', sortOrder: 1, updatedAt: '2026-10-07T00:00:00.000Z' },
  { slug: 'privacy', title: 'Privacy policy', footerGroup: 'LEGAL', sortOrder: 0, updatedAt: '2026-10-07T00:00:00.000Z' },
  { slug: 'terms', title: 'Terms of service', footerGroup: 'LEGAL', sortOrder: 1, updatedAt: '2026-10-07T00:00:00.000Z' },
  { slug: 'refund', title: 'Refund and cancellation policy', footerGroup: 'LEGAL', sortOrder: 2, updatedAt: '2026-10-07T00:00:00.000Z' },
  { slug: 'shipping', title: 'Shipping and delivery policy', footerGroup: 'LEGAL', sortOrder: 3, updatedAt: '2026-10-07T00:00:00.000Z' },
  { slug: 'cookies', title: 'Cookie policy', footerGroup: 'LEGAL', sortOrder: 4, updatedAt: '2026-10-07T00:00:00.000Z' },
  { slug: 'account-deletion', title: 'Account deletion policy', footerGroup: 'LEGAL', sortOrder: 5, updatedAt: '2026-10-07T00:00:00.000Z' },
  { slug: 'grievance-redressal', title: 'Grievance redressal', footerGroup: 'LEGAL', sortOrder: 6, updatedAt: '2026-10-07T00:00:00.000Z' },
];

export const getSitePages = () => serverApi<PublicSitePageLink[]>('/public/pages', { revalidate: 60 }).then((p) => (p?.length ? p : FALLBACK_SITE_PAGES));

/**
 * One published page. Unlike `serverApi`, an unreachable API throws instead of
 * reading as "not found", so a regeneration that fails keeps the last good
 * page rather than caching a 404 for a policy page.
 */
export async function getSitePage(slug: string): Promise<PublicSitePage | null> {
  const res = await fetch(`${API}/api/v1/public/pages/${encodeURIComponent(slug)}`, {
    headers: { accept: 'application/json' },
    next: { revalidate: 60 },
    signal: requestSignal(),
  });
  if (res.status === 404) return null;
  const body = (await res.json().catch(() => null)) as { success: boolean; data: PublicSitePage } | null;
  if (!res.ok || !body?.success) throw new Error(`Site page ${slug}: API answered ${res.status}`);
  return body.data;
}

export interface TemplateSummary {
  id: string;
  key: string;
  name: string;
  description: string | null;
  category: string;
  style: string | null;
  tier: 'FREE' | 'PREMIUM' | 'SIGNATURE';
  badge: 'NEW' | 'POPULAR' | 'BESTSELLER' | null;
  featured: boolean;
  tags: string[];
  eventTypes: string[];
  languages: string[];
  outputs: Array<'WEBSITE' | 'VIDEO' | 'DIGITAL_CARD'>;
  templateVersionId: string;
  /** What a card shows without the definition: the theme's colours, the hero section's variant and kind ("canvas" templates also make digital cards). */
  /** `look`: one design for several occasions shares it (lib/template-looks shows each once). */
  /** `card`: the template makes a digital card (a canvas opening, or a card it draws itself: the Signature 3D venue cards). */
  preview?: { colors: ThemeColors | null; heroVariant: string | null; heroSection?: string | null; look?: string | null; card?: boolean };
  /** Lists leave definitions out (they run to megabytes); single templates and `keys` lists carry them. */
  definition?: TemplateDefinition;
}

export interface Plan {
  key: string;
  name: string;
  description: string | null;
  priceMinor: number;
  /** The usual price, shown struck through beside the offer price (ADR-067); null: no offer. */
  listPriceMinor?: number | null;
  currency: string;
  interval: 'ONE_TIME' | 'YEAR';
  /** A tier (the account's plan) or an add-on bought on top of one (ADR-062). */
  kind?: 'PLAN' | 'ADDON';
  /** A ribbon on the card ("Most popular"). */
  badge?: string | null;
  /** What sets it apart, in a few words ("+ MP4 video"). */
  tagline?: string | null;
  /** An add-on bought more than once. */
  stackable?: boolean;
  /** The plans an add-on is offered to; empty: every paid plan. */
  offeredTo?: string[];
  features: Array<{ featureKey: string; enabled: boolean; limit: number | null }>;
}

export interface SiteStats {
  events: number;
  invitationsOpened: number;
  rsvps: number;
  templates: number;
  languages: number;
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName: string;
  location: string | null;
  eventLabel: string | null;
  rating: number;
}

/** Every published template, without definitions. */
export const getTemplates = (compact = false) => serverApi<TemplateSummary[]>(`/public/templates${compact ? '?compact=true' : ''}`).then((t) => t ?? []);

/** The blank canvas and its film (ADR-063): offered by the design page and the editors, never shown in galleries. */
export const isBlankTemplate = (t: { tags: string[] }) => t.tags.includes('blank');

/** Definitions for a few templates (the API serves at most 60 at a time). */
export async function getTemplateDefinitions(keys: string[]): Promise<Map<string, TemplateDefinition>> {
  const out = new Map<string, TemplateDefinition>();
  for (let i = 0; i < keys.length; i += 60) {
    const batch = keys.slice(i, i + 60);
    const list = await serverApi<TemplateSummary[]>(`/public/templates?include=definition&keys=${batch.map(encodeURIComponent).join(',')}`);
    for (const t of list ?? []) if (t.definition) out.set(t.key, t.definition);
  }
  return out;
}

/** Can a gallery show this template from its pre-rendered image (lib/template-previews)? */
const hasImage = (t: TemplateSummary) => (t.outputs.includes('WEBSITE') ? cardPreview(t.key) !== null : posterPreview(t.key) !== null);

/**
 * Templates for galleries: every one, with definitions only for the few that
 * must be drawn live because no pre-rendered image exists yet (new in the
 * Studio, or not yet photographed).
 */
export async function getGalleryTemplates(compact = false): Promise<TemplateSummary[]> {
  const list = (await getTemplates(compact)).filter((t) => !isBlankTemplate(t));
  const live = list.filter((t) => !hasImage(t)).map((t) => t.key);
  if (!live.length) return list;
  const defs = await getTemplateDefinitions(live.slice(0, 120));
  return list.map((t) => (defs.has(t.key) ? { ...t, definition: defs.get(t.key)! } : t));
}
export const getTemplate = (key: string) => serverApi<TemplateSummary>(`/public/templates/${encodeURIComponent(key)}`);

/** A template key as the catalog writes them (a keeper read from the API must look like one before it is a redirect). */
const TEMPLATE_KEY = /^[a-z0-9][a-z0-9-]{0,79}$/;

/**
 * The template kept in place of a retired lookalike (ADR-084): the API answers a retired key with 404
 * `TEMPLATE_MOVED` and `details.movedTo` while the keeper is published. Null for any other answer, so
 * the caller's page reads as not found.
 */
export async function templateMovedTo(key: string): Promise<string | null> {
  if (process.env.NEXT_PHASE === 'phase-production-build') return null;
  try {
    const res = await fetch(`${API}/api/v1/public/templates/${encodeURIComponent(key)}`, {
      headers: { accept: 'application/json' },
      next: { revalidate: 60 },
      signal: requestSignal(),
    });
    if (res.status !== 404) return null;
    const body = (await res.json().catch(() => null)) as { error?: { code?: string; details?: { movedTo?: unknown } } } | null;
    const moved = body?.error?.code === 'TEMPLATE_MOVED' ? body.error.details?.movedTo : null;
    return typeof moved === 'string' && TEMPLATE_KEY.test(moved) && moved !== key ? moved : null;
  } catch {
    return null;
  }
}

/**
 * One template for a cached page (the template page): null only when the API says there is no such
 * template, an error when it cannot be reached, so a regeneration that fails keeps the last good page
 * instead of caching a 404 (as getSitePage does).
 */
export async function getTemplateOrThrow(key: string): Promise<TemplateSummary | null> {
  if (process.env.NEXT_PHASE === 'phase-production-build') return null;
  const res = await fetch(`${API}/api/v1/public/templates/${encodeURIComponent(key)}`, {
    headers: { accept: 'application/json' },
    next: { revalidate: 60 },
    signal: requestSignal(),
  });
  if (res.status === 404) return null;
  const body = (await res.json().catch(() => null)) as { success: boolean; data: TemplateSummary } | null;
  if (!res.ok || !body?.success) throw new Error(`Template ${key}: API answered ${res.status}`);
  return body.data;
}
export const getPlans = () => serverApi<Plan[]>('/meta/plans', { revalidate: 300 }).then((p) => p ?? []);
/** Add-ons: one thing more for a plan, bought on its own (ADR-062). */
export const getAddOns = () => serverApi<Plan[]>('/meta/add-ons', { revalidate: 300 }).then((p) => p ?? []);
export const getStats = () => serverApi<SiteStats>('/public/site-stats', { revalidate: 300 });
export const getTestimonials = () => serverApi<Testimonial[]>('/public/testimonials', { revalidate: 300 }).then((t) => t ?? []);
/** The templates staff chose for the home page's sections and the card gallery (console: Home page); sections without picks are left out. */
export const getShowcase = () => serverApi<PublicShowcase>('/public/showcase', { revalidate: 60 }).then((s) => s ?? {});

export function formatInr(minor: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(minor / 100);
}

/** Price label for a template tier: the first plan whose designs include it (admin-managed plans). */
export function tierPrice(tier: TemplateSummary['tier'], plans: Plan[]): string | null {
  if (tier === 'FREE') return null;
  const rank = tier === 'SIGNATURE' ? 2 : 1;
  const plan = plans
    .filter((p) => p.priceMinor > 0 && (p.features.find((f) => f.featureKey === 'templates.maxTier')?.limit ?? 0) >= rank)
    .sort((a, b) => a.priceMinor - b.priceMinor)[0];
  return plan ? formatInr(plan.priceMinor) : null;
}
