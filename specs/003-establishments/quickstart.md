# Quickstart: Establishments

## Prerequisites

- Feature 002 — Authentication ja funcionando localmente (ver [specs/002-auth-foundation/quickstart.md](../002-auth-foundation/quickstart.md)): PostgreSQL, API e web em execucao, `AUTH_JWT_SECRET` configurado.
- Migration desta feature aplicada (`npm run prisma:migrate -w @pirafood/api`), criando `Establishment` e `EstablishmentAdministrator`.
- Pelo menos uma conta de teste cadastrada e autenticada via `/register` + `/login` (feature 002).

## Start the Local Environment

1. Inicie o PostgreSQL com `npm run dev:db`.
2. Gere o client Prisma e aplique a migration desta feature.
3. Inicie API e web com `npm run dev`.
4. Cadastre e autentique uma conta pela UI (ou via `POST /auth/register` + `POST /auth/login`) para obter uma sessao autenticada.

## Validation Scenarios

### Criar um estabelecimento (User Story 1)

1. Com uma sessao autenticada, acesse `/account` e envie o formulario "Meus estabelecimentos" com um nome valido.
2. Repita a criacao com um segundo nome valido, na mesma sessao.

Expected result: cada envio responde `201` com um [`Establishment`](contracts/establishments.openapi.yaml) distinto; ambos aparecem na listagem em `/account`; ao inspecionar o banco, cada um possui exatamente um `EstablishmentAdministrator` apontando para a mesma pessoa.

### Rejeicao de nome invalido

1. Tente criar um estabelecimento com o campo de nome vazio.
2. Tente criar um estabelecimento com o nome preenchido apenas com espacos.

Expected result: ambas as tentativas retornam `400` conforme o contrato, sem criar nenhum estabelecimento; a interface exibe feedback especifico no campo.

### Visualizar dados administrativos (User Story 2)

1. Na listagem em `/account`, selecione um dos estabelecimentos criados.

Expected result: a pagina `/establishments/:id` exibe nome e data de criacao do estabelecimento selecionado, obtidos via `GET /establishments/:id`, sem exigir que a pessoa informe manualmente o identificador.

### Estado vazio

1. Autentique uma conta que ainda nao criou nenhum estabelecimento e acesse `/account`.

Expected result: a secao "Meus estabelecimentos" apresenta um estado vazio claro, orientando a criacao do primeiro estabelecimento, sem erro.

### Isolamento entre estabelecimentos (User Story 3)

1. Cadastre e autentique uma segunda conta (pessoa B), distinta da que criou os estabelecimentos do primeiro cenario (pessoa A).
2. Com a sessao da pessoa B, tente acessar `GET /establishments/{id}` usando o identificador de um estabelecimento criado pela pessoa A.
3. Com a sessao da pessoa B, tente acessar `GET /establishments/{id}` usando um identificador aleatorio que nao corresponde a nenhum estabelecimento existente.

Expected result: ambas as tentativas do passo 2 e 3 respondem `404` com o mesmo formato de corpo, sem nenhuma diferenca observavel que permita distinguir "nao existe" de "existe, mas nao autorizado". A listagem (`GET /establishments`) da pessoa B nao inclui os estabelecimentos da pessoa A.

### Acesso nao autenticado

1. Sem sessao autenticada (ou apos logout), tente acessar `POST /establishments`, `GET /establishments` e `GET /establishments/{id}`.

Expected result: as tres requisicoes respondem `401`; a interface redireciona para `/login` com um caminho claro para autenticacao ao tentar acessar `/account` ou `/establishments/:id` sem sessao.

### Acessibilidade por teclado

1. Acesse a secao "Meus estabelecimentos" em `/account` e navegue somente com `Tab`/`Shift+Tab`.
2. Confirme que o campo de nome e o botao de criar sao alcancaveis e operaveis, com foco visivel em cada etapa.
3. Preencha e envie o formulario de criacao usando somente o teclado.

Expected result: a criacao e concluida sem uso de mouse, com foco visivel em cada elemento interativo (SC-007).

### Quality Gate

1. Execute `npm run lint`, `npm run format:check`, `npm run build` e `npm run test` na raiz.

Expected result: cada comando termina com sucesso; os testes desta feature (unitarios, integracao HTTP contra Postgres real, contrato OpenAPI e componentes do frontend) passam junto dos ja existentes das features 001 e 002.
