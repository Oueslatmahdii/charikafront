# CharikaIA Frontend — Project Roadmap

## Project Goal

Build the web interface of the CharikaIA SaaS platform with **Next.js**.

The frontend is a separate project. It talks to the backend (`../charikaIA`, FastAPI)
only through its HTTP API (`/api/v1/...`). The backend remains the single source of
truth for data, validation and security — the frontend never enforces security on
its own; it only improves the user experience.

| | Backend | Frontend |
|---|---|---|
| Folder | `projects/charikaIA` | `projects/charikaIAfront` |
| URL (local) | http://127.0.0.1:8000 | http://localhost:3000 |
| Roadmap | `charikaIA/TODO.md` | this file |

**Rule of synchronization:** the frontend only builds screens for features the backend
has already implemented, tested and approved. Each frontend phase `F<n>` matches
backend Phase `<n>`.

---

# Development Rules

1. Work on only ONE phase at a time.
2. Do not start the next phase until the current phase is implemented, tested, reviewed and approved by me.
3. Explain the purpose of each feature and the important concepts before implementing them.
4. Do not generate the entire application or large amounts of code at once.
5. Break each phase into small, manageable tasks.
6. Teach me while we develop (React, Next.js, TypeScript concepts).
7. Use `TODO.md` to track progress.
8. Mark a task `[x]` only after its implementation and required tests have been verified.
9. If a test fails, fix it before marking the task complete.
10. Never put secrets in frontend code: everything sent to the browser is public.
11. Avoid unnecessary complexity and overengineering.
12. Do not build screens for backend features that don't exist yet.
13. Ask for my approval before moving to another phase.

## Definition of Done

A phase is complete only when:

- [ ] All planned screens and flows work against the real backend.
- [ ] Loading, error and empty states are handled.
- [ ] Backend error codes are shown as clear user messages.
- [ ] Forms validate input before sending (backend still validates everything).
- [ ] Pages work on mobile and desktop.
- [ ] Basic accessibility: labels, keyboard navigation, focus, contrast.
- [ ] Automated tests pass.
- [ ] Important flows were tested manually in the browser.
- [ ] Code has been reviewed and unnecessary complexity removed.
- [ ] Documentation has been updated.
- [ ] I understand the implementation.
- [ ] I explicitly approve moving forward.

---

# Phase F0 — Frontend Foundation

**Goal:** A running Next.js application connected to the backend, with the architecture decisions made.

## F0.1 Environment and Project

- [x] Verify Node.js and npm. — Node 26.13.0, npm 11.20.0
- [x] Create the Next.js project (TypeScript, App Router, Tailwind CSS, ESLint). — Next.js 16.4.5, React 19.3, Tailwind 4 (Cache Components + Partial Prefetching on)
- [x] Explain the generated project structure. — see README
- [x] Define the folder structure (`app/`, `components/`, `lib/`, ...). — `app/(auth)`, `app/(app)`, `app/actions`, `components/{ui,brand,app,auth,landing}`, `lib/`
- [x] Configure environment variables (`.env.local`, `.env.example`): backend API URL. — `API_URL` (server-only, no `NEXT_PUBLIC_`)
- [x] Configure code formatting (Prettier) and linting. — Prettier + tailwind plugin; ESLint clean

## F0.2 Architecture Decisions (discuss before coding)

- [x] Discuss how the browser, Next.js and FastAPI communicate. — **Option A, Backend for Frontend** (browser → Next.js → FastAPI)
- [x] Decide where authentication tokens are stored and how they are refreshed. — httpOnly + SameSite=Lax cookies; refresh in `proxy.ts`; prefetch requests excluded
- [x] Decide Server Components vs Client Components usage rules. — Server by default; Client only for interactivity (forms, toggles, countdown); request data behind `<Suspense>`
- [x] Decide form handling and validation approach. — Server Actions + `useActionState`; shared validation mirroring backend; backend error codes → field/global messages
- [x] Decide data-fetching approach. — server-only `api()` client, `cache: "no-store"`; Data Access Layer `getCurrentUser()` deduplicated per request
- [x] Record decisions in the Technical Decisions table below.

## F0.3 Base Application

