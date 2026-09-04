# Implementation Plan: Shopping Cart

**Branch**: `005-shopping-cart` | **Date**: 2026-09-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from [spec.md](spec.md)

## Summary

Introduzir a consulta pública do catálogo de produtos disponíveis (`isActive: true`) de um estabelecimento e a montagem/gerenciamento do carrinho de compras do consumidor, sem exigir autenticação (`User`). O backend expõe o endpoint público `GET /public/establishments/:establishmentId/products` sob o módulo de produtos, filtrando exclusivamente itens ativos e garantindo que nenhuma informação administrativa ou de outros estabelecimentos seja exposta. O frontend implementa a visualização pública do catálogo na rota `/e/:establishmentId` e o gerenciamento do carrinho em `src/features/cart`, utilizando React Context + hook `useCart` com persistência síncrona no `localStorage` (`pirafood:cart`) apenas do estado mínimo essencial (`establishmentId`, `productId`, `name`, `description`, `priceInCents`, `quantity`). Subtotais, quantidade total e indisponibilidade são derivados dinamicamente em memória. Durante a consulta ao catálogo público, o frontend realiza uma reconciliação natural que marca itens desativados como "Indisponível" (excluindo-os do subtotal e desabilitando alterações de quantidade, permitindo remoção explícita) e atualiza o preço de referência de itens ativos, recalculando os valores derivados. O carrinho opera sob o contexto de um único estabelecimento, com bloqueio e diálogo consciente de substituição em caso de tentativa de adicionar produtos de outro estabelecimento, regra de quantidade mínima 1 (com botão de decrementar desabilitado em 1) e remoção explícita. Não há tabelas no banco de dados para o carrinho e nenhuma antecipação de checkout, pedidos (`Order`), pagamentos ou frete.

## Technical Context

**Language/Version**: TypeScript; Node.js LTS (frontend e backend), reutilizando a fundação e as features 001 a 004 já existentes.

**Primary Dependencies**: NestJS, Prisma (backend, reutilizando `PrismaService` para consulta pública de produtos ativos sem guards de autenticação); React, React Router, TanStack Query, Tailwind CSS, shadcn/ui (frontend, reutilizando componentes `@/components/ui` e utilitários existentes); `@pirafood/contracts` compartilhado entre ambos. Nenhuma biblioteca externa nova é necessária.

**Storage**:
- Backend: Nenhuma nova tabela ou migração no PostgreSQL/Prisma. Utiliza o modelo `Product` existente filtrando `isActive: true`.
- Frontend: `localStorage` sob a chave `pirafood:cart` persistindo apenas o estado mínimo (`PersistedCart`), mantendo subtotais e totais como estado derivado em memória.

**Testing**: Jest em todos os pacotes: testes de endpoint público com `supertest` no backend, testes de contrato OpenAPI e testes de componentes/hooks (`useCart`, reconciliação de disponibilidade/preço, `CartSheet`, `CartConflictDialog`, `PublicCatalogPage`) com React Testing Library no frontend.

**Target Platform**: Navegadores modernos (mobile-first e desktop) para consumidores visitantes ou autenticados; backend Node.js.

**Project Type**: Monorepo web existente (`pirafood-contracts`, `pirafood-api`, `pirafood-web`).

**Performance Goals**: Leitura pública rápida do catálogo aproveitando o índice existente `[establishmentId]` na tabela `Product`. Nenhuma meta artificial ou benchmark introduzido.

**Constraints**:
- Leitura pública sem autenticação, retornando exclusivamente produtos ativos (`isActive: true`).
- Rota pública do frontend padronizada em `/e/:establishmentId`.
- Carrinho 100% desacoplado de `User` (funciona igual para visitantes e usuários autenticados).
- Um único estabelecimento por carrinho (alerta e substituição explícita em conflito).
- Quantidade mínima de item = 1; decrementar desabilitado em 1; remoção somente via ação explícita.
- Preço no carrinho tratado estritamente como valor de referência da experiência; reconciliação atualiza o valor de referência em caso de alteração no catálogo ativo.
- Itens ausentes na consulta pública são exibidos como "Indisponível" no carrinho e excluídos do subtotal geral e da contagem comprável.
- Estado persistido mínimo no storage; subtotais e total de itens sempre derivados em memória.
- Respeito às diretrizes visuais em `docs/design-system/foundation.md` e convenções em `docs/engineering/frontend-conventions.md`.
- Escopo estritamente delimitado: sem checkout, `Order`, frete, pagamentos, estoque ou modificadores.

