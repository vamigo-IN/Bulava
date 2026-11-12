/** Shapes returned by the admin API (dates arrive as ISO strings). */

export type PlatformPermission =
  | 'admin.read'
  | 'jobs.manage'
  | 'template.manage'
  | 'asset.manage'
  | 'pricing.manage'
  | 'user.manage'
  | 'content.manage'
  | 'page.manage'
  | 'showcase.manage'
  | 'contact.manage'
  | 'media.moderate'
  | 'billing.read'
  | 'cards.view'
  | 'cards.manage'
  | 'payment.refund'
  | 'plan.grant'
  | 'settings.manage'
  | 'staff.manage'
  | 'preview.work'
  | 'preview.manage';
export type PlatformRole = 'USER' | 'PREVIEW_PROVIDER' | 'SUPPORT' | 'CONTENT_MANAGER' | 'FINANCE_MANAGER' | 'PLATFORM_ADMIN' | 'SUPER_ADMIN';
/** Roles the Super Admin can give; SUPER_ADMIN itself is handed over, never assigned. */
export const ASSIGNABLE_ROLES: PlatformRole[] = ['USER', 'PREVIEW_PROVIDER', 'SUPPORT', 'CONTENT_MANAGER', 'FINANCE_MANAGER', 'PLATFORM_ADMIN'];
/** Most senior first. */
export const ROLE_RANK: Record<PlatformRole, number> = { SUPER_ADMIN: 0, PLATFORM_ADMIN: 1, FINANCE_MANAGER: 2, CONTENT_MANAGER: 3, SUPPORT: 4, PREVIEW_PROVIDER: 5, USER: 6 };

// ─────────── The preview desk (ADR-076) ───────────

export type PreviewStatus = 'NEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'SENT' | 'CHANGES_REQUESTED' | 'OWNED' | 'CLOSED' | 'CANCELLED';
export type PreviewKind = 'WEBSITE' | 'CARD' | 'FILM';

