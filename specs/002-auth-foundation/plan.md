# Implementation Plan: Auth Foundation

**Branch**: `002-auth-foundation` | **Date**: 2026-08-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from [spec.md](spec.md)

## Summary

Adicionar cadastro, login, continuidade de sessao, protecao de rota e logout ao PiraFood,
introduzindo uma unica entidade `User` (identidade autenticavel e persistente, independente de
cliente, estabelecimento ou qualquer papel de negocio) em `pirafood-api` via Prisma/PostgreSQL.
Por ser persistente, `User` podera futuramente ser referenciado por funcionalidades pessoais da
conta (dados pessoais, enderecos, preferencias, associacao opcional de pedidos, historico), mas
nenhuma dessas funcionalidades e criada ou modelada nesta feature. A sessao e
representada por um JWT stateless assinado pelo backend, transportado em cookie `httpOnly` com
janela deslizante de validade; nenhuma tabela de sessao e criada. O backend expoe
`POST /auth/register`, `POST /auth/login`, `POST /auth/logout` e `GET /auth/me` (area protegida
minima). O frontend adiciona telas de cadastro e login (React Hook Form + Zod, Tailwind CSS e
shadcn/ui), uma rota protegida minima e determina o estado inicial de autenticacao sempre a partir
do servidor via TanStack Query, sem confiar em estado local do cliente. Nenhum dashboard, perfil
de cliente, painel de estabelecimento ou autorizacao baseada em papel e introduzido.

## Technical Context

**Language/Version**: TypeScript; Node.js LTS (frontend e backend)

**Primary Dependencies**: NestJS, Prisma, `@nestjs/jwt`, `@nestjs/passport` + `passport` +
`passport-jwt` (estrategia de cookie), `argon2`, `cookie-parser`, `class-validator` (backend);
React, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS, shadcn/ui (frontend);
`@pirafood/contracts` compartilhado entre ambos

**Storage**: PostgreSQL via Prisma; nova tabela `User` apenas (ver [data-model.md](data-model.md)).
Nenhuma tabela de sessao.

**Testing**: Jest em todos os pacotes; `supertest` adicionado ao `pirafood-api` para testes de
integracao HTTP (cookie de sessao, guard de rota protegida); Testing Library no `pirafood-web`
para formularios e rota protegida

**Target Platform**: Navegadores modernos (desktop e mobile) para o frontend; ambiente local de
desenvolvimento com Docker (PostgreSQL) para o backend, seguindo a fundacao ja estabelecida

**Project Type**: Monorepo web existente (frontend, API REST, pacote de contratos compartilhados)

**Performance Goals**: Sem meta de performance especifica alem da ja estabelecida pela Foundation;
hashing de senha (Argon2id, parametros explicitos definidos em `password.service.ts`) e
deliberadamente custoso computacionalmente por design de seguranca

**Constraints**: Backend como autoridade final de autenticacao; `password` e dado de entrada
transitorio (nunca persistido, nunca em resposta), `passwordHash` e exclusivamente interno ao
backend/persistencia (nunca em `pirafood-contracts`, resposta de API ou dado acessivel ao
frontend); nenhuma credencial sensivel (senha, hash, JWT bruto) em logs, respostas publicas ou
contratos compartilhados; cookie de sessao `httpOnly`/`SameSite=Lax`/`Secure` em producao com
validacao de `Origin`/`Referer` como defesa em profundidade adicional nas rotas que alteram
estado; `AUTH_JWT_SECRET` validado na inicializacao (comprimento minimo e lista de bloqueio de
valores obviamente fracos); nenhuma tabela ou rota de negocio futura antecipada; interfaces
seguem `docs/design-system/foundation.md` e principios de acessibilidade

**Scale/Scope**: 4 endpoints REST (`register`, `login`, `logout`, `me`), 1 tabela nova (`User`), 2
telas novas (cadastro, login) + 1 pagina protegida minima + 1 componente de rota protegida no
frontend

## Constitution Check

_GATE: Passed before Phase 0 research. Re-checked after Phase 1 design: passed._

