# PiraFood

PiraFood e uma aplicacao em desenvolvimento para administracao de estabelecimentos. O repositorio organiza uma API, uma aplicacao web e contratos TypeScript compartilhados em um monorepo npm.

## Estado atual

As fundacoes do projeto, a autenticacao e o primeiro fluxo de estabelecimentos estao implementados e cobertos por testes.

- Cadastro, login, consulta de sessao e logout por cookie HTTP-only.
- Rotas protegidas na aplicacao web.
- Criacao de estabelecimentos para a pessoa autenticada.
- Listagem e visualizacao dos dados basicos dos estabelecimentos administrados.
- Isolamento: um estabelecimento sem vinculo administrativo retorna `404`, sem revelar sua existencia.
- Documentacao interativa da API com Swagger.

O escopo atual de estabelecimentos e somente criar e consultar. Edicao, exclusao, equipes, convites e papeis ainda nao fazem parte do produto.

## Arquitetura

- `pirafood-api/`: API NestJS, Prisma e PostgreSQL.
- `pirafood-contracts/`: contratos e tipos compartilhados entre API e web.
- `pirafood-web/`: aplicacao React, Vite, React Router, TanStack Query e Tailwind CSS.
- `docs/`: documentacao tecnica e design system.
- `specs/`: especificacoes, planejamento, contratos OpenAPI e tarefas das features entregues.

## Requisitos

- Node.js LTS.
- npm.
- Docker Desktop, para executar o PostgreSQL local.

## Execucao local

1. Instale as dependencias na raiz do repositorio:

   ```bash
   npm install
   ```

2. Crie os arquivos locais de ambiente a partir dos exemplos:

   ```powershell
   Copy-Item pirafood-api/.env.example pirafood-api/.env
   Copy-Item pirafood-web/.env.example pirafood-web/.env
   ```

3. Em `pirafood-api/.env`, defina `AUTH_JWT_SECRET` com ao menos 32 caracteres. Gere um valor local, por exemplo:

   ```bash
   openssl rand -hex 32
   ```

   Nao versione valores reais de ambiente ou segredos.

4. Inicie o PostgreSQL:

   ```bash
   npm run dev:db
   ```

5. Gere o cliente Prisma e aplique as migrations:

   ```bash
   npm run prisma:generate -w @pirafood/api
   npm run prisma:migrate -w @pirafood/api
   ```

6. Inicie API e web:

   ```bash
   npm run dev
   ```

Enderecos locais padrao:

- Web: `http://localhost:5173`
- API: `http://localhost:3000`
- Swagger: `http://localhost:3000/api-docs`
- PostgreSQL: `localhost:5432`, banco, usuario e senha padrao `pirafood`

Para executar somente uma aplicacao, use `npm run dev:api` ou `npm run dev:web`.

## Fluxo disponivel

1. Acesse `/register` e crie uma conta com nome, e-mail e senha de pelo menos 8 caracteres.
2. Entre em `/login`.
3. Acesse `/account` para criar um estabelecimento e consultar a sua lista.
4. Selecione um item da lista para abrir `/establishments/:id`, que exibe o nome e a data de criacao.

A API tambem disponibiliza `GET /health`, os endpoints de autenticacao em `/auth` e os endpoints protegidos de estabelecimentos em `/establishments`.

## Qualidade

Execute os comandos a partir da raiz:

```bash
npm run lint
npm run format:check
npm run build
npm run test
```

Os testes abrangem contratos compartilhados, testes unitarios, integracao HTTP da API contra PostgreSQL, contrato OpenAPI e componentes da interface.

## Documentacao adicional

- [Design system](docs/design-system/foundation.md)
- [Quickstart de autenticacao](specs/002-auth-foundation/quickstart.md)
- [Quickstart de estabelecimentos](specs/003-establishments/quickstart.md)
