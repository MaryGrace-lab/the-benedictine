<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# The Benedictine Academy — Project Engineering Rules

## 1. Architecture & Stack Constraints
- **Framework**: Next.js 16 App Router (`proxy.ts` is the middleware entrypoint — **never** create `middleware.ts`).
- **Database**: Prisma v7 (`prisma.config.ts`) with PostgreSQL via `@prisma/adapter-neon` (compatible with Neon & Supabase PgBouncer transaction mode).
  - Avoid giant interactive `prisma.$transaction(...)` blocks containing hundreds of sequential queries (which can time out or abort on PgBouncer). Isolate per-student units and batch/parallelize small bounded writes.
  - Never create blank `Result` rows when `firstTest`, `secondTest`, and `exam` are all `null`. Delete cleared rows instead of persisting `null` ghosts.
- **Authentication**: Custom `jose` HS256 JWT cookies (`admin-token`, `teacher-token`, `student-token`, plus 30m `results-unlock`). Do not introduce `better-auth`.
- **Canonical Branching**: `main` is the default and active production branch (`origin/HEAD -> origin/main`). Feature work (such as `feat/portal-reforms`) branches from and merges into `main`.
- **Server-First Rendering & Skeletons**:
  - Keep root layout (`app/layout.tsx`), `app/(public)/layout.tsx`, `StructuredData.tsx`, `Footer.tsx`, and static pages as Server Components. Never wrap `PortalShell` in a root `framer-motion` page transition.
  - Auth DB helpers in `lib/teacher-auth.ts` (`getAuthenticatedAdmin`, `getAuthenticatedTeacher`, `getAuthenticatedStudent`) are wrapped in `React.cache()` to deduplicate layout + page checks per request.
  - Place exact shape-matching `loading.tsx` skeletons inside each `(dashboard)` route segment (sourced from `components/portals/skeletons.tsx`), never above `PortalShell`.
  - Dynamically split heavy client-only libraries (`recharts`, `papaparse`, `yet-another-react-lightbox`, `ChatAssistant`).
- **School Info & Metadata**: Canonical address, phone, email, and hours live in `lib/school-info.ts`. Subpage `metadata.title` exports must omit the `| The Benedictine Academy` suffix because `app/layout.tsx` applies `template: "%s | The Benedictine Academy"`.

## 2. Design System, Light/Dark Theme & `shadcn/ui`
- **Single Source of Truth (`app/globals.css`)**:
  - `:root` (Light) and `.dark` (Dark) define Benedictine Academy's semantic OKLCH tokens derived from the school palette: Warm Parchment (`#FAF7F2`), Deep Espresso (`#3D1902` / `#270F01`), Warm Cognac (`#8B5E3C`), and Benedictine Gold (`#D4AF37`).
  - **Typography**: `Cormorant Garamond` (`--font-display` / `--font-heading`, normal + italic) for editorial headings and report card mastheads; `Plus Jakarta Sans` (`--font-sans`) for body copy and portal interfaces with `tabular-nums` on numeric metrics and scores.
  - **Never** hardcode raw hex colors or `slate-*` / `gray-*` utilities inside portal pages or components. Always use semantic tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `text-primary-foreground`, `border-border`, `text-destructive`, `bg-success`, `bg-warning`).
  - Theme switching is handled via `next-themes` (`defaultTheme="system"`, `enableSystem`, `attribute="class"`, `disableTransitionOnChange`).
  - Report cards (`.report-card-surface`) enforce `color-scheme: only light` with paper-white backgrounds and print cleanly in Light mode regardless of the active portal theme.
- **`shadcn/ui` Exclusively**:
  - `components/ui/` is reserved strictly for genuine Radix-backed `shadcn/ui` primitives (`button`, `card`, `badge`, `input`, `label`, `textarea`, `select`, `table`, `tabs`, `dialog`, `alert-dialog`, `sheet`, `dropdown-menu`, `checkbox`, `switch`, `separator`, `skeleton`, `sonner`, `tooltip`, `progress`, `avatar`).
  - Portal/domain components (`PortalShell`, `ThemeToggle`, `ChangePasswordForm`, `DeleteConfirmModal`, `EditStudentModal`, `StudentCard`, `ReportCardView`, `LogoutButton`, etc.) live under `components/portals/` (or legacy paths re-exporting them if needed for public pages).
  - Never use `window.confirm()`, `window.alert()`, or hand-rolled backdrop modals — use `shadcn` `AlertDialog` and `Dialog`.
  - Use `lucide-react` icons consistently across the entire project (public pages and portals) — **no raw emojis** in UI buttons, headings, contact details, cards, or labels.
  - Mount `<Toaster />` (`sonner`) **once** in `app/layout.tsx` — never mount per-page toasters.

