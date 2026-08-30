# Data Model: Project Foundation

## Boundary

Esta feature nao cria entidades persistidas nem tabelas de negocio. O schema do Prisma contem
somente a configuracao da fonte PostgreSQL e a geracao do cliente. A verificacao de conexao usa
uma operacao que nao le nem grava dados de dominio.

## Integration Status

Representa o resultado retornado pela API e compreendido pela aplicacao web.

| Field             | Type             | Required | Validation                          | Description                                                |
| ----------------- | ---------------- | -------- | ----------------------------------- | ---------------------------------------------------------- |
| `status`          | enum             | Yes      | `healthy` ou `database_unavailable` | Estado geral determinado pela API.                         |
| `checkedAt`       | date-time string | Yes      | Data e hora ISO 8601 valida         | Momento em que a API avaliou a persistencia.               |
| `checks.database` | enum             | Yes      | `connected` ou `unavailable`        | Resultado da verificacao PostgreSQL realizada pelo Prisma. |

### State Rules

| API reachable | PostgreSQL reachable | HTTP status | `status`               | `checks.database` |
| ------------- | -------------------- | ----------- | ---------------------- | ----------------- |
| Yes           | Yes                  | `200`       | `healthy`              | `connected`       |
| Yes           | No                   | `503`       | `database_unavailable` | `unavailable`     |
| No            | Unknown              | No response | Not applicable         | Not applicable    |

O terceiro caso nao e uma entidade nem uma resposta da API: a aplicacao web o identifica como
falha de comunicacao ao nao receber resposta valida.

## Local Environment Configuration

Representa valores de execucao local, nunca dados de negocio ou segredos versionados.

| Value          | Owner | Required | Validation            | Purpose                                                  |
| -------------- | ----- | -------- | --------------------- | -------------------------------------------------------- |
| `DATABASE_URL` | API   | Yes      | URL PostgreSQL valida | Permite ao Prisma acessar a persistencia local.          |
| `API_PORT`     | API   | Yes      | Porta local valida    | Define onde a API recebe requisicoes de desenvolvimento. |
| `WEB_API_URL`  | Web   | Yes      | URL HTTP valida       | Define onde a aplicacao web consulta a API.              |

Valores reais ficam em arquivos locais ignorados pelo controle de versao. Arquivos de exemplo
usam somente valores de desenvolvimento nao sensiveis.

## Shared Contract Ownership

`pirafood-contracts` e dono da forma serializavel de `IntegrationStatus` e de seus valores de
enumeracao. A API e dona de produzir e documentar a resposta; a aplicacao web e dona de solicitar
e apresentar seus estados. Nenhum cliente HTTP, schema Prisma, classe de framework, regra de
negocio ou acesso a dados e compartilhado.
