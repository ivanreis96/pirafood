---
description: 'Task list for Project Foundation implementation'
---

# Tasks: Project Foundation

**Input**: Design documents from [specs/001-project-foundation](.)

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/health.openapi.yaml](contracts/health.openapi.yaml), [quickstart.md](quickstart.md)

**Tests**: Jest tests are required. They cover shared contract shape, health outcomes, and the web integration states; no artificial coverage target is required.

**Organization**: Tasks are grouped by user story after the shared foundation work.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the minimal workspace, local PostgreSQL infrastructure, and quality tooling.

- [x] T001 Create root workspace manifest and aggregate `dev`, `dev:db`, `dev:api`, `dev:web`, `lint`, `format`, `format:check`, `build`, and `test` scripts in `package.json`
- [x] T002 [P] Configure shared TypeScript, ESLint, Prettier, Jest, editor, and ignore rules in `tsconfig.base.json`, `eslint.config.mjs`, `prettier.config.mjs`, `jest.config.cjs`, `.editorconfig`, and `.gitignore`
- [x] T003 [P] Define local PostgreSQL with persistent storage and a readiness check in `compose.yaml`
- [x] T004 [P] Add safe root, API, and web environment examples in `.env.example`, `pirafood-api/.env.example`, and `pirafood-web/.env.example`
- [x] T005 [P] Write local setup, development, quality, and integration instructions in `README.md`
- [x] T006 Initialize contract package TypeScript build and quality scripts in `pirafood-contracts/package.json` and `pirafood-contracts/tsconfig.json`
- [x] T007 [P] Initialize NestJS API TypeScript, Jest, and quality configuration in `pirafood-api/package.json`, `pirafood-api/tsconfig.json`, and `pirafood-api/jest.config.cjs`
- [x] T008 [P] Initialize Vite React TypeScript, Jest, and quality configuration in `pirafood-web/package.json`, `pirafood-web/tsconfig.json`, and `pirafood-web/vite.config.ts`, and `pirafood-web/jest.config.cjs`

**Checkpoint**: The workspace can install dependencies, start PostgreSQL, and invoke baseline package scripts.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement the shared contract and runtime prerequisites needed by all stories.

- [x] T009 Define and export serializable integration status types and values in `pirafood-contracts/src/integration-status.ts` and `pirafood-contracts/src/index.ts`
- [x] T010 Add contract-shape tests in `pirafood-contracts/src/integration-status.spec.ts`
- [x] T011 Configure Prisma with a PostgreSQL datasource and no business models in `pirafood-api/prisma/schema.prisma`
- [x] T012 Create validated API environment configuration and lifecycle-managed Prisma access in `pirafood-api/src/config/environment.ts` and `pirafood-api/src/prisma.service.ts`
- [x] T013 Configure API bootstrap, root module, local CORS, and Swagger publication in `pirafood-api/src/main.ts` and `pirafood-api/src/app.module.ts`
- [x] T014 Configure the web entry point, React Router root route, TanStack Query provider, and typed web environment in `pirafood-web/src/main.tsx`, `pirafood-web/src/app/router.tsx`, `pirafood-web/src/app/providers.tsx`, and `pirafood-web/src/config/environment.ts`

**Checkpoint**: The contracts build independently; the API has Prisma configuration; the web has routing and query infrastructure, with no domain code.

---

## Phase 3: User Story 1 - Verify Local Integrated Flow (Priority: P1) MVP

**Goal**: Prove `WEB -> API -> Prisma -> PostgreSQL` with distinct healthy, database-unavailable, and API-unreachable outcomes.

**Independent Test**: Start all components and request the Foundation status. Stop only PostgreSQL to receive the structured persistence-unavailable state; stop the API to receive the web communication-failure state.

### Tests for User Story 1

- [x] T015 [P] [US1] Add API health-service tests for connected and unavailable PostgreSQL in `pirafood-api/src/health/health.service.spec.ts`
- [x] T016 [P] [US1] Add API controller tests for `200` healthy and `503` database-unavailable responses in `pirafood-api/src/health/health.controller.spec.ts`
- [x] T017 [P] [US1] Add web client/query tests for success, structured `503`, network failure, loading, and retry in `pirafood-web/src/features/integration/integration-query.spec.tsx`
- [x] T018 [P] [US1] Add accessible status-content tests for the three outcomes in `pirafood-web/src/features/integration/integration-status-card.spec.tsx`

### Implementation for User Story 1

- [x] T019 [US1] Implement the Prisma-backed availability check without business-data access in `pirafood-api/src/health/health.service.ts`
- [x] T020 [US1] Implement `GET /health` and its `200`/`503` responses in `pirafood-api/src/health/health.controller.ts` and `pirafood-api/src/health/health.module.ts`
- [x] T021 [US1] Add Swagger metadata matching the availability contract in `pirafood-api/src/health/health.swagger.ts` and `pirafood-api/src/health/health.controller.ts`
- [x] T022 [US1] Implement typed API access and manual TanStack Query refetch with network-response classification in `pirafood-web/src/features/integration/integration-client.ts` and `pirafood-web/src/features/integration/integration-query.ts`
- [x] T023 [US1] Implement loading, healthy, persistence-unavailable, API-unreachable, and retry presentation in `pirafood-web/src/features/integration/integration-status-card.tsx`
- [x] T024 [US1] Compose the Foundation page and expose it at the root route in `pirafood-web/src/pages/foundation-page.tsx` and `pirafood-web/src/app/router.tsx`