| Principle | Evidence of compliance |
| --- | --- |
| I. Simple Product, Sophisticated Engineering | Sem tabela de sessao, sem refresh token, sem roles/permissions/tenants antecipados; mitigacao de CSRF reaproveita a configuracao de `WEB_ORIGIN` ja existente em vez de infraestrutura dedicada; cada dependencia nova (Argon2id, Passport-JWT, React Hook Form, Zod) tem necessidade concreta documentada em [research.md](research.md). |
| II. Type-Safe, Bounded Responsibilities | `pirafood-contracts` exporta somente `AuthenticatedUser`, `RegisterRequest`, `LoginRequest`; `password` e transitorio nesses contratos de entrada, `passwordHash` nunca e compartilhado; validacao, guards e acesso a dados permanecem em seus pacotes. |
| III. Server Authority and Tenant Isolation | Toda decisao de autenticacao (validar credenciais, emitir/validar JWT, autorizar `GET /auth/me`, validar `Origin`/`Referer`) ocorre no backend; nenhum conceito de tenant/estabelecimento e introduzido nesta feature. |
| IV. Secure, Explicit, Durable Boundaries | Migration Prisma versionada para `User`; senha em Argon2id com parametros explicitos; cookie `httpOnly`/`Secure`/`SameSite`; `AUTH_JWT_SECRET` validado na inicializacao; contratos REST explicitos documentados em OpenAPI ([contracts/auth.openapi.yaml](contracts/auth.openapi.yaml)). |
| V. Accessible Interface and Meaningful Confidence | Telas de cadastro/login usam tokens e componentes de [foundation.md](../../docs/design-system/foundation.md); testes priorizam comportamento critico (unicidade, hashing, mensagens genericas, continuidade, logout). |

Nenhuma violacao requer justificativa.

## Project Structure

### Documentation (this feature)

```text
specs/002-auth-foundation/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   └── auth.openapi.yaml
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
pirafood-contracts/
└── src/
    ├── auth.ts                       # AuthenticatedUser, RegisterRequest, LoginRequest
    └── index.ts                      # Reexporta auth.ts junto do contrato existente

pirafood-api/
├── prisma/
│   ├── schema.prisma                 # Adiciona apenas o model User
│   └── migrations/                   # Nova migration para a tabela User
└── src/
    ├── config/
    │   └── environment.ts            # Adiciona AUTH_JWT_SECRET e AUTH_SESSION_TTL_SECONDS
    └── auth/
        ├── auth.module.ts
        ├── auth.controller.ts        # POST /auth/register, /auth/login, /auth/logout, GET /auth/me
        ├── auth.service.ts           # Registro, validacao de credenciais, emissao de JWT
        ├── auth.swagger.ts           # DTOs de resposta para Swagger (mesmo padrao de health.swagger.ts)
        ├── dto/
        │   ├── register.dto.ts       # class-validator
        │   └── login.dto.ts          # class-validator
        ├── password.service.ts       # Hash/verify via argon2, parametros explicitos (type/memoryCost/timeCost/parallelism)
        ├── email-normalization.util.ts
        ├── origin-guard.ts           # Valida Origin/Referer contra WEB_ORIGIN nas rotas POST de auth
        ├── jwt-cookie.strategy.ts    # Estrategia Passport que le o cookie de sessao
        ├── jwt-auth.guard.ts         # Guard aplicado as rotas protegidas
        ├── auth.controller.spec.ts   # Unit, com AuthService mockado (mesmo padrao de health.controller.spec.ts)
        ├── password.service.spec.ts
        ├── origin-guard.spec.ts
        ├── auth.integration.spec.ts  # supertest contra Postgres local; cobre a orquestracao real do AuthService
        └── auth.openapi.spec.ts      # Mesmo padrao de health.openapi.spec.ts

pirafood-web/
└── src/
    ├── features/
    │   └── auth/
    │       ├── auth-api.ts           # register/login/logout/fetchCurrentUser (credentials: 'include')
    │       ├── use-auth.ts           # Queries/mutations TanStack Query (sem store global)
    │       ├── auth-schemas.ts       # Schemas Zod (espelham, sem compartilhar codigo, as regras do backend)
    │       ├── register-form.tsx
    │       ├── login-form.tsx
    │       ├── protected-route.tsx   # Usa useCurrentUser para redirecionar/renderizar
    │       ├── register-form.spec.tsx
    │       ├── login-form.spec.tsx
    │       ├── protected-route.spec.tsx
    │       └── use-auth.spec.ts
    ├── pages/
    │   ├── register-page.tsx
    │   ├── login-page.tsx
    │   └── account-page.tsx          # Area protegida minima: nome, e-mail e logout
    └── app/
        └── router.tsx                # Adiciona rotas /register, /login, /account (protegida)
```

**Structure Decision**: Reaproveitar os tres pacotes ja existentes, adicionando um modulo `auth`
coeso em cada um (contratos, API, web), no mesmo padrao ja usado pelo modulo `health`. Nenhum
pacote, camada ou pasta de dominio futuro (cliente, estabelecimento, pedido) e criado.

## Complexity Tracking

Nenhuma violacao da Constitution requer justificativa nesta feature.

