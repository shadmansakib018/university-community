# Handoff — University Community ("Quad")

Last updated: 2026-11-09 · Written for whoever picks this up next (including a fresh Claude Code session)

## 1. Current status

| Milestone | State |
|---|---|
| Planning docs (PRD, Architecture, Database, Plan) | ✅ Approved |
| **M1: Frontend foundation, routing, styling, layout** | ✅ **Complete, approved and committed** (see §8). |
| **M2: Database schema, RLS, authentication** | ✅ **Complete.** Migrations applied to the dev project 2026-11-09; owner tested every auth flow and approved; committed and pushed 2026-11-29. |
| **M3: University discovery and membership** | ✅ **Complete.** Seed applied to dev; owner tested and approved; committed and pushed 2026-11-29 (§10). |
| **M4: Group feed, posts, comments** | ✅ **Complete.** Owner tested and approved; committed and pushed 2026-12-06 (§11). |
| M5 | ⏸ Not started |

**Owner decisions for M2:** no Docker or local Supabase stack (the hosted project in `.env.local` is the dev database), and no new automated tests. Keep things simple and fast.

Everything is real data as of M4: auth, profiles, universities, groups, membership, posts and comments. There is no sample data left in the app; `src/test/fixtures.ts` is used only by unit tests.

**Before doing anything:** read [CLAUDE.md](../CLAUDE.md) and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md). Each milestone follows plan → approval → implement → verify → stop.

## 2. Features implemented (M1)

All routes from [ARCHITECTURE.md §5](ARCHITECTURE.md) render real pages:

| Route | What works |
|---|---|
| `/` | Landing page: hero, features, how it works, CTAs |
| `/signup` | Validated form (name, email, student status, password ×2), then a "check your email" screen |
| `/login` | Validated form. Any valid input navigates to `/dashboard` (mock). |
| `/forgot-password` | Validated form, then a non-enumerating "if an account exists…" message |
| `/reset-password` | Validated new-password form, then a toast and a redirect to `/login` |
| `/auth/callback` | "Email confirmed" placeholder |
| `/dashboard` | Joined-group cards, empty state, Discover CTA |
| `/discover` | Name search (min 2 chars), result count, empty state, Join / Leave (with confirm) |
| `/groups/:groupId` | Group header, membership button, create-post form, newest-first feed. Non-members see a join prompt. Unknown ID shows a not-found state. |
| `/groups/:groupId/posts/:postId` | Full post, author delete (confirm), oldest-first comments, add comment, delete own comment (confirm) |
| `/settings` | Public profile form (name, status), private account info (email, member since), log out |
| `*` | 404 page |

Cross-cutting: responsive nav (desktop bar, mobile sheet menu), account dropdown, skip-to-content link, "Preview mode" banner on signed-in pages, toasts, accessible form errors (`aria-invalid`, `aria-describedby`, `role="alert"`).

## 3. Important architectural decisions

Full list: [ARCHITECTURE.md §10](ARCHITECTURE.md). Security design: [DATABASE.md](DATABASE.md).

- **No custom backend.** Supabase RLS is the authorization layer. Frontend checks are UX only.
- **Anti-impersonation:** `author_id` / `user_id` default to `auth.uid()`, and column-level INSERT grants exclude them.
- **SECURITY DEFINER functions** use `set search_path = ''`, have execute revoked from `public, anon`, and only answer about the caller.
- **Profiles are public-only** (display name, status). Email never leaves `auth.users`.
- **Layering:** pages → hooks → `api.ts` → `src/lib/supabase.ts`. In M1, pages call `src/mocks/queries.ts` directly; each call site is marked `TODO(Mn)`.
- **Validation limits** live in `src/lib/validation.ts` and must match the DB CHECK constraints in DATABASE.md.
- **Route table** is in `src/app/routes.tsx` and shared by the app (`createBrowserRouter`) and tests (`createMemoryRouter`).
- **Product name** "Quad" is in `src/config/app.ts`, the only place to change it.
- **Theme:** indigo primary, light only (`src/index.css`). shadcn style `radix-nova`.

## 4. Files and folders worth reviewing