**Checkpoint**: The three scenarios in [quickstart.md](quickstart.md) are independently demonstrable without business entities or workflows.

---

## Phase 4: User Story 2 - Reuse the Visual Foundation (Priority: P2)

**Goal**: Apply a minimal, mobile-first, accessible visual foundation to the integration page for future reuse.

**Independent Test**: At smartphone and desktop widths, use only the keyboard to reach and retry the integration verification; status remains readable, semantic, and not color-only.

### Tests for User Story 2

- [x] T025 [P] [US2] Add accessibility tests for labels, focusable retry, and non-color status content in `pirafood-web/src/pages/foundation-page.spec.tsx`
- [x] T026 [P] [US2] Add behavior tests for the required Button and Card primitives in `pirafood-web/src/components/ui/button.spec.tsx` and `pirafood-web/src/components/ui/card.spec.tsx`

### Implementation for User Story 2

- [x] T027 [US2] Configure Tailwind, shadcn/ui aliases, and semantic PiraFood tokens from the Design System foundation in `pirafood-web/tailwind.config.ts`, `pirafood-web/components.json`, and `pirafood-web/src/styles/globals.css`
- [x] T028 [P] [US2] Add only the required reusable Button and Card primitives in `pirafood-web/src/components/ui/button.tsx` and `pirafood-web/src/components/ui/card.tsx`
- [x] T029 [US2] Apply responsive layout, semantic styling, typography, visible focus, and non-color state indicators in `pirafood-web/src/pages/foundation-page.tsx` and `pirafood-web/src/features/integration/integration-status-card.tsx`

**Checkpoint**: The visual foundation is used by the page and adds no unused component catalog or domain UI.

---

## Phase 5: User Story 3 - Validate the Foundation Before Evolution (Priority: P3)

**Goal**: Make the availability contract and quality gates discoverable and repeatable.

**Independent Test**: Run each root quality command and open API documentation; the contract describes both healthy and persistence-unavailable responses.

### Tests for User Story 3

- [x] T030 [P] [US3] Add API-to-contract compatibility coverage in `pirafood-api/src/health/health.contract.spec.ts`
- [x] T031 [P] [US3] Add OpenAPI documentation coverage for `GET /health` `200` and `503` definitions in `pirafood-api/src/health/health.openapi.spec.ts`

### Implementation for User Story 3

- [x] T032 [US3] Finalize callable package-level build, lint, format-check, and Jest scripts in `pirafood-contracts/package.json`, `pirafood-api/package.json`, `pirafood-web/package.json`, and `package.json`
- [x] T033 [US3] Validate the generated Swagger document against `specs/001-project-foundation/contracts/health.openapi.yaml` through an automated compatibility test, updating only `pirafood-api/src/health/health.swagger.ts` or `pirafood-api/src/health/health.controller.ts` if a divergence is detected.
- [x] T034 [US3] Document the API documentation URL, contract boundary, and local validation scenarios in `README.md` and `specs/001-project-foundation/quickstart.md`

**Checkpoint**: Quality gates are one command per category and availability behavior is documented without duplicating domain concerns.

---

## Phase 6: Polish and Cross-Cutting Validation

- [x] T035 [P] Review tracked environment and Docker configuration for versioned secrets in `.gitignore`, `.env.example`, `pirafood-api/.env.example`, `pirafood-web/.env.example`, and `compose.yaml`
- [x] T036 [P] Review `pirafood-contracts/src/`, `pirafood-api/src/`, and `pirafood-web/src/` and remove premature domain entities, workflows, modules, or abstractions
- [x] T037 Run healthy, database-unavailable, and API-unreachable scenarios from [quickstart.md](quickstart.md) and correct related guidance in `README.md`
- [x] T038 Run `npm run format:check`, `npm run lint`, `npm run build`, and `npm run test` from `package.json`, resolving only failures introduced by this feature

---

## Dependencies and Execution Order

- **Phase 1** starts immediately; T001 enables package configuration, while T002-T005 are parallelizable.
- **Phase 2** depends on Phase 1 and blocks all stories.
- **US1 (P1)** depends only on Phase 2 and is the MVP.
- **US2 (P2)** depends on the P1 Foundation page but not US3; token work is independent of health logic.
- **US3 (P3)** depends on the P1 endpoint and quality configuration; it may overlap US2 after T024.
- **Phase 6** follows all desired stories.

### Parallel Opportunities

- T002-T005, T007-T008, T010-T011, T015-T018, T025-T026, and T030-T031 are different-file tasks that can run in parallel once their listed prerequisites are ready.

## Implementation Strategy

### MVP First

1. Complete Phases 1 and 2.
2. Complete US1 and validate all three scenarios in [quickstart.md](quickstart.md).
3. Continue with US2 visual reuse and US3 quality/documentation.

### Incremental Delivery

1. Workspace, PostgreSQL, and contracts with no business domain.
2. End-to-end availability proof.
3. Accessible mobile-first visual foundation applied to that proof.
4. Discoverable OpenAPI contract and repeatable quality gates.

## Notes

- `[P]` means different-file work without an unfinished dependency; it does not require concurrent execution.
- `pirafood-contracts` stays limited to the serializable availability contract. Implementations remain in their owning API or web package.
