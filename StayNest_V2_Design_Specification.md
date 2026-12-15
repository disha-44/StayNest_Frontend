# StayNest — Visual direction V2.0

**Supersedes the V1 UI styling and component dimensions.** Retain all V1 business workflows and the V2 model-based Next.js / Prisma / MySQL architecture. No stored procedures. The four full experience mockups and the 64 revised component groups are in the HTML and PDF. No production frontend has been implemented.

## Visual identity

| Token | Hex | Use |
|---|---|---|
| Primary | #4138C2 | Primary actions, active navigation, focus |
| Primary hover | #282277 | Hover, high emphasis |
| Midnight | #24204C | Hero cards, desktop sidebar |
| Lilac | #EEECFF | Active/selected surface |
| Lime | #D6F36B | High-contrast hero CTA only, dark text #191B32 |
| Canvas | #F7F6F2 | Warm app background |
| Surface | #FFFFFF | Cards and forms |
| Ink | #191B32 | Main text |
| Secondary ink | #5B6074 | Supporting text |
| Border | #E4E3EA | Dividers |
| Input border | #85899A | Interactive control boundaries |

## New visual hierarchy

- Public: editorial room imagery, a compact location search, filter chips, clear monthly price and available-bed count. Use real, owner-uploaded photographs in production; the gallery uses original vector room art for illustration.
- Resident: personal greeting, distinctive dark rent card, lime pay CTA, four quick actions and today's menu.
- Owner: live occupancy hero with labelled ring, paired financial metrics and action-oriented exception queue.
- Staff: shift progress, a prioritized task with a checklist and clear subsequent assignments.
- Use a single hero per dashboard, no gratuitous gradients elsewhere. White surfaces and subdued shadows support hierarchy; use visible border on inputs. Semantic states retain distinct text labels/icons.
- Production typography: Plus Jakarta Sans for headings, Inter for text via next/font; sample files use installed fallback fonts when unavailable. Display 40–48 desktop/32 mobile; heading 28 mobile/36 desktop; section 20; body 16; supporting 14; caption 12. Financial figures use tabular numbers.
- Controls: 48px default, 52px primary CTA, 44px minimum hit target; radius 12px control, 16px nested surface, 20px card, 28px hero. Cards padding 16–20px, mobile gutter 16px (12px at 320). Bottom nav 72px + safe area, desktop sidebar 256px. Preview phones are compact visual specimens, not dimensions to copy.
- At 320px allow action labels to wrap and switch four-tile grids to two columns if needed. At 768px use a tablet layout; desktop owner pages use fixed sidebar, fluid content, tables with optional column controls.
- Normal text contrast target 4.5:1, component boundaries/focus 3:1; verify in implemented screens, including disabled state, status and keyboard. Lime never serves as body text on white.
- Use real Lucide icons, semantic HTML, accessible names, error messages and reduced-motion handling. Mobile sheets for compact filters and actions; use desktop dialogs when wider.

## Implementation instructions

Replace the old theme with `staynest-v2-theme.css` and adopt this file as the visual source of truth. Build a development-only component gallery, migrate primitives first, then public, resident, owner and staff shells, then domain components. Preserve existing API contracts and authorization. Use consistent variants; do not import gallery HTML as application code. Verify 320, 390, 768, 1024 and 1440px, keyboard navigation, contrast, lint, tests and build.

---

# StayNest — Component Design System v2.0

Visual override to PG_Management_UI_UX_Design.md and PG_Management_System_Model_Architecture.md. All values are CSS pixels unless stated. Visual examples are in the PDF and HTML catalog. Model-based Next.js + Prisma architecture remains unchanged.

**Global defaults:** light theme only; 48px standard controls, 44px minimum project touch target, 16px body, 16px card padding, 12px control radius, 20px card radius. Use the existing staynest-v2-theme.css. PDF specimens are compacted for print; implement production dimensions in this specification, not by measuring the print samples.

**Scope:** illustrative component reference, not an implemented React library. Browser gallery contains native demo fields; booking, payments, navigation, dialogs and other business actions are illustrative, not connected to an API.


## 01. Foundations

The same light theme, visual hierarchy and spacing apply to every portal.


### Color tokens

- **Style / contract:** Use semantic CSS variables; lime is reserved for high-emphasis hero actions and accents. Input border #85899A; focus ring #4138C2.

- **Behavior / states:** No module-specific colors. Test contrast on actual surfaces.


### Typography

- **Style / contract:** Plus Jakarta Sans headings; Inter body. Display 32/48px; page 28/36; section 20/24; card 20/18; body 16; caption 12.