| Path | Why |
|---|---|
| `src/app/routes.tsx` | All routes, plus the M2 TODO for `RequireAuth` / `PublicOnlyRoute` |
| `src/app/layouts/AppLayout.tsx` | Signed-in shell; the mock user must be replaced by the auth session in M2 |
| `src/mocks/` | ⚠️ All sample data. Delete once M3/M4 replace it. |
| `src/lib/validation.ts` | Shared zod fields + `LIMITS` (mirror of DB constraints) |
| `src/features/*/schemas.ts` | Form schemas (auth, profile, posts, comments) |
| `src/components/shared/` | Reusable states, ConfirmDialog, FormTextField, etc. |
| `src/test/render.tsx`, `src/test/setup.ts` | Test helpers and jsdom polyfills for Radix |
| `e2e/smoke.spec.ts`, `playwright.config.ts` | E2E setup (desktop + mobile projects) |
| `eslint.config.js` | Note the scoped rule override for `src/components/ui/**` |
| `src/lib/supabase.ts` | **Untouched**; to be typed and env-checked in M2 |

Open TODO markers (search `TODO(M`) mark each spot that changes later:
- M2 (8): the 5 auth pages, `routes.tsx`, `AppLayout`, `SettingsPage`
- M3 (2): `DashboardPage`, `DiscoverPage`
- M3/M4 (1): `GroupPage`
- M4 (1): `PostPage`

## 5. Dependencies installed

