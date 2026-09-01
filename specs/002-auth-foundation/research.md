# Phase 0 Research: Auth Foundation

## Decisoes

### Hashing de senha

**Decision**: Usar `argon2` (variante `argon2id`) para gerar e verificar o hash da senha, com parametros explicitos e centralizados em `password.service.ts` (nao os padroes implicitos da biblioteca): `type: argon2id`, `memoryCost: 19456` (KiB, ~19 MiB), `timeCost: 2`, `parallelism: 1`. Esses valores sao constantes nomeadas em um unico local, nunca configuraveis por variavel de ambiente.

**Rationale**: Argon2id e a recomendacao atual do OWASP Password Storage Cheat Sheet para hashing de senha de uso geral, e e resistente a ataques por hardware dedicado (GPU/ASIC). Fixar os parametros explicitamente (em vez de depender do default da versao instalada da biblioteca) evita que uma atualizacao futura de dependencia altere silenciosamente a politica de hashing; os valores escolhidos correspondem ao minimo recomendado atual do OWASP para Argon2id, adequado a uma API web sem exigir tuning dinamico por ambiente. A biblioteca `argon2` para Node.js e madura e amplamente usada em projetos NestJS.

**Alternatives considered**: `bcrypt` foi considerado por ser mais difundido no ecossistema Node, mas Argon2id oferece melhor resistencia a ataques modernos e nao adiciona complexidade de uso perceptivel. MD5/SHA sem custo adaptativo foram rejeitados por nao serem apropriados para senhas (violaria FR-004). Parametros dinamicos por ambiente (ex. variavel de ambiente para custo) foram rejeitados por adicionar configuracao sem necessidade concreta; um unico conjunto de constantes revisado no codigo e suficiente e mais previsivel.

### Estrategia de sessao: JWT stateless em cookie httpOnly

**Decision**: Emitir um unico JWT assinado (HS256, segredo em `AUTH_JWT_SECRET`) contendo apenas `sub` (id do Usuario) e metadados padrao (`iat`, `exp`). O token e transportado em um cookie nomeado `pirafood_session`, com atributos `httpOnly`, `SameSite=Lax`, `Secure` (quando `NODE_ENV=production`), `Path=/`, nunca em `localStorage`/`sessionStorage` nem em corpo de resposta. Nao existe tabela `Session` persistida: o backend valida a sessao verificando apenas assinatura e expiracao do JWT a cada requisicao, via guard do NestJS (Passport `jwt` strategy com extrator de cookie customizado que le `pirafood_session`).

**Rationale**: Atende a FR-014 (backend como autoridade) sem introduzir infraestrutura de sessao server-side (armazenamento, limpeza, escala) que a specification nao exige. Cookie `httpOnly` impede leitura do token por JavaScript no cliente, mitigando roubo via XSS. `SameSite=Lax` e tratado apenas como uma camada de defesa em profundidade contra CSRF, nao como protecao completa ou substituta de validacao adicional (ver decisao dedicada "Mitigacao de CSRF" abaixo). Guardar o token em `localStorage` foi rejeitado por expor a credencial a qualquer script executado na pagina.

**Alternatives considered**: Sessao persistida em tabela (`Session` com id de sessao referenciando o Usuario) foi rejeitada porque a specification marca isso como decisao tecnica em aberto e nao ha requisito que exija revogacao imediata cross-device, blacklist ou multiplos dispositivos simultaneos; adicionar essa tabela agora seria abstrair para uma necessidade hipotetica (viola Principio I da Constitution). Token em header `Authorization` gerenciado manualmente pelo frontend foi rejeitado por exigir armazenamento acessivel a JavaScript (maior superficie de XSS) sem beneficio adicional para uma aplicacao web tradicional.

### Continuidade de sessao sem refresh token

**Decision**: A validade da sessao usa uma janela deslizante simples: a cada requisicao autenticada validada com sucesso pelo guard, o backend reemite o mesmo cookie com um novo JWT (mesmo `sub`, novo `iat`/`exp`), estendendo a expiracao por `AUTH_SESSION_TTL_SECONDS` (padrao: 7 dias). Nao existe endpoint de refresh nem par access/refresh token.

