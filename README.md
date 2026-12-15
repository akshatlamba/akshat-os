# Akshat OS — Personal Command Center

**Akshat OS** is a multi-user personal operating system and accountability platform built with Next.js, TypeScript, Tailwind CSS, and Supabase. Every metric—daily task completion, goals, projects, study hours, workouts, finances, habits, and GitHub activity—is derived strictly from real stored or live API records with zero fabricated progress.

---

## Core Philosophy

- **No fake productivity** — completion percentages, streaks, heatmaps, and weekly summaries are computed directly from persisted user records and live GitHub API events.
- **Actionable execution** — long-term career, engineering, and personal goals connect to daily commitments, projects, and structured preparation tracks.
- **Calm editorial interface** — a warm monochrome alabaster aesthetic (`#f7f7f5` canvas, `#111111` ink) with frosted-glass surfaces and a floating collapsible sidebar.
- **Multi-user by default** — every account starts with a clean empty workspace, an optional onboarding setup, and a replayable guided tour, isolated in PostgreSQL via Row Level Security.

---

## Key Features

### Public Landing & Authenticated Entry (`/`)
- **Signed-out visitors** see an interactive dot-matrix `<canvas>` landing hero with `Workspace`, `Growth`, and `Lifestyle` navigation menus and direct `Sign In` / `Get started` entry points.
- **Signed-in users** are routed directly into the **Overview** command center.

### 15 Integrated Workspace Modules
| Area | Route | What It Tracks |
| --- | --- | --- |
| **Overview** | `/` | Daily progress, active goals, projects, learning, fitness, deadlines, and GitHub snapshot |
| **Daily Tasks** | `/tasks` | Commitments, priorities, categories, due dates, filters, and completion stats |
| **Goals** | `/goals` | Long-term & short-term milestones across Career, Programming, Competitions, and Personal tracks |
| **Projects** | `/projects` | Project pipelines, tech stack, milestones, progress, repo links, and sprint tracking |
| **Learning & Skills** | `/learning` | Study hours, completed/pending topics, resources, and skill proficiency |
| **GitHub & Open Source** | `/github` | Live GitHub profile, clickable repository cards, and month-grouped 42-day contribution heatmap |
| **SIH Preparation** | `/sih` | Smart India Hackathon problem statements, ideation, and readiness tracking |
| **GSoC Preparation** | `/gsoc` | Target organizations, open-source issues, PR progress, and proposal milestones |
| **Polity Preparation** | `/polity` | Syllabus topics, daily study targets, revision logs, and session notes |
| **Academics** | `/academics` | Coursework, exams, assignments, and academic preparation tracking |
| **Fitness** | `/fitness` | Workout logs, exercise tracking, body measurements, weight, and progressive overload |
| **Habits & Routine** | `/habits` | Daily habit checklists, streaks, sleep logs, and consistency metrics |
| **Finance** | `/finance` | Income, expenses, monthly budget limits, categories, and savings goals |
| **Weekly Review** | `/weekly-review` | Data-backed weekly audit of tasks, hours, spending, workouts, habits, and reflections |
| **Settings** | `/settings` | Profile preferences, GitHub username, visible sidebar sections, guided tour replay, and sign-out |

### Auth, Onboarding & Guided Tour
- **Email Authentication (`/login`, `/auth/callback`)**: Password sign-in, account creation, and passwordless magic links via Supabase Auth.
- **Onboarding & Guided Tour**: First-time users can optionally set their display name, GitHub username, and active modules before stepping through a keyboard-accessible guided tour (replayable anytime from `/settings`).

---

## Tech Stack

- **Framework**: Next.js `16.5.1` (App Router, Turbopack, Cache Components)
- **UI & Styling**: React `19.3.1`, TypeScript, Tailwind CSS `4`, Lucide React
- **Backend & Auth**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with PostgreSQL + Row Level Security
- **External Integration**: Server-proxied GitHub REST API (`/api/github`)

---

## Security & Data Isolation

- **Fail-Closed Route Protection (`proxy.ts`)**: Only `/`, `/login`, and `/auth/*` are public; all dashboard routes and `/api/*` endpoints verify the Supabase session on the server.
- **PostgreSQL Row Level Security (`supabase/schema.sql`)**: All 12 user tables (`profiles`, `os_state_snapshots`, `tasks`, `goals`, `projects`, `study_logs`, `workouts`, `body_measurements`, `finance_transactions`, `habits`, `sleep_logs`, `weekly_reflections`) restrict `SELECT`/`INSERT`/`UPDATE`/`DELETE` to `(select auth.uid()) = user_id` for `authenticated` users, with a `2 MB` snapshot size check constraint.
- **No Sensitive `localStorage` Persistence**: Workspace state is held in React memory and synced directly to Supabase (`app/lib/os-store.tsx`), then cleared on sign-out.
- **Input & Protocol Sanitization (`app/lib/security.ts`)**: Strict payload validation and `http:` / `https:` allowlisting for external links, alongside CSP and HTTP security headers configured in `next.config.ts`.
- **Protected Server API (`/api/github`)**: Requires an authenticated user, enforces per-user rate limiting and request timeouts, and never exposes `GITHUB_TOKEN` to the client.

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.local.example` to `.env.local` and fill in your Supabase project values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
# Optional: server-only token for higher GitHub API rate limits on /api/github
GITHUB_TOKEN=
```

> Never commit `.env*` secret files (`.env*` is ignored in `.gitignore`).

### 3. Provision the Supabase Schema
1. Open the **SQL Editor** in your Supabase dashboard.
2. Run the contents of [`supabase/schema.sql`](./supabase/schema.sql) to create all 12 tables, constraints, indexes, triggers, and RLS policies.
3. Under **Authentication → URL Configuration**, add your local/production `/auth/callback` URL (e.g. `http://localhost:3000/auth/callback`) so email confirmation and magic links redirect properly.

### 4. Start the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run lint` | Run ESLint across the repository |
| `npx tsc --noEmit` | Run strict TypeScript type-checking |
| `npm run build` | Build the production Next.js bundle |
| `npm run start` | Serve the production build |

---

## Project Structure

```text
akshat-os/
├── app/
│   ├── api/github/            # Authenticated server-side GitHub API proxy
│   ├── auth/callback/         # Supabase SSR auth code exchange handler
│   ├── login/                 # Email sign-in, sign-up, and magic link page
│   ├── components/
│   │   ├── dashboard/         # Overview command center widgets
│   │   ├── landing/           # Dot-matrix canvas landing hero
│   │   ├── layout/            # Floating frosted sidebar & header chrome
│   │   ├── modules/           # Feature workspaces (tasks, goals, github, etc.)
│   │   ├── onboarding/        # New-user setup & guided tour
│   │   ├── tasks/             # Task management UI components
│   │   └── ui/                # Shared editorial UI primitives
│   ├── lib/                   # Store, navigation config, seed state, security & Supabase helpers
│   ├── types/                 # Shared TypeScript interfaces
│   ├── globals.css            # Monochrome editorial theme & backdrop styling
│   ├── layout.tsx             # Root layout & OS store provider
│   ├── page.tsx               # Auth-gated Landing Hero / Overview router
│   └── [module]/              # Dedicated App Router pages for all 14 sub-modules
├── public/images/background/  # Application background asset (hero-bg.jpeg)
├── supabase/schema.sql        # Multi-user PostgreSQL schema & RLS policies
├── proxy.ts                   # Server-side fail-closed auth & session proxy
├── next.config.ts             # Next.js configuration & security headers
└── .env.local.example         # Required environment variable template
```
