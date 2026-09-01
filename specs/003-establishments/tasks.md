---
description: 'Task list template for feature implementation'
---

# Tasks: Establishments

**Input**: Design documents from `specs/003-establishments/`
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/establishments.openapi.yaml](contracts/establishments.openapi.yaml), [quickstart.md](quickstart.md)

**Tests**: Testes sao obrigatorios nesta feature (unitarios, integracao contra PostgreSQL real, contrato OpenAPI e componentes), conforme `research.md` e o pedido explicito da feature.

**Organization**: Tarefas agrupadas por User Story para permitir implementacao e teste independentes de cada uma. Escopo estrito **Create + Read** — nenhuma tarefa de update/delete, roles/permissions, convites ou equipe.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependencia entre si)
- **[Story]**: US1 (Criar um estabelecimento), US2 (Visualizar dados administrativos), US3 (Isolamento entre estabelecimentos)
- Caminhos de arquivo exatos incluidos em cada descricao

## Path Conventions

- Contratos: `pirafood-contracts/src/`
- Backend: `pirafood-api/src/establishments/`, `pirafood-api/prisma/`
- Frontend: `pirafood-web/src/features/establishments/`, `pirafood-web/src/pages/`, `pirafood-web/src/app/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Contratos compartilhados necessarios antes de qualquer implementacao de backend ou frontend

- [x] T001 Adicionar `Establishment { id, name, createdAt }` e `CreateEstablishmentRequest { name }` em `pirafood-contracts/src/establishments.ts`, reexportando em `pirafood-contracts/src/index.ts`
- [x] T002 Rodar `npm run build -w @pirafood/contracts` (ou equivalente) e confirmar que os novos tipos compilam sem erro (depende de T001)

**Checkpoint**: Contratos disponiveis para backend e frontend

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema de dados, migration e fronteira de autorizacao que TODAS as User Stories dependem

**⚠️ CRITICAL**: Nenhuma User Story pode iniciar antes desta fase estar completa

- [x] T003 Adicionar os modelos `Establishment` e `EstablishmentAdministrator` em `pirafood-api/prisma/schema.prisma` (indice unico composto em `(userId, establishmentId)`) e adicionar apenas a relacao inversa (`establishmentLinks EstablishmentAdministrator[]`) ao modelo `User` existente — **sem** adicionar `establishmentId` a `User` (depende de T001)
- [x] T004 Gerar e commitar a migration Prisma para as duas tabelas novas (`npx prisma migrate dev` local, arquivos versionados em `pirafood-api/prisma/migrations/`) (depende de T003)
- [x] T005 [P] Criar `pirafood-api/src/establishments/establishments.swagger.ts` com o DTO de resposta `Establishment` para documentacao Swagger, no mesmo padrao de `auth.swagger.ts` (depende de T001)
- [x] T006 Criar `pirafood-api/src/establishments/establishment-access.guard.ts` (`EstablishmentAccessGuard implements CanActivate`): le `establishmentId` do parametro de rota e `req.user.id` (populado pelo `JwtAuthGuard` ja existente da feature 002), consulta `EstablishmentAdministrator` por `(userId, establishmentId)` numa unica query e nega acesso (`404`) tanto quando o estabelecimento nao existe quanto quando existe mas nao pertence a pessoa autenticada (depende de T004)
- [x] T007 Teste unitario `pirafood-api/src/establishments/establishment-access.guard.spec.ts`: vinculo existente permite acesso; estabelecimento inexistente nega com `404`; estabelecimento de outra pessoa nega com `404` idêntico ao caso anterior (depende de T006)
- [x] T008 Criar `pirafood-api/src/establishments/establishments.module.ts` (providers: `EstablishmentAccessGuard`, reaproveitando `PrismaService` ja fornecido globalmente; sem controller/service ainda) (depende de T004, T006)

**Checkpoint**: Schema, migration e guard de autorizacao prontos — implementacao das User Stories pode comecar

---

## Phase 3: User Story 1 - Criar um estabelecimento (Priority: P1) 🎯 MVP

**Goal**: Uma pessoa autenticada cria um estabelecimento informando apenas o nome e recebe automaticamente o vinculo administrativo

**Independent Test**: Autenticar, enviar `POST /establishments` com nome valido duas vezes, confirmar `201` distintos e exatamente um `EstablishmentAdministrator` por estabelecimento apontando para a mesma pessoa

- [x] T009 [P] [US1] Criar `pirafood-api/src/establishments/dto/create-establishment.dto.ts` com `class-validator` (`name`: string obrigatoria, `@IsNotEmpty` apos trim, tamanho minimo 1)
- [x] T010 [US1] Implementar `create(userId, dto)` em `pirafood-api/src/establishments/establishments.service.ts`: valida/normaliza o nome (trim), cria `Establishment` e `EstablishmentAdministrator` numa unica transacao Prisma (`prisma.$transaction`), retorna o `Establishment` criado (depende de T004, T009)
- [x] T011 [US1] Teste unitario `pirafood-api/src/establishments/establishments.service.spec.ts` (parte de criacao): cria establishment + vinculo numa transacao; rejeita nome vazio/whitespace-only antes de tocar o banco (depende de T010)
- [x] T012 [US1] Implementar `POST /establishments` em `pirafood-api/src/establishments/establishments.controller.ts`, protegido por `JwtAuthGuard` e `OriginGuard` (reaproveitados de `auth/`), retornando `201`/`400`/`401`/`403` conforme `contracts/establishments.openapi.yaml` (depende de T005, T010)
- [x] T013 [US1] Wire: registrar `EstablishmentsController`/`EstablishmentsService` em `establishments.module.ts` e importar `EstablishmentsModule` em `pirafood-api/src/app.module.ts` (depende de T008, T012)
- [x] T014 [US1] Teste de integracao `pirafood-api/src/establishments/establishments.integration.spec.ts` contra PostgreSQL real: registrar/logar uma conta via `/auth/register` + `/auth/login` (feature 002), criar dois estabelecimentos validos na mesma sessao (`201` cada, nomes distintos aparecem na resposta), confirmar no banco exatamente um `EstablishmentAdministrator` por estabelecimento; nome vazio e nome so com espacos retornam `400` sem criar registro; requisicao sem cookie de sessao no `POST /establishments` retorna `401`; tentativa explicita no proprio teste de inserir manualmente (via Prisma) um `EstablishmentAdministrator` duplicado para o mesmo `(userId, establishmentId)` deve falhar por violacao da constraint unica real do PostgreSQL, sem logica artificial no service (depende de T013)

**Checkpoint**: US1 completa e testavel de forma independente — pessoas autenticadas ja conseguem criar estabelecimentos com vinculo automatico

---

## Phase 4: User Story 2 - Visualizar dados administrativos (Priority: P1)

**Goal**: Uma pessoa autenticada visualiza a lista e os dados basicos de cada estabelecimento ao qual esta vinculada

**Independent Test**: Autenticar, listar (`GET /establishments`) e abrir o detalhe (`GET /establishments/:id`) de um estabelecimento proprio, confirmando nome e data de criacao

- [x] T015 [US2] Implementar `listForUser(userId)` e `getByIdForUser(id, userId)` em `pirafood-api/src/establishments/establishments.service.ts` (consulta apenas estabelecimentos vinculados via `EstablishmentAdministrator`) (depende de T010)
- [x] T016 [US2] Teste unitario `establishments.service.spec.ts` (parte de leitura): `listForUser` retorna somente estabelecimentos da pessoa; `getByIdForUser` retorna o estabelecimento quando vinculado (depende de T015)
- [x] T017 [US2] Implementar `GET /establishments` em `establishments.controller.ts`, protegido por `JwtAuthGuard`, retornando a lista da pessoa autenticada (`200`/`401`) (depende de T015)
- [x] T018 [US2] Implementar `GET /establishments/:id` em `establishments.controller.ts`, protegido por `JwtAuthGuard` + `EstablishmentAccessGuard`, retornando o estabelecimento (`200`/`401`/`404`) (depende de T006, T015)
- [x] T019 [US2] Teste de integracao em `establishments.integration.spec.ts`: `GET /establishments` retorna somente os estabelecimentos criados pela propria pessoa (incluindo o caso de multiplos estabelecimentos por User da US1); `GET /establishments/:id` de um estabelecimento proprio retorna `200` com nome e `createdAt` corretos; sem sessao, `GET /establishments` retorna `401` explicitamente; sem sessao, `GET /establishments/:id` retorna `401` explicitamente (depende de T017, T018)

**Checkpoint**: US2 completa — listagem e detalhe funcionam para estabelecimentos proprios, isoladamente testaveis

---

## Phase 5: User Story 3 - Isolamento entre estabelecimentos (Priority: P1)

**Goal**: Nenhuma pessoa consegue visualizar ou inferir a existencia de estabelecimentos de outra pessoa

**Independent Test**: Duas contas distintas; a segunda tenta acessar um estabelecimento da primeira e um id inexistente, recebendo `404` idêntico em ambos os casos, e sua listagem nunca inclui estabelecimentos alheios

- [x] T020 [US3] Teste de integracao em `establishments.integration.spec.ts`: registrar/logar uma segunda conta (pessoa B); com a sessao de B, `GET /establishments/:id` usando o id de um estabelecimento da pessoa A retorna `404`; `GET /establishments/:id` usando um id aleatorio inexistente retorna `404` com corpo de resposta idêntico ao caso anterior; `GET /establishments` de B nunca inclui estabelecimentos de A (depende de T018, T012)

**Checkpoint**: US3 completa — isolamento entre estabelecimentos validado por teste automatizado contra o guard e os endpoints ja implementados (nenhum codigo novo de producao, apenas verificacao)

---

## Phase 6: Backend Verification (Cross-Cutting)

**Purpose**: Garantir que o contrato OpenAPI, a camada de controller e a suite completa do backend estao coerentes antes de avancar para o frontend

- [x] T021 [P] Teste de contrato `pirafood-api/src/establishments/establishments.openapi.spec.ts`: documento OpenAPI gerado pela aplicacao expõe `POST /establishments`, `GET /establishments`, `GET /establishments/:id` com os schemas `Establishment`/`CreateEstablishmentRequest` compativeis com `contracts/establishments.openapi.yaml` (depende de T013, T017, T018)
- [x] T022 [P] Teste unitario `pirafood-api/src/establishments/establishments.controller.spec.ts` com `EstablishmentsService` mockado: cada rota delega corretamente ao service e propaga o retorno/erro (depende de T013, T017, T018)
- [x] T023 Rodar `npm run test -w @pirafood/api` e confirmar que toda a suite de `establishments` (unitaria, integracao, contrato) passa junto da suite ja existente de `health`/`auth` (depende de T007, T011, T014, T016, T019, T020, T021, T022)

**Checkpoint**: Backend de Establishments completo, testado e verificado — pronto para consumo pelo frontend

---

## Phase 7: Foundational Frontend

**Purpose**: Camada de dados (API client + TanStack Query) compartilhada por todas as telas desta feature

**⚠️ CRITICAL**: Nenhuma tela desta feature pode ser implementada antes desta fase estar completa

- [x] T024 [P] Criar `pirafood-web/src/features/establishments/establishments-api.ts` (`createEstablishment`, `listEstablishments`, `getEstablishment`), usando `fetch` com `credentials: 'include'`, no mesmo padrao do cliente de `auth` (depende de T002)
- [x] T025 [P] Criar `pirafood-web/src/features/establishments/establishment-schemas.ts` com o schema Zod do formulario de criacao (`name` obrigatorio apos trim) (depende de T002)
- [x] T026 Criar `pirafood-web/src/features/establishments/use-establishments.ts`: `useEstablishments()` (query `['establishments']`), `useEstablishment(id)` (query `['establishments', id]`), `useCreateEstablishment()` (mutation que invalida a query de lista em caso de sucesso), sem store global — mesmo padrao de `use-auth.ts` (depende de T024)
- [x] T027 Teste unitario `pirafood-web/src/features/establishments/use-establishments.spec.ts`: lista, detalhe e criacao (com invalidacao da lista) funcionam conforme esperado (depende de T026)

**Checkpoint**: Camada de dados do frontend pronta — telas podem ser implementadas

---

## Phase 8: User Story 1 (Frontend) - Criar um estabelecimento (Priority: P1) 🎯 MVP

**Goal**: A pessoa autenticada cria um estabelecimento pela interface, a partir de `/account`

**Independent Test**: Em `/account`, preencher e enviar o formulario de criacao usando somente o teclado e ver o novo estabelecimento refletido

- [x] T028 [US1] Implementar `pirafood-web/src/features/establishments/establishment-create-form.tsx` (React Hook Form + `establishment-schemas.ts` + `useCreateEstablishment`), com estados de carregamento/erro e foco visivel em cada campo (depende de T025, T026)
- [x] T029 [US1] Teste de componente `establishment-create-form.spec.tsx`: valida nome vazio/whitespace, exibe erro de submissao, exibe sucesso, e é completamente operavel apenas com `Tab`/`Enter` (depende de T028)
- [x] T030 [US1] Estender `pirafood-web/src/pages/account-page.tsx` com a secao "Meus estabelecimentos", renderizando `EstablishmentCreateForm` (depende de T028)

**Checkpoint**: US1 completa no frontend — criacao funcional e acessivel via `/account`

---

## Phase 9: User Story 2 (Frontend) - Visualizar dados administrativos (Priority: P1)

**Goal**: A pessoa visualiza a lista de estabelecimentos (com estado vazio) e os dados basicos de um estabelecimento especifico

**Independent Test**: Em `/account`, ver a lista (ou o estado vazio) e navegar para `/establishments/:id` de um item proprio, vendo nome e data de criacao

- [x] T031 [US2] Implementar `pirafood-web/src/features/establishments/establishments-list.tsx` (usa `useEstablishments`; renderiza cada item como link para `/establishments/:id`; renderiza estado vazio claro quando a lista esta vazia) (depende de T026)
- [x] T032 [US2] Teste de componente `establishments-list.spec.tsx`: renderiza a lista com itens; renderiza o estado vazio quando nao ha estabelecimentos; valida navegacao e operacao por teclado dos elementos interativos relevantes da listagem (ex.: links de estabelecimentos), sem inspecao visual de CSS `focus-visible` no JSDOM (permanece no quickstart manual) (depende de T031)
- [x] T033 [US2] Estender `pirafood-web/src/pages/account-page.tsx` para renderizar `EstablishmentsList` junto ao formulario de criacao da US1 (depende de T030, T031)
- [x] T034 [US2] Criar `pirafood-web/src/pages/establishment-page.tsx` (usa `useEstablishment(id)`; renderiza nome e `createdAt`) (depende de T026)
- [x] T036 [US2] Adicionar a rota protegida `/establishments/:id` (envolvida pelo `ProtectedRoute` ja existente) em `pirafood-web/src/app/router.tsx` (depende de T034)
- [x] T035 [US2] Teste de componente `establishment-page.spec.tsx`: renderiza nome e data de criacao para um estabelecimento autorizado; cobre acesso a `/establishments/:id` por usuario nao autenticado no contexto de roteamento, confirmando bloqueio pelo `ProtectedRoute` (redireciona para `/login` e nao renderiza a pagina de detalhe); valida navegacao/operacao por teclado dos elementos interativos relevantes do fluxo de visualizacao, sem inspecao visual de CSS `focus-visible` no JSDOM (permanece no quickstart manual) (depende de T034, T036)

**Checkpoint**: US2 completa no frontend — listagem, estado vazio e detalhe funcionam de ponta a ponta

---

## Phase 10: User Story 3 (Frontend) - Isolamento entre estabelecimentos (Priority: P1)

**Goal**: Ao tentar acessar um estabelecimento inexistente ou de outra pessoa, a interface mostra uma mensagem clara em vez de vazar dado ou quebrar

**Independent Test**: Navegar manualmente para `/establishments/:id` com um id nao autorizado e ver uma mensagem de "nao encontrado", sem qualquer detalhe do estabelecimento

- [x] T037 [US3] Ajustar `getEstablishment` em `establishments-api.ts` para tratar `404` explicitamente (retorna `null` em vez de lancar), no mesmo padrao ja usado por `fetchCurrentUser` para `401` (depende de T024)
- [x] T038 [US3] Ajustar `establishment-page.tsx` para exibir uma mensagem de "estabelecimento nao encontrado" quando `useEstablishment(id)` resolver com `null`, sem renderizar nenhum dado parcial (depende de T034, T037)
- [x] T039 [US3] Teste de componente em `establishment-page.spec.tsx`: quando a API retorna `404`/`null`, a pagina exibe a mensagem de nao encontrado e nenhum dado do estabelecimento (depende de T038)

**Checkpoint**: US3 completa no frontend — nenhuma tela desta feature vaza a existencia de estabelecimentos alheios

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Validacao final de qualidade em todo o repositorio

- [x] T040 [P] Rodar `npm run lint`, `npm run format:check` e `npm run build` na raiz do monorepo e corrigir quaisquer problemas introduzidos por esta feature (depende de T023, T027, T029, T032, T035, T039)
- [x] T041 Rodar `npm run test` na raiz e confirmar que toda a suite (contracts, api, web) passa, incluindo as features 001/002 ja existentes (depende de T040)
- [x] T042 Executar manualmente os 8 cenarios de [quickstart.md](quickstart.md) (criacao, nome invalido, visualizacao, estado vazio, isolamento, acesso nao autenticado, acessibilidade por teclado, quality gate) contra a aplicacao rodando localmente (depende de T041)
- [x] T043 Revisao final contra `spec.md`/`plan.md`/`data-model.md`: confirmar que nenhum update/delete foi introduzido, que `User` nao ganhou `establishmentId`, que a constraint unica `(userId, establishmentId)` esta ativa, e que nenhuma abstracao de RBAC/equipe/convites foi criada (depende de T042)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependencias — pode comecar imediatamente
- **Foundational (Phase 2)**: Depende do Setup — BLOQUEIA todas as User Stories
- **User Stories Backend (Phases 3-5)**: Todas dependem do Foundational (Phase 2) estar completo
  - US1 (Phase 3) nao depende de outra User Story
  - US2 (Phase 4) depende de T010 (service de criacao, para ter dado a listar/ver) — em termos praticos, roda apos US1
  - US3 (Phase 5) depende de US1 (T012, dois estabelecimentos de contas diferentes) e US2 (T018, endpoint de detalhe) estarem implementados
- **Backend Verification (Phase 6)**: Depende de todas as fases 2-5 estarem completas
- **Foundational Frontend (Phase 7)**: Depende do Setup (Phase 1); pode rodar em paralelo ao backend das Phases 2-6 ja que consome apenas os contratos (T002), mas os testes de integracao frontend-backend so fazem sentido apos o backend estar disponivel
- **User Stories Frontend (Phases 8-10)**: Todas dependem da Foundational Frontend (Phase 7) e do backend correspondente (US1 frontend depende do backend US1; US2 frontend depende do backend US2; US3 frontend depende do backend US3)
- **Polish (Phase 11)**: Depende de todas as fases anteriores

### User Story Dependencies

- **US1 (P1)**: Nenhuma dependencia de outra User Story — é o MVP
- **US2 (P1)**: Depende dos dados criados por US1 para ter algo a listar/exibir, mas sua implementacao (service/controller/frontend) e tecnicamente independente
- **US3 (P1)**: Depende de US1 (para existirem estabelecimentos de contas diferentes) e US2 (para existir o endpoint de detalhe/listagem a isolar) — é uma verificacao de seguranca sobre o que ja foi implementado, nao uma feature isolada

### Within Each User Story

- Testes de integracao/componente sao escritos e executados **apos** a implementacao correspondente existir (TDD nao é seguido literalmente; a ordem reflete o que é necessario para o teste conseguir rodar)
- DTOs/schemas (`[P]`) podem ser criados em paralelo a outras tarefas que nao dependem deles
- Story completa antes de iniciar a proxima, exceto onde marcado `[P]`

### Parallel Opportunities

- T001 nao tem tarefas paralelas nesta fase (bloqueia T002)
- T005 pode rodar em paralelo a T006/T007 (arquivos diferentes: swagger DTO vs. guard)
- T009 pode rodar em paralelo a T005 (arquivos diferentes: dto vs. swagger)
- T021 e T022 podem rodar em paralelo entre si (arquivos diferentes: contrato vs. controller spec)
- T024 e T025 podem rodar em paralelo entre si (arquivos diferentes: api client vs. schema)
- T040 nao tem tarefas paralelas na Phase 11 (unica tarefa de lint/build/format nesta fase)

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Phase 1: Setup
2. Completar Phase 2: Foundational (schema, migration, guard) — **CRITICO**
3. Completar Phase 3: US1 backend (criar estabelecimento + vinculo automatico)
4. Completar Phase 7: Foundational Frontend
5. Completar Phase 8: US1 frontend (formulario de criacao em `/account`)
6. **PARAR e validar**: testar US1 de forma independente antes de prosseguir

### Incremental Delivery

1. Setup + Foundational (backend) → base pronta
2. US1 (backend + frontend) → MVP: criar estabelecimentos com vinculo automatico
3. US2 (backend + frontend) → listagem e detalhe
4. US3 (backend + frontend) → isolamento verificado e interface sem vazamento
5. Backend Verification + Polish → qualidade final e quickstart

Cada User Story adiciona valor incrementalmente sem quebrar as anteriores.