**Rationale**: Satisfaz o requisito de a sessao permanecer valida enquanto a pessoa navega ou recarrega a aplicacao (FR-007, SC-006) sem introduzir rotacao de tokens, refresh tokens ou blacklist — mecanismos que a especificacao explicitamente pede para evitar sem necessidade concreta. Reemitir o cookie na resposta de qualquer requisicao guardada e uma operacao simples (mesma chamada que ja escreve o cookie no login).

**Alternatives considered**: Par de access token curto + refresh token de longa duracao foi rejeitado por adicionar um segundo mecanismo de armazenamento e um endpoint dedicado sem requisito que justifique a complexidade. Expiracao fixa sem renovacao foi rejeitada por forcar reautenticacao frequente durante uso continuo, o que prejudicaria a continuidade exigida pela specification.

### Mitigacao de CSRF

**Decision**: `SameSite=Lax` e adotado como primeira camada de mitigacao, mas nao como protecao suficiente isolada. Para esta feature, adiciona-se uma validacao explicita e fail-closed nas rotas que alteram estado (`POST /auth/register`, `POST /auth/login`, `POST /auth/logout`), avaliada nesta ordem:

1. `Origin` presente e igual a um dos valores configurados em `WEB_ORIGIN` (mesma lista ja usada para CORS): permitir.
2. `Origin` ausente e `Referer` presente e correspondente a um valor de `WEB_ORIGIN`: permitir (fallback para navegadores/clientes que omitem `Origin` em requisicoes same-origin).
3. `Origin` ou `Referer` presente, mas nenhum corresponde a `WEB_ORIGIN`: rejeitar com `403`.
4. `Origin` ausente e `Referer` ausente: rejeitar com `403` (nenhum comportamento indefinido; a ausencia de ambos os headers nunca e tratada como permissao implicita).

Nenhum token CSRF (synchronizer token, double-submit cookie) e introduzido nesta feature.

**Rationale**: `SameSite=Lax` sozinho nao cobre todos os cenarios (ex. navegadores antigos, subdominios futuros, ou navegacao GET-that-changes-state por engano) e nao deve ser tratado como equivalente a um mecanismo dedicado de CSRF. A validacao de `Origin`/`Referer` reaproveita a configuracao de origens confiaveis que a API ja mantém para CORS, sem exigir armazenamento de token adicional, geracao de nonce ou estado extra no cookie — proporcional ao risco atual de uma aplicacao de origem unica. A regra e deliberadamente fail-closed: qualquer combinacao que nao comprove explicitamente a origem confiavel (incluindo a ausencia simultanea de `Origin` e `Referer`) e rejeitada, eliminando qualquer caso de comportamento indefinido. Esta decisao deve ser revisitada antes da introducao de: (a) multiplos subdominios com necessidades de origem distintas, ou (b) operacoes autenticadas sensiveis de dominio (ex. alteracao de pagamento, exclusao de conta, acoes administrativas) que aumentem o impacto de um CSRF bem-sucedido; nesse momento um mecanismo dedicado (ex. double-submit cookie token) deve ser avaliado.

**Alternatives considered**: Nao adicionar nenhuma validacao alem de `SameSite=Lax` foi rejeitado por deixar a mitigacao de CSRF dependente de um unico controle de navegador, sem defesa em profundidade, para operacoes que alteram estado (criar conta, autenticar, encerrar sessao). Tratar a ausencia simultanea de `Origin` e `Referer` como permitida (fail-open) foi rejeitado por abrir uma lacuna explorável para clientes que omitem ambos os headers deliberadamente. Implementar um token CSRF dedicado (synchronizer token ou double-submit cookie) agora foi rejeitado por adicionar estado/infraestrutura sem necessidade concreta ainda demonstrada nesta feature (Principio I da Constitution); a validacao de `Origin`/`Referer` oferece mitigacao proporcional com custo de implementacao minimo, reaproveitando configuracao existente.

### Comportamento no reload e expiracao