- [x] Create a typed API client that understands the backend error format. — `lib/api.ts` → `ApiError {status, code, details, requestId, retryAfter}`; network failure → `backend_unavailable`
- [x] Create the base layout (header, main area) and a home page. — landing page + auth split layout + app shell with sidebar
- [x] Show backend status using `GET /api/v1/health/ready`. — live pill on the landing page
- [x] Create reusable UI basics (button, input, form field with error, alert). — + PasswordField (reveal, strength meter), LockCountdown, Avatar, LocalTime
- [x] Global error page and not-found page.

## F0.4 Testing and Documentation

- [x] Configure unit/component tests (Vitest + Testing Library).
- [x] Configure end-to-end browser tests (Playwright, Microsoft Edge channel — no browser download).
- [x] First tests: API client error handling; home page renders.
- [x] Verify the app starts and talks to the running backend. — `next build` OK; routes, redirects and live status verified
- [x] Document how to run the frontend locally (README).

**Phase acceptance:** Next.js app runs, talks to the backend, architecture decisions documented, tests configured. ✅

---

# Phase F1 — User Management Screens

**Backend:** Phase 1 (done) — `/auth/*`, `/users/me*`.

## F1.1 Authentication Flow

- [x] Implement login (server side) and secure token storage per F0.2 decision. — Server Action → httpOnly cookies; open-redirect-safe `?next=`
- [x] Implement automatic access-token refresh (15 min tokens, rotating refresh tokens). — `proxy.ts`; verified by e2e test (expired access cookie → transparent refresh, refresh token rotated)
- [x] Implement logout. — backend revoke + cookies cleared
- [x] Protect private pages (redirect to login when not authenticated). — proxy pre-check + DAL check; revoked/invalid session → `/auth/session-expired` → `/login?expired=1`
- [x] Redirect logged-in users away from login/register pages.

## F1.2 Pages

- [x] Register page. — auto sign-in → `/dashboard?welcome=1`
- [x] Login page. — notices for reset / logged out / expired / next
- [x] Forgot-password page (same message whether or not the email exists). — + dev hint (link printed in backend terminal)
- [x] Reset-password page (`/reset-password?token=...`).
- [x] Profile page: view profile, edit full name. — `/account`; sidebar refreshes via `refresh()`
- [x] Change-password form (stays logged in with the new tokens). — form clears after success
- Extra: dashboard (greeting in local time, account status, member since, last sign-in, security checklist, roadmap)

## F1.3 Errors and UX

- [x] Map backend error codes to messages. — `lib/errors.ts`; lockout uses `Retry-After` countdown and disables the button
- [x] Client-side validation matching backend rules (email, password 8–128, name 1–100).
- [x] Loading states, disabled buttons while submitting; skeletons while streaming.
- [x] Responsive layout and accessibility checks. — mobile top bar + desktop sidebar (screenshots reviewed at 390 px and 1440 px); labels, `aria-invalid`, `aria-describedby`, roles, focus rings, reduced motion

## F1.4 Testing

- [x] Component tests for forms and error display. — 35 unit/component tests
- [x] End-to-end tests: register → login → profile → change password → logout.
- [x] End-to-end tests: wrong password, lockout message, forgot/reset password.
- [x] Security checks: tokens not readable by browser JavaScript, protected pages not accessible when logged out, open redirect blocked, revoked session handled.
- [x] Review and document.

**Phase acceptance:** A user can do everything from backend Phase 1 through the web interface, securely. ✅

---

# Phase F2 — Organization Screens

**Backend:** Phase 2 (done) — `/organizations*`.

## F2.1 Architecture

- [x] Decide how the "current organization" is chosen. — **from the URL** (`/organizations/<id>/...`), same rule as the backend; links, bookmarks and two tabs on two organizations just work; nothing stored in cookies
- [x] Data Access Layer: `getMyOrganizations()`, `getOrganization(id)` (`cache()` per request; backend 404/422 → our not-found page)
- [x] Server Actions: `createOrganization`, `renameOrganization`, `deleteOrganization` (`app/actions/organizations.ts`); id bound on the server page, backend re-checks membership and role
- [x] Role rules for the UI in one place (`lib/organizations.ts`: `canManage`, `canDelete`, `ABILITIES`) — only decide what is SHOWN; the backend enforces
- [x] `/organizations` added to the protected paths in `proxy.ts`

