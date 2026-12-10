# CharikaIA

**Your company, understood.** CharikaIA is an AI business assistant: upload your
company's documents (contracts, policies, reports), then ask questions in plain
language — French, English or Arabic — and get answers that cite the exact document
and page they come from.

This repository is the **web app** (frontend). It talks to the CharikaIA API
([**charikabackend**](https://github.com/Oueslatmahdii/charikabackend), built with
FastAPI) and holds no data of its own.

> **Two repositories, one product:**
> [charikafront](https://github.com/Oueslatmahdii/charikafront) (this repo: Next.js web app) and
> [charikabackend](https://github.com/Oueslatmahdii/charikabackend) (FastAPI API, database, AI and background jobs).

## Screenshots

| Sign in | Overview |
| --- | --- |
| ![Sign-in page](screenshot/loginpage.png) | ![Overview dashboard](screenshot/dashboard.png) |

| Ask your documents | Team and roles |
| --- | --- |
| ![AI assistant answering from the company's documents](screenshot/chat.png) | ![Team members, invitations and roles](screenshot/team.png) |

![Account and security settings](screenshot/account.png)

*The screenshots use demo data only.*

## What you can do

- **Create an account** and sign in securely (email verification, password reset,
  brute-force lockout, rotating sessions).
- **Create organizations** — one private workspace per company. Data never crosses
  from one organization to another.
- **Invite your team** with roles (owner, admin, employee). Invitations arrive by
  email or appear in an in-app inbox.
- **Upload and manage documents** with search, categories, filters and live
  processing status.
- **Ask the AI assistant** about your documents. Answers stream in word by word and
  link back to their sources. Conversations are private to each user.
- **Billing and plans** — usage limits, plan upgrades and checkout.
- **Notifications and activity log** — in-app notification bell, plus an audit trail
  for admins.

## Tech stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 ·
lucide-react icons · Vitest and Testing Library · Playwright (end-to-end tests).

The look is "Midnight Aurora": a deep ink background, soft aurora light, frosted-glass
surfaces, Instrument Serif headings and Geist for the interface. Design tokens live in
[`src/app/globals.css`](src/app/globals.css).

## Getting started

Requirements: **Node.js 22.12+** (the Docker image and CI use Node 24) and the CharikaIA API running on
`http://127.0.0.1:8000`. Set the API up first by following the
[backend README](https://github.com/Oueslatmahdii/charikabackend#readme).

```bash
npm install
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / run it |
| `npm run typecheck` / `npm run lint` | Typecheck / lint |
| `npm test` | Unit tests (Vitest) |
| `npm run check` | Typecheck + lint + unit tests |
| `npm run test:e2e` | Browser tests (needs the backend running; run `npx playwright install` once first) |
| `npm run format` | Format with Prettier |

### Configuration

| Variable | Purpose |
|---|---|
| `API_URL` | Base URL of the API, e.g. `http://127.0.0.1:8000/api/v1`. Read only on the server — never sent to the browser. |

## How it is built

The app uses a **backend-for-frontend** pattern:

```
Browser ──(httpOnly cookies)──► Next.js server ──(Bearer token)──► FastAPI
```

- The browser never talks to the API directly and never sees a token. Sessions live
  in `httpOnly` cookies, so a malicious script cannot steal them.
- [`src/proxy.ts`](src/proxy.ts) refreshes expired tokens and handles quick redirects.
- [`src/lib/dal.ts`](src/lib/dal.ts) is the real authentication check on every request.
- Server Actions in [`src/app/actions/`](src/app/actions) handle forms; uploads,
  downloads and the chat stream use route handlers under `src/app/api/`.
- The backend is the single source of truth: the UI only hides what a role cannot do,
  and the API enforces it again.

### Project layout

```
src/
├── app/
│   ├── (auth)/      login, register, password reset
│   ├── (app)/       signed-in area: dashboard, account, billing, organizations
│   │                (assistant, documents, team, billing, activity, settings)
│   ├── auth/        session-expired handler
│   ├── invitations/ accept an invitation
│   ├── verify-email/ email verification
│   ├── actions/     Server Actions
│   └── api/         streaming routes (chat, uploads, downloads, notifications)
├── components/      ui/ (buttons, fields, alerts), app/, brand/, landing/
└── lib/             API client, data access, validation, error messages, types
e2e/                 Playwright tests
```

## Deployment

A multi-stage [`Dockerfile`](Dockerfile) builds a small, non-root standalone image.
Set `API_URL` at runtime to the API's private address.

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs typecheck,
lint, unit tests, the production build, a dependency audit and the Docker build on
every push to `main` and every pull request.

## Notes for contributors

This project uses Next.js 16, which differs from older versions. Read the version-matched
docs in `node_modules/next/dist/docs/` and see [`AGENTS.md`](AGENTS.md) before changing
framework-level code.
