# StayNest — Public Website SEO, Sitemap & Performance Guide

> **Scope Notice:** StayNest currently runs as a Phase 02 frontend demo powered by mock repositories. Search-engine indexability, metadata, sitemaps, and structured data describe the demonstration catalog and do not imply live inventory, Google indexing, or commercial ranking outcomes.

---

## 1. Base URL Configuration

Centralized in [`src/lib/config/seo.ts`](../../src/lib/config/seo.ts) via `getSiteUrl()`:

1. **Primary Environment Variable:** `NEXT_PUBLIC_SITE_URL` (e.g., `https://staynest.example.com`). Normalized to origin (`protocol + host`), trimming trailing whitespace or slashes.
2. **Hosting Platform Fallback:** Uses `VERCEL_PROJECT_PRODUCTION_URL` or `VERCEL_URL` (prefixed with `https://`) if present and `NEXT_PUBLIC_SITE_URL` is unset.
3. **Environment-Safe Fallbacks:**
   - `NODE_ENV === "development"` → `http://localhost:3000`
   - Production / preview builds without env configuration → `https://staynest.example` (never hardcodes `localhost` as the production canonical origin).

Root layout [`src/app/layout.tsx`](../../src/app/layout.tsx) sets `metadataBase: new URL(getSiteUrl())`.

---

## 2. Metadata & Canonical Rules

All public routes use centralized builders in `src/lib/config/seo.ts`:

- **`buildPublicMetadata()`**:
  - Sets unique `<title>` (`%s | StayNest` template, or explicit homepage absolute title).
  - Sets concise meta `description` grounded strictly in actual route/mock content.
  - Sets `alternates.canonical` pointing cleanly to the route path (e.g., `/properties`, `/properties/:slug`, `/terms`).
  - Query-string filter/search/sort variations on `/properties` and `?moveInDate=` contexts retain the base canonical URL (`/properties` or `/properties/:slug`), preventing duplicate-content index bloat.
  - Configures Open Graph (`type: "website"`, `locale: "en_IN"`, `siteName: "StayNest"`, `url`, `images`) and Twitter/X (`summary_large_image`).
- **Dynamic Detail Routes:**
  - `/properties/[slug]` uses `generateMetadata` via `publicPropertyService.getPropertyBySlug(slug)` to build property-specific titles, descriptions, canonicals, and Open Graph cover images.
  - `/properties/[slug]/rooms/[roomCategorySlug]` uses `generateMetadata` via `publicPropertyService.getRoomCategoryBySlug(...)` to include sharing type, cooling, occupancy unit, and starting monthly rent without fabricating availability.
  - Unknown property or room slugs return `buildNoIndexMetadata(...)` (`robots: { index: false, follow: false }`) so soft 404 views are never indexed with misleading metadata.
- **Draft Policy Pages:** `/terms`, `/privacy`, and `/cancellation-policy` retain `(Draft)` in titles and explicitly mention `"pending legal review"` / `"pending legal approval"` in descriptions.

---

## 3. Private Routes & `robots.txt`

Configured in [`src/app/robots.ts`](../../src/app/robots.ts):

- Allows crawling `/` (`userAgent: "*"`).
- Disallows `/admin`, `/portal`, `/staff`, and `/login`.
- Publishes absolute `Sitemap: <siteUrl>/sitemap.xml`.
- **Defense in Depth:** All private layouts (`(auth)/layout.tsx`, `(owner)/admin/layout.tsx`, `(resident)/portal/layout.tsx`, `(staff)/staff/layout.tsx`) also emit `<meta name="robots" content="noindex, nofollow" />` via `buildNoIndexMetadata()`.
- **Security Note:** `robots.txt` only guides search crawlers and is never an access-control boundary; real server RBAC/session enforcement belongs in future backend APIs and middleware.

---

## 4. Dynamic Sitemap (`/sitemap.xml`)

Implemented in [`src/app/sitemap.ts`](../../src/app/sitemap.ts):