## F2.2 Screens

- [x] Organization list (`/organizations`): cards with monogram, role, creation date; "create another" card; empty state for new users; "deleted" notice
- [x] Create organization (`/organizations/new`): live preview card; creator lands on the new organization (`?created=1` welcome)
- [x] Organization switcher in the sidebar (and mobile header): current organization from the URL, list with roles, "New organization", "All organizations"; closes on Escape / outside click
- [x] Organization overview (`/organizations/<id>`): header with monogram + role, tabs, stats, "Your access" (what my role allows), setup checklist
- [x] Organization settings (`/organizations/<id>/settings`): rename (owner/admin), read-only view for employees, danger zone with type-the-name confirmation (owner only; the server re-checks the name)
- [x] Not-found page for organizations — same screen for "doesn't exist", "deleted" and "not a member"
- [x] Dashboard: "Your organizations" panel; roadmap updated

## F2.3 Testing

- [x] Unit/component tests: name validation, role rules, URL → organization id, gradients, error messages, RoleBadge, OrgMonogram, switcher (current org, open/close, Escape, empty) — 13 new (48 total)
- [x] End-to-end tests (real backend): create + empty state + switcher, empty-name error, switching organizations, rename + delete with confirmation, employee read-only, non-member/missing/invalid id → same not-found, sign-in required + return to the page — 7 new (25 total)
- [x] Visual review of screenshots (desktop 1440 px, mobile 390 px) — fixed: role column squeezing labels on mobile; arrow icon placement
- [x] Review and document.

**Phase acceptance:** A user can create, find, switch between, rename and delete organizations through the web interface; the UI reflects their role; non-members see nothing. ✅

---

# Phase F3–F5 — Team, Invitations and Roles

**Backend:** Phases 3, 4, 5 (done) — `/organizations/{id}/members*`, `/organizations/{id}/invitations*`, `/invitations/*`, `permissions` in organization responses.

## F3 — Team (members)

- [x] Team tab (`/organizations/<id>/team`): members owners-first with avatar, "You", role, "Suspended", join date; role counts
- [x] Member "⋯" menu, offered only where the backend would allow it (permission + hierarchy, never yourself): change role, suspend/reactivate, remove (two-step confirm)
- [x] Leave the organization (two-step confirm) → `/organizations?left=1`; the only owner sees why they can't leave instead of a button
- [x] Backend errors (e.g. `last_owner`) shown next to the button that caused them

## F4 — Invitations

- [x] Invite panel (owners/admins): email + role picker limited to the roles you may give (admins: employees only)
- [x] Pending invitations: expiry date, expired state, resend / new link, cancel (two-step)
- [x] Invitation page `/invitations/accept?token=...` (opened from the email): organization, inviter, role, validity; states: invalid / expired / already used / signed out (create account with pre-filled email, or sign in — both come back here) / wrong account (switch account) / accept / decline
- [x] Token never sent to other sites (`referrer: no-referrer`) and sent to the backend in request bodies only
- [x] Registration supports `?next=` and `?email=`
- [x] Invitation inbox (added on request): "You're invited" cards with Accept / Decline on the dashboard and the organizations page — no link needed

## F5 — Roles and permissions in the UI

- [x] `Organization.permissions` from the backend drive what is shown (`can(org, "members:manage")`); hierarchy and assignable roles mirror `app/core/permissions.py`
- [x] Overview "Your access" lists every permission with ✓ / 🔒 for the current member; team size and setup checklist use real data
- [x] Settings use `org:update` / `org:delete`

## Testing

- [x] Unit/component tests: permission helpers, hierarchy, assignable roles, error messages, `ActionButton` (action, two-step confirm, error) — 53 total
- [x] End-to-end (real backend): invite → sign up from the link → accept → member; wrong account; decline + invalid link; cancel invitation; suspend/reactivate/promote/remove; employee read-only + leave; admin limits — 7 new, **32 total**
- [x] Screenshots reviewed (team, member menu, invitation page desktop + mobile) — fixed: members card stretching to the right column's height; invitation page logo alignment

