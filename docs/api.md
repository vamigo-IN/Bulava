# API

Base URL `/api/v1`. OpenAPI UI is at `/api/docs` when `SWAGGER_ENABLED` is on (the default outside production).

## Conventions

**Envelope.** Every response body has the same outer shape:

```json
{ "success": true, "data": { } }
{ "success": false, "error": { "code": "INVITATION_EXPIRED", "message": "This invitation has expired." }, "requestId": "42" }
```

Validation errors add `error.details: [{ "path": "phone", "message": "Enter a valid phone number" }]`. Stack traces and internal messages never reach clients.

**Rules that apply to every route:**

- Mutations from browsers must send `X-Bulava-CSRF: 1`.
- Ids are UUIDs. A malformed id returns 404.
- Tenant resources are nested under `/events/:eventId`. Non-members get 404.
- Rate limits are 120 requests per minute per IP by default. Auth routes allow 10, guest invitation views 60, and RSVPs 20. Limits are stored in Redis.

## Error codes

| Code | HTTP | Meaning |
|---|---|---|
| VALIDATION_FAILED | 400 | Body or query failed the shared Zod schema |
| UNAUTHENTICATED / SESSION_EXPIRED / INVALID_CREDENTIALS | 401 | |
| FORBIDDEN / CSRF_REJECTED / FUNCTION_NOT_AUTHORIZED | 403 | |
| ACCOUNT_UNVERIFIED | 403 | a provisional (WhatsApp-only) account must be secured before it publishes, pays or invites ([authentication.md](authentication.md#quick-start-whatsapp-codes-and-provisional-accounts)) |
| NOT_FOUND / INVITATION_INVALID / EVENT_NOT_PUBLISHED | 404 | |
| CONFLICT / EMAIL_TAKEN / PHONE_TAKEN / SYSTEM_GROUP_PROTECTED / FUNCTION_CLOSED | 409 | |
| PHONE_OTP_UNAVAILABLE | 503 | WhatsApp codes need the WhatsApp Business integration and its authentication template |
| INVITATION_EXPIRED / INVITATION_REVOKED / INVITATION_USAGE_EXCEEDED | 410 | |
| ATTENDEE_LIMIT_EXCEEDED / RSVP_ANSWER_INVALID / INVALID_REFERENCE / INVALID_EVENT_TYPE | 400 | |
| PIN_REQUIRED / PIN_INVALID / OTP_REQUIRED / OTP_INVALID | 401 | guest verification |
| INVITATION_REQUIRED | 403 | private event without an invitation |
| PLAN_LIMIT_REACHED / PLAN_UPGRADE_REQUIRED | 402 | entitlement limits ([payments.md](payments.md)) |
| TEMPLATE_NOT_AVAILABLE / CUSTOMIZATION_INVALID / UPLOAD_REJECTED / COUPON_INVALID / PAYMENT_VERIFICATION_FAILED | 400 | |
| REGISTRATION_NOT_AVAILABLE / REGISTRATION_INVALID | 400 | [registration.md](registration.md) |
| REGISTRATION_CLOSED / REGISTRATION_FULL / ALREADY_REGISTERED / ALREADY_CHECKED_IN / MEDIA_NOT_READY | 409 | |
| UPLOADS_CLOSED | 403 | |
| MFA_REQUIRED | 403 | staff route without a second factor ([authentication.md](authentication.md)) |
| MFA_INVALID / MFA_CHALLENGE_EXPIRED | 401 | wrong code, or the sign-in step expired |
| MFA_ALREADY_ENABLED | 409 | |
| MFA_NOT_ENABLED / REMINDER_INVALID | 400 | |
| REMINDER_TOO_SOON | 409 | an RSVP reminder went out in the last 12 hours |
| GOOGLE_UNAVAILABLE | 404 | Google sign-in is not configured |
| GOOGLE_FAILED | 401 | the Google flow failed (state, token or unverified email) |
| GOOGLE_LINK_REQUIRED / GOOGLE_ALREADY_LINKED | 409 | an account with this email exists (sign in and link Google), or this Google account belongs to someone else |
| GOOGLE_UNLINK_BLOCKED | 400 | set a password before disconnecting Google |
| DOMAIN_INVALID | 400 | not a usable domain (IP, reserved or Bulava's own name) |
| DOMAIN_TAKEN | 409 | another event holds this verified domain ([custom-domains.md](custom-domains.md)) |
| DOMAIN_UNAVAILABLE | 503 | no certificate source for customer domains is configured |
| SUPER_ADMIN_PROTECTED | 409 | the Super Admin cannot be suspended or re-roled; the role is only handed over ([authorization.md](authorization.md#platform-roles)) |
| WHATSAPP_UNAVAILABLE | 503 | WhatsApp sending is not set up (Integrations) |
| PAGE_SLUG_TAKEN / PAGE_PROTECTED | 409 | another site page has this address; built-in pages keep their address and layout, stay published and can't be deleted |
| ORDER_NOT_PAYABLE | 409 | the order was refunded, cancelled or granted, its plan was retired, or its event deleted |
| CONSENT_REQUIRED | 400 | a new account through Google without the sign-up page's ticked box |
| RESTORE_EXPIRED | 410 | the one-use restore token was used or expired; sign in again |
| EMAIL_UNAVAILABLE | 503 | a console reply needs email to be set up (Integrations) |
| RATE_LIMITED | 429 | |
| PAYMENTS_UNAVAILABLE / SERVICE_UNAVAILABLE | 503 | |
| INTERNAL_ERROR | 500 | |

The web app maps codes to translation keys `error.<CODE>`.

## Typical host flow

```http
POST /api/v1/auth/email/start       {"email":"ananya@example.com"}
                                    → { method: "code", challengeToken, target, expiresAt, resendAfter }
                                      (or { method: "password" } for an account with a password)
POST /api/v1/auth/email/verify      {"challengeToken":"…","code":"123456"}   (signs in, or for a new address
                                    → { signupRequired: true, signupToken, target })
POST /api/v1/auth/email/signup      {"signupToken":"…","name":"Ananya","acceptTerms":true,"password":"…optional…"}
POST /api/v1/events                 {"typeKey":"WEDDING","title":"Ananya & Kabir Wedding","language":"hi",
                                     "details":{"partnerOne":"Ananya","partnerTwo":"Kabir"},"applyDefaults":false}
POST /api/v1/events/:id/groups      {"name":"Friends"}
POST /api/v1/events/:id/functions   {"name":"Sangeet","startsAt":"2026-12-14T19:00:00+05:30",
                                     "accessMode":"GROUP_RESTRICTED","audienceGroupIds":["<friends>"]}
POST /api/v1/events/:id/guests      {"name":"Rahul","phone":"98765 43210","groupIds":["<friends>"]}
PUT  /api/v1/events/:id/guests/:guestId/functions
                                    {"assignments":[{"functionId":"<vip-dinner>","guestLimit":3}]}
POST /api/v1/events/:id/invitations/bulk  {"guestIds":["…"]}
PATCH /api/v1/events/:id            {"status":"ACTIVE"}
```

Invitation responses include `url` (`${WEB_ORIGIN}/invite/<token>`). Creating an invitation is idempotent per guest and scope: it returns `{ created: false }` with the existing link.

## Quick start (preview before paying)

```http
POST /api/v1/public/quick-start      {"templateKey":"rose-arch-card","details":{"partnerOne":"Ananya","partnerTwo":"Kabir"},
                                      "date":"2026-12-14","phone":"98765 43210","acceptTerms":true,"whatsappUpdates":false}
→ 200 { user, event: { id, previewToken, previewUrl }, whatsappSent }   (sets the session cookies)
→ 200 { requiresOtp: true, target: "+91•••••3210" }                     (the number already has an account)
POST /api/v1/public/quick-start/verify  { …the same body, "code":"123456" }
GET  /api/v1/public/preview/:token   → while a draft: the invitation view with watermark: true (any access mode)
                                         once published: { published: true, event: { slug, status } } (the web app redirects to /e/<slug>)
POST /api/v1/events/:id/preview-token → { previewToken }               (replaces the host's preview link)
POST /api/v1/auth/phone/otp          {"phone":"98765 43210"}            → { sent: true, target, sendId, resendAfter }
POST /api/v1/auth/phone/status       {"sendId":"…"}                     → { delivery: sending | sent | delivered | read | failed | unknown }
POST /api/v1/auth/phone/verify       {"phone":"98765 43210","code":"123456"}  (a session, mfaRequired / restoreRequired,
                                                                          or { signupRequired, signupToken } for a new number)
POST /api/v1/auth/phone/signup       {"signupToken":"…","name":"Ananya","acceptTerms":true,"whatsappUpdates":false}
POST /api/v1/users/me/phone/code     → { sent, target, sendId, resendAfter }   (signed in: confirm the account's number)
POST /api/v1/users/me/phone/confirm  {"code":"123456"}
POST /api/v1/auth/claim              {"email":"ananya@example.com","password":"…optional…"}  (signed in; an account without an email)
                                     → { verificationRequired: true, challengeToken, … }
POST /api/v1/auth/claim/verify       {"challengeToken":"…","code":"123456"}   (adds the confirmed email, and the password if given)
PATCH /api/v1/users/me               {"name":"Ananya","phone":"98765 43210","whatsappUpdates":true}
```

A draft may select any template (`PUT /events/:id/design/website`): the preview shows a watermark when the plan does not cover it. Publishing (`PATCH /events/:id {"status":"ACTIVE"}`) is where the plan is checked (`402 PLAN_UPGRADE_REQUIRED`) and where a provisional account is refused (`403 ACCOUNT_UNVERIFIED`), as are orders, sending invitations and adding team members. See [authentication.md](authentication.md#quick-start-whatsapp-codes-and-provisional-accounts).

## Guest flow

```http
GET  /api/v1/public/invitations/:token
POST /api/v1/public/invitations/:token/rsvp
     {"responses":[{"functionId":"<wedding>","status":"ATTENDING","attendeeCount":2,"answers":{"meal":"veg"}},
                   {"functionId":"<sangeet>","status":"DECLINED"}],
      "message":"Congratulations!"}
```

The GET returns the event shell, the guest's name, and only the functions the guest may see. For each function it includes the attendee limit, RSVP state, and localized custom questions. The first GET marks the invitation `OPENED`. Every GET increments the token's use count, which is what enforces single-use links. Responses carry `Cache-Control: no-store` and `X-Robots-Tag: noindex`. Tokens are redacted from request logs.

## Other flows

| Flow | Routes | Docs |
|---|---|---|
| Events | `POST /events` `{ typeKey, title, details, language?, accessMode?, applyDefaults?, functionSlugs?, date? }` (the dashboard sends `PRIVATE_LINK`; `functionSlugs` keeps only some suggested functions; `date` is the main function's day, 10 am in the event's time zone), `GET /events` (each with `design`: the chosen website template, or null), `PATCH /events/:id` (publishing and the access mode may change together) | [architecture.md](architecture.md) |
| Design and templates | `GET /public/templates`, `GET/PUT /events/:id/design[/:output]`, `GET /events/:id/entitlements` | [templates.md](templates.md) |
| Public event pages | `GET /public/events/:slug`, `POST /public/events/:slug/pin`, `POST /public/events/:slug/register` | [registration.md](registration.md) |
| Registrations | `GET/PUT /events/:id/registration`, `GET /events/:id/registrations`, `POST /events/:id/registrations/:rid/decision` | [registration.md](registration.md) |
| Invitations by email and WhatsApp | `POST /events/:id/invitations/email`, `POST /events/:id/invitations/whatsapp`, `GET /events/:id/invitations/channels` | [notifications.md](notifications.md#whatsapp-business) |
| WhatsApp webhooks (public, provider-authenticated) | Meta: `GET /whatsapp/webhook` (verify token handshake), `POST /whatsapp/webhook` (`X-Hub-Signature-256`); GetGabs: `POST /whatsapp/getgabs?token=` (the console's webhook token; always 200 unless the token is wrong) | [notifications.md](notifications.md#whatsapp-business) |
| Photos | `/events/:id/album…` (the album, sub-albums, team uploads), `POST /events/:id/media/:itemId/{moderate,move}`, `/public/media-rooms/:code/{uploads,gallery}` | [media.md](media.md#the-event-album) |
| Sharing | `GET /events/:id/share-link`, `POST /events/:id/share-link/rotate`, `PUT /events/:id/share-link/expiry` | [authorization.md](authorization.md#link-modes-and-personal-modes) |
| Event team | `GET`/`POST /events/:id/members`, `PATCH`/`DELETE /events/:id/members/:memberId`, `POST /events/:id/members/invites/:inviteId/resend`, `DELETE /events/:id/members/invites/:inviteId`; the invited person: `GET /team-invites/:token`, `POST /team-invites/:token/{verify,accept,join}` (10 per minute) | [authorization.md](authorization.md#event-team) |
| Videos and cards | `GET/POST /events/:id/videos`, `…/:jobId/cancel`, `…/:jobId/download`, `GET /music` | [video-rendering.md](video-rendering.md) |
| Check-in | `/events/:id/check-ins/{lookup/:code,summary}`, `POST /events/:id/check-ins`, `GET`/`PUT /events/:id/check-ins/settings` (`{ entryPasses }`) | [qr-system.md](qr-system.md) |
| Payments | `POST /orders/quote` `{ planKey, couponCode? }` (the checkout's price breakdown: `{ plan, couponCode, priceMinor, discountMinor, totalMinor, currency, included }`, `400 COUPON_INVALID`), `POST /orders` `{ planKey, couponCode?, acceptTerms: true }` (plans for the account: one-time and yearly; `409 PLAN_ALREADY_ACTIVE` for a one-time plan the account has), `POST /events/:id/orders` (a one-time plan for one event), `POST /orders/:id/verify`, `GET /orders` (payment history), `GET /orders/:id` (status, the buyer's own orders), `POST /orders/:id/checkout` (retry or finish paying the same order), `POST /payments/razorpay/webhook` | [payments.md](payments.md#payment-status-page) |
| Account | The one sign-in form: `POST /auth/email/start` `{ email }` (`{ method: "password" }` or `{ method: "code", challengeToken, … }`), `POST /auth/email/code` `{ email }`, `POST /auth/email/verify` `{ challengeToken, code }` (a session, the two-step or restore step, or `{ signupRequired, signupToken, target }`), `POST /auth/email/signup` `{ signupToken, name, acceptTerms: true, password? }`, `POST /auth/email/password` `{ email, password }`; `POST /auth/signup` `{ name, email, password, acceptTerms: true }` then `POST /auth/signup/verify` `{ challengeToken, code }`; `POST /auth/login` answers `{ emailCodeRequired, challengeToken, target }` (then `POST /auth/login/email` `{ challengeToken, code }`) or `{ mfaRequired, challengeToken }`, and after the code may answer `{ restoreRequired, restoreToken, deleteAt }`; `POST /auth/email-code/resend` `{ challengeToken }`; `POST /auth/password/forgot` `{ email }` and `/auth/password/reset` `{ challengeToken, code, newPassword }`; `DELETE /users/me` `{ password }` or `{ confirm: "DELETE" }` (schedules erasure in 30 days); `POST /auth/restore` `{ token }` | [authentication.md](authentication.md#hosts-users) |
| Site pages and contact | public `GET /public/pages`, `GET /public/pages/:slug`, `POST /public/contact` (4 per 10 minutes per IP); staff `/admin/pages` (`page.manage`), `/admin/contact-messages` (`contact.manage`) | [below](#site-pages-and-the-contact-inbox) |
| Home page showcase | public `GET /public/showcase`; staff `GET /admin/showcase`, `PUT /admin/showcase/:section` (`showcase.manage`) | [below](#home-page-showcase) |
| Admin | `/admin/*` (see below for staff, settings and orders) | [template-studio.md](template-studio.md), [authorization.md](authorization.md#platform-roles) |
| Privacy | `GET /users/me/export`, `DELETE /users/me` | [security.md](security.md) |


## Digital cards

The public card editor's routes (no account; the card's token in `x-card-session`, an order's in `x-card-order`), the plan download (as many card designs as the plan includes, `cards.included`) and the console's routes are in [cards.md](cards.md#api). Every card download (`POST /public/cards/session/exports/:id/download`, `POST /public/cards/order/download`) takes `{ "as": "png" | "jpeg" | "pdf" }` (a JPEG when nothing is asked); a PDF comes only with a watermark-free card (`CARD_PDF_LOCKED` for the free one).

## Added in this release

| Area | Routes |
|---|---|
| Two-step sign-in | `POST /auth/login/mfa`; `GET /auth/mfa`; `POST /auth/mfa/setup`, `/auth/mfa/enable`, `/auth/mfa/disable`, `/auth/mfa/recovery-codes` |
| Stay, travel, seating | `GET /events/:id/logistics`; `PUT /events/:id/logistics/settings`; `PUT /events/:id/guests/:guestId/logistics`; `GET`/`PUT /events/:id/functions/:functionId/seating`; exports `travel`, `stays`, `seating`; guest `POST /public/invitations/:token/travel` |
| Live photo wall | `PATCH /events/:id/album` with `liveWallEnabled`; `POST /events/:id/album/wall/rotate`; public `GET /public/walls/:token` and `/qr.svg` |
| Reminders | `GET`/`PUT /events/:id/reminders`; `POST /events/:id/reminders/rsvp/send-now` |
| Google sign-in | `GET /auth/providers` (`google`, `phoneOtp`, `emailCodes`); `GET /auth/google/start?next=`; `GET /auth/google/callback` (a new person: `/login#google-signup=<token>&name=`); `POST /auth/google/signup` `{ signupToken, name, acceptTerms: true }`; `POST /auth/google/link`, `/auth/google/unlink`; `PUT /auth/password` (set or change) |
| Custom domains | `GET`/`PUT`/`DELETE /events/:id/domain`; `POST /events/:id/domain/check`; public `GET /public/domains/resolve?host=` |
| Design photos | `POST /events/:id/media/design-uploads` (signed upload for a photo placed in a template); `POST …/design-uploads/:itemId/complete`; `GET …/design-uploads/:itemId` (processing status). All need `event.update`. |
| One-time plans and add-ons (ADR-062) | public `GET /meta/plans` (public plans only), `GET /meta/add-ons`; `POST /orders/quote` and `POST /orders` take `quantity` (a stackable add-on) and `offerToken` (a hidden plan offered to this account), and quote `upgradeFrom` and `creditMinor` (a bigger plan costs the difference); `GET /orders/plan` (the account's plan, its add-ons and what they add up to, and `eventPlans`: plans bought or given for one event); `GET /events/:id/plan` (`event.read`: the plan the event runs on, `scope` ACCOUNT or EVENT, `complimentary`, the owner's `accountPlan`, add-ons, features and `usage` of each limit; ADR-066); `POST /orders/quote` and `POST /orders` take `eventId` (an add-on for that event's own plan, the owner's event); `POST /orders/offers` `{ planKey? }` (a 24-hour offer of a hidden plan for a first plan; `409 OFFER_NOT_AVAILABLE`). Errors: `ADDON_NEEDS_PLAN`, `ADDON_NOT_OFFERED`, `ADDON_ALREADY_OWNED`. Buying from an event needs `billing.manage` (the owner) |
| Own invitation link | `PATCH /events/:id` `{ slug }` (owner, `link.custom`; `409 SLUG_TAKEN`); public `GET /public/events/:oldSlug` answers `410 EVENT_MOVED` `{ slug }` |
| Stock images (ADR-064) | public `GET /public/stock/status` (`{ photo, illustration, credits }`); `GET /events/:id/stock?q=&kind=photo\|illustration&page=` and `POST /events/:id/stock` `{ id: "pexels:123" }` (a design photo; then `GET …/media/design-uploads/:itemId`), both `event.update`; card editor `GET`/`POST /public/cards/session/stock` (by card session; then `GET /public/cards/session/uploads/:id`). `503 STOCK_UNAVAILABLE` when switched off, not answering or over the library's budget |
| Template retirement (staff) | `GET /admin/templates?deleted=true`; `DELETE /admin/templates/:id` (soft delete); `POST /admin/templates/:id/restore` |
| Likes | public `GET /public/likes?keys=a,b` (at most 120 keys; `{ liked, counts }`, where a count is `null` while counts are hidden or below the minimum; `Cache-Control: private, no-store`); public `POST /public/templates/:key/like` `{ liked }` → `{ liked, likes }` (idempotent; a browser without an account gets the `bulava_vid` cookie on its first like; `RATE_LIMITED` when another browser on the same network liked that design today). [ADR-055](decisions.md#adr-055-hearts-on-designs-are-real-likes-the-super-admin-decides-when-counts-show-2026-10-10) |
| Card JSON import (staff) | `POST /admin/templates/import-card` `{ card, key?, name?, category?, create }` (`template.manage`): `create: false` returns `{ key, name, category, eventTypes, layers, standIns, warnings, issues, keyTaken }`; `create: true` also saves a draft template and returns its `template.id` (`CONFLICT` when the key is taken). [ADR-056](decisions.md#adr-056-card-json-becomes-a-canvas-template-draft-cards-carry-up-to-four-functions-2026-10-10) |
| Design JSON import (staff) | `POST /admin/templates/import` `{ design, key?, name?, category?, create }` (`template.manage`): reads a card's JSON (`canvas` and `elements`, as `import-card`) or a website's (`sections`, or `pages[].sections`) and says which in `kind`. `create: false` returns `{ kind, key, name, category, eventTypes, warnings, issues, keyTaken }` with a card's `layers` and `standIns`, or a website's `sections`, `fonts`, `repairs`, `photos`, `unknownBindings` and `standIns` (image files that need a host photo); JSON of neither shape is `VALIDATION_FAILED`. `create: true` also saves a draft template, audits `template.imported` and returns its `template.id` (`CONFLICT` when the key is taken). [template-studio.md](template-studio.md#importing-design-json) |
| Painted artwork | public `GET /public/template-assets/:assetId?w=` (302 to a signed URL for approved, licensed art in a published template; `Cache-Control: public, max-age=1800`); staff `POST /admin/assets/urls` `{ ids }` (signed preview URLs for Template Studio, `template.manage`) and `POST /admin/assets/:id/renditions` (re-make web renditions, `asset.manage`) |

### Super Admin, staff, settings and orders

Staff routes answer 404 to anyone whose role lacks the permission, so the admin surface is not advertised. Permissions per role: [authorization.md](authorization.md#platform-roles).

| Routes | Permission | Notes |
|---|---|---|
| `GET /admin/jobs?queue=&state=` | `admin.read` | Recent jobs across the BullMQ queues; payloads are never returned and failure text is redacted |
| `POST /admin/jobs/:queue/:jobId/retry`, `/requeue`, `/cancel` | `jobs.manage` | Retry failed jobs, promote delayed jobs immediately, or cancel waiting/delayed jobs (active video renders use their existing cancellation state). Every action is audited |
| `GET /admin/users?q=&role=&status=` | `admin.read` | `role` is a platform role, or `STAFF` for everyone but `USER` |
| `GET /admin/users/:id` | `admin.read` | profile: account, counts, events with their plan and the templates used, current paid access, sessions, last 40 audit entries; `orders` and payment totals only with `billing.read` (otherwise `null`) |
| `PATCH /admin/users/:id` `{ status?, platformRole? }` | `user.manage`; roles and staff accounts need `staff.manage` | `SUPER_ADMIN` is never assignable, and the Super Admin is protected (`SUPER_ADMIN_PROTECTED`) |
| `POST /admin/users/:id/sessions/revoke` | `user.manage` (staff: `staff.manage`) | signs the person out everywhere |
| `POST /admin/users/:id/mfa/reset` `{ password, code? }` | `staff.manage` | the caller confirms with their password and, if they use it, an authenticator code |
| `GET /admin/staff` | `staff.manage` | staff with their two-step status, and the permissions of every role |
| `POST /admin/staff/transfer-super-admin` `{ userId, password, code? }` | `staff.manage` | the caller becomes `PLATFORM_ADMIN` and the target `SUPER_ADMIN`, in one transaction |
| `POST /admin/users/:id/grants` `{ planKey, eventId?, note }` | `plan.grant` | complimentary upgrade: a zero-amount `ADMIN_GRANT` order with the same entitlements as a purchase; `eventId` for per-event plans only |
| `POST /admin/orders/:id/revoke` `{ note }` | `plan.grant` | ends a complimentary upgrade's entitlements now (409 if it was already revoked) |
| `GET /admin/orders?status=&kind=&q=&userId=` | `billing.read` | `status` also accepts `ABANDONED` (unpaid after an hour; `CREATED` then means within the first hour). Each order has a readable `state`; `totals` sums customer purchases by status |
| `POST /admin/orders/:id/refund` | `payment.refund` | purchases only; complimentary upgrades are revoked instead |
| `GET /admin/settings` | `settings.manage` | every group with its source (`admin`, `environment`, `default`), secret status (`set` and the last four characters, never the value) and last check; storage (read-only) |
| `PUT /admin/settings/:group` `{ value, secrets }` | `settings.manage` | groups `site`, `seo`, `tracking`, `code`, `payments`, `email`, `whatsapp`, `google`, `maps`, `domains`; the group is replaced whole. In `secrets` a string sets, `null` clears and a missing key keeps |
| `POST /admin/settings/checks/:target` `{ to? }` | `settings.manage` | live test of `payments`, `email` (sends a real email through the worker), `whatsapp` (GetGabs: the API key and each template; Meta: the token and number; `to` also sends the first template set, with sample details, through the worker), `google` (the client ID and secret at Google's token endpoint), `maps`, `domains` or `storage` |
| `POST /admin/settings/site-assets` `{ kind, contentType, sizeBytes }`, `POST …/site-assets/complete` `{ kind, storageKey }`, `DELETE …/site-assets/:kind` | `settings.manage` | logo, favicon and share image: a signed upload, then the stored object's type and size are checked before it is used |
| public `GET /public/site-config` | none | branding, SEO, trackers, header and footer code, and the extra CSP sources public pages need; never secrets. `Cache-Control: public, max-age=60` |
| public `GET /public/site-assets/:kind` | none | 302 to a signed URL of the logo, favicon or share image (signed per hour, so browsers can cache it) |

### Site pages and the contact inbox

| Routes | Permission | Notes |
|---|---|---|
| public `GET /public/pages` | none | published pages for the footer and sitemap: `slug`, `title`, `footerGroup` (`COMPANY`, `LEGAL` or null), `sortOrder`, `updatedAt` |
| public `GET /public/pages/:slug` | none | a published page: `title`, `description`, `layout` (`DOCUMENT`, `CARDS`, `CONTACT`) and `sections` `[{ heading, body }]`; 404 for drafts. The body markup and `{placeholders}` are parsed by `parsePageBody` in `@bulava/validation` |
| `GET /admin/pages`, `GET /admin/pages/:id` | `page.manage` | every page with its public `url` |
| `POST /admin/pages`, `PUT /admin/pages/:id` | `page.manage` | the whole page (`SitePageInputSchema`); built-in pages keep `slug` and `layout` and stay `PUBLISHED` (`PAGE_PROTECTED`) |
| `DELETE /admin/pages/:id` | `page.manage` | pages staff created only |
| public `POST /public/contact` `{ name, email, phone?, topic, message, website? }` | none | returns `{ reference }`. Saves the message and emails the support address (reply-to: the sender). `website` is a hidden field: when filled, nothing is saved |
| `GET /admin/contact-messages?status=&q=&cursor=` | `contact.manage` | 50 at a time, newest first; `q` matches the reference, name, email or text |
| `GET /admin/contact-messages/counts`, `GET /admin/contact-messages/:id` | `contact.manage` | counts by status; one message with its replies |
| `PATCH /admin/contact-messages/:id` `{ status?, note? }` | `contact.manage` | the note is internal and stays out of the audit log |
| `POST /admin/contact-messages/:id/replies` `{ body, resolve }` | `contact.manage` | emails the sender with their message quoted (reply-to: the support address) and keeps the reply; `EMAIL_UNAVAILABLE` until email is set up |
| `DELETE /admin/contact-messages/:id` | `contact.manage` | spam, or a sender's erasure request |

### Home page showcase

Which templates the home page's sections show, chosen in the console's Home page screen. Sections (`SHOWCASE_SECTIONS` in `@bulava/validation`): `hero` (1 website), `heroBack` (2), `scenes` (12), `collection` (24), `spotlight` (1), `videos` (3 films) and `cards` (24 canvas templates: the card gallery's Featured order). The site shows a section's picks first and fills the rest itself.

| Routes | Permission | Notes |
|---|---|---|
| public `GET /public/showcase` | none | `{ [section]: templateKeys[] }` for sections with picks, keeping only published templates that still fit (`Cache-Control: public, max-age=60`) |
| `GET /admin/showcase` | `showcase.manage` | every section (`max`, `fit`, the saved `templateKeys`, `updatedAt`), the published templates with the sections each fits, and the site's origin |
| `PUT /admin/showcase/:section` `{ templateKeys }` | `showcase.manage` | the section's picks in order, at most its `max`, each once; every key must be a published template that fits (`SHOWCASE_TEMPLATE_UNFIT`, with `details.keys`). `[]` hands the section back to the automatic choice. Audited as `admin.showcase_saved` |

`GET /public/templates` filters by `type`, `eventType`, `tag`, `tier`, `featured`, `q` and `keys` (comma-separated). It lists templates without their definitions, each with a `preview` (`colors`, `heroVariant`, `heroSection`, and `look`: templates sharing one are one design for different occasions, which galleries show once); `include=definition` adds them for at most 60 templates (`VALIDATION_FAILED` beyond, so narrow by type, event type or keys). `GET /public/templates/:key` returns one template with its definition.

`GET /users/me` also returns `hasPassword`, `googleLinked` and `mfaEnabled`. `PUT /events/:id/design/:output` and `POST /events/:id/videos` accept the wider customization (placed photos, font pairing, opening, effect, hidden sections) and reject photos that are not approved images of the event (`CUSTOMIZATION_INVALID`).

Details: [authentication.md](authentication.md), [logistics.md](logistics.md), [media.md](media.md#live-photo-wall), [notifications.md](notifications.md#automatic-reminders), [custom-domains.md](custom-domains.md), [templates.md](templates.md#customization).