**Decision**: Ao abrir ou recarregar a aplicacao, o frontend nao confia em nenhum estado local (nao usa `localStorage`/variavel em memoria persistida) para saber se ha sessao ativa. Em vez disso, ele sempre consulta `GET /auth/me` (com `credentials: 'include'`) atraves da query `['auth', 'me']` do TanStack Query, que permanece a unica fonte de verdade sobre o estado de autenticacao no cliente. O componente `ProtectedRoute` reage exclusivamente ao estado dessa query:

- **Enquanto `['auth', 'me']` esta pendente** (resolucao inicial ao abrir/recarregar a aplicacao, ou qualquer nova busca): `ProtectedRoute` permanece em estado de carregamento e nao renderiza o conteudo protegido nem redireciona.
- **Quando a query resolve com `200`**: `ProtectedRoute` renderiza o conteudo protegido normalmente.
- **Quando a query resolve com `401`** — seja por ausencia de cookie, cookie invalido, ou sessao expirada (a claim `exp` do JWT venceu) — o resultado e tratado uniformemente como "nao autenticado", sem distincao de causa no frontend: `ProtectedRoute` deixa de renderizar o conteudo protegido e direciona a pessoa para `/login`.
- Essa mesma reacao se aplica tanto na resolucao inicial quanto a uma transicao de autenticado para nao autenticado durante o uso (ex. sessao expira enquanto a pessoa navega em `/account`): assim que `['auth', 'me']` e reexecutada (por exemplo, ao focar a aba, navegar entre rotas protegidas, ou apos uma acao que force nova busca) e retorna `401`, `ProtectedRoute` aplica a mesma regra acima.

Nenhum store global de autenticacao, interceptor HTTP generico ou infraestrutura de invalidacao para operacoes de dominio futuras e introduzido nesta feature. Funcionalidades autenticadas futuras poderao definir, quando existirem, como seus proprios `401` invalidam ou refazem a consulta `['auth', 'me']`; essa decisao nao pertence a esta feature.

**Rationale**: Atende diretamente ao pedido de nao confiar em estado local do cliente para determinar autenticacao; o backend permanece a autoridade (FR-014). O mesmo endpoint que valida a area protegida minima (FR-016) serve para resolver o estado inicial e qualquer transicao posterior, evitando duplicar logica ou introduzir um mecanismo de estado paralelo.

**Alternatives considered**: Decodificar o JWT no cliente para inferir expiracao foi rejeitado porque o cookie e `httpOnly` (inacessivel a JavaScript) e porque decisoes de autenticacao nao devem depender de logica no cliente. Manter uma flag "autenticado" em `localStorage` foi rejeitado por poder divergir do estado real do servidor (ex. apos expiracao ou logout em outra aba). Um interceptor HTTP generico que trata qualquer `401` de qualquer endpoint como logout global foi rejeitado por antecipar infraestrutura para operacoes de dominio futuras que ainda nao existem nesta feature.

### Logout

**Decision**: `POST /auth/logout` (rota protegida) instrui o navegador a remover o cookie de sessao `pirafood_session` (`Max-Age=0`, mesmos atributos `Path=/`/`SameSite=Lax`/`Secure` usados na emissao) na resposta. Apos o logout, o navegador que executou o logout deixa de enviar qualquer credencial, e toda nova requisicao a rotas protegidas retorna `401` por ausencia de cookie.

**Rationale**: Satisfaz FR-008/SC-007 para o cenario normal (mesmo navegador que fez logout). Como a sessao e stateless (sem tabela persistida), nao ha revogacao ativa de um JWT ja emitido caso ele tenha sido copiado manualmente para fora do cookie antes do logout; esse risco e aceito nesta feature porque nao ha requisito de revogacao cross-device, blacklist de tokens ou logout de "todos os dispositivos", e introduzir esse mecanismo agora seria complexidade sem necessidade concreta (Principio I da Constitution). Este limite fica documentado explicitamente para revisao caso uma feature futura exija revogacao ativa.

**Alternatives considered**: Lista de revogacao (blacklist) de JWTs foi rejeitada por exigir armazenamento server-side adicional sem requisito que a justifique. Sessao persistida com flag `revoked` foi rejeitada pela mesma razao apontada na secao de estrategia de sessao.

### Politica de senha

