# Data Model: Auth Foundation

## Boundary

Esta feature cria apenas a persistencia necessaria para identidade autenticavel. Nenhuma tabela
ou relacionamento de cliente, estabelecimento, proprietario, funcionario, pedido, role ou
permission e introduzido. A entidade conceitual "Sessao" descrita na specification **nao** e
persistida: a sessao e representada por um JWT stateless validado por assinatura e expiracao a
cada requisicao (ver [research.md](research.md)).

## User

Representa a identidade de autenticacao **persistente** de uma pessoa no PiraFood. Independente de
qualquer papel de negocio futuro (cliente, estabelecimento, proprietario, funcionario). Por ser
persistente, e o unico ponto de referencia estavel que uma futura feature podera usar para
associar dados pessoais editaveis, enderecos salvos, preferencias, associacao opcional de pedidos
realizados enquanto autenticado e historico de pedidos (potencialmente filtravel/contextualizado
pelo estabelecimento acessado). Nenhuma dessas funcionalidades e decidida, implementada ou
modelada nesta feature (ver "Nao incluido intencionalmente" abaixo).

| Field          | Type            | Required | Validation                                                                 | Description                                                        |
| -------------- | --------------- | -------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `id`           | uuid            | Yes      | Gerado pelo banco (`gen_random_uuid()` ou padrao Prisma `uuid()`)          | Identificador unico e imutavel do Usuario.                          |
| `name`         | string          | Yes      | Nao vazio apos `trim`                                                      | Nome informado no cadastro, exibido na area protegida minima.       |
| `email`        | string          | Yes      | Formato de e-mail valido; normalizado para minusculas antes de persistir; unico | Identificador de login; unicidade garantida por indice unico no banco. |
| `passwordHash` | string          | Yes      | Saida do Argon2id (parametros explicitos definidos em `password.service.ts`, ver [research.md](research.md)); nunca texto puro; **exclusivamente interno** ao backend/persistencia — nunca exposto em resposta da API, nunca exportado por `pirafood-contracts`, nunca acessivel ao frontend | Credencial protegida e nao recuperavel. |
| `createdAt`    | date-time       | Yes      | Definido pelo banco no momento da insercao                                | Metadado de auditoria minimo.                                       |

### Regras de validacao (aplicadas no backend, antes da persistencia)

- `name`: obrigatorio, sem regra adicional de formato nesta feature.
- `email`: obrigatorio, deve corresponder a um formato de e-mail valido; normalizado (`trim` +
  minusculas) antes de qualquer comparacao, consulta ou escrita.
- `password` (campo de entrada em `RegisterRequest`/`LoginRequest`, **nunca** persistido e **nunca**
  presente em `User` ou em qualquer resposta): obrigatoria, minimo de 8 caracteres, sem regra de
  composicao adicional. E um dado transitorio recebido pela API somente para validacao/hashing;
  convertida em `passwordHash` via Argon2id antes de qualquer persistencia e descartada em seguida.

### Unicidade

- Indice unico de banco sobre `email` (ja armazenado normalizado em minusculas), garantindo que
  duas contas nunca compartilhem o mesmo e-mail mesmo sob condicao de corrida entre requisicoes
  concorrentes de cadastro. No maximo uma identidade `User` existe por e-mail normalizado; nao ha
  multiplas contas por estabelecimento nem identidades separadas por restaurante.

### Nao incluido intencionalmente

- Nenhum campo de papel, permissao, tenant, estabelecimento ou cliente.
- Nenhum campo de verificacao de e-mail, recuperacao de senha ou login social (fora do escopo
  desta feature).
- Nenhuma tabela `Session`, `RefreshToken` ou `LoginAttempt`.
- Nenhuma tabela ou relacionamento `Customer`, `Profile`, `Address`, `Order`, `OrderHistory` ou
  `Preference`, nem campo `userId` em qualquer tabela de pedido: `User` nao e (e nesta feature nao
  se torna) obrigatorio para um pedido, e a associacao opcional pedido-identidade pertence a
  futura feature de pedidos.

## Sessao (conceito, nao persistido)

Descrita aqui apenas para registrar como o conceito da specification e realizado tecnicamente,
sem criar uma tabela:

| Aspecto                  | Realizacao tecnica                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------ |
| Identidade da sessao     | Claim `sub` (id do Usuario) dentro do JWT assinado.                                 |
| Transporte               | Cookie nomeado `pirafood_session`, `httpOnly`, `SameSite=Lax`, `Secure` em producao, `Path=/`. |
| Validade/expiracao       | Claim `exp` do JWT; janela deslizante de `AUTH_SESSION_TTL_SECONDS` (padrao 7 dias). |
| Estado "ativa"           | Cookie `pirafood_session` presente e JWT com assinatura e expiracao validas.         |
| Estado "encerrada"       | Cookie `pirafood_session` ausente (nunca emitido, expirado, ou removido por logout). |
| Mitigacao de CSRF        | Validacao de `Origin`/`Referer` contra `WEB_ORIGIN` nas rotas `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` (defesa em profundidade alem de `SameSite=Lax`; ver [research.md](research.md)). |

## Local Environment Configuration (adicoes desta feature)

| Value                       | Owner | Required | Validation                        | Purpose                                                              |
| ---------------------------- | ----- | -------- | ---------------------------------- | ----------------------------------------------------------------------- |
| `AUTH_JWT_SECRET`             | API   | Yes      | String com no minimo 32 caracteres; rejeitada se constar em uma lista de bloqueio de valores obviamente fracos (ex. `changeme`, `secret`, `password`) | Assina e valida os JWTs de sessao (HS256). A API falha ao iniciar se o valor nao atender a esses requisitos. Nunca versionado com valor real. |
| `AUTH_SESSION_TTL_SECONDS`    | API   | No       | Inteiro positivo (padrao `604800`) | Define a janela deslizante de validade da sessao (7 dias por padrao). |

Valores reais ficam em arquivos locais ignorados pelo controle de versao, seguindo o mesmo padrao
ja estabelecido pela Foundation.

## Shared Contract Ownership

`pirafood-contracts` e dono apenas das formas serializaveis `AuthenticatedUser`, `RegisterRequest`
e `LoginRequest`. `password` existe somente em `RegisterRequest`/`LoginRequest` (entrada
transitoria, nunca persistida em texto puro e nunca devolvida em resposta alguma).
`passwordHash` **nao** e um contrato compartilhado: e exclusivamente interno ao backend/persistencia
e nunca aparece em `pirafood-contracts`, em resposta de API ou em dado acessivel ao frontend. A API
e dona da validacao (DTOs `class-validator`), do hashing, da emissao/validacao do JWT, da validacao
de `Origin`/`Referer` e do acesso a dados via Prisma. A aplicacao web e dona da validacao de UX
(Zod), da apresentacao dos formularios e do consumo do estado de autenticacao via TanStack Query.
Senha em texto puro, `passwordHash` e o JWT bruto nunca sao registrados em log (ver [research.md](research.md)).
