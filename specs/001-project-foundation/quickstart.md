# Quickstart: Project Foundation

## Prerequisites

- Node.js LTS e um gerenciador de pacotes compativel com os workspaces do repositorio.
- Docker em execucao para fornecer o PostgreSQL local.
- Arquivos de ambiente locais criados a partir dos exemplos versionados, sem adicionar valores reais ao controle de versao.

## Start the Local Foundation

1. Instale as dependencias na raiz do repositorio.
2. Crie os arquivos locais de ambiente a partir dos exemplos e revise as URLs e portas locais.
3. Inicie o PostgreSQL com `npm run dev:db`.
4. Inicie API e web com `npm run dev` ou, para diagnostico separado, `npm run dev:api` e `npm run dev:web`.
5. Abra a URL mostrada pelo servidor web. A pagina Foundation apresenta a verificacao de integracao.

## Expected Scripts

| Scope | Script                    | Expected result                                                     |
| ----- | ------------------------- | ------------------------------------------------------------------- |
| Root  | `npm run dev:db`          | Inicia somente a infraestrutura PostgreSQL local.                   |
| Root  | `npm run dev`             | Inicia API e web para desenvolvimento local.                        |
| Root  | `npm run dev:api`         | Inicia somente a API.                                               |
| Root  | `npm run dev:web`         | Inicia somente a aplicacao web.                                     |
| Root  | `npm run lint`            | Executa lint em todos os pacotes e falha com problemas acionaveis.  |
| Root  | `npm run format:check`    | Verifica formatacao sem alterar arquivos.                           |
| Root  | `npm run format`          | Aplica a formatacao padronizada.                                    |
| Root  | `npm run build`           | Compila contratos, API e web.                                       |
| Root  | `npm run test`            | Executa os testes automatizados relevantes de contratos, API e web. |
| API   | `npm run prisma:generate` | Gera o cliente Prisma a partir da configuracao de persistencia.     |

## Validation Scenarios

### Healthy Integration

1. Com o PostgreSQL, a API e a web em execucao, solicite a verificacao pela pagina Foundation.
2. Confirme que a interface exibe API operacional e persistencia conectada.
3. Consulte a pagina OpenAPI publicada pela API e confirme que `GET /health` documenta a resposta `200`.

Expected result: o navegador recebe `200` e uma resposta conforme [health.openapi.yaml](contracts/health.openapi.yaml), com `status` igual a `healthy`.

### Database Unavailable

1. Mantenha a API e a web em execucao e interrompa somente o PostgreSQL local.
2. Solicite novamente a verificacao pela pagina Foundation.
3. Confirme que a interface informa que a API esta disponivel e que a persistencia esta indisponivel.

Expected result: o navegador recebe `503` com resposta estruturada e `status` igual a `database_unavailable`; a documentacao OpenAPI apresenta essa resposta.

### API Unreachable

1. Mantenha a aplicacao web em execucao e interrompa a API ou configure uma URL local inacessivel.
2. Solicite a verificacao pela pagina Foundation.

Expected result: a interface informa falha de comunicacao com a API, sem declarar que a persistencia foi verificada.

### Quality Gate

1. Execute `npm run lint`, `npm run format:check`, `npm run build` e `npm run test` na raiz.

Expected result: cada comando termina com sucesso em um estado saudavel e falha de forma acionavel quando encontra problema de qualidade ou comportamento.
