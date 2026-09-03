# Implementation Plan: Product Catalog

**Branch**: `004-product-catalog` | **Date**: 2026-09-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from [spec.md](spec.md)

## Summary

Introduzir `Product` como a entidade básica do catálogo de cada estabelecimento no PiraFood. Um produto pertence exclusivamente a um `Establishment` (feature 003) e possui nome, preço monetário em BRL (armazenado em centavos como `priceInCents`), descrição opcional e status administrativo (`isActive`). O backend expõe 6 endpoints REST sob `/establishments/:establishmentId/products` para criar, listar, consultar, editar e alterar status (ativar/desativar de forma idempotente). O backend atua como autoridade final para autorização, reutilizando o `EstablishmentAccessGuard` para garantir isolamento multi-tenant e responder com erro observavelmente equivalente (mesmo status HTTP 404, mesmo formato JSON e mensagem de erro idêntica) tanto para recursos inexistentes quanto para tentativas não autorizadas. O frontend estende a interface administrativa com componentes dedicados sob `src/features/products` e composição em `src/pages/products`, cobrindo estados de carregamento, validação, lista vazia, sucesso, erro e acessibilidade por teclado. Nenhuma abstração ou modelo antecipado para categorias, imagens, estoque, variações ou promoções é incluído.

## Technical Context

**Language/Version**: TypeScript; Node.js LTS (frontend e backend), reaproveitando a fundação e as features 001, 002 e 003 já implementadas.

**Primary Dependencies**: NestJS, Prisma (backend, reaproveitando `PrismaService`, `JwtAuthGuard`, `EstablishmentAccessGuard` e `OriginGuard`); React, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS, shadcn/ui (frontend, reaproveitando componentes `@/components/ui` e utilitários existentes); `@pirafood/contracts` compartilhado entre ambos. Nenhuma biblioteca nova é introduzida por esta feature.

**Storage**: PostgreSQL via Prisma; 1 nova tabela (`Product`) com relacionamento N:1 para `Establishment` (sem `onDelete: Cascade`, preservando a integridade referencial de forma conservadora), índice em `[establishmentId]` e preço armazenado como `priceInCents: Int` para evitar imprecisões de ponto flutuante. Ver [data-model.md](data-model.md).

**Testing**: Jest em todos os pacotes, mantendo a estratégia do projeto: `supertest` para testes de integração HTTP contra Postgres real no backend, Testing Library para componentes e páginas no frontend, e verificação de contratos OpenAPI.

**Target Platform**: Navegadores modernos (mobile-first e desktop) para o frontend; ambiente local de desenvolvimento com Docker (PostgreSQL) para a API backend.

**Project Type**: Monorepo web existente (`pirafood-contracts`, `pirafood-api`, `pirafood-web`).

**Performance Goals**: Nenhuma meta de performance específica é definida para esta feature. As consultas devem seguir os padrões existentes do projeto e utilizar apenas o índice em `[establishmentId]` já justificado pelo acesso ao catálogo, sem introduzir benchmarking, metas artificiais ou otimizações prematuras.

**Constraints**:
- Backend como autoridade final para validação, autorização administrativa e pertencimento do produto ao estabelecimento.
- Preço obrigatório e estritamente maior que zero (`priceInCents > 0`).
- Moeda estritamente BRL.
- Resposta HTTP 404 observavelmente equivalente (mesmo status HTTP, mesmo formato JSON e mensagem de erro idêntica) para recursos inexistentes e sem autorização (FR-014), sem nenhuma diferença de payload ou mensagem que permita inferir se determinado recurso protegido existe.
- Ativação e desativação idempotentes (FR-009a).
- Mudanças de esquema Prisma via migração versionada.
- Proteção CSRF (`OriginGuard`) aplicada em todas as mutações (`POST`, `PATCH`).
- Acessibilidade por teclado, foco visível e contraste na UI seguindo [foundation.md](../../docs/design-system/foundation.md).
- Nenhuma antecipação de estruturas para categorias, imagens, estoque, promoções ou disponibilidade.

**Scale/Scope**:
- 6 endpoints REST (`POST`, `GET`, `GET :id`, `PATCH :id`, `PATCH :id/activate`, `PATCH :id/deactivate`).
- 1 nova tabela Prisma (`Product`).
- 1 módulo de contratos (`products.ts`) no pacote compartilhado.
- 1 diretório de feature no frontend (`src/features/products`).
- 1 diretório de página no frontend (`src/pages/products`).

## Constitution Check

_GATE: Passed before Phase 0 research. Re-checked after Phase 1 design: passed._