**Scale/Scope**:
- 1 endpoint REST público (`GET /public/establishments/:establishmentId/products`).
- 1 contrato compartilhado (`PublicProduct`, `Cart`, `CartItem`, `PersistedCart`) em `@pirafood/contracts`.
- 1 módulo de feature no frontend (`src/features/cart`).
- 1 página pública no frontend (`src/pages/public/public-catalog-page.tsx`).

## Constitution Check

_GATE: Passed before Phase 0 research. Re-checked after Phase 1 design: passed._

| Principle | Evidence of compliance |
| --- | --- |
| I. Simple Product, Sophisticated Engineering | Sem tabelas ou migrações extras de banco; carrinho gerenciado com React Context + `localStorage` mínimo e estado derivado; sem criação antecipada de `Order`, checkout ou RBAC de clientes. |
| II. Type-Safe, Bounded Responsibilities | `@pirafood/contracts` define apenas `PublicProduct`, `Cart`, `CartItem` e `PersistedCart` compartilhados; lógica de catálogo no backend e lógica do carrinho no cliente. |
| III. Server Authority and Tenant Isolation | Consulta pública no backend filtra estritamente por `establishmentId` e `isActive: true`; rotas administrativas da Feature 004 continuam intactas e protegidas. |
| IV. Secure, Explicit, Durable Boundaries | Contrato OpenAPI explícito em [contracts/public-catalog.openapi.yaml](contracts/public-catalog.openapi.yaml); nenhuma informação administrativa exposta na leitura pública. |
| V. Accessible Interface and Meaningful Confidence | Catálogo e carrinho mobile-first, foco visível, navegação por teclado e sem distinção exclusiva por cor; testes cobrindo catálogo público, regras de carrinho, reconciliações e acessibilidade. |

Nenhuma violação requer justificativa.

## Project Structure

### Documentation (this feature)

```text
specs/005-shopping-cart/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Technical decisions & research (Phase 0)
├── data-model.md        # Conceptual data models & interfaces (Phase 1)
├── quickstart.md        # Validation scenarios (Phase 1)
└── contracts/           # OpenAPI contracts (Phase 1)
    └── public-catalog.openapi.yaml
```

### Source Code (repository root)

```text
pirafood-contracts/
└── src/
    ├── cart.ts                        # Interfaces PublicProduct, Cart, CartItem, PersistedCart
    └── index.ts                       # Reexporta cart.ts junto aos contratos existentes

pirafood-api/
└── src/
    └── products/
        ├── products.controller.ts     # Adiciona rota pública GET /public/establishments/:establishmentId/products
        ├── products.service.ts        # Adiciona método listPublicForEstablishment (filtrando isActive: true)
        ├── products.swagger.ts        # Adiciona PublicProductDto para documentação Swagger
        ├── products.controller.spec.ts
        ├── products.service.spec.ts
        ├── products.integration.spec.ts # Testes de integração HTTP para a rota pública
        └── products.openapi.spec.ts     # Validação do contrato OpenAPI do catálogo público

pirafood-web/
└── src/
    ├── features/
    │   ├── products/
    │   │   ├── products-api.ts        # Adiciona fetch listPublicProducts
    │   │   └── use-products.ts        # Adiciona hook usePublicProducts
    │   └── cart/
    │       ├── cart-context.tsx       # Contexto e Provider do carrinho com persistência em localStorage e reconciliação
    │       ├── use-cart.ts            # Custom hook para consumo das ações e estado derivado do carrinho
    │       ├── cart-item-row.tsx      # Componente de linha de item com controles (+, -, remover) e badge indisponível
    │       ├── cart-sheet.tsx         # Drawer / Visualizador do carrinho com subtotais derivados
    │       ├── cart-conflict-dialog.tsx # Modal de confirmação ao tentar adicionar item de outro estabelecimento
    │       ├── use-cart.spec.ts       # Testes unitários do hook/estado/reconciliação do carrinho
    │       └── cart-sheet.spec.tsx    # Testes de componente e acessibilidade do carrinho
    ├── pages/
    │   └── public/
    │       ├── public-catalog-page.tsx # Página pública do catálogo do estabelecimento com rota /e/:establishmentId
    │       └── public-catalog-page.spec.tsx
    └── app/
        └── router.tsx                 # Adiciona a rota pública /e/:establishmentId
```

**Structure Decision**: Segue rigorosamente a organização por domínio ([docs/engineering/frontend-conventions.md](../../docs/engineering/frontend-conventions.md)). O domínio `cart` fica isolado em `src/features/cart` e o catálogo público compõe a página em `src/pages/public`, mantendo o código modular e sem afetar a área administrativa.

## Complexity Tracking

Nenhuma violação da Constitution requer justificativa nesta feature.