**Phase acceptance:** Owners and admins can invite people and manage the team within their role; invitees can join from the email link (with or without an account); everyone sees only the actions their role allows. ✅

---

# Phase F6 — Documents

**Backend:** Phase 6 (done) — `/organizations/{id}/documents*`.

## Architecture

- [x] Uploads go through a route handler (`/api/organizations/<id>/documents`) that **streams** the file to FastAPI — not a Server Action (1 MB limit) and not through `proxy.ts` (it buffers bodies and **silently truncates them above 10 MB**)
- [x] `/api/*` excluded from the proxy; those routes refresh the session themselves (`lib/route-auth.ts`) and check the `Origin` header (CSRF defense in depth)
- [x] Downloads through `/api/organizations/<id>/documents/<docId>/download` (token never reaches the browser; backend headers forwarded: attachment, nosniff, no-store)
- [x] Search, filters, sort and page live in the URL (`?q=&category=&type=&sort=&page=`) — server-rendered, shareable

## Screens

- [x] Documents tab with a welcoming empty state ("Build your company's library")
- [x] Drag & drop or browse, several files at once, optional category (suggestions from existing ones), a real progress bar per file (XMLHttpRequest), instant refusal of wrong types/sizes, backend errors explained per file
- [x] Library list: colored file-type tiles, title (click = download), category, size, uploader ("you"), date, description, status (for Phase 7)
- [x] Search as you type (debounced), category chips with counts, type filter, sort, pagination, "no matching documents"
- [x] Document menu (uploader, owners, admins): edit details in a native `<dialog>`, delete (two-step)
- [x] Overview checklist "Upload your first documents" uses real data; sidebar/dashboard roadmap updated

## Testing

- [x] Unit tests: file type detection, instant checks, sizes, accept list — 59 total
- [x] End-to-end (real backend): upload several + list + filter + search; bad files refused with reasons; **a 12 MB file uploads intact and downloads byte-identical** (proves no truncation); edit + delete; employee manages only own documents; other organization can't download; forged cross-site upload → 403 — 6 new, **40 total**
- [x] Screenshots reviewed (empty, list with uploads, edit dialog, mobile)

**Phase acceptance:** Members can upload, find, download, edit and delete their organization's documents from the web interface, securely. ✅

---

# Phase F7 — Document Processing

**Backend:** Phase 7 (done) — processing statuses, `GET .../pages`, `POST .../process`.

- [x] Status badges: Queued · Processing (spinner) · Ready · N pages/sections · Failed
- [x] Live updates without reloading: `ProcessingWatcher` refreshes the page every 2.5 s while something is pending (only in a visible tab), then stops
- [x] Failure reasons in plain words (`processingErrorMessage`) + **Try again** (uploader, owner, admin)
- [x] Document page `/organizations/<id>/documents/<docId>`: info (file, type, size, uploader, processed, title/author found inside the file, characters, OCR pages), Download, Process again
- [x] **Extracted text viewer**: page/section cards, "Read from a scan" badge for OCR pages, 10 per view with paging — "what the assistant will read"
- [x] Organization tabs stay highlighted on sub-pages (Documents tab on a document page)
- [x] Unit tests (61) + end-to-end tests **against the real Docker worker** (status turns Ready by itself; failing PDF + Try again) — **42 total**; screenshots reviewed

**Phase acceptance:** Users see processing happen live, understand failures, retry them, and can read exactly what was extracted. ✅

---

# Phase F9–F10 — Assistant (search, chat, conversations)

**Backend:** Phases 9–10 (done).

- [x] Assistant tab per organization; conversation list (private), new conversation, rename (dialog), delete (two-step)
- [x] Chat with **streaming**: `/api/organizations/<id>/conversations/<cid>/messages` forwards FastAPI's Server-Sent Events (token stays server-side); browser abort → backend saves "interrupted"
- [x] "Searching your documents…" / "Writing the answer…" states, live cursor, **Stop** button, Enter to send (Shift+Enter new line)
- [x] Clickable citations `[n]` inside the answer + source chips (document — page) linking to the exact page of the document (`?view=…#page-N`, highlighted)
- [x] Not-found answers, uncited answers flagged, error/interrupted messages explained; hint when no document is processed yet
- [x] New chat → conversation created on the first question, address bar updated without leaving the screen (stream keeps going)
- [x] Unit tests: SSE parser (split events), citation splitting/links — 65 total; e2e **with the real models**: question → streamed cited answer → follow-up → rename → open cited page → delete; not-found case — **44 total**
- [x] Found and fixed: Next.js 16 keeps recently visited pages mounted but hidden (React `Activity`) → fixed ids appeared twice; ids now `useId()`, tests use role queries