| Principle | Evidence of compliance |
| --- | --- |
| I. Simple Product, Sophisticated Engineering | Modelo `Product` direto e enxuto; preço como número inteiro em centavos (`priceInCents`); sem abstrações antecipadas para categorias, imagens ou variâncias; nenhuma nova dependência introduzida. |
| II. Type-Safe, Bounded Responsibilities | `pirafood-contracts` exporta apenas os DTOs e interfaces estritas do produto (`Product`, `CreateProductRequest`, `UpdateProductRequest`); regras de negócio e persistência residem estritamente no backend. |
| III. Server Authority and Tenant Isolation | Reutilização do `EstablishmentAccessGuard` no backend para validar o vínculo administrativo antes de ler ou modificar produtos; isolamento estrito por `establishmentId`. |
| IV. Secure, Explicit, Durable Boundaries | Migration Prisma versionada para a tabela `Product`; contratos REST explícitos em [contracts/products.openapi.yaml](contracts/products.openapi.yaml); resposta HTTP 404 observavelmente equivalente (sem diferenças de payload ou mensagem) evita vazamento de existência. |
| V. Accessible Interface and Meaningful Confidence | Telas de catálogo criadas sob `features/products` e `pages/products` respeitando [foundation.md](../../docs/design-system/foundation.md) e [frontend-conventions.md](../../docs/engineering/frontend-conventions.md); suporte a navegação por teclado e foco visível; testes focados nos comportamentos críticos do negócio e isolamento. |

Nenhuma violação requer justificativa.

## Project Structure

### Documentation (this feature)

```text
specs/004-product-catalog/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Technical research & decisions (Phase 0)
├── data-model.md        # Entities, validation, and state transitions (Phase 1)
├── quickstart.md        # End-to-end validation scenarios (Phase 1)
└── contracts/           # Interface contracts (Phase 1)
    └── products.openapi.yaml
```

### Source Code (repository root)

```text
pirafood-contracts/
└── src/
    ├── products.ts                   # Interfaces Product, CreateProductRequest, UpdateProductRequest
    └── index.ts                      # Reexporta os contratos de produtos junto aos existentes

pirafood-api/
├── prisma/
│   ├── schema.prisma                 # Adiciona o modelo Product e a relação em Establishment
│   └── migrations/                   # Nova migração versionada para a tabela Product
└── src/
    ├── establishments/
    │   └── establishment-access.guard.ts  # Atualizado para aceitar params.establishmentId
    └── products/
        ├── products.module.ts        # Módulo NestJS do catálogo de produtos
        ├── products.controller.ts    # Endpoints REST de produtos para um estabelecimento
        ├── products.service.ts       # Lógica de criação, listagem, edição, ativação/desativação e isolamento
        ├── products.swagger.ts       # DTOs anotados do Swagger para documentação OpenAPI
        ├── dto/
        │   ├── create-product.dto.ts # Validação de criação (class-validator)
        │   └── update-product.dto.ts # Validação de edição (class-validator)
        ├── products.controller.spec.ts
        ├── products.service.spec.ts
        ├── products.integration.spec.ts # Testes de integração HTTP com supertest e Postgres real
        └── products.openapi.spec.ts     # Validação do contrato OpenAPI de produtos

pirafood-web/
└── src/
    ├── features/
    │   └── products/
    │       ├── products-api.ts        # Métodos fetch para as rotas de produtos (credentials: 'include')
    │       ├── product-schemas.ts     # Schemas Zod para formulários de criação e edição
    │       ├── use-products.ts        # Custom hooks e mutações TanStack Query
    │       ├── products-list.tsx      # Lista de produtos com estado vazio e selos de status
    │       ├── product-form.tsx       # Formulário de criação/edição com validações
    │       ├── product-detail-card.tsx# Card/Modal de detalhes do produto
    │       ├── products-list.spec.tsx
    │       └── product-form.spec.tsx
    ├── pages/
    │   └── products/
    │       ├── products-page.tsx      # Página do catálogo do estabelecimento com rotas e composições
    │       └── products-page.spec.tsx
    └── app/
        └── router.tsx                 # Adiciona a rota protegida /establishments/:establishmentId/products
```

**Structure Decision**: Acompanha rigorosamente a convenção do monorepo e o documento [frontend-conventions.md](../../docs/engineering/frontend-conventions.md). As responsabilidades por pacotes (`pirafood-contracts`, `pirafood-api`, `pirafood-web`) mantêm o mesmo padrão coeso estabelecido pelas features 002 (Authentication) e 003 (Establishments).

## Complexity Tracking

Nenhuma violação da Constitution requer justificativa nesta feature.