**Runtime:** `react-router` 8, `lucide-react`, `react-hook-form`, `zod` 4, `@hookform/resolvers`, `tailwindcss` 4 + `@tailwindcss/vite`, plus what shadcn added: `radix-ui`, `class-variance-authority`, `cn` (shadcn's class merger), `shadcn` (CSS import), `tw-animate-css`, `sonner`, `@fontsource-variable/geist`. Already present: `@supabase/supabase-js`, `react`, `react-dom`.

**Dev:** `vitest` 5, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `@playwright/test` (Chromium installed via `npx playwright install chromium`).

**Removed:** `next-themes` (pulled in by shadcn's sonner; unnecessary with one theme).

**Added in M2 (dev):** `supabase` CLI 3.1.0. It works against the hosted project; Docker is not used.

## 6. Test results

**M2 (2026-11-09):** lint ✅ · typecheck ✅ · `npm test` ✅ 8 files, 68 tests · build ✅ (chunk warning, main JS now 895 kB because supabase-js was added) · `test:e2e` ✅ 6 passed. The e2e "signed-in shell" walkthrough was replaced by a signed-out-redirect check, because the shell now needs a real account.

**M1 (2026-10-12, final run):**

| Check | Result |
|---|---|
| `npm run lint` | ✅ pass (0 problems) |
| `npm run typecheck` | ✅ pass (strict) |
| `npm test` | ✅ 8 files, **66 tests** passed |
| `npm run build` | ✅ pass; ⚠️ chunk-size warning: main JS 672 kB (208 kB gzip) |
| `npm run test:e2e` | ✅ **6 passed** (3 smoke tests × desktop + mobile Chromium) |

Unit coverage: formatting helpers, all zod schemas (including the rule that `authorId` is stripped), university search and monograms, shared state components, ConfirmDialog confirm/cancel, CommentList author-only delete, SignUp form validation and success, and every route rendering.

## 7. Known bugs and unfinished work

No known functional bugs. Intentional M1 limitations:
- **No auth or persistence.** Login accepts any valid input. Join/leave, new posts, comments and deletes only change local page state and reset on navigation or refresh.
- **Membership isn't shared across pages:** joining on Discover doesn't update the Dashboard.
- **Deleting a sample post** navigates back to the group, where the post still appears (a toast explains this).
- **`LoadingState` / `ErrorState`** are built and tested but not used by any page yet (mock data is synchronous).
- **Feed pagination** ("Load more", 20 per page) → M4.
- **Bundle size warning** (672 kB) → route-level code splitting in M5 (plan risk #14).
- **Line endings:** Git warns "LF will be replaced by CRLF" on several files. This is harmless on Windows; consider adding `.gitattributes` (`* text=auto eol=lf`) before committing if the team uses mixed OSes.

## 8. Git state

Branch `main`. Planning and M1 were committed on 2026-10-12 in four commits on top of `55fa7c0 Initial React Vite project setup`:
1. `docs:` project docs and `CLAUDE.md`
2. `chore:` strict TS, path alias, Tailwind v4, shadcn/ui, Supabase client
3. `feat:` M1 app shell, routing, pages, shared components and mock data
4. `test:` Vitest/RTL unit tests and Playwright smoke tests

`.env.local` is ignored (`*.local`), and so are `dist/`, `playwright-report/` and `test-results/`. The `.claude/` folder (project skills) was removed by the owner. The `review-security` skill mentioned in the M2 plan no longer exists in the repo, so do that review manually against DATABASE.md §8.

## 9. Finishing Milestone 2

What's built (see [IMPLEMENTATION_PLAN.md › Milestone 2](IMPLEMENTATION_PLAN.md)):
- `supabase/migrations/`: `…_create_profiles.sql`, `…_create_communities.sql`, `…_create_discussions.sql` (exactly DATABASE.md §2–§6).
- `src/features/auth/`: `AuthProvider`, `AuthContext`, `useAuth` / `useCurrentUser`, `components/RequireAuth`, `components/PublicOnlyRoute`, `components/AuthLoading`, `api.ts`, `redirect.ts`; all five auth pages are wired up.
- `src/features/profile/api.ts`; Settings saves the profile and logs out for real. AppLayout and the Dashboard greeting use the real user.
- `src/lib/errors.ts`, typed `src/lib/supabase.ts`, `src/types/database.types.ts`, `src/vite-env.d.ts`.

Remaining steps:
1. ✅ CLI logged in and linked by the owner (2026-11-09).
2. ✅ Migrations applied with `npm run db:push` (CLI v3 needs `--remote`, already in the script; the CLI labels the project "production", which is just Supabase's default branch name). A live probe confirmed `anon` is denied on all six tables, on inserts and on `is_group_member`.
3. ✅ Types regenerated with `npm run db:types`.
4. ✅ **Supabase dashboard → Authentication → URL Configuration:**
   - Site URL: `http://localhost:5173`
   - Redirect URLs: `http://localhost:5173/**` and `http://localhost:4173/**` (add the Vercel domain in M5)
5. ✅ **Manual check** by the owner (2026-11-29): sign up → confirm email → dashboard → edit profile → log out → forgot password → reset all work. Hosted free-tier email is rate-limited (a few emails per hour).
6. **Security review** of migrations and auth code against DATABASE.md §5, §6 and §8 (the anon probe passed; the signed-in scenarios are a manual checklist).
7. ✅ Committed and pushed in four commits (chore CLI, feat migrations, feat auth, docs).

## 10. Milestone 3 status

Built (details in [IMPLEMENTATION_PLAN.md › Milestone 3](IMPLEMENTATION_PLAN.md)):
- 1,894 universities loaded from College Scorecard (`scripts/import-universities.ts` → `supabase/migrations/20261129120000_seed_universities.sql`); each has its group.
- Discover searches the database (debounced, 25 results max); Join / Leave are real. Dashboard lists joined groups. Group pages load the real university and membership.
- Posts and comments were still preview data until M4.
- Footer credits College Scorecard.

Verification (2026-11-29): lint ✅ · typecheck ✅ · `npm test` ✅ 68 · build ✅ · `test:e2e` ✅ 6.

✅ Owner tested search → join → dashboard → group page → leave (2026-11-29). Committed and pushed.

Notes:
- Signed-out users who open a protected page go to `/login?redirectTo=…`. After an explicit log-out they go to `/`.
- Known bug found after commit (fixed in M4): a malformed group id such as `/groups/group-1` showed a generic error instead of "Community not found", because `isGroupMember` sent it to Postgres.

## 11. Milestone 4 status

Built (details in [IMPLEMENTATION_PLAN.md › Milestone 4](IMPLEMENTATION_PLAN.md)):
- Group feed: real posts, newest first, 20 per page with "Load more". Members create posts from the form above the feed.
- Post page: full post, comments oldest first, add comment, delete own post (its comments cascade) or own comment, each with confirmation and a pending label.
- Non-members see the join prompt on both the group page and a post link; joining loads the feed or thread without a reload.
- Malformed group or post ids show "not found". `src/mocks/` and the "Preview mode" banner are gone.

Verification (2026-12-05): lint ✅ · typecheck ✅ · `npm test` ✅ 68 · build ✅ (chunk warning, M5) · `test:e2e` ✅ 6 · live API check of the new queries ✅ (accepted; signed-out denied). Signed-in flows were not exercised by an automated check; they need the owner's manual test.

✅ Owner tested post → open → comment → delete comment → delete post, "Load more", and the non-member / second-account checks (2026-12-06). Committed and pushed.

Next: M5 (testing, polish, deployment), which needs the owner's approval to start.