**Decision**: Exigir comprimento minimo de 8 caracteres no cadastro, sem nenhuma regra adicional de composicao (maiuscula, numero, simbolo).

**Rationale**: Alinhado a diretriz de produto definida na clarificacao da specification e as recomendacoes atuais (NIST SP 800-63B) de priorizar comprimento sobre regras de composicao artificiais, que tendem a piorar a usabilidade sem melhorar a seguranca real.

**Alternatives considered**: Regras de composicao obrigatorias foram descartadas explicitamente pela specification. Comprimento minimo maior (10+) foi considerado, mas rejeitado por nao ter justificativa concreta de produto.

### Forca minima de `AUTH_JWT_SECRET`

**Decision**: Alem de exigir que `AUTH_JWT_SECRET` esteja definido, o carregamento de ambiente (`loadEnvironment`) valida na inicializacao que o segredo tem comprimento minimo de 32 caracteres e nao corresponde a nenhum valor obviamente fraco de uma lista de bloqueio pequena e explicita (ex. `changeme`, `secret`, `password`, valores identicos ao exemplo documentado em `.env.example`). Se a validacao falhar, a API MUST recusar-se a iniciar, lancando um erro claro indicando qual requisito nao foi atendido (mesmo padrao ja usado para `DATABASE_URL`/`API_PORT`).

**Rationale**: Um segredo curto ou previsivel comprometeria a integridade de todos os JWTs assinados com HS256, permitindo forjar sessoes. Validar comprimento minimo e uma lista de bloqueio de valores obviamente fracos e uma verificacao simples, sem dependencias externas, que impede os erros de configuracao mais comuns (segredo vazio, placeholder de exemplo copiado sem alteracao, valor trivial) e falha de forma clara e imediata em vez de aceitar silenciosamente uma configuracao insegura, especialmente relevante em producao.

**Alternatives considered**: Validacao de entropia estatistica (ex. calcular bits de entropia reais da string) foi rejeitada por adicionar complexidade sem beneficio proporcional para esta feature. Integrar um servico externo de gerenciamento de segredos (ex. Vault, AWS Secrets Manager) foi rejeitado por ser infraestrutura desproporcional ao escopo atual; a orientacao para gerar o valor real (ex. `openssl rand -hex 32`) fica documentada em `.env.example`/`quickstart.md`, mas o valor em si nunca e versionado.

### Normalizacao e unicidade de e-mail

**Decision**: Normalizar o e-mail para minusculas (e remover espacos nas extremidades) no backend antes de qualquer comparacao, persistencia ou consulta. A coluna `email` no banco recebe um indice unico sobre o valor ja normalizado (sem depender de extensao `citext`), garantindo unicidade no nivel de aplicacao e de banco.

**Rationale**: Evita duplicidade por variacao de caixa (ex. `User@Example.com` vs `user@example.com`), conforme exigido por FR-002 e pelo edge case correspondente. Fazer a normalizacao no backend (nao apenas no frontend) preserva a autoridade do servidor (FR-014) e cobre clientes futuros que nao sejam o frontend atual.

**Alternatives considered**: Usar a extensao `citext` do PostgreSQL foi considerada, mas rejeitada por adicionar uma dependencia de extensao de banco sem necessidade concreta quando a normalizacao em aplicacao resolve o requisito de forma mais simples.

### Escopo de contratos compartilhados

**Decision**: `pirafood-contracts` passa a exportar apenas os tipos serializaveis estritamente necessarios para os fluxos desta feature: `AuthenticatedUser` (`id`, `name`, `email` — resposta publica, nunca contem `password` nem `passwordHash`), `RegisterRequest` (`name`, `email`, `password`) e `LoginRequest` (`email`, `password`). `password` existe **somente** nesses dois contratos de entrada (`RegisterRequest`, `LoginRequest`): e um dado transitorio recebido pela API para validacao/hashing, nunca persistido em texto puro e nunca ecoado de volta em nenhuma resposta. `passwordHash` **nao** e um contrato compartilhado: e um detalhe exclusivamente interno do backend/persistencia (coluna do model `User` no Prisma), nunca exportado por `pirafood-contracts`, nunca incluido em resposta de API e nunca acessivel ao frontend. Validacao (class-validator no backend, Zod no frontend), DTOs de framework, guards, estrategias Passport e acesso a dados permanecem em seus respectivos pacotes.

