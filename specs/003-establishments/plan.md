# Implementation Plan: Establishments

**Branch**: `003-establishments` | **Date**: 2026-08-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from [spec.md](spec.md)

## Summary

Introduzir `Establishment` como uma fronteira de pertencimento persistente e independente de
`User`, com escopo estritamente Create + Read nesta feature. Uma pessoa autenticada (identidade
`User` da feature 002) cria um estabelecimento informando apenas o nome e recebe automaticamente
um vinculo administrativo, modelado como uma entidade N:N explicita e pequena
(`EstablishmentAdministrator`) — nunca um campo `establishmentId` em `User`. O backend expoe
`POST /establishments`, `GET /establishments` e `GET /establishments/:id`, com um guard dedicado
(`EstablishmentAccessGuard`) que reutiliza a sessao da feature 002 e decide autorizacao
consultando apenas essa entidade de vinculo, retornando `404` identico tanto para identificador
inexistente quanto para estabelecimento nao autorizado. O frontend estende a area autenticada
minima ja existente (`/account`) com uma secao "Meus estabelecimentos" (estado vazio, criacao,
listagem) e uma unica rota protegida de detalhe (`/establishments/:id`), sem criar dashboard.
Nenhum update/delete, roles/permissions, convites, catalogo, pedidos ou presenca publica e
introduzido.

## Technical Context

**Language/Version**: TypeScript; Node.js LTS (frontend e backend), reaproveitando a fundacao e a
feature 002 ja implementadas

**Primary Dependencies**: NestJS, Prisma (backend, reaproveitando `PrismaService`,
`JwtAuthGuard`/`JwtCookieStrategy` e `OriginGuard` da feature 002); React, React Router, TanStack
Query, React Hook Form, Zod, Tailwind CSS, shadcn/ui (frontend, reaproveitando `use-auth.ts`,
`ProtectedRoute` e os componentes `@/components/ui` ja existentes); `@pirafood/contracts`
compartilhado entre ambos. Nenhuma dependencia nova e introduzida por esta feature.

**Storage**: PostgreSQL via Prisma; duas tabelas novas (`Establishment`,
`EstablishmentAdministrator`) — ver [data-model.md](data-model.md). `User` ganha apenas o lado
inverso da relacao, sem novo campo escalar.

**Testing**: Jest em todos os pacotes, seguindo exatamente o padrao ja aprovado na feature 002:
`supertest` para integracao HTTP contra Postgres real, Testing Library para componentes.

**Target Platform**: Navegadores modernos (desktop e mobile) para o frontend; ambiente local de
desenvolvimento com Docker (PostgreSQL) para o backend, seguindo a fundacao ja estabelecida

**Project Type**: Monorepo web existente (frontend, API REST, pacote de contratos compartilhados)

**Performance Goals**: Sem meta de performance especifica alem da ja estabelecida pela Foundation;
a verificacao de autorizacao usa uma unica consulta indexada (`(userId, establishmentId)`) por
requisicao

**Constraints**: Backend como autoridade final de autorizacao; nenhuma decisao de autorizacao
depende de dado enviado pelo frontend alem da sessao autenticada; resposta `404` identica para
"nao existe" e "existe, mas nao autorizado"; `POST /establishments` reutiliza `OriginGuard` (CSRF
em profundidade); nenhum update/delete de estabelecimento; nenhuma tabela ou conceito de negocio
futuro (catalogo, pedidos, disponibilidade, equipe, convites, RBAC) antecipado; interfaces seguem
`docs/design-system/foundation.md` e os principios de acessibilidade ja aplicados na feature 002

**Scale/Scope**: 3 endpoints REST (`POST /establishments`, `GET /establishments`,
`GET /establishments/:id`), 2 tabelas novas, 1 secao nova na pagina `/account` existente + 1 pagina
protegida nova (`/establishments/:id`)

## Constitution Check

_GATE: Passed before Phase 0 research. Re-checked after Phase 1 design: passed._

