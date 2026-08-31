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

- [ ] T001 Add `AuthenticatedUser`, `RegisterRequest`, `LoginRequest` interfaces in `pirafood-contracts/src/auth.ts` and re-export them from `pirafood-contracts/src/index.ts` (per data-model.md §Shared Contract Ownership: no `password`/`passwordHash` outside `RegisterRequest`/`LoginRequest` input types)
- [ ] T002 [P] Add backend dependencies to `pirafood-api/package.json`: `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `argon2`, `cookie-parser`, and dev dependencies `@types/passport-jwt`, `@types/cookie-parser`, `supertest`, `@types/supertest`
- [ ] T003 [P] Add `"prisma:migrate": "prisma migrate dev"` script to `pirafood-api/package.json` (referenced by quickstart.md)
- [ ] T004 [P] Add `AUTH_JWT_SECRET` (example value only, e.g. output of `openssl rand -hex 32`) and `AUTH_SESSION_TTL_SECONDS=604800` to `pirafood-api/.env.example`, without committing any real secret
- [ ] T005 [P] Add `pirafood/contracts` build step verification: run `npm run build -w @pirafood/contracts` locally to confirm `auth.ts` compiles before backend/frontend consume it

**Checkpoint**: Shared types and dependencies are in place; no runtime behavior changed yet.

---

## Phase 2: Foundational — Backend Core (Blocking Prerequisites)

**Purpose**: Persistence, credential hashing, JWT/cookie mechanics, and CSRF fail-closed validation that `register`, `login`, `logout`, and `me` all depend on. **No user story endpoint work starts until this phase is complete.**

- [ ] T006 Add strength validation for `AUTH_JWT_SECRET` (minimum 32 characters, rejects a small blocklist such as `changeme`/`secret`/`password`) and `AUTH_SESSION_TTL_SECONDS` parsing (default `604800`) to `loadEnvironment` in `pirafood-api/src/config/environment.ts`, throwing a clear startup error on failure (research.md §Forca minima de AUTH_JWT_SECRET)
- [ ] T007 [P] Unit test `AUTH_JWT_SECRET` validation (missing, too short, blocklisted, valid) in `pirafood-api/src/config/environment.spec.ts`
- [ ] T008 [P] Add the `User` model to `pirafood-api/prisma/schema.prisma`: `id` (uuid), `name` (string), `email` (string, unique index, stored normalized), `passwordHash` (string), `createdAt` (datetime default now) — no other fields or relations (data-model.md §User)
- [ ] T009 Generate and commit the Prisma migration for the `User` table under `pirafood-api/prisma/migrations/` (depends on T008)
- [ ] T010 [P] Create `pirafood-api/src/auth/password.service.ts` with explicit Argon2id parameters (`type: argon2id`, `memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`) exposing `hash(password)` and `verify(hash, password)` (research.md §Hashing de senha)
- [ ] T011 [P] Unit test `password.service.ts` (hash produces a non-plaintext value, `verify` accepts the correct password and rejects an incorrect one, parameters are the fixed constants) in `pirafood-api/src/auth/password.service.spec.ts`
- [ ] T012 [P] Create `pirafood-api/src/auth/email-normalization.util.ts` exporting `normalizeEmail(email)` (trim + lowercase)
- [ ] T013 [P] Unit test `email-normalization.util.ts` (mixed case, surrounding whitespace) in `pirafood-api/src/auth/email-normalization.util.spec.ts`
- [ ] T014 Create `pirafood-api/src/auth/origin-guard.ts`: a NestJS guard applied to `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` implementing the fail-closed rule from research.md §Mitigacao de CSRF — `Origin` matches `WEB_ORIGIN` → allow; `Origin` absent and `Referer` matches `WEB_ORIGIN` → allow; either present but untrusted → `403`; both absent → `403`
- [ ] T015 [P] Unit test `origin-guard.ts` covering all four combinations (trusted Origin, absent Origin + trusted Referer, untrusted Origin/Referer, both absent) in `pirafood-api/src/auth/origin-guard.spec.ts`
- [ ] T016 Create `pirafood-api/src/auth/jwt-cookie.strategy.ts`: Passport `jwt` strategy that extracts the JWT from the `pirafood_session` cookie, verifies signature/expiration via `AUTH_JWT_SECRET` (HS256), and resolves the `User` by the `sub` claim (depends on T006, T008)
- [ ] T017 Create `pirafood-api/src/auth/jwt-auth.guard.ts` wrapping the `jwt` strategy for use on `GET /auth/me` and `POST /auth/logout` (depends on T016)
- [ ] T018 [P] Unit test `jwt-cookie.strategy.ts`/`jwt-auth.guard.ts` (valid token accepted, missing cookie rejected, tampered/expired token rejected) in `pirafood-api/src/auth/jwt-auth.guard.spec.ts`
- [ ] T019 [P] Create `pirafood-api/src/auth/auth.swagger.ts` with an `AuthenticatedUserDto` (`id`, `name`, `email` only — never `password`/`passwordHash`), mirroring the pattern in `health.swagger.ts`
- [ ] T020 Register `cookie-parser` middleware and enable `credentials: true` in the existing CORS configuration in `pirafood-api/src/main.ts` (required for the `pirafood_session` cookie to be sent/received cross-origin in local dev)
- [ ] T021 Create `pirafood-api/src/auth/auth.module.ts` wiring `PrismaService`, `PasswordService`, `JwtModule.register` (secret from `AUTH_JWT_SECRET`), `PassportModule`, and the `jwt` strategy (no controller yet — added per story below); register `AuthModule` in `pirafood-api/src/app.module.ts`

**Checkpoint**: Persistence, hashing, JWT/cookie validation, and CSRF fail-closed guard exist and are unit-tested. No HTTP endpoint is exposed yet — user story phases add the controller actions.

---

## Phase 3: User Story 1 - Cadastro (Priority: P1) 🎯 MVP

**Goal**: A visitor can create an account with name, email, and password; invalid or duplicate data is rejected; the password is never stored or returned in plaintext.

**Independent Test**: `POST /auth/register` with valid data returns `201` with `AuthenticatedUser`; a duplicate (including case-variant) email returns `409`; an invalid email or a password under 8 characters returns `400`; the persisted row has no plaintext password.

### Tests for User Story 1

- [ ] T022 [P] [US1] Integration test `POST /auth/register` (valid registration returns 201 `AuthenticatedUser` without password/hash; duplicate email including case variation returns 409; invalid email format returns 400; password under 8 characters returns 400) in `pirafood-api/src/auth/auth.integration.spec.ts` (create file; later stories append to it)

### Implementation for User Story 1

- [ ] T023 [P] [US1] Create `pirafood-api/src/auth/dto/register.dto.ts` with `class-validator` rules: `name` non-empty, `email` valid format, `password` minimum length 8, no composition rule
- [ ] T024 [US1] Implement `register(dto)` in `pirafood-api/src/auth/auth.service.ts`: normalize email (T012), hash password (T010), persist via Prisma, translate a unique-constraint violation into a domain conflict, return `AuthenticatedUser` shape only (depends on T010, T012, T021, T023)
- [ ] T025 [US1] Implement `POST /auth/register` in `pirafood-api/src/auth/auth.controller.ts` (guarded by `origin-guard.ts` from T014), returning `201`/`400`/`409`/`403` per contracts/auth.openapi.yaml, annotated with `@ApiResponse` using `AuthenticatedUserDto` (depends on T019, T024)
- [ ] T026 [US1] Wire `AuthController`/`register.dto.ts` into `auth.module.ts` (depends on T021, T025)

**Checkpoint**: Registration is fully functional and independently testable/verifiable via quickstart.md "Cadastro valido" and "Rejeicao de cadastro invalido" scenarios.

---

## Phase 4: User Story 2 - Login e Continuidade de Sessão (Priority: P1)

**Goal**: An account holder can log in with email/password, receive the `pirafood_session` cookie, and remain authenticated across navigation and reload via `GET /auth/me`, without ever revealing whether a failed login was due to a nonexistent email or a wrong password.

**Independent Test**: `POST /auth/login` with valid credentials returns `200` + sets `pirafood_session`; invalid credentials (wrong email or wrong password) return an identical generic `401`; `GET /auth/me` returns `200` with the cookie and `401` without it, and the cookie is reissued (sliding TTL) on each authenticated request.

### Tests for User Story 2

- [ ] T027 [P] [US2] Integration test `POST /auth/login` (valid credentials return 200 + `Set-Cookie: pirafood_session`; nonexistent email and wrong password both return the same generic 401 body) appended to `pirafood-api/src/auth/auth.integration.spec.ts`
- [ ] T028 [P] [US2] Integration test `GET /auth/me` (200 with valid cookie returns `AuthenticatedUser`; 401 without cookie; 401 with a tampered/expired cookie; response `Set-Cookie` carries a refreshed expiration on a valid request) appended to `pirafood-api/src/auth/auth.integration.spec.ts`

### Implementation for User Story 2

- [ ] T029 [P] [US2] Create `pirafood-api/src/auth/dto/login.dto.ts` with `class-validator` rules: `email` valid format, `password` required (no length rule — failure is generic regardless of cause)
- [ ] T030 [US2] Implement `validateCredentials(email, password)` and `login(dto)` in `pirafood-api/src/auth/auth.service.ts`: normalize email, look up `User`, verify password hash (T010), on any failure throw a single generic unauthorized error (no distinction surfaced), on success issue a signed JWT (depends on T010, T012, T016, T029)
- [ ] T031 [US2] Implement `POST /auth/login` in `pirafood-api/src/auth/auth.controller.ts` (guarded by `origin-guard.ts`), setting the `pirafood_session` cookie (`httpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`) on success, returning `200`/`401`/`403` (depends on T030)
- [ ] T032 [US2] Implement `GET /auth/me` in `pirafood-api/src/auth/auth.controller.ts` (guarded by `jwt-auth.guard.ts` from T017), returning `AuthenticatedUser` for the authenticated `User` and re-issuing the `pirafood_session` cookie with a refreshed `AUTH_SESSION_TTL_SECONDS` expiration on every successful call (sliding expiration per research.md §Continuidade de sessao sem refresh token) (depends on T017)

**Checkpoint**: Login and session continuity are fully functional; combined with US1, quickstart.md "Login e continuidade de sessao" and "Login invalido" scenarios pass end-to-end against the API.

---

## Phase 5: User Story 3 - Logout (Priority: P1)

**Goal**: An authenticated person can end their session; the browser that logged out is immediately treated as unauthenticated by every protected route.

**Independent Test**: `POST /auth/logout` while authenticated returns `204` and clears `pirafood_session`; a subsequent `GET /auth/me` on the same browser returns `401`.

### Tests for User Story 3

- [ ] T033 [P] [US3] Integration test `POST /auth/logout` (authenticated request returns 204 and clears `pirafood_session`; unauthenticated request returns 401; a `GET /auth/me` call after logout returns 401) appended to `pirafood-api/src/auth/auth.integration.spec.ts`

### Implementation for User Story 3

- [ ] T034 [US3] Implement `POST /auth/logout` in `pirafood-api/src/auth/auth.controller.ts` (guarded by both `origin-guard.ts` and `jwt-auth.guard.ts`), clearing the `pirafood_session` cookie (`Max-Age=0`, same `Path=/`/`SameSite`/`Secure` attributes used at issuance) and returning `204` (depends on T017, T032)

**Checkpoint**: The full backend authentication cycle (register → login → session continuity → protected access → logout) is complete and independently verifiable via quickstart.md's backend-facing scenarios.

---

## Phase 6: Backend Verification — Origin/Referer Matrix & OpenAPI Contract

**Purpose**: Cross-cutting checks that apply identically across all three `POST` routes and across the whole contract; kept here once to avoid duplicating the same assertions inside each story's phase.

- [ ] T035 Integration test covering all four `Origin`/`Referer` combinations from research.md §Mitigacao de CSRF (trusted `Origin` allowed; `Origin` absent + trusted `Referer` allowed; untrusted `Origin`/`Referer` → 403; both absent → 403) exercised against `POST /auth/register`, `POST /auth/login`, and `POST /auth/logout` in `pirafood-api/src/auth/auth.integration.spec.ts`
- [ ] T036 [P] Contract test verifying the NestJS-generated OpenAPI document exposes the exact paths/response codes (`register` 201/400/403/409, `login` 200/401/403, `logout` 204/401/403, `me` 200/401) matching `contracts/auth.openapi.yaml`, mirroring the pattern in `health.openapi.spec.ts`, in `pirafood-api/src/auth/auth.openapi.spec.ts`
- [ ] T037 Run `npm run test -w @pirafood/api` and confirm every backend task above (T007, T011, T013, T015, T018, T022, T027, T028, T033, T035, T036) passes together

**Checkpoint**: Backend is fully implemented, tested, and contract-verified. Frontend work can now safely consume all four endpoints.

---

## Phase 7: Foundational — Frontend Auth Client & State (Blocking Prerequisites)

**Purpose**: The shared TanStack Query-based client that every frontend story consumes. **No form/page/router work starts until this phase is complete.**

- [ ] T038 [P] Create `pirafood-web/src/features/auth/auth-api.ts`: `registerRequest`, `loginRequest`, `logoutRequest`, `fetchCurrentUser` functions using `fetch` with `credentials: 'include'` against the API base URL, typed with `AuthenticatedUser`/`RegisterRequest`/`LoginRequest` from `@pirafood/contracts`
- [ ] T039 Create `pirafood-web/src/features/auth/use-auth.ts`: `useCurrentUser()` query on key `['auth', 'me']`, plus `useRegisterMutation()`, `useLoginMutation()` (invalidates/sets `['auth', 'me']` on success), `useLogoutMutation()` (clears/invalidates `['auth', 'me']` on success) — no separate global auth store (depends on T038)
- [ ] T040 [P] Unit test `use-auth.ts` hooks with `fetch` mocked (query resolves to authenticated/unauthenticated state; mutations update the `['auth', 'me']` cache as expected) in `pirafood-web/src/features/auth/use-auth.spec.ts`
- [ ] T041 Create `pirafood-web/src/features/auth/protected-route.tsx`: while `useCurrentUser()` is pending, render a loading state; on `200`/success, render the protected children; on `401` (absent, invalid, or expired cookie — no cause distinction in the UI), do not render protected content and redirect to `/login` (depends on T039)
- [ ] T042 [P] Component test `protected-route.tsx` (loading state while pending, renders children when authenticated, redirects to `/login` when the query resolves to unauthenticated, including a transition from authenticated to unauthenticated mid-session) in `pirafood-web/src/features/auth/protected-route.spec.tsx`
- [ ] T043 [P] Create `pirafood-web/src/features/auth/auth-schemas.ts`: Zod schemas for registration (`name` required, `email` valid, `password` min length 8) and login (`email` valid, `password` required) mirroring, but not sharing code with, the backend DTOs

**Checkpoint**: Frontend has a single, server-authoritative source of authentication state ready for forms and pages to consume.

---

## Phase 8: User Story 1 - Cadastro (Frontend) (Priority: P1)

**Goal**: A visitor can complete registration through the UI with clear loading/success/validation/failure feedback, following the Design System.

**Independent Test**: Filling `/register` with valid data shows a success state and directs to `/login`; invalid/duplicate data shows field-specific feedback without navigating away.

- [ ] T044 [P] [US1] Component test `register-form.tsx` (field validation errors, loading state during submission, success feedback, duplicate-email/invalid-email server error feedback) in `pirafood-web/src/features/auth/register-form.spec.tsx`
- [ ] T045 [US1] Implement `pirafood-web/src/features/auth/register-form.tsx` using React Hook Form + Zod (`auth-schemas.ts`) and `useRegisterMutation()`, built from `@/components/ui` (Design System foundation), with loading/success/validation/failure states (depends on T039, T043)
- [ ] T046 [US1] Create `pirafood-web/src/pages/register-page.tsx` rendering `RegisterForm` and navigating to `/login` on success (depends on T045)

**Checkpoint**: Registration is usable end-to-end through the UI, independent of login/logout being wired into the router yet.

---

## Phase 9: User Story 2 - Login e Continuidade de Sessão (Frontend) (Priority: P1)

**Goal**: An account holder can log in through the UI, land on the minimal protected area, and remain authenticated across reloads.

**Independent Test**: Logging in with valid credentials reaches `/account` showing name and email; reloading the app on `/account` keeps the person authenticated without a new login; invalid credentials show one generic error message.

- [ ] T047 [P] [US2] Component test `login-form.tsx` (field validation, loading state, generic failure message rendering regardless of cause, success navigation) in `pirafood-web/src/features/auth/login-form.spec.tsx`
- [ ] T048 [US2] Implement `pirafood-web/src/features/auth/login-form.tsx` using React Hook Form + Zod and `useLoginMutation()`, with loading/success/validation/failure states and the Design System foundation (depends on T039, T043)
- [ ] T049 [US2] Create `pirafood-web/src/pages/login-page.tsx` rendering `LoginForm` and navigating to `/account` on success (depends on T048)
- [ ] T050 [US2] Create `pirafood-web/src/pages/account-page.tsx` rendering the authenticated `User`'s name and email from `useCurrentUser()` (no dashboard, profile, or business content) (depends on T039)
- [ ] T051 [US2] Component test `account-page.tsx` (renders name/email from `useCurrentUser()` data) in `pirafood-web/src/pages/account-page.spec.tsx`

**Checkpoint**: Login and session continuity work end-to-end through the UI (manually verifiable via quickstart.md's reload scenario), though `/account` is not yet reachable through router protection until Phase 11 wiring.

---

## Phase 10: User Story 3 - Logout (Frontend) (Priority: P1)

**Goal**: An authenticated person can end their session from the UI and is no longer treated as authenticated afterward.

**Independent Test**: Clicking logout on `/account` clears the session; a subsequent attempt to view `/account` redirects to `/login`.

- [ ] T052 [US3] Add a logout action (button + `useLogoutMutation()`) to `pirafood-web/src/pages/account-page.tsx`, navigating to `/login` on success (depends on T039, T050)
- [ ] T053 [P] [US3] Component test the logout action on `account-page.tsx` (invokes the mutation, navigates to `/login`, and — combined with T042 — leaves `ProtectedRoute` unable to render `/account` afterward) in `pirafood-web/src/pages/account-page.spec.tsx`

**Checkpoint**: The full authentication cycle (register → login → continuity → protected access → logout) is complete on both backend and frontend.

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Wire the router, and run the full quality gate across the whole feature.

- [ ] T054 Update `pirafood-web/src/app/router.tsx` to add `/register`, `/login` routes and an `/account` route wrapped in `ProtectedRoute` (depends on T041, T046, T049, T050, T052)
- [ ] T055 [P] Run `npm run lint`, `npm run format:check`, and `npm run build` at the repository root and resolve any issues introduced by this feature
- [ ] T056 Execute every scenario in [quickstart.md](./quickstart.md) manually against the running local stack (cadastro válido/inválido, login e continuidade, login inválido, proteção sem autenticação, sessão que expira durante o uso, logout, rejeição por Origin/Referer, falha de `AUTH_JWT_SECRET` fraco) and confirm each matches its expected result
- [ ] T057 Run `npm run test` at the repository root and confirm the full suite (contracts, API, web) passes together, including all tasks from Phases 2–10
- [ ] T058 Re-review [checklists/pre-tasks.md](./checklists/pre-tasks.md) against the implemented code (not just the planning artifacts) and note any item that would need to flip if re-evaluated post-implementation

**Checkpoint**: Feature 002 — Authentication is complete, tested at every documented layer, and verified against its own quickstart.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational — Backend Core (Phase 2)**: Depends on Phase 1 (needs `pirafood-contracts` types and backend dependencies). **Blocks Phases 3–6.**
- **User Story 1 Backend (Phase 3)**: Depends on Phase 2.
- **User Story 2 Backend (Phase 4)**: Depends on Phase 2. Its `GET /auth/me` reuses the guard from Phase 2 but does **not** require Phase 3 to be complete (independent of US1 beyond shared foundation).
- **User Story 3 Backend (Phase 5)**: Depends on Phase 2 and on `GET /auth/me` existing (T032) to be meaningfully verified, but the `POST /auth/logout` implementation itself only depends on the guard (T017).
- **Backend Verification (Phase 6)**: Depends on Phases 3, 4, and 5 all being complete (it exercises all three `POST` routes and the full contract).
- **Foundational — Frontend (Phase 7)**: Depends on Phase 6 (needs all four endpoints deployed and verified). **Blocks Phases 8–10.**
- **User Story 1/2/3 Frontend (Phases 8–10)**: Each depends on Phase 7. US2's `account-page.tsx` (T050) is a dependency of US3's logout action (T052), so Phase 10 depends on Phase 9 completing T050.
- **Polish (Phase 11)**: Depends on Phases 8, 9, and 10 all being complete.

### Parallel Opportunities

- Within Phase 1: T002, T003, T004, T005 can run in parallel (T001 first, since contracts are consumed later).
- Within Phase 2: T007, T010, T012, T014 (and their paired unit tests T007/T011/T013/T015) can run in parallel once T006/T008 land; T016→T017→T018 are sequential.
- Within Phase 3: T022 (test) and T023 (DTO) can run in parallel; T024 depends on T023; T025 depends on T024.
- Within Phase 4: T027, T028 (tests) and T029 (DTO) can run in parallel; T030 depends on T029; T031/T032 depend on T030.
- Phases 3, 4, and 5 backend implementation can be staffed in parallel by different people once Phase 2 is done, since they touch the same `auth.controller.ts`/`auth.service.ts` files but on additive, non-overlapping methods — coordinate merges to avoid conflicting edits to the same files.
- Within Phase 7: T038, T040, T043 can run in parallel; T039 depends on T038; T041/T042 depend on T039.
- Phases 8, 9, and 10 (frontend) can be staffed in parallel once Phase 7 is done, except that Phase 10 needs T050 (from Phase 9) to exist first.

---

## Implementation Strategy

### MVP First

The MVP is the full P1 set (US1 + US2 + US3 are all P1 in spec.md — the specification treats the complete register → login → continuity → protection → logout cycle as the minimum viable, independently shippable slice). Recommended order:

1. Complete Phase 1 (Setup) → Phase 2 (Backend Foundational).
2. Complete Phase 3 (US1 backend) → Phase 4 (US2 backend) → Phase 5 (US3 backend) → Phase 6 (Backend Verification). Stop here for an API-only checkpoint: the full cycle is testable via `curl`/`supertest` per quickstart.md.
3. Complete Phase 7 (Frontend Foundational) → Phase 8 (US1 frontend) → Phase 9 (US2 frontend) → Phase 10 (US3 frontend).
4. Complete Phase 11 (Polish) to wire the router and run the full quality gate.

### Incremental Delivery

Backend and frontend can each be demoed independently at their respective checkpoints (end of Phase 6 for API-only; end of Phase 10 for full UI), but neither is a smaller valid MVP than the full cycle — logout without registration/login, or login without logout, is not a coherent partial delivery per spec.md's Clarifications ("cadastro, login, continuidade de sessao, protecao de acesso e logout compoem o ciclo minimo completo de autenticacao segura desta feature").
