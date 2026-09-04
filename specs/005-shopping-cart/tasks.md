# Tasks: Shopping Cart

**Input**: Design documents from `/specs/005-shopping-cart/`  
**Prerequisites**: [plan.md](../plan.md), [spec.md](../spec.md), [research.md](../research.md), [data-model.md](../data-model.md), [contracts/public-catalog.openapi.yaml](../contracts/public-catalog.openapi.yaml), [quickstart.md](../quickstart.md), [quality.md](quality.md)

**Organization**: Tasks are grouped by user story (P1 priority) to enable independent implementation, testing, and incremental delivery.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story mapping (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Exact file paths are provided in descriptions

---

## Phase 1: Setup & Contracts

**Purpose**: Shared contract definitions and interface types in `@pirafood/contracts`

- [x] T001 Export public catalog and cart interfaces (`PublicProduct`, `Cart`, `CartItem`, `PersistedCart`, `PersistedCartItem`) in `pirafood-contracts/src/cart.ts`
- [x] T002 Re-export cart contracts in `pirafood-contracts/src/index.ts`

---

## Phase 2: Foundational (Backend Public Catalog & Routing Infrastructure)

**Purpose**: Public read endpoint in backend and routing foundations for customer shopping experience

**⚠️ CRITICAL**: No user story frontend work can begin until this phase is complete

- [x] T003 Implement `ProductsService.listPublicForEstablishment` (filtering exclusively `isActive: true` on `Product` model) in `pirafood-api/src/products/products.service.ts`
- [x] T004 Add Swagger response DTO `PublicProductDto` in `pirafood-api/src/products/products.swagger.ts`
- [x] T005 Implement unauthenticated endpoint `GET /public/establishments/:establishmentId/products` in `pirafood-api/src/products/products.controller.ts`
- [x] T006 [P] Add unit tests for `ProductsService.listPublicForEstablishment` in `pirafood-api/src/products/products.service.spec.ts`
- [x] T007 [P] Add unit tests for `ProductsController.listPublic` in `pirafood-api/src/products/products.controller.spec.ts`
- [x] T008 [P] Add HTTP integration test for public catalog query and 404 behavior in `pirafood-api/src/products/products.integration.spec.ts`
- [x] T009 [P] Add OpenAPI contract test for `/public/establishments/{establishmentId}/products` in `pirafood-api/src/products/products.openapi.spec.ts`

**Checkpoint**: Backend public catalog ready and tested - user story implementation on frontend can begin

---

## Phase 3: User Story 1 - Visualizar produtos disponíveis de um estabelecimento (Priority: P1) 🎯 MVP

**Goal**: Permitir que consumidores (visitantes ou autenticados) consultem publicamente o catálogo de produtos ativos de um estabelecimento sem exigir autenticação.

**Independent Test**: Acessar publicamente a rota `/e/:establishmentId` de um estabelecimento com produtos ativos e inativos, verificando que apenas os itens ativos são exibidos com nome, descrição (quando existente), preço formatado em BRL e botão para adicionar ao carrinho.

### Tests for User Story 1 ⚠️

- [x] T010 [P] [US1] Create unit spec for public catalog fetch client in `pirafood-web/src/features/products/products-api.spec.ts`
- [x] T011 [P] [US1] Create component spec for `PublicCatalogPage` (loading, empty, success, error states) in `pirafood-web/src/pages/public/public-catalog-page.spec.tsx`

### Frontend Implementation for User Story 1

- [x] T012 [US1] Implement `listPublicProducts` fetch client in `pirafood-web/src/features/products/products-api.ts`
- [x] T013 [US1] Implement `usePublicProducts` hook with TanStack Query in `pirafood-web/src/features/products/use-products.ts`
- [x] T014 [US1] Create `PublicCatalogPage` composing the public active products list with loading, empty, and error states in `pirafood-web/src/pages/public/public-catalog-page.tsx`
- [x] T015 [US1] Register public route `/e/:establishmentId` in `pirafood-web/src/app/router.tsx`

**Checkpoint**: User Story 1 (MVP) fully functional and testable independently

---

## Phase 4: User Story 2 - Adicionar produtos ao carrinho (Priority: P1)

**Goal**: Permitir que visitantes e usuários autenticados adicionem produtos ao carrinho sem login, incrementando quantidade de itens repetidos e calculando subtotais e contagem total derivados em BRL com persistência mínima no `localStorage`.

**Independent Test**: Na página `/e/:establishmentId`, adicionar um produto ativo ao carrinho, clicar novamente para incrementar para quantidade 2, verificar a atualização do subtotal derivado e a persistência do estado mínimo no `localStorage` após recarregar a página.

### Tests for User Story 2 ⚠️

- [x] T016 [P] [US2] Create unit test for cart state, addition, quantity increment, minimal localStorage persistence, rehydration on reload/reopen, and verification that derived values (totalItems, subtotalInCents, isUnavailable) are computed in memory and not persisted as ground truth in `pirafood-web/src/features/cart/use-cart.spec.tsx`
- [x] T017 [P] [US2] Create component test for Cart button / badge and Cart Sheet in `pirafood-web/src/features/cart/cart-sheet.spec.tsx`

### Frontend Implementation for User Story 2

- [x] T018 [US2] Create `CartContext` and `CartProvider` with `localStorage` (`pirafood:cart`) minimal persistence and derived state calculations (`totalItems`, `subtotalInCents`) in `pirafood-web/src/features/cart/cart-context.tsx`
- [x] T019 [US2] Create custom hook `useCart` exposing items, addition, derived totals, and cart state in `pirafood-web/src/features/cart/use-cart.ts`
- [x] T020 [US2] Create `CartItemRow` component displaying product name, unit price, quantity, and item subtotal in `pirafood-web/src/features/cart/cart-item-row.tsx`
- [x] T021 [US2] Create `CartSheet` / view component displaying item list, total items count, subtotal in BRL, and empty state in `pirafood-web/src/features/cart/cart-sheet.tsx`
- [x] T022 [US2] Integrate `CartProvider` into global providers or public layout in `pirafood-web/src/app/providers.tsx`
- [x] T023 [US2] Integrate "Adicionar ao carrinho" button and floating/header Cart trigger in `pirafood-web/src/pages/public/public-catalog-page.tsx`

**Checkpoint**: User Stories 1 AND 2 work independently and seamlessly together

---

## Phase 5: User Story 3 - Gerenciar itens do carrinho (Priority: P1)

**Goal**: Permitir que o consumidor altere quantidades (+/-), desabilitando decremento em quantidade 1, remova itens explicitamente e esvazie o carrinho com recálculo automático de valores derivados.

**Independent Test**: Incrementar quantidade de um item para 2, decrementar de volta para 1 e confirmar que o botão `-` fica desabilitado; remover o item pelo botão de remoção explícita; adicionar novos itens e acionar "Esvaziar carrinho", confirmando o estado vazio.

### Tests for User Story 3 ⚠️

- [x] T024 [P] [US3] Add unit tests for quantity increment, decrement disabled at 1, explicit removal, and clear cart in `pirafood-web/src/features/cart/use-cart.spec.tsx`
- [x] T025 [P] [US3] Add component tests for quantity controls (+, - disabled at 1), explicit removal button, and clear cart button in `pirafood-web/src/features/cart/cart-sheet.spec.tsx`

### Frontend Implementation for User Story 3

- [x] T026 [US3] Implement `updateQuantity`, `removeItem`, and `clearCart` actions in `pirafood-web/src/features/cart/cart-context.tsx`
- [x] T027 [US3] Connect increment, decrement (disabled when `quantity === 1`), and explicit remove controls in `pirafood-web/src/features/cart/cart-item-row.tsx`
- [x] T028 [US3] Add "Esvaziar carrinho" action and confirmation in `pirafood-web/src/features/cart/cart-sheet.tsx`

**Checkpoint**: User Stories 1, 2, and 3 work independently and seamlessly together

---

## Phase 6: User Story 4 - Garantir contexto de estabelecimento único (Priority: P1)

**Goal**: Garantir que o carrinho contenha itens de apenas um estabelecimento por vez, interceptando tentativas de adicionar produtos de outro estabelecimento com diálogo de substituição explícita sem descarte silencioso.

**Independent Test**: Com itens do Estabelecimento A no carrinho, navegar para `/e/:establishmentIdB` e tentar adicionar um produto do Estabelecimento B; verificar que o diálogo de conflito é exibido, cancelar preserva o carrinho A, e confirmar substitui pelo item B.

### Tests for User Story 4 ⚠️

- [x] T029 [P] [US4] Add unit tests in `use-cart.spec.tsx` for establishment conflict detection and explicit replacement flow in `pirafood-web/src/features/cart/use-cart.spec.tsx`
- [x] T030 [P] [US4] Add component spec for `CartConflictDialog` in `pirafood-web/src/features/cart/cart-conflict-dialog.spec.tsx`

### Frontend Implementation for User Story 4

- [x] T031 [US4] Create `CartConflictDialog` component informing about the other establishment and offering Cancel vs Replace actions in `pirafood-web/src/features/cart/cart-conflict-dialog.tsx`
- [x] T032 [US4] Integrate conflict detection and `CartConflictDialog` handling into `pirafood-web/src/features/cart/cart-context.tsx` and `public-catalog-page.tsx`

**Checkpoint**: Single-establishment constraint enforced safely and reliably

---

## Phase 7: Reconciliação Natural de Disponibilidade e Preço

**Goal**: Reconciliar em memória itens do carrinho com a resposta do catálogo ativo: marcar itens desativados como "Indisponível", desabilitar alterações de quantidade, excluí-los do subtotal, permitir remoção explícita, restaurar disponibilidade na reativação e atualizar preço de referência para itens ativos.

**Independent Test**: Adicionar produtos A e B ao carrinho; desativar produto B e alterar preço do produto A no backend; recarregar `/e/:establishmentId` e verificar que o produto B exibe selo "Indisponível", controles de quantidade ficam desabilitados, seu valor sai do subtotal geral, o preço de A atualiza para o novo valor, e ao reativar B ele volta ao status disponível.

### Tests for Reconciliation ⚠️

- [x] T033 [P] Add unit tests for availability reconciliation, price update, and reversible reactivation in `pirafood-web/src/features/cart/use-cart.spec.tsx`
- [x] T034 [P] Add component tests for "Indisponível" badge, excluded subtotal notice, and disabled quantity buttons in `pirafood-web/src/features/cart/cart-sheet.spec.tsx`

### Frontend Implementation for Reconciliation

- [x] T035 Implement in-memory reconciliation logic in `pirafood-web/src/features/cart/cart-context.tsx` that: (1) compares persisted productIds against active PublicProduct[] returned from backend, (2) marks absent items as isUnavailable: true, (3) restores isUnavailable: false when items reappear, (4) updates reference priceInCents for active items, and (5) recalculates derived totalItems and subtotalInCents
- [x] T036 Trigger automatic reconciliation in `pirafood-web/src/pages/public/public-catalog-page.tsx` whenever the active public catalog query for the cart's establishment successfully resolves
- [x] T037 Render "Indisponível" badge and exclude unavailable items from derived `subtotalInCents` and `totalItems` in `pirafood-web/src/features/cart/cart-item-row.tsx` and `cart-sheet.tsx`

---

## Phase 8: Polish, Accessibility & Cross-Cutting Verification

**Purpose**: Keyboard accessibility, focus management, visible focus indicators, and end-to-end quickstart validation

- [x] T038 [P] Verify and refine keyboard navigation, visible focus indicators, and non-color-only status badges in `pirafood-web/src/features/cart/cart-sheet.tsx`, `cart-item-row.tsx`, `cart-conflict-dialog.tsx`, and `public-catalog-page.tsx`
- [x] T039 Run end-to-end validation scenarios from `specs/005-shopping-cart/quickstart.md`
- [x] T040 [P] Execute project-wide Quality Gate (`npm run lint`, `npm run format:check`, `npm run build`, `npm run test`) across monorepo

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - starts immediately (T001 then T002).
- **Foundational (Phase 2)**: Depends on Phase 1 completion - BLOCKS all frontend User Stories.
- **User Story 1 (Phase 3)**: Depends on Phase 2 completion (MVP!).
- **User Story 2 (Phase 4)**: Depends on Phase 2 and integrates with US1 public catalog page.
- **User Story 3 (Phase 5)**: Depends on Phase 4 cart structure.
- **User Story 4 (Phase 6)**: Depends on Phase 4 cart structure.
- **Reconciliation (Phase 7)**: Depends on Phase 3 (catalog query) and Phase 4 (cart state).
- **Polish & Quality (Phase 8)**: Depends on all previous phases being complete.

### User Story Execution Order

1. **User Story 1 (P1 - MVP)**: Public Catalog Query + Page `/e/:establishmentId`
2. **User Story 2 (P1)**: Add to Cart + Minimal Storage Persistence + Derived Subtotals
3. **User Story 3 (P1)**: Cart Management (Min Quantity 1, Decrement Disabled at 1, Explicit Removal, Clear)
4. **User Story 4 (P1)**: Single-Establishment Conflict Dialog & Replacement
5. **Reconciliation**: Availability & Reference Price Update

---

## Parallel Opportunities

- **Phase 1**: Sequential (T001 defines `cart.ts`, then T002 re-exports it in `index.ts`).
- **Phase 2 (Backend)**: Once Phase 1 contracts exist, unit/integration test tasks (T006–T009) can run in parallel with each other across different spec files.
- **Phase 3 (US1)**: Tests T010–T011 can run in parallel with each other across different spec files once backend endpoint contracts exist.
- **Phase 4 (US2)**: Unit test T016 and component test T017 can run in parallel with each other across different spec files.
- **Phase 5 (US3)**: Unit tests T024 and component tests T025 can run in parallel with each other across different spec files.
- **Phase 6 (US4)**: Unit tests T029 and dialog component test T030 can run in parallel with each other.
- **Phase 7 (Reconciliation)**: Unit tests T033 and component tests T034 can run in parallel with each other.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (`@pirafood/contracts` cart types)
2. Complete Phase 2: Foundational (Backend `GET /public/establishments/:establishmentId/products`)
3. Complete Phase 3: User Story 1 (Public catalog page `/e/:establishmentId`)
4. **VALIDATE**: Run US1 tests and verify public catalog access without authentication
5. Demo MVP!

### Incremental Delivery

1. Add User Story 2 → Test adding items, localStorage persistence, and derived subtotals
2. Add User Story 3 → Test quantity limits (min 1), explicit removal, and clear cart
3. Add User Story 4 → Test multi-establishment conflict dialog and replacement
4. Add Phase 7 → Test availability and price reconciliation with active catalog
5. Run Phase 8 Quality Gate & Quickstart scenarios
5. Demo MVP!

### Incremental Delivery

1. Add User Story 2 → Test adding items, localStorage persistence, and derived subtotais
2. Add User Story 3 → Test quantity limits (min 1), explicit removal, and clear cart
3. Add User Story 4 → Test multi-establishment conflict dialog and replacement
4. Add Phase 7 → Test availability and price reconciliation with active catalog
5. Run Phase 8 Quality Gate & Quickstart scenarios
