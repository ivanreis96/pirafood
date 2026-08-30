# Implementation Plan: Project Foundation

**Branch**: `main` | **Date**: 2026-08-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from [spec.md](spec.md)

## Summary

Estabelecer um monorepo pequeno e executavel com `pirafood-web`, `pirafood-api` e
`pirafood-contracts`. A aplicacao web React consulta um unico endpoint REST de
disponibilidade da API NestJS. A API confirma a conexao PostgreSQL por meio do Prisma e
retorna um contrato estruturado que permite a interface distinguir tres resultados:
integracao saudavel, API alcancavel com persistencia indisponivel e API inacessivel. O
ambiente local usa PostgreSQL em Docker; qualidade, documentacao OpenAPI e a fundacao visual
mobile-first fazem parte da entrega.

## Technical Context

**Language/Version**: TypeScript; Node.js LTS para ferramentas e API

**Primary Dependencies**: React, Vite, React Router, TanStack Query, Tailwind CSS, shadcn/ui; NestJS, Prisma, Swagger/OpenAPI

**Storage**: PostgreSQL local em Docker; Prisma sem modelos de negocio nesta feature

**Testing**: Jest; testes unitarios para o servico e contrato de disponibilidade, e testes de interface orientados ao comportamento

**Target Platform**: Navegadores modernos em desktop e mobile; ambiente local de desenvolvimento com Docker

**Project Type**: Monorepo web com frontend, API REST e pacote de contratos compartilhados

**Performance Goals**: Nao ha meta especifica de performance nesta feature. A verificacao de integracao deve fornecer feedback de carregamento, sucesso e falha de forma clara e adequada ao ambiente local.

**Constraints**: Mobile-first; navegacao por teclado, foco visivel e contraste adequado; nenhum segredo versionado; Swagger documenta o endpoint; sem dominio de negocio

**Scale/Scope**: Uma rota web inicial, um endpoint de disponibilidade, uma integracao PostgreSQL e somente os componentes visuais necessarios para esses estados

## Constitution Check

_GATE: Passed before Phase 0 research. Re-checked after Phase 1 design: passed._

| Principle                                         | Evidence of compliance                                                                                                                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I. Simple Product, Sophisticated Engineering      | Tres pacotes com responsabilidade concreta; um unico fluxo de disponibilidade; sem repositorios, camadas ou modulos de dominio especulativos.                                                    |
| II. Type-Safe, Bounded Responsibilities           | TypeScript em todas as partes; `pirafood-contracts` exporta somente o contrato serializavel da verificacao de disponibilidade.                                                                   |
| III. Server Authority and Tenant Isolation        | Nenhuma regra, entidade ou fluxo de tenant e introduzido; a API e a autoridade do estado de disponibilidade que ela mede.                                                                        |
| IV. Secure, Explicit, Durable Boundaries          | PostgreSQL e Prisma, configuracao por ambiente, resposta REST explicita, codigos HTTP adequados e documentacao OpenAPI. Nenhum segredo e versionado.                                             |
| V. Accessible Interface and Meaningful Confidence | Tokens e componentes minimos seguem [foundation.md](../../docs/design-system/foundation.md); a tela e mobile-first, semantica e navegavel por teclado; testes visam o comportamento introduzido. |

Nenhuma violacao requer justificativa.

## Project Structure

### Documentation (this feature)

```text
specs/001-project-foundation/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
.
├── compose.yaml                         # PostgreSQL local somente
├── .env.example                         # Valores de exemplo, sem segredos reais
├── package.json                         # Workspaces e scripts agregados
├── pirafood-contracts/
│   └── src/
│       ├── integration-status.ts         # Tipo e estados compartilhados
│       └── index.ts
├── pirafood-api/
│   ├── prisma/
│   │   └── schema.prisma                 # Fonte de dados e cliente, sem modelos de dominio
│   └── src/
│       ├── main.ts                       # Inicializacao, CORS e OpenAPI
│       ├── app.module.ts
│       ├── prisma.service.ts
│       └── health/                       # Rota e servico de disponibilidade
└── pirafood-web/
  └── src/
    ├── app/                          # Providers e rota inicial do React Router
    ├── components/ui/                # Somente componentes shadcn/ui utilizados
    ├── features/integration/         # Cliente, consulta e apresentacao dos estados
    ├── pages/foundation-page.tsx
    └── styles/                       # Tokens semanticos e estilos globais
```

**Structure Decision**: Um workspace por fronteira de execucao ou contrato, com configuracoes de qualidade na raiz. A API mantem apenas um modulo `health` e um servico Prisma; o frontend mantem apenas a pagina Foundation e a feature de integracao. Pastas de dominio futuro nao serao criadas.