- **Behavior / states:** Use semantic headings; wrap long labels; tabular numerals for money.


### Spacing & radius

- **Style / contract:** 4px base rhythm. Card padding 16; input radius 12; small card 16; card 20; hero 28.

- **Behavior / states:** Gutter 12 at 320px; 16 on phones; 24–32 on desktop.


### Icons & motion

- **Style / contract:** Use Lucide icons 20–24px; 44px target; 180ms control, 240ms panel. Illustrative symbols here.

- **Behavior / states:** Always label icon-only controls; reduce motion on request; no routine logo spinner.


## 02. Actions & selection

Use one dominant action per section. All controls must expose keyboard focus and accessible names.


### Button / IconButton

- **Style / contract:** Variants primary/secondary/outline/ghost/destructive; height 48, radius 12, padding 16; compact 44.

- **Behavior / states:** Loading locks repeat submissions; disabled explains reason; destructive actions require confirmation.


### Checkbox / RadioGroup / Switch

- **Style / contract:** Checkbox/radio glyph 18–20; row target 44; switch visual 42×24. Use fieldset and legend.

- **Behavior / states:** Checkbox supports mixed selection; radio single choice; switch applies immediate reversible settings.


### SegmentedControl / FilterChip

- **Style / contract:** Segmented control min 44; selected lilac surface + indigo text; chips wrap; selected removal target 44.

- **Behavior / states:** Keyboard arrow navigation for actual tab/radio group; show selected count; do not hide applied filters.


### QuantityStepper / Rating

- **Style / contract:** Stepper controls each 44px; quantity numeric input with min/max. Rating five accessible radio choices.

- **Behavior / states:** Disable at bounds; announce quantity; stars use text label; rating not preselected for new feedback.


## 03. Forms & validation

Labels stay visible. Input modes, constraints and error messages must match the server schema.


### TextField / Password / MoneyField

- **Style / contract:** 48px control, 12px radius, 16px input text; label 14 medium; prefix not part of stored value.

- **Behavior / states:** Password toggle named; no trimming passwords; decimal value validated server-side; preserve input on error.


### Select / Combobox / MultiSelect

- **Style / contract:** Select uses native or accessible popover; searchable list for large datasets; tokens wrap.

- **Behavior / states:** Remote search debounced; loading/no results; selected IDs stable; keyboard Escape returns focus.


### DatePicker / Time / TextArea

- **Style / contract:** 48px controls; native date/time where practical; textarea min 96px; calendar cells target 44.

- **Behavior / states:** Property timezone; validate min/max dates; accessible calendar grid; show character count only if limit exists.


### FormField states / OTP

- **Style / contract:** Error #B42318 plus text, aria-describedby; OTP single input or accessible group; read-only distinct from disabled.

- **Behavior / states:** Validate on blur/submit; focus first invalid field; announce error summary; OTP resend timer from server.


## 04. Navigation & app shells

Keep the most frequent actions one tap away; preserve property context and role boundaries.


### AppHeader / PropertySwitcher

- **Style / contract:** Header 56–64px; avatar 40–44; page heading 26 mobile/32 desktop; one primary CTA.

- **Behavior / states:** Property changes reset incompatible filters; server checks scope; show context on every write screen.


### MobileNav / MoreMenu

- **Style / contract:** 72px + safe area; 4–5 destinations; icon 24 plus label 12; active indicator.

- **Behavior / states:** Use real links and aria-current; More opens route/sheet; contextual checkout hides bottom nav.


### DesktopSidebar / Breadcrumb

- **Style / contract:** Sidebar 256px desktop; 72px rail intermediate; breadcrumbs visible on desktop.

- **Behavior / states:** Permission-filter navigation; collapse with accessible button; mobile drawer closes on route change.


### Tabs / Stepper / Pagination

- **Style / contract:** Tabs underline/selected label; horizontal scroll if needed. Stepper 3–5 steps; pagination target 44.

- **Behavior / states:** Use route links for page navigation; tab panel keyboard support; maintain filters and current page.


## 05. Cards & discovery

Reusable surfaces combine a clear title, critical facts and one primary action.


### RoomCard / PriceTag

- **Style / contract:** Photo 4:3 (gallery 16:10); radius 20; price and unit explicit; badge text.

- **Behavior / states:** Use actual property images via next/image; no availability inferred from photos; keyboard link to details.


### MetricCard / MoneySummary

- **Style / contract:** Metric 28/32px; period and unit required; numeric values tabular; progress with numeric label.

- **Behavior / states:** Link only if drill-down exists; hide data without permission; provide last updated timestamp.


### EntityCard / Avatar / ListItem

