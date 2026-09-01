# Tasks: Product Catalog

**Input**: Design documents from `/specs/004-product-catalog/`  
**Prerequisites**: [plan.md](../plan.md), [spec.md](../spec.md), [research.md](../research.md), [data-model.md](../data-model.md), [contracts/products.openapi.yaml](../contracts/products.openapi.yaml), [quickstart.md](../quickstart.md), [quality.md](quality.md)

**Organization**: Tasks are grouped by user story (P1 priority) to enable independent implementation, testing, and incremental delivery.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story mapping (`[US1]`, `[US2]`, `[US3]`)
- Exact file paths are provided in descriptions

---

## Phase 1: Setup & Contracts

**Purpose**: Shared contract definitions and interface types in `@pirafood/contracts`

- [ ] T001 Export Product DTO interfaces (`Product`, `CreateProductRequest`, `UpdateProductRequest`) in `pirafood-contracts/src/products.ts`
- [ ] T002 Re-export product contracts in `pirafood-contracts/src/index.ts`

---

## Phase 2: Foundational (Database & Guard Infrastructure)

**Purpose**: Core persistence model and multi-tenant authorization guard required by all user stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 Define `Product` model and inverse relation in `Establishment` without `onDelete: Cascade` in `pirafood-api/prisma/schema.prisma`
- [ ] T004 Generate versioned Prisma migration for `Product` table in `pirafood-api/prisma/migrations/`
- [ ] T005 Update `EstablishmentAccessGuard` to support `request.params.establishmentId ?? request.params.id` in `pirafood-api/src/establishments/establishment-access.guard.ts`
- [ ] T006 Update unit test for `EstablishmentAccessGuard` verifying `params.establishmentId` support in `pirafood-api/src/establishments/establishment-access.guard.spec.ts`

**Checkpoint**: Database schema and multi-tenant guard ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Criar e listar produtos (Priority: P1) 🎯 MVP

**Goal**: Cadastrar e visualizar produtos do catálogo do estabelecimento com status inicial ativo e isolamento por estabelecimento.

**Independent Test**: Autenticar como pessoa administradora de um estabelecimento, criar produtos com dados válidos e sem descrição, verificar rejeição para nome/preço inválidos e confirmar que os produtos aparecem exclusivamente na lista do estabelecimento.

### Tests for User Story 1 ⚠️

- [ ] T007 [P] [US1] Create unit spec for DTO validation (`CreateProductDto`) in `pirafood-api/src/products/dto/create-product.dto.spec.ts`
- [ ] T008 [P] [US1] Create unit spec for `ProductsService.create` and `list` in `pirafood-api/src/products/products.service.spec.ts`
- [ ] T009 [P] [US1] Create unit spec for `ProductsController` (creation and list) in `pirafood-api/src/products/products.controller.spec.ts`
- [ ] T010 [P] [US1] Create HTTP integration spec for product creation, list, and multi-tenant isolation in `pirafood-api/src/products/products.integration.spec.ts`
- [ ] T011 [P] [US1] Create OpenAPI contract test for `/establishments/{establishmentId}/products` in `pirafood-api/src/products/products.openapi.spec.ts`
- [ ] T012 [P] [US1] Create component spec for `ProductsList` in `pirafood-web/src/features/products/products-list.spec.tsx`
- [ ] T013 [P] [US1] Create component spec for `ProductForm` in `pirafood-web/src/features/products/product-form.spec.tsx`

### Backend Implementation for User Story 1

- [ ] T014 [US1] Create `CreateProductDto` with `class-validator` (name non-empty after `.trim()`, `priceInCents > 0`, optional description) in `pirafood-api/src/products/dto/create-product.dto.ts`
- [ ] T015 [US1] Create Swagger response DTOs (`ProductDto`, `ErrorResponseDto`) in `pirafood-api/src/products/products.swagger.ts`
- [ ] T016 [US1] Implement `ProductsService.create` and `ProductsService.listForEstablishment` with description `.trim()` / `null` sanitization and `isActive = true` default in `pirafood-api/src/products/products.service.ts`
- [ ] T017 [US1] Implement `ProductsController` (`POST` with `OriginGuard` and `GET` with `JwtAuthGuard` + `EstablishmentAccessGuard`) in `pirafood-api/src/products/products.controller.ts`
- [ ] T018 [US1] Register `ProductsModule` importing `PrismaModule` in `pirafood-api/src/products/products.module.ts` and attach to `AppModule` in `pirafood-api/src/app.module.ts`