**Rationale**: Mantem o pacote de contratos limitado a forma de dados realmente compartilhada entre API e web, conforme Principio II da Constitution, evitando transformar `pirafood-contracts` em canal de implementacao. Separar explicitamente `password` (entrada transitoria) de `passwordHash` (estado interno persistido) evita ambiguidade sobre onde cada um pode aparecer e reduz o risco de vazamento acidental de credenciais em respostas, logs ou contratos.

**Alternatives considered**: Compartilhar os schemas Zod diretamente do frontend com o backend (ou DTOs do Nest com o frontend) foi rejeitado por acoplar implementacao de validacao entre pacotes com responsabilidades distintas. Incluir `passwordHash` em algum DTO de resposta interno documentado "apenas para debug" foi rejeitado por criar um caminho de vazamento acidental sem beneficio.

### Registro seguro (logs)

**Decision**: Senha em texto puro, `passwordHash` e o JWT bruto (valor do cookie de sessao) nunca sao escritos em logs, mensagens de erro ou rastros de excecao. Interceptors/loggers de requisicao existentes ou futuros MUST tratar os campos `password` do corpo da requisicao e o header/cookie de sessao como sensiveis, omitindo ou mascarando seu valor.

**Rationale**: Reforca FR-004 e a ausencia de exposicao de credenciais mesmo em canais indiretos (logs de aplicacao, logs de acesso, ferramentas de observabilidade), consistente com a Constitution (Principio IV) e com o requisito explicito desta revisao.

**Alternatives considered**: Confiar apenas em revisao de codigo manual para evitar logging acidental foi rejeitado por nao ser verificavel de forma repetivel; a regra explicita orienta tanto implementacao quanto teste.

### Area protegida minima

**Decision**: A unica area/rota protegida introduzida nesta feature e `GET /auth/me` no backend e uma pagina minima `/account` no frontend que consome esse endpoint para exibir nome e e-mail do Usuario autenticado e um botao de logout. Nenhum dashboard, navegacao de dominio, perfil de cliente ou painel de estabelecimento e criado.

**Rationale**: Suficiente para validar de ponta a ponta que cadastro, login, continuidade de sessao, protecao de rota e logout funcionam, sem antecipar conceitos de negocio futuros (FR-016).

**Alternatives considered**: Criar uma pagina "dashboard" generica foi rejeitado explicitamente pela specification e pelo pedido do usuario.

### Formularios no frontend

**Decision**: Introduzir React Hook Form + Zod nesta feature para os formularios de cadastro e login, com schemas Zod espelhando (mas nao compartilhando em codigo) as regras do backend: nome obrigatorio, e-mail com formato valido, senha com minimo de 8 caracteres.

**Rationale**: Agora ha uma necessidade real e concreta (dois formularios com validacao, estados de erro por campo e feedback de submissao), o que justifica introduzir essas bibliotecas pela primeira vez no projeto, conforme permitido pelo pedido do usuario e pelo Principio I da Constitution (evitar dependencia sem necessidade concreta ja deixa de se aplicar quando a necessidade existe).

**Alternatives considered**: Formularios controlados manualmente com `useState` foram considerados, mas rejeitados por exigirem mais codigo repetido para validacao e mensagens de erro por campo em dois formularios similares.

### Estado assincrono e ausencia de store global de autenticacao

**Decision**: Usar TanStack Query como unica fonte de estado assincrono de autenticacao: uma query `['auth', 'me']` para o usuario atual (usada tanto para estado inicial quanto para verificacao de rota protegida) e mutations para registro, login e logout. Login e logout invalidam/atualizam a query `['auth', 'me']` (via `invalidateQueries` ou `setQueryData`) em vez de duplicar o usuario autenticado em um store global (Context/Redux/Zustand).