**Phase acceptance:** Members can chat with their documents, see answers stream, verify every claim at its page, and manage their conversations. ✅

---

# Phase F12 — Email verification and notifications

- [x] `/verify-email?token=` page (confirm with a button; works signed in or out; no-referrer)
- [x] "Confirm your email" banner in the app with **Resend email** (throttle message)
- [x] Invitation inbox degrades gracefully while the email isn't confirmed
- [x] Notification bell (sidebar + mobile header): unread badge, latest 10, click → mark read + open the linked page, "Mark all as read", refresh every minute (visible tab) via `/api/notifications`
- [x] e2e with the real pipeline: register → read the verification email in Mailpit → confirm → banner gone; document ready → bell → document page
- [x] Fixed: notification panel was rendered behind the main content (sidebar now above it)

**Phase acceptance:** Users confirm their email from a real email and see what happens in their organizations. ✅

---

# Phase F13 — Billing

- [x] Billing tab (owners + admins only; hidden for employees, 404 if opened directly)
- [x] Current plan (price, renew/end date, cancel with two-step confirm, resume)
- [x] Usage meters (members incl. pending invitations, documents, storage, AI questions this month) with warning colors at 80 % / 100 %
- [x] Plan cards with "Upgrade to …" (owner only); invoices table (paid / failed)
- [x] Dev checkout page `/billing/checkout?session=` (Pay / Simulate a failed payment) — same webhook path as a real provider
- [x] Plan-limit errors keep the backend's exact message + "An owner can upgrade the plan in Billing" (uploads, invitations, chat)
- [x] e2e `billing.spec.ts` 2/2; unit tests for price/usage helpers

**Phase acceptance:** Owners can see usage, upgrade, pay, cancel and resume; others see what their role allows. ✅

---

# Phase F14 — Security and production readiness

- [x] Security headers on every page (`next.config.ts`): same-origin CSP, frame-ancestors none, nosniff, Referrer-Policy, Permissions-Policy, HSTS in production, no `X-Powered-By`
- [x] Client IP forwarded to the API (`X-Forwarded-For`) so per-IP rate limits apply per visitor, not to the whole BFF
- [x] Rate-limit errors (429) shown as "Please wait a moment before trying again."
- [x] Activity tab (owners): audit log with filters (members, invitations, documents, billing, organization) and paging
- [x] e2e: each test is its own visitor (`e2e/fixtures.ts`, random client IP); `security.spec.ts` (headers, activity log owner-only)

# Phase F15 — Deployment

- [x] `output: "standalone"` + multi-stage `Dockerfile` (Node 24 alpine, non-root, ~300 MB), `.dockerignore`
- [x] `API_URL` read at runtime (never baked into the image)
- [x] CI: `.github/workflows/ci.yml` (typecheck, lint, unit tests, build, npm audit, image)
- [x] Production rehearsal with the backend's `docker-compose.prod.yml`

---

---

# Current Progress

**Current phase:** F9–F10 — Assistant: implemented and verified — **waiting for approval**.

## Technical Decisions