export interface PreviewRow {
  id: string;
  reference: string;
  status: PreviewStatus;
  source: 'WEBSITE' | 'STAFF';
  name: string;
  title: string;
  eventTypeKey: string;
  date: string | null;
  city: string | null;
  wants: PreviewKind[];
  templateKey: string | null;
  assignee: { id: string; name: string } | null;
  items: number;
  views: number;
  lastViewedAt: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PreviewDetail {
  id: string;
  reference: string;
  status: PreviewStatus;
  source: 'WEBSITE' | 'STAFF';
  customer: { name: string; phone: string; email: string | null };
  celebration: {
    eventTypeKey: string;
    eventTypeName: string;
    detailsSchemaKey: string | null;
    title: string;
    details: Record<string, string>;
    date: string | null;
    venue: string | null;
    city: string | null;
    functions: Array<{ name: string; date?: string; time?: string; venue?: string }>;
    language: string;
  };
  wants: PreviewKind[];
  template: { key: string; name: string } | null;
  notes: string | null;
  assignee: { id: string; name: string } | null;
  offer: { planKey: string | null; couponCode: string | null; plans: Array<{ key: string; name: string; priceMinor: number; visibility: 'PUBLIC' | 'HIDDEN' }> };
  link: { path: string; url: string } | null;
  items: Array<{ id: string; kind: PreviewKind; status: 'DRAFT' | 'SHARED' | 'WITHDRAWN'; templateKey: string; templateName: string; sharedAt: string | null; view: string | null }>;
  views: number;
  sentAt: string | null;
  ownedAt: string | null;
  createdAt: string;
  activity: Array<{ id: string; kind: string; text: string | null; at: string; actor: string | null }>;
}

export interface PreviewProvider {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: string;
  createdAt: string;
  twoStep: boolean;
  open: number;
  owned: number;
}

export interface Me {
  id: string;
  name: string;
  email: string | null;
  platformRole: PlatformRole;
  platformPermissions: PlatformPermission[];
  mfaEnabled: boolean;
  /** This session passed two-step sign-in. */
  mfaVerified: boolean;
  /** Staff must pass two-step sign-in before admin routes answer. */
  mfaRequired: boolean;
}

export interface MfaStatus {
  enabled: boolean;
  enabledAt: string | null;
  recoveryCodesRemaining: number;
  requiredForStaff: boolean;
  sessionVerified: boolean;
}

export interface AdminStats {
  users: number;
  events: number;
  activeEvents: number;
  invitations: number;
  rsvps: number;
  videosGenerated: number;
  renderFailures: number;
  mediaUploads: number;
  storageBytes: number;
  revenueMinor: number;
  orders: number;
  conversion: number;
  popularTemplates: Array<{ name: string; key: string; count: number }>;
  popularLanguages: Array<{ language: string; count: number }>;
  queues: QueueCounts;
}

export type QueueCounts = Record<string, Partial<Record<'waiting' | 'active' | 'completed' | 'failed' | 'delayed', number>>>;

export type AdminJobState = 'waiting' | 'active' | 'delayed' | 'failed' | 'completed';
export interface AdminQueueJob {
  id: string;
  queue: string;
  name: string;
  state: AdminJobState;
  createdAt: string;
  processedAt: string | null;
  finishedAt: string | null;
  attemptsMade: number;
  maxAttempts: number;
  error: string | null;
}

export type TemplateStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED' | 'ARCHIVED';
export type TemplateType = 'WEBSITE' | 'VIDEO' | 'DIGITAL_CARD' | 'EMAIL' | 'SOCIAL';
export type TemplateTier = 'FREE' | 'PREMIUM' | 'SIGNATURE';

export interface TemplateVersionSummary {
  id: string;
  version: number;
  status: TemplateStatus;
  publishedAt: string | null;
  createdAt: string;
  type?: TemplateType;
  changelog?: string | null;
}

export interface AdminTemplate {
  id: string;
  key: string;
  name: string;
  description: string | null;
  category: string;
  style: string | null;
  tier: TemplateTier;
  badge: 'NEW' | 'POPULAR' | 'BESTSELLER' | null;
  featured: boolean;
  sortOrder: number;
  eventTypes: string[];
  languages: string[];
  outputs: TemplateType[];
  tags: string[];
  status: TemplateStatus;
  currentVersionId: string | null;
  /** Real likes from visitors and customers (ADR-055). */
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  versions: TemplateVersionSummary[];
}

export interface TemplateDetail {
  template: AdminTemplate;
  working: TemplateVersionSummary & { definition: unknown; type: TemplateType };
  usage: number;
}

export interface CheckReport {
  ok: boolean;
  issues: Array<{ path: string; message: string }>;
  licenseIssues: Array<{ assetId: string; message: string }>;
  matrix: Array<{ case: string; empty: string[]; long: string[]; contrast?: string[]; durationSec?: number }>;
}

export interface License {
  id: string;
  licenseType: string;
  provider: string;
  source: string | null;
  purchaseReference: string | null;
  commercialUse: boolean;
  onDemandUse: boolean;
  socialMediaUse: boolean;
  attributionRequired: boolean;
  attributionText: string | null;
  expiresAt: string | null;
}

export type AssetStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'ARCHIVED';

export interface Asset {
  id: string;
  name: string;
  type: 'IMAGE' | 'VIDEO' | 'SVG' | 'AUDIO' | 'FONT' | 'LOTTIE';
  category: string;
  tags: string[];
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  status: AssetStatus;
  createdAt: string;
  license: License | null;
  previewUrl: string;
  usage: number;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string | null;
  durationSeconds: number;
  collection: 'ORIGINAL' | 'LICENSED';
  status: AssetStatus;
  createdAt: string;
  license: License;
  previewUrl: string;
}

export interface LicenseAlert {
  licenseId: string;
  provider: string;
  expiresAt: string;
  expired: boolean;
  assets: Array<{ id: string; name: string; templates: Array<{ id: string; key: string; name: string; status: TemplateStatus }> }>;
  music: Array<{ id: string; title: string }>;
}

export interface PlanFeature {
  id: string;
  featureKey: string;
  enabled: boolean;
  limit: number | null;
}

export interface Plan {
  id: string;
  key: string;
  name: string;
  description: string | null;
  priceMinor: number;
  /** The usual price shown struck through beside the price (an offer, ADR-067); null: no offer. */
  listPriceMinor: number | null;
  currency: string;
  interval: string;
  active: boolean;
  sortOrder: number;
  /** PLAN (a tier) or ADDON (bought on top of a plan; ADR-062). */
  kind: 'PLAN' | 'ADDON';
  visibility: 'PUBLIC' | 'HIDDEN';
  badge: string | null;
  tagline: string | null;
  stackable: boolean;
  offeredTo: string[];
  features: PlanFeature[];
}

export interface Coupon {
  id: string;
  code: string;
  percentOff: number | null;
  amountOffMinor: number | null;
  maxRedemptions: number | null;
  redemptions: number;
  validFrom: string | null;
  validUntil: string | null;
  active: boolean;
  createdAt: string;
}

export type OrderStatus = 'CREATED' | 'PAID' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
/** What a payment means to a reader: complimentary, awaiting payment, abandoned checkout… */
export type PaymentState = OrderStatus | 'COMPLIMENTARY' | 'REVOKED' | 'AWAITING_PAYMENT' | 'ABANDONED' | 'PAID_WITH_COUPON';

export interface OrderPayment {
  provider: string;
  providerPaymentId: string;
  status: string;
  amountMinor: number;
  verifiedAt: string | null;
  createdAt?: string;
}

export interface Order {
  id: string;
  kind: 'PURCHASE' | 'ADMIN_GRANT';
  eventId: string | null;
  eventTitle: string | null;
  amountMinor: number;
  currency: string;
  status: OrderStatus;
  state: PaymentState;
  note: string | null;
  /** Who gave a complimentary upgrade. */
  grantedBy: string | null;
  providerOrderId: string | null;
  createdAt: string;
  plan: { key: string; name: string };
  user: { id: string; email: string | null; name: string };
  coupon: { code: string } | null;
  payments: OrderPayment[];
}

export interface OrdersResponse {
  orders: Order[];
  /** Customer purchases by status (complimentary upgrades are not revenue). */
  totals: Partial<Record<OrderStatus, { count: number; amountMinor: number }>>;
}

/** PENDING_DELETION: the owner deleted the account and can still restore it by signing in. */
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED' | 'PENDING_DELETION';

export interface AdminUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: UserStatus;
  platformRole: PlatformRole;
  totpEnabledAt: string | null;
  createdAt: string;
  _count: { ownedEvents: number; orders: number };
}