- **Style / contract:** Avatar 40–48; initials fallback; list rows min 56; card labels 12–14.

- **Behavior / states:** Avoid private KYC data on lists; mobile cards replace wide admin tables; named overflow actions.


### AmenityTile / ServiceCard

- **Style / contract:** 2-col tile grid at 360+ if labels fit; cards radius 16–20; amenity icon 24.

- **Behavior / states:** State eligibility, availability and charge before confirmation; disabled services explain why.


## 06. Search, lists & data grids

Use compact cards on mobile, sortable tables on desktop and consistent filter semantics.


### SearchBar / FilterSheet

- **Style / contract:** Search 48px; filter sheet mobile / inline desktop; show selected filter count.

- **Behavior / states:** Debounce 250–350ms, abort stale fetch; Apply and Reset clear scope predictably; keep URL state.


### DataTable / RowActions

- **Style / contract:** Header muted; rows 52–64px; sortable header with direction; select column optional.

- **Behavior / states:** Server pagination/filter/sort; accessible headers; export authorized data only; mobile entity cards.


### BulkActionBar / Selection

- **Style / contract:** Sticky action bar above nav; explicit selection scope; count and clear action.

- **Behavior / states:** Confirm mass writes; report per-item success/failure; prevent unapproved cross-property actions.


### EmptyResults / Pagination

- **Style / contract:** Empty message + contextual CTA; pager 20/50/100 desktop, mobile next/load more as appropriate.

- **Behavior / states:** Distinguish no records from filtered zero results; keep filters if server errors; restore scroll.


## 07. Overlays & feedback

Overlays should clarify decisions, not obscure essential financial or booking information.


### Dialog / ConfirmDialog

- **Style / contract:** Desktop dialog max 440–560px; radius 20; mobile sheet or full-screen for long forms.

- **Behavior / states:** Focus trap, restore focus, Escape except deliberate blocking flow; enforce server constraint; name object.


### BottomSheet / Drawer

- **Style / contract:** Sheet radius top 24; safe-area padding; max-height 90dvh; scroll inside.

- **Behavior / states:** Visible close; swipe optional not sole gesture; keyboard remains visible; no stacking multiple modal overlays.


### Toast / Alert / InlineNotice

- **Style / contract:** Toast 4–6s for brief feedback; inline alerts for actionable or persistent info; icon + label.

- **Behavior / states:** aria-live polite for success; assertive when urgent; payment result persists on page; do not rely on color.


### Tooltip / DropdownMenu / Popover

- **Style / contract:** Tooltip text 12–14; menu min width 180; row target 44; overlay shadow token.

- **Behavior / states:** Tooltip never sole access to essential info; menu roving focus/escape; popover anchored and viewport-aware.


## 08. Loading, error & system states

Never fabricate a successful result. Preserve the existing UI during routine refreshes.


### Skeleton / Spinner / Progress

- **Style / contract:** Skeleton matches real content layout; spinner 16–20; progress 6–8 high, textual percent.

- **Behavior / states:** aria-busy; reduced-motion static skeleton; keep stale content while refreshing; prevent repeat writes.


### ErrorState / OfflineBanner

- **Style / contract:** Inline banner plus retry; error details safe and human-readable; no raw stack trace.

- **Behavior / states:** 403 return, 404 not found, 409 reload fresh state, 422 field errors, 429 backoff; no fabricated sync.


### StatusBadge / SyncIndicator

- **Style / contract:** Badge compact 12px, 24–28 high; label and optional dot; not interactive unless explicit control.

- **Behavior / states:** Central enum mapping; derived overdue distinct from paid; unknown status safe neutral label; text not color alone.


### PermissionState / ConflictState

- **Style / contract:** Use contextual recovery CTA; maintain current property and user context.

- **Behavior / states:** Server authority; no hidden menu as sole authorization; never auto-resubmit a conflicting booking.


## 09. Media & documents

Photos and private documents need separate visibility rules and reliable upload recovery.


### ImageGallery / RoomPhoto

- **Style / contract:** Gallery 4:3 or 16:10; thumbnail 56; cover selected with outline; reserve layout ratio.

- **Behavior / states:** Alt text; keyboard arrows and buttons; swipe optional; zoom dialog; real photos only.


### FileUpload / UploadProgress

- **Style / contract:** Dashed border #85899A, radius 12, minimum 96px; upload rows show size/status.

- **Behavior / states:** Show limits from server; signed upload; retry/cancel; validate file content; scan before publish.


### ImageManager / Reorder

- **Style / contract:** Thumbnail 56; cover badge; explicit reorder controls and alt-text edit.