| Date | Decision | Reason |
|---|---|---|
| 2026-11-09 | Separate frontend project `charikaIAfront` | Different language, tools and deployment; communicates only through the API. |
| 2026-11-09 | Framework: Next.js (with React, TypeScript) | Chosen by me. |
| 2026-11-09 | Backend for Frontend: browser → Next.js → FastAPI | Tokens never reach browser JavaScript; no CORS; backend stays unchanged. |
| 2026-11-09 | Tokens in httpOnly, SameSite=Lax, Secure (prod) cookies | Protects against token theft by XSS and against CSRF on cross-site POSTs. |
| 2026-11-09 | Token refresh in `proxy.ts`, prefetches excluded | Only place that runs before rendering and can set cookies; avoids parallel refreshes. |
| 2026-11-09 | Backend: 10 s grace window for reused rotated refresh tokens | Two tabs refreshing at once must not trigger theft detection and log the user out everywhere. |
| 2026-11-09 | Keep Next.js 16 Cache Components on | Static frame renders instantly; personal data streams in behind `<Suspense>`. |
| 2026-11-09 | Design: "Midnight Aurora" (dark, glass, aurora gradients; Instrument Serif + Geist) | Premium, distinctive look requested. |
| 2026-11-09 | Current organization = the one in the URL (`/organizations/<id>`) | Mirrors the backend; shareable links; no hidden state that can disagree between tabs. |
| 2026-11-09 | Organization "logo" = initials on a gradient picked from the id | Recognizable at a glance until real logos exist; same colors everywhere. |
| 2026-11-09 | Delete needs the organization name typed; the server compares it with the real name | Deliberate speed bump for an action that affects every member. |
| 2026-11-09 | UI permissions come from the backend (`permissions` in each organization) | One source of truth; the UI never guesses what a role may do. |
| 2026-11-09 | Destructive actions use a two-step button (click → "Click again to …") | Fast for intended actions, hard to trigger by accident; no modal needed. |
| 2026-11-09 | Invitation page lives outside the app shell and works signed out | The invitee may not have an account yet; sign-up/sign-in come back to it via `?next=`. |
| 2026-11-10 | File uploads via a streaming route handler, `/api/*` outside the proxy | Server Actions cap bodies at 1 MB; the proxy buffers and silently truncates bodies above 10 MB. Streaming keeps memory flat and gives real progress. |
| 2026-11-10 | Upload controls disabled until hydrated | Found in e2e: a file picked before React loaded was silently ignored. |
| 2026-11-09 | E2E tests use the installed Microsoft Edge (`channel: msedge`) | No browser download; nothing new for Smart App Control to block. |

## Phase Completion Log

For every completed phase, record:

- Phase name:
- Implementation summary:
- Tests executed:
- Tests passed:
- Issues remaining:
- Security review:
- Documentation:
- My approval:

### Phase F0 + F1 — Foundation and User Management Screens

- **Implementation summary:** Next.js 16 app with Backend-for-Frontend auth (httpOnly cookies, proxy-based token refresh, Data Access Layer, Server Actions); pages: landing, login, register, forgot/reset password, dashboard, account (profile, password, sign out); "Midnight Aurora" design system; backend change: refresh-token reuse grace window.
- **Tests executed:** 35 unit/component tests (Vitest), 18 end-to-end browser tests (Playwright/Edge) against the real backend, `next build`, TypeScript, ESLint, visual review of screenshots (desktop + mobile); backend suite re-run (156 tests) and API check script (60 checks).
- **Tests passed:** all (35/35, 18/18, 156/156, 60/60).
- **Bugs found and fixed:** button icon wrapping; logo gradient invisible when a hidden copy exists (duplicate SVG ids); Edge's built-in password eye duplicated ours; dates formatted in mixed languages (`suppressHydrationWarning` kept the server text); sidebar background shorter than the page; theft detection could be triggered by two tabs refreshing together (backend grace window).
- **Issues remaining:** no real emails yet (reset link in backend terminal, Phase 12); refresh race between two tabs at the exact same second can still sign out that browser (never other devices); session list / "sign out everywhere" button needs a backend endpoint; light theme not implemented.
- **Security review:** tokens only in httpOnly cookies (verified in e2e); `API_URL` server-only; `server-only` guard on API/session code; every Server Action re-checks auth; open redirect blocked (`safeNextPath`, tested); backend remains the security boundary.
- **Documentation:** README (run, commands, architecture, structure, design system); decisions table.
- **My approval:** ✅ approved 2026-11-09 (moved on to F2)

### Phase F2 — Organization Screens