export interface UserProfile {
  user: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    status: UserStatus;
    platformRole: PlatformRole;
    locale: string | null;
    emailVerifiedAt: string | null;
    phoneVerifiedAt: string | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    googleLinked: boolean;
    mfaEnabled: boolean;
    lastActiveAt: string | null;
  };
  summary: {
    events: number;
    guests: number;
    invitations: number;
    photos: number;
    videos: number;
    /** Only for staff who can see billing. */
    paidOrders?: number;
    totalPaidMinor?: number;
    currency?: string;
    accountPlan: string | null;
  };
  events: Array<{
    id: string;
    title: string;
    typeKey: string;
    status: string;
    slug: string | null;
    createdAt: string;
    counts: { guests: number; invitations: number; videoJobs: number; functions: number; photos: number };
    plan: string;
    templates: Array<{ output: string; key: string; name: string; tier: TemplateTier; version: number; chosenAt: string }>;
    videos: Array<{ template: string; status: string; createdAt: string }>;
    domain: { hostname: string; status: string } | null;
  }>;
  memberships: Array<{ role: string; event: { id: string; title: string; status: string } }>;
  entitlements: Array<{
    featureKey: string;
    enabled: boolean;
    limit: number | null;
    used: number;
    eventId: string | null;
    eventTitle: string | null;
    sourceType: string;
    validFrom: string;
    validUntil: string | null;
    active: boolean;
  }>;
  /** Null for staff without billing access. */
  orders: Array<{
    id: string;
    kind: Order['kind'];
    plan: { key: string; name: string };
    eventId: string | null;
    eventTitle: string | null;
    amountMinor: number;
    currency: string;
    status: OrderStatus;
    state: PaymentState;
    coupon: string | null;
    note: string | null;
    grantedBy: string | null;
    providerOrderId: string | null;
    createdAt: string;
    payments: OrderPayment[];
  }> | null;
  sessions: Array<{ id: string; createdAt: string; lastUsedAt: string | null; userAgent: string | null; ipAddress: string | null; mfa: boolean }>;
  activity: Array<{ id: string; action: string; actorId: string | null; byThisUser: boolean; targetType: string; result: string; createdAt: string; ipAddress: string | null }>;
}