| Principle | Evidence of compliance |
| --- | --- |
| I. Simple Product, Sophisticated Engineering | Sem update/delete, sem RBAC/roles/permissions genericos, sem convites/equipe; vinculo administrativo e uma entidade pequena e especifica desta necessidade; nenhuma dependencia nova introduzida. |
| II. Type-Safe, Bounded Responsibilities | `pirafood-contracts` exporta somente `Establishment` e `CreateEstablishmentRequest`; `EstablishmentAdministrator` e a logica de autorizacao permanecem exclusivamente no backend. |
| III. Server Authority and Tenant Isolation | `EstablishmentAccessGuard` decide autorizacao inteiramente no backend consultando o vinculo administrativo; nenhuma decisao depende de identificador enviado pelo frontend; isolamento entre estabelecimentos e o objeto central da User Story 3. |
| IV. Secure, Explicit, Durable Boundaries | Migration Prisma versionada para `Establishment`/`EstablishmentAdministrator` com indice unico composto; contratos REST explicitos documentados em OpenAPI ([contracts/establishments.openapi.yaml](contracts/establishments.openapi.yaml)); resposta `404` uniforme evita vazamento de existencia. |
| V. Accessible Interface and Meaningful Confidence | Secao "Meus estabelecimentos" e pagina de detalhe seguem [foundation.md](../../docs/design-system/foundation.md); testes priorizam comportamento critico (vinculo automatico, isolamento, resposta equivalente). |

Nenhuma violacao requer justificativa.

## Project Structure

### Documentation (this feature)

```text
specs/003-establishments/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   └── establishments.openapi.yaml
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
pirafood-contracts/
└── src/
    ├── establishments.ts             # Establishment, CreateEstablishmentRequest
    └── index.ts                      # Reexporta establishments.ts junto dos contratos existentes

pirafood-api/
├── prisma/
│   ├── schema.prisma                 # Adiciona Establishment, EstablishmentAdministrator; User ganha relacao inversa
│   └── migrations/                   # Nova migration para as duas tabelas
└── src/
    └── establishments/
        ├── establishments.module.ts
        ├── establishments.controller.ts   # POST /establishments, GET /establishments, GET /establishments/:id
        ├── establishments.service.ts      # create, listForUser, getByIdForUser
        ├── establishments.swagger.ts      # DTO de resposta para Swagger (mesmo padrao de auth.swagger.ts)
        ├── dto/
        │   └── create-establishment.dto.ts   # class-validator
        ├── establishment-access.guard.ts     # Fronteira de autorizacao reutilizavel (depende de JwtAuthGuard ja aplicado)
        ├── establishments.controller.spec.ts
        ├── establishments.service.spec.ts
        ├── establishment-access.guard.spec.ts
        ├── establishments.integration.spec.ts   # supertest contra Postgres local, reaproveitando /auth/register e /auth/login
        └── establishments.openapi.spec.ts       # Mesmo padrao de auth.openapi.spec.ts

pirafood-web/
└── src/
    ├── features/
    │   └── establishments/
    │       ├── establishments-api.ts      # create/list/getById (credentials: 'include')
    │       ├── use-establishments.ts      # Queries/mutations TanStack Query (sem store global)
    │       ├── establishment-schemas.ts   # Schema Zod para o formulario de criacao
    │       ├── establishment-create-form.tsx
    │       ├── establishments-list.tsx    # Lista + estado vazio
    │       ├── establishment-create-form.spec.tsx
    │       └── establishments-list.spec.tsx
    ├── pages/
    │   ├── account-page.tsx              # Estende com a secao "Meus estabelecimentos" (feature 002 ja existente)
    │   ├── establishment-page.tsx         # Area protegida: dados administrativos basicos de um Establishment
    │   └── establishment-page.spec.tsx
    └── app/
        └── router.tsx                     # Adiciona a rota protegida /establishments/:id
```

**Structure Decision**: Reaproveitar os tres pacotes ja existentes, adicionando um modulo
`establishments` coeso em cada um (contratos, API, web), no mesmo padrao ja usado pelos modulos
`health` e `auth`. A pagina `/account` e estendida em vez de substituida; nenhum pacote, camada ou
pasta de dominio futuro (catalogo, pedido, equipe) e criado.

## Complexity Tracking

Nenhuma violacao da Constitution requer justificativa nesta feature.

