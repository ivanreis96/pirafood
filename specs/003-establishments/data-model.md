# Data Model: Establishments

## Boundary

Esta feature cria duas tabelas: `Establishment` e `EstablishmentAdministrator` (o vinculo
administrativo). Nenhuma tabela de catalogo, pedido, disponibilidade, endereco, pagamento,
equipe, convite ou papel/permissao generica e criada. `User` (feature 002) ganha apenas o lado
inverso da relacao (`EstablishmentAdministrator[]`), nunca um campo `establishmentId` direto.

## Establishment

| Field       | Type      | Required | Validation                                   | Description                                                        |
| ----------- | --------- | -------- | --------------------------------------------- | -------------------------------------------------------------------- |
| `id`        | uuid      | Yes      | Gerado pelo banco (`uuid()`)                 | Identificador unico e persistente do estabelecimento.               |
| `name`      | string    | Yes      | Nao vazio apos `trim`                        | Nome informado na criacao; unico dado obrigatorio desta feature.    |
| `createdAt` | date-time | Yes      | Definido pelo banco no momento da insercao   | Metadado de auditoria minimo.                                        |

### Nao incluido intencionalmente

- Nenhum campo de endereco, contato, horario de funcionamento, categoria/classificacao de negocio,
  plano, cobranca ou identificador publico (slug/subdominio).
- Nenhuma relacao com catalogo, produto, cardapio, pedido ou disponibilidade.

## EstablishmentAdministrator (Vinculo Administrativo)

| Field             | Type      | Required | Validation                                                          | Description                                                                |
| ----------------- | --------- | -------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `id`              | uuid      | Yes      | Gerado pelo banco (`uuid()`)                                        | Identificador proprio do vinculo.                                          |
| `userId`          | uuid (FK) | Yes      | Referencia `User.id`                                                | Identidade global (feature 002) que administra o estabelecimento.         |
| `establishmentId` | uuid (FK) | Yes      | Referencia `Establishment.id`                                       | Estabelecimento administrado.                                              |
| `createdAt`       | date-time | Yes      | Definido pelo banco no momento da insercao                          | Momento em que o vinculo foi estabelecido.                                 |

### Unicidade e cardinalidade

- Indice unico composto em `(userId, establishmentId)`: impede que a mesma pessoa receba dois
  vinculos para o mesmo estabelecimento, inclusive sob condicao de corrida entre requisicoes
  concorrentes.
- Relacionamento N:N entre `User` e `Establishment` por meio desta entidade: um `User` MAY estar
  vinculado a zero, um ou varios `Establishment`s; um `Establishment` MAY ter, no futuro, mais de
  um `User` vinculado, ainda que esta feature crie automaticamente apenas um vinculo (o da pessoa
  criadora) e nao implemente nenhum fluxo para adicionar outras pessoas administradoras.

### Nao incluido intencionalmente

- Nenhum campo de papel/funcao (`role`) dentro do vinculo — toda pessoa vinculada tem a mesma
  capacidade de administrar (ler os dados administrativos) o estabelecimento; nao ha niveis de
  permissao nesta feature.
- Nenhum campo de convite, status (pendente/aceito) ou expiracao — o vinculo e criado apenas de
  forma automatica e imediata no momento da criacao do estabelecimento.

## Relacao com User (feature 002)

`User` ganha apenas a extremidade inversa da relacao Prisma (uma colecao de
`EstablishmentAdministrator`), necessaria para a relacao N:N ser valida no schema. Isso **nao**
adiciona um campo `establishmentId` a `User` nem acopla a identidade global a um unico
estabelecimento; a consulta "quais estabelecimentos esta pessoa administra" sempre passa pela
tabela `EstablishmentAdministrator`.

## Autorizacao (referencia, decisao completa em research.md)

Para qualquer requisicao que opere sobre um `Establishment` especifico, a autorizacao e decidida
inteiramente pelo backend verificando a existencia de um `EstablishmentAdministrator` para o par
`(userId da sessao autenticada, establishmentId da rota)`. Ausencia de vinculo — seja porque o
estabelecimento nao existe, seja porque existe mas pertence a outra pessoa — resulta na mesma
resposta `404`, sem distincao observavel pelo cliente.

## Shared Contract Ownership

`pirafood-contracts` e dono apenas das formas serializaveis `Establishment` (`id`, `name`,
`createdAt`) e `CreateEstablishmentRequest` (`name`). O conceito `EstablishmentAdministrator` e o
mecanismo de autorizacao permanecem exclusivamente no backend e nunca sao expostos como contrato
compartilhado. A API e dona da validacao (DTOs `class-validator`), da persistencia via Prisma e da
decisao de autorizacao; a aplicacao web e dona da apresentacao (formulario, listagem, estado vazio)
e do consumo via TanStack Query.