export interface StaffOverview {
  people: Array<{ id: string; name: string; email: string | null; status: UserStatus; platformRole: PlatformRole; mfaEnabled: boolean; createdAt: string }>;
  staffMfaRequired: boolean;
  /** Permissions each role carries. */
  roles: Record<PlatformRole, PlatformPermission[]>;
}

// ───── Site settings ─────

export type SettingGroup = 'site' | 'seo' | 'tracking' | 'code' | 'payments' | 'email' | 'whatsapp' | 'google' | 'maps' | 'domains' | 'cards' | 'likes' | 'stock';

export interface SettingCheckStep {
  label: string;
  /** true passed, false failed, null information. */
  ok: boolean | null;
  detail?: string;
}

export interface SettingCheckResult {
  ok: boolean;
  steps: SettingCheckStep[];
  checkedAt: string;
}

export interface SettingGroupView<V = Record<string, unknown>> {
  value: V;
  secrets: Record<string, { set: boolean; hint: string | null }>;
  /** admin: saved in the console; environment: server variables until the first save; default: nothing set. */
  source: 'admin' | 'environment' | 'default';
  updatedAt: string | null;
  updatedBy: string | null;
  lastCheck: SettingCheckResult | null;
  /** Stored values that no longer pass validation. */
  ignored: string[];
}

export interface SettingsOverview {
  groups: Record<SettingGroup, SettingGroupView>;
  storage: {
    configured: boolean;
    endpoint?: string;
    publicEndpoint?: string;
    bucket?: string;
    region?: string;
    accessKeyHint?: string | null;
    source: 'environment';
    lastCheck: SettingCheckResult | null;
  };
  origins: {
    web: string;
    paymentsWebhook: string;
    /** Meta's Cloud API webhook. */
    whatsappWebhook: string;
    /** GetGabs' webhook, without its token (which follows). */
    getgabsWebhook: string;
    /** Where Google returns after "Continue with Google". */
    googleRedirect: string;
  };
  assetPreviews: Record<'logo' | 'favicon' | 'ogImage', string | null>;
}

export interface ModerationItem {
  id: string;
  eventTitle: string;
  roomName: string;
  uploaderName: string | null;
  createdAt: string;
  thumbUrl: string | null;
}

export interface FailedRender {
  id: string;
  eventId: string;
  error: string | null;
  attempts: number;
  createdAt: string;
  templateVersion: { template: { name: string } };
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName: string;
  location: string | null;
  eventLabel: string | null;
  rating: number;
  consentAt: string;
  published: boolean;
  sortOrder: number;
}

/** A home page section whose templates staff choose (Home page screen). */
export type ShowcaseSectionKey = 'hero' | 'heroBack' | 'scenes' | 'stages' | 'collection' | 'spotlight' | 'videos' | 'cards';

export interface ShowcaseCandidate {
  key: string;
  name: string;
  category: string;
  tier: TemplateTier;
  badge: string | null;
  featured: boolean;
  /** The sections this published template can appear in. */
  fits: ShowcaseSectionKey[];
  colors: Record<string, string> | null;
}

export interface AdminShowcase {
  sections: Array<{ section: ShowcaseSectionKey; max: number; fit: 'website' | 'stage' | 'video' | 'card'; templateKeys: string[]; updatedAt: string | null }>;
  /** Every published template. */
  templates: ShowcaseCandidate[];
  siteOrigin: string;
}

/** A site page (About, Contact, the policies, pages staff add). */
export interface SitePage {
  id: string;
  slug: string;
  title: string;
  description: string;
  layout: 'DOCUMENT' | 'CARDS' | 'CONTACT';
  status: 'DRAFT' | 'PUBLISHED';
  /** Built-in: the address and layout are fixed, it stays published and can't be deleted. */
  system: boolean;
  footerGroup: 'COMPANY' | 'LEGAL' | null;
  sortOrder: number;
  sections: Array<{ heading: string; body: string }>;
  publishedAt: string | null;
  updatedAt: string;
  createdAt: string;
  /** Its address on the public site. */
  url: string;
}