- **Behavior / states:** Drag optional; keyboard reorder required; confirmation on deletion; server persists order and cover.


### DocumentCard / KYCStatus

- **Style / contract:** Document row 64+; status, date and privacy context; file type icon.

- **Behavior / states:** Signed access URLs, role and property check; mask sensitive fields; revoke expired links; no public thumbnails.


## 10. Booking, rooms & occupancy

Booking UI reflects physical bed allocations and server-confirmed availability.


### BedTile / OccupancyGrid

- **Style / contract:** Bed tile min 72×72; selected border 2px; availability text + icon; room group with count.

- **Behavior / states:** Only available beds selectable; fetch availability for date range; no resident name in public view.


### BookingCard / HoldTimer

- **Style / contract:** Booking ID, room, date, price and status; hold timer tabular text.

- **Behavior / states:** Server expiry is authoritative; refresh on expiry; no client-only hold extension; announce meaningful changes only.


### BookingReview / StickyCTA

- **Style / contract:** Money rows align right; clear period and refundability; sticky action above safe area; 48–52 CTA.

- **Behavior / states:** Server totals; reprice before payment; review terms; never stack CTA over bottom nav without reserved space.


### StayCard / ActivityTimeline

- **Style / contract:** Timeline chronological order and timestamp; event title 14 medium; stay card includes move-in/out.

- **Behavior / states:** Use actual event log; timezone; only permitted actions (transfer, notice, checkout); no invented history.


## 11. Billing, payments & accounting

Show monetary amounts, invoice period, settlement status and remaining balance unambiguously.


### RentDueCard / InvoiceCard

- **Style / contract:** Rent hero radius 28; text white on midnight indigo; invoice card amount 24–28; status and due date.

- **Behavior / states:** Pay only permitted amount; currency always explicit; amounts from server; no success before verification.


### PaymentMethod / VerificationStatus

- **Style / contract:** Payment method rows min 56; processing status persistent; status refresh explicit.

- **Behavior / states:** Gateway hosted flow; do not collect card data; idempotency; bounded polling; uncertain payment blocks duplicate attempt.


### ReceiptCard / LedgerRow

- **Style / contract:** Receipt reference, method/date/amount; ledger row signed amount, debit/credit labels, balance context.

- **Behavior / states:** Verified receipts only; export private; reversal rather than silent edit; show refund and credit separately.


### ExpenseForm / FinanceSummary

- **Style / contract:** Money input numeric keyboard; attachments optional/required by policy; totals use tabular digits.

- **Behavior / states:** Distinguish cash flow from profit; validate tax/approval rules; final posted transaction cannot be silently edited.


## 12. Inventory, procurement & assets

Stock operations need quantities, units, location and posted/reversed state.


### StockCard / ReorderIndicator

- **Style / contract:** Item title, SKU/unit, available/on-hand distinction, threshold and store; not color alone.

- **Behavior / states:** Server quantity and unit conversion; negative stock policy explicit; filter by store; no client-only count.


### StockMovementForm / MovementRow

- **Style / contract:** Quantity with unit; source/destination, reason, batch as applicable; preview balance labeled estimate.

- **Behavior / states:** Server verifies stock transaction; prevent negative stock if disallowed; duplicate submission guarded.


### PurchaseOrderCard / Approval

- **Style / contract:** Order status, supplier, total, receiving progress; permission-based approval.

- **Behavior / states:** Show approval history; reject reason; partial goods receipts; no stock increase until posting.


### AssetCard / BatchExpiry

- **Style / contract:** Asset tag, location, condition, service due; batch/expiry card with date and quantity.

- **Behavior / states:** Access service history; asset transfer/handover audited; use expiry policy and block expired stock if configured.


## 13. Food, housekeeping & staff

Make daily tasks actionable with clear owner, due time, completion criteria and evidence.


### MealMenuCard / MealPlan

- **Style / contract:** Meal time, date, menu, optional diet/allergen labels; no unsupported dietary claims.

- **Behavior / states:** Display published menu only; timezone; opted-in/out state from server; changes announce clearly.


### TaskCard / CleaningChecklist

- **Style / contract:** Checklist rows 44+, title, location, priority, due, assignee; progress count.

- **Behavior / states:** Required checklist/evidence before submit; server task transition; offline draft clearly labeled, not done.


### ComplaintCard / Priority / SLA

- **Style / contract:** Priority and status distinct; reporter, assignment, created time, target/overdue text.

- **Behavior / states:** Respect resident privacy; escalate per policy; reopening records history; SLA based on server.


### ShiftCard / Attendance / GateEntry

- **Style / contract:** Shift status, time, property; visitor minimal identity and expiry; distinct check-in/out CTA.