## 3. Data Freshness & Cache Revalidation
- **Portal Server Components**: Every authenticated portal layout/page must export `export const dynamic = "force-dynamic"` so Next.js never serves stale Full Route Cache snapshots.
- **API Route Mutations**: Every `POST`, `PUT`, `PATCH`, and `DELETE` route under `app/api/` must call `revalidatePath(...)` for all affected portal routes (e.g., `/admin-portal/dashboard`, `/admin-portal/students`, `/teacher-portal/dashboard`, `/student-portal/results`).
- **Client Mutations**: After every successful mutation, call `router.refresh()` and update/refetch client state with `{ cache: "no-store" }`.
- **State Discipline**: Never freeze mutable Server Component props (`initialStudents`, `initialSessions`, `initialTeachers`) inside un-synced `useState` without updating them when props refresh or refetching from the API.

## 4. Security & Authorization Invariants
- **Strict Role Verification in `lib/jwt.ts`**:
  - `getAdminFromSession()` MUST verify `payload.role === "ADMIN"` and `!payload.purpose`.
  - `getTeacherFromSession()` MUST verify `payload.role === "TEACHER"` and `!payload.purpose`.
  - `getStudentFromSession()` MUST verify `payload.role === "STUDENT"` and `!payload.purpose`.
  - Never rely on cookie name alone — cross-role token substitution must be impossible.
- **Database-Verified Teacher Scoping (`lib/teacher-auth.ts`)**:
  - Never trust stale JWT `assignedClass` claims for authorization. Always query the teacher's live `assignedClass` (Homeroom/Class Teacher) and `TeacherAssignment[]` (`className`, `subjectId`) from Prisma.
  - Subject teachers may only read/write scores for students in their assigned `className` and for their assigned `subjectId`s.
  - Only a student's Homeroom Class Teacher (`user.assignedClass === student.class`) or an `ADMIN` may edit `Attendance`, `SocialBehaviour`, and `classTeacherComment`.
  - Admin-only report card fields (`headTeacherComment`, `nextTermFees`, `outstandingFees`, `books`, `nextTermBegins`) may ONLY be modified by `ADMIN`.
- **Defense-in-Depth**:
  - All portal API routes (including `GET`) and all Admin/Teacher/Student Server Components must enforce session & role checks internally — never rely exclusively on `proxy.ts`.
  - Validate all API payloads with `zod`, never leak raw `error.message` in 500 responses, use `crypto.randomInt` (never `Math.random()`) for PINs/secrets, and never commit hardcoded passwords in `prisma/seed.ts`.
  - Rate limit login and PIN verification endpoints cleanly (by parsed client IP + identifier) without rate-limiting logout or `consume-unlock`.
  - Private files (admission uploads) must be served with `Cache-Control: private, no-store` and strict path allowlists.

## 5. PWA, Responsiveness & Print Rules
- **Responsive Shell**: All three portals (Admin, Teacher, Student) must use the unified `PortalShell` — collapsible desktop sidebar synced with `<main>` width + sticky mobile top bar with `Sheet` navigation drawer. Verify all views at `375px` (mobile), `768px` (tablet), and `1440px` (desktop).
- **Accessible Tables**: Wrap data tables in keyboard-scrollable containers (`tabIndex={0} role="region" aria-label="..."`) with `overflow-x-auto` and mobile-friendly layouts where appropriate.
- **PWA Safety**:
  - Never place React hooks (`useEffect`, `useState`, etc.) after conditional `return` statements (e.g., `InstallPrompt.tsx`).
  - Service Workers (`public/sw.js`) must **NEVER** intercept or cache `/admin-portal`, `/teacher-portal`, `/student-portal`, `/api/*`, `_rsc` requests, non-`GET` requests, non-`200` responses, or `response.redirected === true`.
  - Always maintain `app/error.tsx` and `app/global-error.tsx` error boundaries so runtime errors remain recoverable.
- **Print Styles**: Never apply `position: absolute` to `.print-area` inside `@media print` (breaks multi-page pagination). Always force light backgrounds and crisp contrast for report cards.

## 6. Verification Checklist Before Completing Work
1. Run `npx tsc --noEmit` and `npm run build` with zero errors.
2. Verify all modified API routes for authentication, role enforcement, teacher scoping, and immediate revalidation.
3. Verify affected UI flows in a real browser across Desktop (`1440px`), Tablet (`768px`), and Mobile (`375px`) in both Light and Dark themes.