**Rationale**: O servidor (via cookie + `/auth/me`) ja e a fonte de verdade; duplicar esse estado em um store global criaria dois lugares para o mesmo dado e risco de dessincronizacao, contrariando o pedido explicito de evitar gerenciamento global de estado de autenticacao quando um resultado equivalente e mais simples de obter a partir do estado do servidor.

**Alternatives considered**: Um `AuthContext` React guardando o usuario em estado local foi rejeitado por duplicar o cache do TanStack Query sem beneficio, exigindo sincronizacao manual em login/logout/expiracao.

### Estrategia de testes

**Decision**:
- **Unit (Jest, backend)**: hashing/verificacao de senha com os parametros explicitos definidos (Argon2id), normalizacao de e-mail, geracao/validacao de payload do JWT, validacao de forca de `AUTH_JWT_SECRET` no carregamento de ambiente (segredo ausente, curto ou presente na lista de bloqueio), guard de validacao de `Origin`/`Referer`, controllers com servicos mockados (mesmo padrao de `health.controller.spec.ts`).
- **Integration (Jest + `@nestjs/testing` + `supertest`, backend)**: fluxo HTTP completo contra uma instancia real do Postgres local (mesma usada pela Foundation): cadastro valido, e-mail duplicado (com variacao de caixa), senha abaixo do minimo, login valido (cookie emitido), login invalido (mensagem generica identica para e-mail inexistente e senha incorreta), acesso a `GET /auth/me` com e sem cookie valido, logout e nova tentativa de acesso apos logout, e as quatro combinacoes de `Origin`/`Referer` nas rotas que alteram estado (`Origin` confiavel permite; `Origin` ausente com `Referer` confiavel permite; `Origin`/`Referer` presente e nao confiavel rejeita `403`; ambos ausentes rejeita `403`).
- **Contract (Jest, backend)**: documento OpenAPI gerado contem os paths e respostas esperados, no mesmo padrao de `health.openapi.spec.ts`, comparado ao arquivo `contracts/auth.openapi.yaml` desta feature.
- **Component (Jest + Testing Library, frontend)**: formularios de cadastro/login (validacao, estados de carregamento/sucesso/falha), `ProtectedRoute` (loading, redirecionamento quando nao autenticado, renderizacao quando autenticado), hooks de autenticacao com `fetch` mockado.
- **E2E de navegador**: nao introduzido nesta feature. Os testes de integracao HTTP (backend) somados aos testes de componente (frontend) e a validacao manual descrita em `quickstart.md` fornecem confianca proporcional ao risco desta feature; nenhuma ferramenta de E2E de navegador existe hoje no projeto, e introduzi-la agora seria uma abstracao/infraestrutura sem necessidade concreta ainda demonstrada (Principio I da Constitution). Revisitar se uma feature futura exigir validacao de fluxo completo no navegador.

**Rationale**: Cobre os riscos concretos apontados pela specification (unicidade, hashing, mensagens genericas, continuidade, protecao de rota, logout) em cada camada apropriada, evitando duplicar a mesma verificacao em unit e integration sem necessidade.

**Alternatives considered**: Introduzir Playwright/Cypress agora foi rejeitado por custo de infraestrutura desproporcional ao escopo desta feature. Testar somente em unit (sem integration HTTP) foi rejeitado porque o comportamento de cookie/guard so e observavel de ponta a ponta em uma requisicao HTTP real.

**Nota sobre `auth.service.ts`**: Nao e criado um arquivo de teste unitario isolado `auth.service.spec.ts` com dependencias mockadas. A orquestracao do servico (normalizacao de e-mail, hashing, emissao de JWT, mensagem generica de credenciais invalidas) ja e exercitada de ponta a ponta pelos testes de integracao HTTP (`auth.integration.spec.ts`) somados aos testes unitarios especializados de `password.service.ts`, `email-normalization.util.ts` e `jwt-auth.guard.ts`; adicionar um teste de servico mockado duplicaria essa cobertura sem aumentar proporcionalmente a confianca (Principio I da Constitution). O teste unitario de `auth.controller.ts` (com `AuthService` mockado, mesmo padrao de `health.controller.spec.ts`) e mantido, pois verifica uma responsabilidade distinta: a delegacao e o formato de resposta do controller, independente da logica interna do servico.
