# Tasks: Auth Foundation

**Input**: Design documents from `/specs/002-auth-foundation/`
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/auth.openapi.yaml](./contracts/auth.openapi.yaml), [quickstart.md](./quickstart.md), [checklists/pre-tasks.md](./checklists/pre-tasks.md) (all approved, no open items)

**Tests**: Included. The approved research.md defines an explicit test strategy (unit, integration/HTTP, contract, component); this file turns it into concrete tasks. No Playwright/Cypress is introduced.

**Organization**: Tasks are grouped by user story (US1 = Cadastro, US2 = Login e Continuidade de Sessão, US3 = Logout) where the work is story-specific. Cross-cutting backend/frontend substrate that every story depends on lives in the Foundational phases (no story label), and cross-cutting verification that would otherwise be duplicated across stories (Origin/Referer validation, OpenAPI contract) lives in a dedicated Backend Verification phase.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1, US2, or US3 — omitted for Setup, Foundational, Backend Verification, and Polish tasks
- Every task lists the exact file(s) it touches

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add dependencies, shared contract types, and environment scaffolding needed by every later phase. No business logic yet.

- [X] T001 Add `AuthenticatedUser`, `RegisterRequest`, `LoginRequest` interfaces in `pirafood-contracts/src/auth.ts` and re-export them from `pirafood-contracts/src/index.ts` (per data-model.md §Shared Contract Ownership: no `password`/`passwordHash` outside `RegisterRequest`/`LoginRequest` input types)
- [X] T002 [P] Add backend dependencies to `pirafood-api/package.json`: `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `argon2`, `cookie-parser`, and dev dependencies `@types/passport-jwt`, `@types/cookie-parser`, `supertest`, `@types/supertest`
- [X] T003 [P] Add `"prisma:migrate": "prisma migrate dev"` script to `pirafood-api/package.json` (referenced by quickstart.md)
- [X] T004 [P] Add `AUTH_JWT_SECRET` (example value only, e.g. output of `openssl rand -hex 32`) and `AUTH_SESSION_TTL_SECONDS=604800` to `pirafood-api/.env.example`, without committing any real secret
- [X] T005 Add `pirafood/contracts` build step verification: run `npm run build -w @pirafood/contracts` locally to confirm `auth.ts` compiles before backend/frontend consume it (depends on T001)

**Checkpoint**: Shared types and dependencies are in place; no runtime behavior changed yet.

---

## Phase 2: Foundational — Backend Core (Blocking Prerequisites)

**Purpose**: Persistence, credential hashing, JWT/cookie mechanics, and CSRF fail-closed validation that `register`, `login`, `logout`, and `me` all depend on. **No user story endpoint work starts until this phase is complete.**

- [X] T006 Add strength validation for `AUTH_JWT_SECRET` (minimum 32 characters, rejects a small blocklist such as `changeme`/`secret`/`password`) and `AUTH_SESSION_TTL_SECONDS` parsing (default `604800`) to `loadEnvironment` in `pirafood-api/src/config/environment.ts`, throwing a clear startup error on failure (research.md §Forca minima de AUTH_JWT_SECRET)
- [X] T007 Unit test `AUTH_JWT_SECRET` validation (missing, too short, blocklisted, valid) in `pirafood-api/src/config/environment.spec.ts` (depends on T006)
- [X] T008 [P] Add the `User` model to `pirafood-api/prisma/schema.prisma`: `id` (uuid), `name` (string), `email` (string, unique index, stored normalized), `passwordHash` (string), `createdAt` (datetime default now) — no other fields or relations (data-model.md §User)
- [X] T009 Generate and commit the Prisma migration for the `User` table under `pirafood-api/prisma/migrations/` (depends on T008)
- [X] T010 [P] Create `pirafood-api/src/auth/password.service.ts` with explicit Argon2id parameters (`type: argon2id`, `memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`) exposing `hash(password)` and `verify(hash, password)` (research.md §Hashing de senha)
- [X] T011 Unit test `password.service.ts` (hash produces a non-plaintext value, `verify` accepts the correct password and rejects an incorrect one, parameters are the fixed constants) in `pirafood-api/src/auth/password.service.spec.ts` (depends on T010)
- [X] T012 [P] Create `pirafood-api/src/auth/email-normalization.util.ts` exporting `normalizeEmail(email)` (trim + lowercase)
- [X] T013 Unit test `email-normalization.util.ts` (mixed case, surrounding whitespace) in `pirafood-api/src/auth/email-normalization.util.spec.ts` (depends on T012)
- [X] T014 Create `pirafood-api/src/auth/origin-guard.ts`: a NestJS guard applied to `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` implementing the fail-closed rule from research.md §Mitigacao de CSRF — `Origin` matches `WEB_ORIGIN` → allow; `Origin` absent and `Referer` matches `WEB_ORIGIN` → allow; either present but untrusted → `403`; both absent → `403`
- [X] T015 Unit test `origin-guard.ts` covering all four combinations (trusted Origin, absent Origin + trusted Referer, untrusted Origin/Referer, both absent) in `pirafood-api/src/auth/origin-guard.spec.ts` (depends on T014)
- [X] T016 Create `pirafood-api/src/auth/jwt-cookie.strategy.ts`: Passport `jwt` strategy that extracts the JWT from the `pirafood_session` cookie, verifies signature/expiration via `AUTH_JWT_SECRET` (HS256), and resolves the `User` by the `sub` claim (depends on T006, T008)
- [X] T017 Create `pirafood-api/src/auth/jwt-auth.guard.ts` wrapping the `jwt` strategy for use on `GET /auth/me` and `POST /auth/logout` (depends on T016)
- [X] T018 Unit test `jwt-cookie.strategy.ts`/`jwt-auth.guard.ts` (valid token accepted, missing cookie rejected, tampered/expired token rejected) in `pirafood-api/src/auth/jwt-auth.guard.spec.ts` (depends on T017)
- [X] T019 [P] Create `pirafood-api/src/auth/auth.swagger.ts` with an `AuthenticatedUserDto` (`id`, `name`, `email` only — never `password`/`passwordHash`), mirroring the pattern in `health.swagger.ts`
- [X] T020 Register `cookie-parser` middleware and enable `credentials: true` in the existing CORS configuration in `pirafood-api/src/main.ts` (required for the `pirafood_session` cookie to be sent/received cross-origin in local dev)
- [X] T021 Create `pirafood-api/src/auth/auth.module.ts` wiring `PrismaService`, `PasswordService`, `JwtModule.register` (secret from `AUTH_JWT_SECRET`), `PassportModule`, and the `jwt` strategy (no controller yet — added per story below); register `AuthModule` in `pirafood-api/src/app.module.ts`

**Checkpoint**: Persistence, hashing, JWT/cookie validation, and CSRF fail-closed guard exist and are unit-tested. No HTTP endpoint is exposed yet — user story phases add the controller actions.

---

## Phase 3: User Story 1 - Cadastro (Priority: P1) 🎯 MVP

**Goal**: A visitor can create an account with name, email, and password; invalid or duplicate data is rejected; the password is never stored or returned in plaintext.

**Independent Test**: `POST /auth/register` with valid data returns `201` with `AuthenticatedUser`; a duplicate (including case-variant) email returns `409`; an invalid email or a password under 8 characters returns `400`; the persisted row has no plaintext password.

### Tests for User Story 1

- [X] T022 [US1] Integration test `POST /auth/register` (valid registration returns 201 `AuthenticatedUser` without password/hash; missing/empty required field, e.g. empty `name`, returns 400; invalid email format returns 400; password under 8 characters returns 400; duplicate email including case variation returns 409) in `pirafood-api/src/auth/auth.integration.spec.ts` (create file; later stories append to it). For the valid-registration case, additionally query the persisted `User` row via Prisma and assert `passwordHash` differs from the submitted plaintext password, matches the Argon2id hash format (starts with `$argon2id$`), and that no plaintext password field exists on the row — satisfying SC-003's storage-inspection requirement without exposing the hash in any HTTP response or log (depends on T025, T026 to pass — may be authored earlier, but cannot execute successfully until the endpoint exists)

### Implementation for User Story 1

- [X] T023 [P] [US1] Create `pirafood-api/src/auth/dto/register.dto.ts` with `class-validator` rules: `name` non-empty, `email` valid format, `password` minimum length 8, no composition rule
- [X] T024 [US1] Implement `register(dto)` in `pirafood-api/src/auth/auth.service.ts`: normalize email (T012), hash password (T010), persist via Prisma, translate a unique-constraint violation into a domain conflict, return `AuthenticatedUser` shape only (depends on T010, T012, T021, T023)
- [X] T025 [US1] Implement `POST /auth/register` in `pirafood-api/src/auth/auth.controller.ts` (guarded by `origin-guard.ts` from T014), returning `201`/`400`/`409`/`403` per contracts/auth.openapi.yaml, annotated with `@ApiResponse` using `AuthenticatedUserDto` (depends on T019, T024)
- [X] T026 [US1] Wire `AuthController`/`register.dto.ts` into `auth.module.ts` (depends on T021, T025)

**Checkpoint**: Registration is fully functional and independently testable/verifiable via quickstart.md "Cadastro valido" and "Rejeicao de cadastro invalido" scenarios.

---

## Phase 4: User Story 2 - Login e Continuidade de Sessão (Priority: P1)

**Goal**: An account holder can log in with email/password, receive the `pirafood_session` cookie, and remain authenticated across navigation and reload via `GET /auth/me`, without ever revealing whether a failed login was due to a nonexistent email or a wrong password.

**Independent Test**: `POST /auth/login` with valid credentials returns `200` + sets `pirafood_session`; invalid credentials (wrong email or wrong password) return an identical generic `401`; `GET /auth/me` returns `200` with the cookie and `401` without it, and the cookie is reissued (sliding TTL) on each authenticated request.

### Tests for User Story 2

- [X] T027 [US2] Integration test `POST /auth/login` (valid credentials return 200 + `Set-Cookie: pirafood_session`; nonexistent email and wrong password both return the same generic 401 body) appended to `pirafood-api/src/auth/auth.integration.spec.ts` (depends on T031 to pass)
- [X] T028 [US2] Integration test `GET /auth/me` (200 with valid cookie returns `AuthenticatedUser`; 401 without cookie; 401 with a tampered/expired cookie; response `Set-Cookie` carries a refreshed expiration on a valid request) appended to `pirafood-api/src/auth/auth.integration.spec.ts` (depends on T032 to pass)

### Implementation for User Story 2

- [X] T029 [P] [US2] Create `pirafood-api/src/auth/dto/login.dto.ts` with `class-validator` rules: `email` valid format, `password` required (no length rule — failure is generic regardless of cause)
- [X] T030 [US2] Implement `validateCredentials(email, password)` and `login(dto)` in `pirafood-api/src/auth/auth.service.ts`: normalize email, look up `User`, verify password hash (T010), on any failure throw a single generic unauthorized error (no distinction surfaced), on success issue a signed JWT (depends on T010, T012, T016, T029)
- [X] T031 [US2] Implement `POST /auth/login` in `pirafood-api/src/auth/auth.controller.ts` (guarded by `origin-guard.ts`), setting the `pirafood_session` cookie (`httpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`) on success, returning `200`/`401`/`403` (depends on T030)
- [X] T032 [US2] Implement `GET /auth/me` in `pirafood-api/src/auth/auth.controller.ts` (guarded by `jwt-auth.guard.ts` from T017), returning `AuthenticatedUser` for the authenticated `User` and re-issuing the `pirafood_session` cookie with a refreshed `AUTH_SESSION_TTL_SECONDS` expiration on every successful call (sliding expiration per research.md §Continuidade de sessao sem refresh token). Within feature 002's scope, `GET /auth/me` is the only authenticated non-terminal request that renews this window — no generic interceptor/middleware is introduced, and this is a feature-scoped implementation detail, not an architectural rule limiting which requests may renew sessions in future features (depends on T017)

**Checkpoint**: Login and session continuity are fully functional; combined with US1, quickstart.md "Login e continuidade de sessao" and "Login invalido" scenarios pass end-to-end against the API.

---

## Phase 5: User Story 3 - Logout (Priority: P1)

**Goal**: An authenticated person can end their session; the browser that logged out is immediately treated as unauthenticated by every protected route.

**Independent Test**: `POST /auth/logout` while authenticated returns `204` and clears `pirafood_session`; a subsequent `GET /auth/me` on the same browser returns `401`.

### Tests for User Story 3

- [X] T033 [US3] Integration test `POST /auth/logout` (authenticated request returns 204 and clears `pirafood_session`; unauthenticated request returns 401; a `GET /auth/me` call after logout returns 401) appended to `pirafood-api/src/auth/auth.integration.spec.ts` (depends on T034 to pass)

### Implementation for User Story 3

- [X] T034 [US3] Implement `POST /auth/logout` in `pirafood-api/src/auth/auth.controller.ts` (guarded by both `origin-guard.ts` and `jwt-auth.guard.ts`), clearing the `pirafood_session` cookie (`Max-Age=0`, same `Path=/`/`SameSite`/`Secure` attributes used at issuance) and returning `204`. `logout` deliberately does not renew the sliding-expiration window before clearing the cookie, since the session is being terminated rather than extended (depends on T017, T032)

**Checkpoint**: The full backend authentication cycle (register → login → session continuity → protected access → logout) is complete and independently verifiable via quickstart.md's backend-facing scenarios.

---

## Phase 6: Backend Verification — Origin/Referer Matrix, Controller Unit Test & OpenAPI Contract

**Purpose**: Cross-cutting checks that apply identically across all three `POST` routes and across the whole contract, plus the controller-level unit test required by research.md's approved test strategy; kept here once to avoid duplicating the same assertions inside each story's phase.

- [X] T035 Integration test covering all four `Origin`/`Referer` combinations from research.md §Mitigacao de CSRF (trusted `Origin` allowed; `Origin` absent + trusted `Referer` allowed; untrusted `Origin`/`Referer` → 403; both absent → 403) exercised against `POST /auth/register`, `POST /auth/login`, and `POST /auth/logout` in `pirafood-api/src/auth/auth.integration.spec.ts`
- [X] T036 [P] Contract test verifying the NestJS-generated OpenAPI document exposes the exact paths/response codes (`register` 201/400/403/409, `login` 200/401/403, `logout` 204/401/403, `me` 200/401) matching `contracts/auth.openapi.yaml`, mirroring the pattern in `health.openapi.spec.ts`, in `pirafood-api/src/auth/auth.openapi.spec.ts`
- [X] T037 [P] Unit test `auth.controller.ts` with a mocked `AuthService` (and other injected dependencies) in `pirafood-api/src/auth/auth.controller.spec.ts`, mirroring the pattern in `health.controller.spec.ts`. Verify only the controller's own responsibilities — not Prisma, Argon2id, JWT signing, or Origin/Referer validation, which already have dedicated tests (T011, T015, T018, T022/T027/T028/T033, T035): `register` delegates to `AuthService.register` and returns its result; `login` delegates to `AuthService.login` and sets the `pirafood_session` cookie with the documented attributes on the mocked response; `GET /auth/me` returns only the `AuthenticatedUser` shape for the mocked authenticated user (never `password`/`passwordHash`); `logout` clears `pirafood_session` and returns `204` (depends on T025, T031, T032, T034 existing)
- [X] T038 Run `npm run test -w @pirafood/api` and confirm every backend task above (T007, T011, T013, T015, T018, T022, T027, T028, T033, T035, T036, T037) passes together — confirmed: 12/12 suites, 62/62 tests pass against the live local Postgres (migration applied via `prisma migrate deploy`).

**Checkpoint**: Backend is fully implemented, unit- and integration-tested, and contract-verified. Frontend work can now safely consume all four endpoints.

---

## Phase 7: Foundational — Frontend Auth Client & State (Blocking Prerequisites)

**Purpose**: The shared TanStack Query-based client that every frontend story consumes. **No form/page/router work starts until this phase is complete.**

- [X] T039 [P] Create `pirafood-web/src/features/auth/auth-api.ts`: `registerRequest`, `loginRequest`, `logoutRequest`, `fetchCurrentUser` functions using `fetch` with `credentials: 'include'` against the API base URL, typed with `AuthenticatedUser`/`RegisterRequest`/`LoginRequest` from `@pirafood/contracts`
- [X] T040 Create `pirafood-web/src/features/auth/use-auth.ts`: `useCurrentUser()` query on key `['auth', 'me']`, plus `useRegisterMutation()`, `useLoginMutation()` (invalidates/sets `['auth', 'me']` on success), `useLogoutMutation()` (clears/invalidates `['auth', 'me']` on success) — no separate global auth store (depends on T039)
- [X] T041 Unit test `use-auth.ts` hooks with `fetch` mocked (query resolves to authenticated/unauthenticated state; mutations update the `['auth', 'me']` cache as expected) in `pirafood-web/src/features/auth/use-auth.spec.ts` (depends on T040)
- [X] T042 Create `pirafood-web/src/features/auth/protected-route.tsx`: while `useCurrentUser()` is pending, render a loading state; on `200`/success, render the protected children; on `401` (absent, invalid, or expired cookie — no cause distinction in the UI), do not render protected content and redirect to `/login` (depends on T040)
- [X] T043 Component test `protected-route.tsx` (loading state while pending, renders children when authenticated, redirects to `/login` when the query resolves to unauthenticated, including a transition from authenticated to unauthenticated mid-session) in `pirafood-web/src/features/auth/protected-route.spec.tsx` (depends on T042)
- [X] T044 [P] Create `pirafood-web/src/features/auth/auth-schemas.ts`: Zod schemas for registration (`name` required, `email` valid, `password` min length 8) and login (`email` valid, `password` required) mirroring, but not sharing code with, the backend DTOs

**Checkpoint**: Frontend has a single, server-authoritative source of authentication state ready for forms and pages to consume.

---

## Phase 8: User Story 1 - Cadastro (Frontend) (Priority: P1)

**Goal**: A visitor can complete registration through the UI with clear loading/success/validation/failure feedback, following the Design System.

**Independent Test**: Filling `/register` with valid data shows a success state and directs to `/login`; invalid/duplicate data shows field-specific feedback without navigating away.

- [X] T045 [US1] Component test `register-form.tsx` (field validation errors, loading state during submission, success feedback, duplicate-email/invalid-email server error feedback; keyboard-only navigation with Testing Library `userEvent` reaching every field and button in a usable order, the currently focused control exposing visible focus, and the form being completed and submitted using only the keyboard, with no mouse interaction required — per SC-009; not asserting visual color/contrast/outline rendering, only that focus/keyboard operability are reachable via the DOM) in `pirafood-web/src/features/auth/register-form.spec.tsx` (depends on T046 to pass)
- [X] T046 [US1] Implement `pirafood-web/src/features/auth/register-form.tsx` using React Hook Form + Zod (`auth-schemas.ts`) and `useRegisterMutation()`, built from `@/components/ui` (Design System foundation), with loading/success/validation/failure states (depends on T040, T044)
- [X] T047 [US1] Create `pirafood-web/src/pages/register-page.tsx` rendering `RegisterForm` and navigating to `/login` on success (depends on T046)
- [X] T048 [US1] Wire the `/register` route into `pirafood-web/src/app/router.tsx` (depends on T047)

**Checkpoint**: Registration is usable and reachable end-to-end through the UI at `/register`, independent of login/logout being wired in yet.

---

## Phase 9: User Story 2 - Login e Continuidade de Sessão (Frontend) (Priority: P1)

**Goal**: An account holder can log in through the UI, land on the minimal protected area, and remain authenticated across reloads.

**Independent Test**: Logging in with valid credentials reaches `/account` showing name and email; reloading the app on `/account` keeps the person authenticated without a new login; invalid credentials show one generic error message.

- [X] T049 [US2] Component test `login-form.tsx` (field validation, loading state, generic failure message rendering regardless of cause, success navigation; keyboard-only navigation with Testing Library `userEvent` reaching every field and button in a usable order, the currently focused control exposing visible focus, and the form being completed and submitted using only the keyboard, with no mouse interaction required — per SC-009; not asserting visual color/contrast/outline rendering, only that focus/keyboard operability are reachable via the DOM) in `pirafood-web/src/features/auth/login-form.spec.tsx` (depends on T050 to pass)
- [X] T050 [US2] Implement `pirafood-web/src/features/auth/login-form.tsx` using React Hook Form + Zod and `useLoginMutation()`, with loading/success/validation/failure states and the Design System foundation (depends on T040, T044)
- [X] T051 [US2] Create `pirafood-web/src/pages/login-page.tsx` rendering `LoginForm` and navigating to `/account` on success (depends on T050)
- [X] T052 [US2] Create `pirafood-web/src/pages/account-page.tsx` rendering the authenticated `User`'s name and email from `useCurrentUser()` (no dashboard, profile, or business content) (depends on T040)
- [X] T053 [US2] Component test `account-page.tsx` (renders name/email from `useCurrentUser()` data) in `pirafood-web/src/pages/account-page.spec.tsx` (depends on T052)
- [X] T054 [US2] Wire the `/login` route and the `/account` route — wrapped in `ProtectedRoute` (T042) — into `pirafood-web/src/app/router.tsx` (depends on T042, T051, T052)

**Checkpoint**: Login and session continuity work end-to-end through the UI, including router protection: `/login` and `/account` are both reachable, and `/account` redirects unauthenticated visitors per `ProtectedRoute` (manually verifiable via quickstart.md's reload scenario).

---

## Phase 10: User Story 3 - Logout (Frontend) (Priority: P1)

**Goal**: An authenticated person can end their session from the UI and is no longer treated as authenticated afterward.

**Independent Test**: Clicking logout on `/account` clears the session; a subsequent attempt to view `/account` redirects to `/login`.

- [X] T055 [US3] Add a logout action (button + `useLogoutMutation()`) to `pirafood-web/src/pages/account-page.tsx`, navigating to `/login` on success (depends on T040, T052)
- [X] T056 [US3] Component test the logout action on `account-page.tsx` (invokes the mutation, navigates to `/login`, and — combined with T043 and the router wiring from T054 — leaves `ProtectedRoute` unable to render `/account` afterward) in `pirafood-web/src/pages/account-page.spec.tsx` (depends on T055)

**Checkpoint**: The full authentication cycle (register → login → continuity → protected access → logout) is complete on both backend and frontend.

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Run the full quality gate across the whole feature and verify the finished implementation against the already-approved planning artifacts. Router wiring is already done incrementally in Phases 8 and 9 (T048, T054); no routing work remains here.

- [X] T057 [P] Run `npm run lint`, `npm run format:check`, and `npm run build` at the repository root and resolve any issues introduced by this feature — lint and build pass repo-wide; formatting fixed and verified clean for all files touched by this feature (pre-existing formatting debt in unrelated files, e.g. `.github/skills/*`, `specs/001-*`, was left untouched as out of scope).
- [X] T058 Execute every scenario in [quickstart.md](./quickstart.md) manually against the running local stack (cadastro válido/inválido, login e continuidade, login inválido, proteção sem autenticação, sessão que expira durante o uso, logout, rejeição por Origin/Referer, falha de `AUTH_JWT_SECRET` fraco, acessibilidade por teclado em `/register` e `/login`) and confirm each matches its expected result — confirmed manually via HTTP requests against the live API (register 201, duplicate 409, login 200 + Set-Cookie with documented attributes, `/auth/me` 200/401, wrong password generic 401, untrusted/missing Origin/Referer 403, logout 204 + subsequent `/auth/me` 401, weak `AUTH_JWT_SECRET` refuses to start). Keyboard accessibility was validated via the automated `register-form`/`login-form` component tests (T045/T049) rather than a live browser session, since no browser automation tool was used; manual test data cleaned up afterward.
- [X] T059 Run `npm run test` at the repository root and confirm the full suite (contracts, API, web) passes together, including all tasks from Phases 2–10 — confirmed: contracts 2/2, API 12/12 (62 tests), web 10/10 (29 tests).
- [X] T060 Verify the finished implementation against the approved sources of truth — [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/auth.openapi.yaml](./contracts/auth.openapi.yaml), and [quickstart.md](./quickstart.md) — confirming no functional requirement, entity, endpoint, security decision, or scope boundary was contradicted or silently expanded. This checks the built code against already-approved documents; it does not re-evaluate or change any `[x]`/`[ ]` marker in [checklists/pre-tasks.md](./checklists/pre-tasks.md), which remains the reviewer-owned planning-quality record it already was before implementation began — confirmed: `prisma/schema.prisma` has only the `User` model (no `Session`/`RefreshToken`/`Customer`/`Profile`/`Address`/`Order`); no guard is applied globally (each route opts in via `@UseGuards`); `pirafood-contracts` exports only `AuthenticatedUser`/`RegisterRequest`/`LoginRequest`, none containing `password`/`passwordHash`; Argon2id parameters, cookie name/attributes, `AUTH_JWT_SECRET` policy, and the four-case Origin/Referer matrix match research.md exactly; sliding expiration is re-issued only in `GET /auth/me`, never in `logout`; `/account` renders only name/email/logout with no dashboard/profile content.

**Checkpoint**: Feature 002 — Authentication is complete, tested at every documented layer, and verified against its own approved specification, plan, and quickstart.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational — Backend Core (Phase 2)**: Depends on Phase 1 (needs `pirafood-contracts` types and backend dependencies). **Blocks Phases 3–6.**
- **User Story 1 Backend (Phase 3)**: Depends on Phase 2.
- **User Story 2 Backend (Phase 4)**: Depends on Phase 2. Its `GET /auth/me` reuses the guard from Phase 2 but does **not** require Phase 3 to be complete (independent of US1 beyond shared foundation).
- **User Story 3 Backend (Phase 5)**: Depends on Phase 2 and on `GET /auth/me` existing (T032) to be meaningfully verified, but the `POST /auth/logout` implementation itself only depends on the guard (T017).
- **Backend Verification (Phase 6)**: Depends on Phases 3, 4, and 5 all being complete (it exercises all three `POST` routes and the full contract, plus the controller unit test that needs every action to exist).
- **Foundational — Frontend (Phase 7)**: Depends on Phase 6 (needs all four endpoints deployed and verified). **Blocks Phases 8–10.**
- **User Story 1 Frontend (Phase 8)**: Depends on Phase 7. Its router task (T048) makes `/register` reachable as soon as the phase completes.
- **User Story 2 Frontend (Phase 9)**: Depends on Phase 7. Its router task (T054) makes `/login` and the protected `/account` reachable as soon as the phase completes; because it edits the same `pirafood-web/src/app/router.tsx` file as T048, Phase 9's router task must land after Phase 8's.
- **User Story 3 Frontend (Phase 10)**: Depends on Phase 9 completing `account-page.tsx` (T052), since its logout action is added to that same page. No further router changes are needed.
- **Polish (Phase 11)**: Depends on Phases 8, 9, and 10 all being complete.

### Parallel Opportunities

- Within Phase 1: T002, T003, and T004 can run in parallel with each other and with T001 (different files, no shared dependency). T005 depends on T001 (it builds `pirafood-contracts` to confirm `auth.ts` compiles) and must run after it, not in parallel.
- Within Phase 2: T010, T012, and T014 are independent implementation tasks and can run in parallel with each other and with T006 (all different files). T007, T011, T013, T015, and T018 are each a test for the task immediately preceding it (T006, T010, T012, T014, and T017 respectively) and must run after that task lands — none of them are parallel to the task they test. T016 depends on T006 and T008; T017 depends on T016.
- Within Phase 3: T023 is independent and can start as soon as Phase 2 is done. T022 exercises the full `POST /auth/register` endpoint and depends on T025/T026 to pass, so it is not parallel to the implementation tasks even though it is listed first for TDD authoring. T024 depends on T023; T025 depends on T024.
- Within Phase 4: T029 is independent and can start as soon as Phase 2 is done. T027 depends on T031 and T028 depends on T032 to pass, so neither is parallel to the implementation tasks despite being listed first. T030 depends on T029; T031/T032 depend on T030.
- Phases 3, 4, and 5 backend implementation can be staffed in parallel by different people once Phase 2 is done, since they touch the same `auth.controller.ts`/`auth.service.ts` files but on additive, non-overlapping methods — coordinate merges to avoid conflicting edits to the same files.
- Within Phase 6: T035, T036, and T037 touch different files and are all independent of each other; they can run in parallel once Phases 3–5 are complete.
- Within Phase 7: T039 and T044 are independent and can run in parallel (different files, no shared dependency). T040 depends on T039. T041 tests `use-auth.ts` and depends on T040. T042 depends on T040. T043 tests `protected-route.tsx` and depends on T042.
- Phases 8 and 9 (frontend) both edit `pirafood-web/src/app/router.tsx` (T048 and T054) and must land sequentially — Phase 8 (including T048) before Phase 9 (including T054) — even though their forms/pages otherwise have no shared dependency. Phase 10 additionally needs T052 (from Phase 9) to exist first, since it edits the same `account-page.tsx`.

---

## Implementation Strategy

### MVP First

The MVP is the full P1 set (US1 + US2 + US3 are all P1 in spec.md — the specification treats the complete register → login → continuity → protection → logout cycle as the minimum viable, independently shippable slice). Recommended order:

1. Complete Phase 1 (Setup) → Phase 2 (Backend Foundational).
2. Complete Phase 3 (US1 backend) → Phase 4 (US2 backend) → Phase 5 (US3 backend) → Phase 6 (Backend Verification). Stop here for an API-only checkpoint: the full cycle is testable via `curl`/`supertest` per quickstart.md.
3. Complete Phase 7 (Frontend Foundational) → Phase 8 (US1 frontend, including the `/register` route) → Phase 9 (US2 frontend, including the `/login` and protected `/account` routes) → Phase 10 (US3 frontend).
4. Complete Phase 11 (Polish) to run the full quality gate and verify the implementation against the approved sources of truth.

### Incremental Delivery

Backend and frontend can each be demoed independently at their respective checkpoints (end of Phase 6 for API-only; end of Phase 10 for full UI), but neither is a smaller valid MVP than the full cycle — logout without registration/login, or login without logout, is not a coherent partial delivery per spec.md's Clarifications ("cadastro, login, continuidade de sessao, protecao de acesso e logout compoem o ciclo minimo completo de autenticacao segura desta feature").