- **Behavior / states:** Server records event; permission checks; privacy and consent for attendance evidence; no false success offline.


## 14. Communication, services & security

Resident self-service uses conversational language and keeps private information protected.


### ChatThread / MessageComposer

- **Style / contract:** Bubble radius 20; width max 80%; timestamp, sending/failed status; composer min 48.

- **Behavior / states:** Retry failed messages; no fabricated read receipt; attachments scanned; private conversation membership checked.


### NotificationItem / Announcement

- **Style / contract:** Unread dot plus text; timestamp; announcement scope, validity and priority.

- **Behavior / states:** Deep-link authorized content; mark read server-side; critical notices stay visible; channel preferences.


### WiFiAccessCard / LaundryRequest

- **Style / contract:** Entitlement, device limit, expiry; service cost/slot shown before submit.

- **Behavior / states:** Never expose shared credentials publicly; actual integration status; request eligibility and charge server-validated.


### FeedbackForm / ReviewCard

- **Style / contract:** Accessible rating group, optional comments, privacy choice, moderation status.

- **Behavior / states:** No preselected real rating; editable per policy; owner response distinguished; no public private details.


## 15. Reports, CMS & settings

Design administrative screens for clarity and progressive disclosure on narrow viewports.


### ChartCard / Legend / ReportFilter

- **Style / contract:** Chart card 20px padding; labeled units/period; numeric summary; data-table fallback; no 3D charts.

- **Behavior / states:** Responsive charts; tooltips not sole data access; backend aggregates; export permissions; keyboard alternative.


### MasterForm / DynamicOptionList

- **Style / contract:** Master form label, unique code where needed, active state, ordering and dependencies.

- **Behavior / states:** Do not hardcode business options; deactivate referenced records rather than destructive deletion; validate unique fields.


### CMSBlock / PublishStatus

- **Style / contract:** Editable content blocks; draft/published badge; preview; image crop/alt text.

- **Behavior / states:** Server version check; sanitized content; accessible reorder; permission-based publishing and audit.


### SettingsGroup / PermissionMatrix

- **Style / contract:** Settings groups with descriptions; permission rows with explicit role and property scope; mobile stacked groups.

- **Behavior / states:** Enforce permissions server-side; warn on unsaved edits; never allow own privilege escalation; audit changes.


## 16. Implementation & quality gates

A shared component library is the source of truth; domain compositions consume primitives rather than recreating styles.


### Folder boundaries

- **Style / contract:** Use existing Next.js module layout; design tokens in globals.css; component variants via class-variance-authority if adopted.

- **Behavior / states:** Server components by default; client only for interaction; no direct ORM access from client UI.


### Component contract

- **Style / contract:** Document prop types, slots, variants, states, events, keyboard rules and examples; forward refs where required.

- **Behavior / states:** Accessible labels and errors; avoid custom HTML div controls; centralize status formatters and money/date formatting.


### Responsive & accessibility checks

- **Style / contract:** 44px touch targets; contrast 4.5:1 text, 3:1 meaningful controls; no clipped content; safe-area layout.

- **Behavior / states:** Playwright screenshots, keyboard and axe checks; real Android browser tests; reduced motion; offline, slow network.


### Definition of done

- **Style / contract:** Build primitives first, then compositions, then pages. Add development-only catalog route or Storybook if adopted.

- **Behavior / states:** Do not claim production-ready from screenshots. Run lint, typecheck, unit, build, e2e and accessibility audits.


## Developer handoff

Use the existing architecture and UI/UX design docs as the authority. Implement component primitives, shared patterns and domain compositions in that order. Create a development-only component gallery showing all applicable states and variants. Use React/TypeScript and customized shadcn/ui, Tailwind semantic tokens, Lucide icons, Zod and typed APIs. Do not build all domain pages before the reusable foundations pass responsive and accessibility checks. No stored procedures. Do not invent data or alter Prisma business models to match visual samples.

**State matrix:** default, hover (pointer only), focus-visible, active, selected, disabled, loading, empty, error, success, read-only, permission-denied, offline, and stale data where applicable. Use correct native semantics and actual server statuses.

**Acceptance:** check 320, 390, 768, 1024, 1440px; 200% zoom; keyboard focus and screen reader; reduced motion; slow network; request conflict, validation and payment uncertainty. Run lint, typecheck, unit tests, build, responsive screenshots and end-to-end tests.

**Decisions:** provisional StayNest identity; no dark mode specified; real room photos must come from the property owner; optional PWA, Storybook and external integrations require separate implementation. No coded React library or production accessibility audit is included.