- **Included Routes:**
  - Static public pages: `/`, `/properties`, `/about`, `/contact`, `/faq`, `/rules`, `/menu`, `/list-your-property`, `/terms`, `/privacy`, `/cancellation-policy`.
  - Valid catalog property detail pages: `/properties/:slug` resolved via `publicPropertyService`.
  - Valid configured room category pages: `/properties/:slug/rooms/:roomCategorySlug`.
- **Excluded Routes:**
  - Auth & portal workspaces (`/login`, `/admin`, `/portal`, `/staff`).
  - Query-string search/filter combinations (`?location=`, `?moveInDate=`, `?sort=`, `?page=`).
  - Unknown/404 slugs or duplicate URLs (`Set<string>` deduplication).
- **Truthfulness Rules:** `lastModified` and `priority` are omitted rather than invented because static mock catalog entries have no verified server modification timestamps.

---

## 5. Structured Data (JSON-LD)

Serialized via `serializeJsonLd()` in `src/lib/config/seo.ts` (escaping `<`, `>`, `&` to prevent script-tag injection) and rendered via [`src/components/shared/json-ld.tsx`](../../src/components/shared/json-ld.tsx):

| Route | Schema Types | Rationale & Guardrails |
|---|---|---|
| `/` | `Organization`, `WebSite` | Identifies StayNest platform name, URL, logo, and summary on the root landing page without duplicating across child layouts. |
| `/properties/[slug]` | `BreadcrumbList`, `Accommodation` | Mirrors visible breadcrumb (`Home → Explore PGs → Property`) and factual `name`, `description`, `url`, showcase `image[]`, and `addressLocality` (`locality, city`, `IN`) only. |
| `/properties/[slug]/rooms/[roomCategorySlug]` | `BreadcrumbList` | Mirrors visible 4-level breadcrumb hierarchy cleanly. |
| `/faq` | `FAQPage` | Generated strictly from `publicContentService.getFaqContent()` visible Q&A items. |

**Deliberate Exclusions:** No fabricated street addresses, phone numbers, `AggregateRating`, `Review`, or `ItemAvailability` structured data is emitted.

---

## 6. Image SEO & Frontend Performance

- **Above-the-Fold Hero Priority:** `HeroSection` (`/`) and the active gallery hero image (`PropertyGallery`) use Next.js `Image` with `priority` and explicit responsive `sizes`.
- **Thumbnail & Card Sizing:**
  - Gallery thumbnails (`96px × 64px` in `property-gallery.tsx`) specify `sizes="96px"` and `loading="lazy"` to avoid downloading oversized `100vw` variants.
  - Below-the-fold property listing and featured cards use `next/image` lazy loading inside fixed `aspect-[4/3]` / `aspect-[16/10]` containers to prevent Cumulative Layout Shift (CLS).
  - Informative images carry descriptive alt text from entity DTOs; thumbnail buttons rely on button `aria-label` with decorative `alt=""` on thumbnail `<img>` tags.
- **Server Rendering & Code Splitting:**
  - `/` (`src/app/(public)/page.tsx`) runs as an `async` Server Component preloading hero, featured properties, filter options, and amenities directly into SSR HTML, eliminating client loading skeletons on first paint while hydrating `PropertySearch` independently.
  - `PropertyInquiryDialog` on `/properties/[slug]` and `/properties/[slug]/rooms/[roomCategorySlug]` loads lazily via `next/dynamic(..., { ssr: false })` only when inquiry actions are used.

---

## 7. Production Deployment SEO Checklist

1. Set `NEXT_PUBLIC_SITE_URL` in production environment variables to the live HTTPS origin (without a trailing slash).
2. Verify `<link rel="canonical">`, `robots.txt`, and `sitemap.xml` render with the live origin in staging smoke tests.
3. Replace illustrative demo contact copy, property mock listings, and draft policy disclosures after legal approval and backend cutover.
4. Connect real server-side timestamps (`updatedAt`) to `sitemap.ts` `lastModified` only once CMS/database persistence exists.
5. Enforce real authentication & authorization checks in Route Handlers/middleware before exposing `/admin`, `/portal`, or `/staff` in production.