- **Implementation summary:** organization list, create (with live preview), overview, settings (rename, delete with confirmation), organization not-found page, sidebar/mobile organization switcher, dashboard panel; DAL + Server Actions for `/organizations*`; role-aware UI.
- **Tests executed:** 48 unit/component tests (13 new), 25 end-to-end tests (7 new) in Edge against the real backend, `next build`, TypeScript, ESLint, screenshots desktop + mobile.
- **Tests passed:** all (48/48, 25/25).
- **Bugs found and fixed:** `usePathname()` in the sidebar blocked prerendering of the dynamic organization routes (Next 16) → active-link highlight now streams in behind `<Suspense>`; role column squeezed ability labels on mobile.
- **Issues remaining:** team / invitations / role changes need backend Phases 3–5; the switcher lists at most 100 organizations; no organization logo upload.
- **Security review:** organization id never trusted — the backend checks membership and role on every call; non-members get the same not-found screen as missing organizations (tested); delete confirmation compared server-side with the backend's name; role rules in the UI only hide controls.
- **Documentation:** README (organizations section, structure); this file.
- **My approval:** ✅ approved 2026-11-09 (moved on to F3–F5)

### Phase F3–F5 — Team, Invitations and Roles

- **Implementation summary:** Team tab (members, member menu, invite panel, pending invitations, roles legend, leave); invitation page for the email link (all states, signed in or out); permission-driven UI from the backend's `permissions`; registration with `?next=`/`?email=`; shared `ActionButton` (pending, error, two-step confirm) and `usePopover`; Server Actions `actions/team.ts`, `actions/invitations.ts`; helpers moved to `lib/action-helpers.ts`.
- **Tests executed:** 53 unit/component tests, 32 end-to-end tests in Edge against the real backend, `next build`, TypeScript, ESLint, screenshots.
- **Tests passed:** all (53/53, 34/34 — including 2 inbox tests added afterwards).
- **Bugs found and fixed:** the two-step confirm button submitted on the FIRST click in a real browser (a button that turns into `type=submit` during its own click is submitted by the browser) — invisible in jsdom unit tests, caught by e2e; fixed by rendering a separate, keyed submit button. Layout: members card stretched; invitation page logo off-center.
- **Issues remaining:** invitation emails are only in the backend terminal until Phase 12; the in-app inbox relies on the (not yet verified) account email — Phase 12; team list shows at most 100 members (pagination UI later); no audit log view.
- **Security review:** every action re-checked by the backend (bound ids never trusted); invitation token only in our page URL, never forwarded (`no-referrer`), sent to the backend in bodies; accept requires the invited account (wrong account → explained, switch offered); open-redirect guard on all `?next=`.
- **Documentation:** README (team & invitations section); this file.
- **My approval:** ✅ approved 2026-11-10 (moved on to F6)

### Phase F6 — Documents

- **Implementation summary:** Documents tab (upload zone with drag & drop, multi-file queue and progress; searchable/filterable/sortable paginated list; edit dialog; two-step delete); streaming upload and download route handlers with their own session refresh and Origin check; `/api/*` excluded from the proxy.
- **Tests executed:** 59 unit tests, 40 end-to-end tests in Edge against the real backend, `next build`, TypeScript, ESLint, screenshots.
- **Tests passed:** all (59/59, 40/40).
- **Bugs found and fixed:** the proxy would have silently truncated uploads above 10 MB (found in the Next.js 16 docs before shipping; covered by a 12 MB e2e test); files picked before hydration were ignored (controls now disabled until ready); test cleanup now also deletes uploaded files.
- **Issues remaining:** no upload cancel button; no document preview (download only); processing status appears once Phase 7 exists.
- **Security review:** token never in the browser (BFF routes); upload route checks Origin + session, backend checks everything else; downloads keep backend security headers; edit/delete shown only to uploader/owner/admin and re-checked by the backend.
- **Documentation:** README; this file.
- **My approval:** ✅ approved 2026-11-10 (moved on to F7)

### Phase F7 — Document Processing

- **Implementation summary:** live status badges + self-stopping refresh, failure reasons + retry, document detail page with metadata and paginated extracted-text viewer.
- **Tests executed:** 61 unit tests, 42 end-to-end tests (2 against the live Docker worker), `next build`, TypeScript, ESLint, screenshots.
- **Tests passed:** all (61/61, 42/42).
- **Issues remaining:** polling (not push) — fine for seconds-long jobs; no search inside the extracted text (comes with the assistant).
- **My approval:** ⏳ pending