### Frontend Implementation for User Story 1

- [ ] T019 [P] [US1] Implement Zod schema for product creation/editing in `pirafood-web/src/features/products/product-schemas.ts`
- [ ] T020 [US1] Implement `createProduct` and `listProducts` fetch API client in `pirafood-web/src/features/products/products-api.ts`
- [ ] T021 [US1] Implement TanStack Query custom hooks (`useProducts`, `useCreateProduct`) in `pirafood-web/src/features/products/use-products.ts`
- [ ] T022 [US1] Implement `ProductForm` component with validation errors and BRL price input in `pirafood-web/src/features/products/product-form.tsx`
- [ ] T023 [US1] Implement `ProductsList` component with empty, loading, error states, and BRL formatted prices in `pirafood-web/src/features/products/products-list.tsx`
- [ ] T024 [US1] Create `ProductsPage` composing form, list, and establishment header in `pirafood-web/src/pages/products/products-page.tsx`
- [ ] T025 [US1] Register protected route `/establishments/:establishmentId/products` in `pirafood-web/src/app/router.tsx`

**Checkpoint**: User Story 1 (MVP) fully functional and testable independently

---

## Phase 4: User Story 2 - Consultar e editar um produto (Priority: P1)

**Goal**: Consultar os detalhes de um produto e alterar nome, descrição ou preço de um produto próprio, mantendo a sanitização e a resposta 404 observavelmente equivalente para acessos não autorizados.

**Independent Test**: Acessar um produto existente de um estabelecimento administrado, alterar nome, preço ou remover descrição, confirmando a atualização dos dados e a negação com HTTP 404 idêntico ao tentar acessar ou editar um produto de outro estabelecimento.

### Tests for User Story 2 ⚠️

- [ ] T026 [P] [US2] Add unit tests for `UpdateProductDto` in `pirafood-api/src/products/dto/update-product.dto.spec.ts`
- [ ] T027 [P] [US2] Add unit tests for `ProductsService.getById` and `ProductsService.update` in `pirafood-api/src/products/products.service.spec.ts`
- [ ] T028 [P] [US2] Add HTTP integration tests for `GET` and `PATCH /establishments/:establishmentId/products/:productId` (including FR-014 404 observable equivalence) in `pirafood-api/src/products/products.integration.spec.ts`
- [ ] T029 [P] [US2] Add page/component test for product detail and edit flow in `pirafood-web/src/pages/products/products-page.spec.tsx`

### Backend Implementation for User Story 2

- [ ] T030 [US2] Create `UpdateProductDto` with optional validated fields in `pirafood-api/src/products/dto/update-product.dto.ts`
- [ ] T031 [US2] Implement `ProductsService.getByIdForEstablishment` and `ProductsService.update` with `(id, establishmentId)` filter and FR-014 `NotFoundException('Product not found.')` in `pirafood-api/src/products/products.service.ts`
- [ ] T032 [US2] Add `GET` and `PATCH` endpoints for `:productId` in `pirafood-api/src/products/products.controller.ts`

### Frontend Implementation for User Story 2

- [ ] T033 [US2] Add `getProduct` and `updateProduct` methods in `pirafood-web/src/features/products/products-api.ts`
- [ ] T034 [US2] Add `useProduct` and `useUpdateProduct` hooks in `pirafood-web/src/features/products/use-products.ts`
- [ ] T035 [US2] Add edit modal/card or inline mode in `pirafood-web/src/features/products/product-form.tsx` or `pirafood-web/src/features/products/product-detail-card.tsx`
- [ ] T036 [US2] Integrate edit action into `ProductsList` and `ProductsPage` in `pirafood-web/src/pages/products/products-page.tsx`

**Checkpoint**: User Stories 1 AND 2 work independently and seamlessly together

---

## Phase 5: User Story 3 - Controlar disponibilidade administrativa (Priority: P1)

**Goal**: Ativar ou desativar um produto sem apaga-lo, de forma idempotente, preservando o histórico administrativo e impedindo compras futuras de produtos inativos.

