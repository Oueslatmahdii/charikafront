# CharikaIA — Frontend

Web interface of CharikaIA, built with **Next.js 16** (App Router, React 19, TypeScript, Tailwind CSS 4).
Backend: [`../charikaIA`](../charikaIA) (FastAPI). Roadmap and progress: [TODO.md](TODO.md).

## Run it locally

You need **Node.js 22+** and the **backend running** on http://127.0.0.1:8000
(see the backend README: `docker compose up -d`, `alembic upgrade head`, `uvicorn app.main:app --reload`).

```powershell
cd C:\Users\hayth\OneDrive\Desktop\projects\charikaIAfront
npm install                      # first time only
Copy-Item .env.example .env.local   # first time only
npm run dev                      # → http://localhost:3000
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` / `npm start` | Production build / run it |
| `npm run check` | TypeScript + ESLint + unit tests |
| `npm test` | Unit/component tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright, uses Microsoft Edge) — **backend must be running** |
| `npm run format` | Format all files (Prettier) |

E2E tests create accounts named `e2e-...@example.com` and delete them at the end.

## Architecture: "Backend for Frontend"

```
Browser ──(httpOnly cookies)──► Next.js server ──(Authorization: Bearer)──► FastAPI
          JavaScript can't         proxy.ts refreshes tokens
          read the tokens          Server Actions call the API
```

- The browser **never** talks to FastAPI directly and **never** sees a token.
  Tokens live in `httpOnly` cookies (`charika_at` access, `charika_rt` refresh), so a
  malicious script on the page cannot steal them. No CORS needed.
- **`src/proxy.ts`** runs before every page/action: if the access token expired (15 min)
  it uses the refresh token to get a new pair, and does quick redirects
  (no session → `/login?next=...`; signed in → away from `/login`).
- **`src/lib/dal.ts`** (Data Access Layer) is the real security check: `getCurrentUser()`
  asks the backend on every request. Rejected token → `/auth/session-expired` clears the
  cookies → `/login`.
- **`src/app/actions/*.ts`** — Server Actions (form submissions). Each one checks
  authentication itself; they are public HTTP endpoints.
- `API_URL` has no `NEXT_PUBLIC_` prefix, so it is never sent to the browser.
  `import "server-only"` makes the build fail if server code leaks into the browser bundle.

## Project structure

```
src/
├── proxy.ts                   token refresh + optimistic redirects
├── app/
│   ├── page.tsx               landing page (live API status)
│   ├── (auth)/                login, register, forgot-password, reset-password (split layout)
│   ├── (app)/                 signed-in area (sidebar layout): dashboard, account,
│   │   └── organizations/     list, new, [organizationId]/{overview, team, settings}, not-found
│   ├── invitations/accept/    invitation page (works signed out)
│   ├── api/organizations/…    upload + download route handlers (streaming)
│   ├── actions/               Server Actions: auth, account, organizations, team, invitations
│   ├── auth/session-expired/  route that clears cookies
│   ├── error.tsx, not-found.tsx
│   └── globals.css            design system ("Midnight Aurora")
├── components/
│   ├── ui/                    Button, Field, PasswordField, Alert, LockCountdown
│   ├── brand/                 Logo, Aurora background
│   ├── app/                   NavLinks, UserCard, Avatar, LocalTime, Greeting,
│   │                          OrgSwitcher, OrgMonogram, RoleBadge, OrgTabs
│   ├── auth/, landing/
└── lib/
    ├── api.ts                 server-only fetch client → ApiError {status, code, ...}
    ├── session.ts, auth-cookies.ts   cookie handling
    ├── dal.ts                 getCurrentUser(), getMyOrganizations(), getOrganization(id)
    ├── organizations.ts       role labels and UI role rules (canManage, canDelete)
    ├── errors.ts              backend error code → user message
    ├── validation.ts          mirrors backend rules; safeNextPath (open-redirect guard)
    └── types.ts               API types (keep in sync with backend schemas)
e2e/                           Playwright browser tests
```

## Organizations

- The **current organization is the one in the URL**: `/organizations/<id>/...` — exactly
  like the backend. The sidebar switcher just links between those URLs.
- Pages load the organization with `getOrganization(id)`; the backend answers 404 for
  "doesn't exist", "deleted" and "not a member" alike → `organizations/not-found.tsx`.
- `lib/organizations.ts` decides which buttons to **show** for a role (owner / admin /
  employee). It is not security: the backend checks the role on every request.

## Team and invitations

- **Team tab** (`/organizations/<id>/team`): members, invite panel, pending invitations, leave.
  What each person may do comes from the backend's `permissions` for the current member
  (`can(org, "members:manage")` in `lib/organizations.ts`); the backend checks again.
- **Invitation page** (`/invitations/accept?token=...`) is opened from the email. It works
  signed out: "Create account" pre-fills the email and both sign-up and sign-in return to
  the invitation (`?next=`). During development the email (with the link) is printed in the
  **backend** terminal.
- **Invitation inbox:** invitations addressed to your email appear on the dashboard and
  the organizations page with Accept / Decline — no link needed
  (`components/app/invitation-inbox.tsx`).
- Destructive buttons ask for a second click (`components/ui/action-button.tsx`).

## Documents (uploads and downloads)

- **Uploads** don't use Server Actions (1 MB body limit) and don't pass through
  `proxy.ts` (it buffers request bodies and silently truncates them above 10 MB).
  The browser sends the file with `XMLHttpRequest` (for a progress bar) to
  `app/api/organizations/[organizationId]/documents/route.ts`, which **streams** it to
  FastAPI with the user's token.
- **Downloads** go through `.../documents/[documentId]/download/route.ts`.
- `/api/*` is excluded from the proxy, so these routes refresh the session themselves
  (`lib/route-auth.ts`); the upload route also checks the `Origin` header.

## Design system — "Midnight Aurora"

Deep ink background, slowly drifting aurora light (violet · orchid · mint), frosted-glass
surfaces, **Instrument Serif** for display headings and **Geist** for the interface.
Tokens and utilities (`glass`, `text-aurora`, `bg-grid`, `animate-in`) are in
`src/app/globals.css`. Animations respect the system "reduce motion" setting.

## Next.js 16 notes

This project uses **Cache Components**: anything that reads request data (cookies,
`searchParams`) must be inside a `<Suspense>` boundary — the static frame renders
instantly and personal content streams in. `middleware.ts` is now called `proxy.ts`.
Version-specific docs ship in `node_modules/next/dist/docs/`.