export type ContactStatus = 'NEW' | 'OPEN' | 'RESOLVED' | 'SPAM';
export type ContactTopic = 'GENERAL' | 'EVENT_HELP' | 'BILLING' | 'PARTNERSHIP' | 'PRIVACY' | 'FEEDBACK';

export interface ContactMessageSummary {
  id: string;
  reference: string;
  name: string;
  email: string;
  topic: ContactTopic;
  status: ContactStatus;
  preview: string;
  replies: number;
  repliedAt: string | null;
  createdAt: string;
}

export interface ContactMessageDetail {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string | null;
  topic: ContactTopic;
  message: string;
  status: ContactStatus;
  note: string | null;
  handledByName: string | null;
  repliedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  replies: Array<{ id: string; body: string; createdAt: string; sentByName: string | null }>;
}

export interface AuditEntry {
  id: string;
  actorType: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  eventId: string | null;
  result: string;
  metadata: unknown;
  ipAddress: string | null;
  createdAt: string;
}

export interface EventTypeOption {
  key: string;
  name: string;
}

// ─────────────────────────── Digital cards ───────────────────────────

export interface CardStats {
  days: number;
  settings: { enabled: boolean; priceMinor: number; planDownloads: boolean };
  funnel: { templatesSelected: number; editorsOpened: number; cardsCreated: number; downloadDialogs: number; freeDownloads: number; paymentsStarted: number; purchases: number };
  totals: { newLeads: number; totalLeads: number; consentedLeads: number; freeImages: number; planDownloads: number; revenueMinor: number; pendingOrders: number };
  conversion: { createdToFree: number; createdToPaid: number; freeToPaid: number; checkoutToPaid: number };
  failures: { payments: number; exports: number; emails: number };
  daily: Array<{ day: string; created: number; free: number; paid: number; revenueMinor: number }>;
  templates: Array<{ templateKey: string; name: string; category: string | null; created: number; free: number; paid: number }>;
}

export interface CardLeadRow {
  id: string;
  phone: string;
  countryCode: string;
  name: string | null;
  email: string | null;
  offers: boolean;
  lastChoice: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  cards: number;
  freeDownloads: number;
  purchases: number;
}

export interface CardLeadsResponse {
  total: number;
  page: number;
  pageSize: number;
  leads: CardLeadRow[];
}

export interface CardLeadDetail {
  id: string;
  phoneE164: string;
  countryCode: string;
  nationalNumber: string;
  name: string | null;
  email: string | null;
  offers: boolean;
  marketingConsentAt: string | null;
  marketingWithdrawnAt: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  consents: Array<{ id: string; kind: string; granted: boolean; version: string; source: string | null; createdAt: string }>;
  sessions: Array<{ id: string; templateKey: string; format: string; eventType: string; createdAt: string; customizedAt: string | null; lastSeenAt: string }>;
  orders: Array<{ id: string; reference: string; status: string; amountMinor: number; createdAt: string; paidAt: string | null; emailStatus: string; templateKey: string }>;
  events: Array<{ type: string; templateKey: string | null; createdAt: string; meta: unknown }>;
}

export interface CardOrderRow {
  id: string;
  reference: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'REFUNDED';
  amountMinor: number;
  currency: string;
  name: string;
  email: string;
  phoneE164: string;
  templateKey: string;
  format: string;
  emailStatus: 'NONE' | 'QUEUED' | 'SENT' | 'FAILED';
  createdAt: string;
  paidAt: string | null;
  providerPaymentId: string | null;
  failureReason: string | null;
}

export interface CardOrdersResponse {
  total: number;
  page: number;
  pageSize: number;
  totals: Partial<Record<CardOrderRow['status'], { count: number; amountMinor: number }>>;
  orders: CardOrderRow[];
}

export interface CardOrderDetail extends CardOrderRow {
  providerOrderId: string | null;
  termsAcceptedAt: string;
  emailError: string | null;
  emailedAt: string | null;
  refundedAt: string | null;
  orderUrl: string | null;
  exports: Array<{ id: string; status: string; attempts: number; error: string | null; readyAt: string | null; downloads: number; firstDownloadedAt: string | null; expiresAt: string | null; createdAt: string }>;
  events: Array<{ type: string; createdAt: string; meta: unknown }>;
  lead: { id: string; phoneE164: string; marketingConsentAt: string | null; marketingWithdrawnAt: string | null };
}