**Independent Test**: Desativar um produto ativo de um estabelecimento administrado, verificar o selo "Inativo", repetir a desativação confirmando idempotência (mesmo estado, sem erro), e reativar o produto.

### Tests for User Story 3 ⚠️

- [ ] T037 [P] [US3] Add unit tests for `ProductsService.activate` and `ProductsService.deactivate` (verifying idempotency) in `pirafood-api/src/products/products.service.spec.ts`
- [ ] T038 [P] [US3] Add HTTP integration tests for `PATCH :productId/activate` and `:productId/deactivate` in `pirafood-api/src/products/products.integration.spec.ts`
- [ ] T039 [P] [US3] Add component tests for status toggle buttons and visual badges in `pirafood-web/src/features/products/products-list.spec.tsx`

### Backend Implementation for User Story 3

- [ ] T040 [US3] Implement `ProductsService.activate` and `ProductsService.deactivate` with state check for idempotency in `pirafood-api/src/products/products.service.ts`
- [ ] T041 [US3] Add `PATCH :productId/activate` and `PATCH :productId/deactivate` endpoints with `OriginGuard` in `pirafood-api/src/products/products.controller.ts`

### Frontend Implementation for User Story 3

- [ ] T042 [US3] Add `activateProduct` and `deactivateProduct` methods in `pirafood-web/src/features/products/products-api.ts`
- [ ] T043 [US3] Add `useActivateProduct` and `useDeactivateProduct` mutation hooks in `pirafood-web/src/features/products/use-products.ts`
- [ ] T044 [US3] Add status badge (Ativo/Inativo) and activate/deactivate action controls in `pirafood-web/src/features/products/products-list.tsx`

**Checkpoint**: All three user stories fully functional and testable independently

---

## Phase 6: Polish, Accessibility & Cross-Cutting Verification

**Purpose**: Keyboard accessibility, focus management, contract alignment, and end-to-end quickstart validation

- [ ] T045 [P] Verify and refine keyboard navigation, visible focus indicator, and non-color-only status badges following the Design System and existing components in `pirafood-web/src/features/products/products-list.tsx` and `product-form.tsx`
- [ ] T046 Run end-to-end validation scenarios from `specs/004-product-catalog/quickstart.md`
- [ ] T047 [P] Execute project-wide Quality Gate (`npm run lint`, `npm run format:check`, `npm run build`, `npm run test`) across monorepo

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - starts immediately.
- **Foundational (Phase 2)**: Depends on Phase 1 completion - BLOCKS all User Stories.
- **User Story 1 (Phase 3)**: Depends on Phase 2 completion (MVP!).
- **User Story 2 (Phase 4)**: Depends on Phase 2 completion and integrates with US1 product listing.
- **User Story 3 (Phase 5)**: Depends on Phase 2 completion and extends product status in US1 listing.
- **Polish (Phase 6)**: Depends on User Stories 1, 2, and 3 completion.

### User Story Execution Order

1. **User Story 1 (P1 - MVP)**: Creation + Listing + Tenant Isolation
2. **User Story 2 (P1)**: Detail Consultation + Editing
3. **User Story 3 (P1)**: Activate / Deactivate Idempotent Status Toggle

---

## Parallel Opportunities

- **Phase 1**: T001 and T002 can run sequentially or in parallel.
- **Phase 2**: T003 and T004 run first; T005 updates `EstablishmentAccessGuard` and T006 updates its unit tests.
- **Phase 3 (US1)**:
  - Tests T007–T013 can be written in parallel.
  - Frontend schema T019 can be created in parallel with backend DTO T014.
- **Phase 4 (US2)**: Tests T026–T029 can be written in parallel.
- **Phase 5 (US3)**: Tests T037–T039 can be written in parallel.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (`@pirafood/contracts`)
2. Complete Phase 2: Foundational (Prisma schema + `EstablishmentAccessGuard` update)
3. Complete Phase 3: User Story 1 (Create + List + Multi-tenant isolation)
4. **VALIDATE**: Run US1 tests and verify isolated catalog creation
5. Demo MVP!

### Incremental Delivery

1. Add User Story 2 → Test editing & FR-014 404 observable equivalence
2. Add User Story 3 → Test activate/deactivate idempotency
3. Run Phase 6 Quality Gate & Quickstart scenarios
