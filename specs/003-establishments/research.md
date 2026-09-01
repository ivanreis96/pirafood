# Phase 0 Research: Establishments

## Decisoes

### Associacao User <-> Establishment: entidade explicita de vinculo, nao RBAC generico

**Decision**: Modelar a associacao como uma entidade propria e pequena, `EstablishmentAdministrator`, com chave primaria propria, `userId`, `establishmentId` e `createdAt`, e um indice unico composto em `(userId, establishmentId)`. Nenhum campo `establishmentId` e adicionado diretamente em `User`; a relacao e sempre consultada via essa entidade de vinculo, permitindo N:N desde o inicio (uma pessoa administrando varios estabelecimentos; um estabelecimento tendo, no futuro, varias pessoas administradoras) sem exigir redesenho.

**Rationale**: Satisfaz FR-005/FR-006 (identidade global do `User` nao duplicada, N:N estrutural) sem introduzir um sistema generico de papeis/permissoes. Uma entidade nomeada e pequena documenta explicitamente o significado de negocio ("quem pode administrar este estabelecimento"), em vez de uma tabela de juncao implicita e anonima. O indice unico composto impede vinculos duplicados por corrida entre requisicoes concorrentes.

**Alternatives considered**: Relacao M:N implicita do Prisma (tabela de juncao anonima) foi rejeitada por dificultar a expressao do significado de negocio do vinculo e por nao deixar espaco natural para metadados futuros (ex.: `createdAt` do vinculo) sem migracao adicional. Adicionar `establishmentId` direto em `User` foi rejeitado explicitamente pelo pedido e pela Clarification da specification (violaria N:N e acoplaria a identidade global a um unico tenant). Um sistema de roles/permissions genérico foi rejeitado por exceder o escopo desta feature (Principio I da Constitution).

### Fronteira de autorizacao: guard dedicado e reutilizavel

**Decision**: Criar um guard NestJS dedicado, `EstablishmentAccessGuard`, aplicado apos o `JwtAuthGuard` (que ja resolve `req.user` via feature 002) nas rotas que operam sobre um `Establishment` especifico. O guard le o identificador do estabelecimento a partir dos parametros de rota, verifica a existencia de um `EstablishmentAdministrator` para `(req.user.id, establishmentId)|`, e autoriza apenas se o vinculo existir. Nenhuma logica de autorizacao depende de dado enviado pelo corpo da requisicao.

**Rationale**: Atende FR-007/FR-014: o backend e a autoridade, e a mesma verificacao podera ser reutilizada por qualquer operacao futura de escrita sobre o estabelecimento ou sobre recursos a ele pertencentes, bastando aplicar o mesmo guard, sem redefinir a fronteira. Mantem a verificacao pequena e especifica desta necessidade (Principio I da Constitution), sem introduzir uma abstracao generica de autorizacao.

**Alternatives considered**: Verificar autorizacao manualmente dentro de cada metodo de servico foi rejeitado por duplicar logica de seguranca em cada novo endpoint futuro, aumentando o risco de um endpoint esquecer a verificacao. Um modulo generico de "policies"/RBAC foi rejeitado por antecipar necessidade nao concreta nesta feature.

### Resposta identica para "nao existe" e "existe, mas nao autorizado"

**Decision**: Quando `EstablishmentAccessGuard` nao encontra um vinculo administrativo para o par `(userId, establishmentId)` informado, a API responde `404 Not Found` com uma mensagem generica, independentemente de o `establishmentId` corresponder a um estabelecimento existente de outra pessoa ou a nenhum estabelecimento. O mesmo guard cobre ambos os casos com uma unica consulta e um unico caminho de resposta.

**Rationale**: Atende ao edge case da specification: nao revelar se um identificador pertence a outro estabelecimento. Uma unica consulta (existe vinculo para este par?) e suficiente para tratar os dois casos de forma equivalente, sem necessidade de duas consultas separadas (existe o estabelecimento? existe o vinculo?).

**Alternatives considered**: Retornar `403 Forbidden` quando o estabelecimento existe mas pertence a outra pessoa, e `404` quando nao existe, foi rejeitado por permitir a um atacante enumerar identificadores validos observando a diferenca entre `403` e `404`.

### Mitigacao de CSRF reaplicada a `POST /establishments`

**Decision**: O `OriginGuard` criado na feature 002 (`pirafood-api/src/auth/origin-guard.ts`) e reaplicado, sem modificacao, a `POST /establishments`, pois e uma operacao autenticada que altera estado, no mesmo padrao ja coberto pelas rotas de autenticacao.

**Rationale**: Preserva a decisao ja aprovada de defesa em profundidade contra CSRF (SameSite=Lax + validacao de Origin/Referer) para toda operacao autenticada que altera estado, sem introduzir um novo mecanismo. `GET /establishments` e `GET /establishments/:id` sao metodos seguros (idempotentes, sem efeito colateral) e nao recebem esse guard, consistente com o escopo original do guard.

**Alternatives considered**: Criar uma nova politica de CSRF especifica para `Establishment` foi rejeitado por duplicar uma decisao ja aprovada e testada.

### Sem update/delete nesta feature

**Decision**: Apenas `POST /establishments` (create) e `GET /establishments` / `GET /establishments/:id` (read) sao implementados. Nenhum endpoint de atualizacao ou remocao de estabelecimento e criado, mesmo que apenas para "testar" a fronteira de autorizacao.

**Rationale**: Consistente com a Clarification aprovada na specification. A fronteira de autorizacao ja e verificavel inteiramente por leitura (User Story 3): uma pessoa sem vinculo nao consegue ler os dados administrativos de outro estabelecimento. Introduzir escrita adicional apenas para teste seria uma abstracao antecipada sem necessidade concreta (Principio I da Constitution).

**Alternatives considered**: Criar um endpoint de update "mínimo" apenas para exercitar o guard em um teste de escrita foi explicitamente rejeitado pelo pedido do usuario e pela Constitution.

### Contratos compartilhados minimos

**Decision**: `pirafood-contracts` passa a exportar `Establishment` (`id`, `name`, `createdAt`) e `CreateEstablishmentRequest` (`name`). Nenhum campo de vinculo administrativo, autorizacao ou metadados internos e exposto no contrato compartilhado.

**Rationale**: Mantem o pacote de contratos limitado ao formato de dado realmente compartilhado entre API e web (Principio II da Constitution). O conceito de `EstablishmentAdministrator` e um detalhe de implementacao/autorizacao do backend, nao um contrato de API consumido diretamente pelo frontend.

**Alternatives considered**: Expor o vinculo administrativo (ex.: lista de administradores) no contrato foi rejeitado por nao ser necessario para o escopo desta feature (sem tela de gestao de equipe) e por antecipar informacao de uma feature futura (convites/equipe).

### Integracao no frontend: extensao da area autenticada existente

**Decision**: Nenhum dashboard novo e criado. A pagina `/account` ja existente (feature 002) ganha uma secao "Meus estabelecimentos" que apresenta o estado vazio, o formulario de criacao, e a listagem dos estabelecimentos administrados pela pessoa autenticada. Uma unica rota protegida adicional, `/establishments/:id`, exibe os dados administrativos basicos de um estabelecimento especifico ao ser acessada a partir da listagem.

**Rationale**: Atende ao pedido explicito de nao criar um dashboard completo, reaproveitando a area autenticada minima ja estabelecida pela feature 002, e mantendo a nova tela de detalhe do estabelecimento tao minima quanto a `/account` atual.

**Alternatives considered**: Criar uma area `/dashboard` ou `/establishments` como pagina inicial pos-login foi rejeitado por antecipar uma estrutura de navegacao de dominio que a specification explicitamente pede para nao construir agora.

### Estrategia de estado assincrono no frontend

**Decision**: Seguir o mesmo padrao ja estabelecido em `use-auth.ts`: TanStack Query como unica fonte de estado assincrono, com uma query de listagem (`['establishments']`), uma query de detalhe (`['establishments', id]`), e uma mutation de criacao que invalida a query de listagem ao concluir com sucesso. Nenhum store global e introduzido.

**Rationale**: Consistencia com a decisao ja aprovada na feature 002 de nao duplicar estado do servidor em um store global; TanStack Query ja trata carregamento, erro e cache de forma adequada para o volume de dados desta feature.

**Alternatives considered**: Um `EstablishmentsContext` React foi rejeitado pela mesma razao que um `AuthContext` foi rejeitado na feature 002 — duplicaria o cache do TanStack Query sem beneficio.

### Estrategia de testes

**Decision**:
- **Unit (Jest, backend)**: `EstablishmentsService.create` (normaliza/valida nome, persiste, cria o vinculo automaticamente, retorna apenas o formato `Establishment`); `EstablishmentAccessGuard` (autorizado, nao autorizado, identificador inexistente — mesma resposta para os dois ultimos) com Prisma mockado; `EstablishmentsController` com servico mockado (mesmo padrao de `auth.controller.spec.ts`).
- **Integration (Jest + `supertest`, backend, Postgres real)**: fluxo completo cadastrando/autenticando dois `User` distintos (reutilizando os endpoints da feature 002): criacao de estabelecimento com vinculo automatico verificado no banco; multiplos estabelecimentos para o mesmo `User` refletidos na listagem; leitura de detalhe autorizada; leitura de detalhe negada (404) para pessoa sem vinculo e para identificador inexistente, com corpos de resposta equivalentes; acesso nao autenticado (401) aos tres endpoints; nome vazio/composto por espacos (400).
- **Contract (Jest, backend)**: documento OpenAPI gerado comparado a `contracts/establishments.openapi.yaml`, no mesmo padrao de `auth.openapi.spec.ts`.
- **Component (Jest + Testing Library, frontend)**: formulario de criacao (validacao, loading, sucesso, erro, acessibilidade por teclado — mesmo padrao de `register-form.spec.tsx`); listagem/estado vazio; pagina de detalhe do estabelecimento.
- **E2E de navegador**: nao introduzido, pelo mesmo motivo documentado na feature 002 (confianca proporcional ja fornecida por integration + component tests).

**Rationale**: Espelha a estrategia ja aprovada e validada na feature 002, cobrindo os riscos concretos desta feature (vinculo automatico, isolamento entre estabelecimentos, resposta equivalente para nao-existe/nao-autorizado) sem duplicar verificacao entre camadas.

**Alternatives considered**: Testar autorizacao apenas em unit (sem integration contra Postgres real) foi rejeitado porque a unicidade composta e o isolamento entre `User`s so sao observaveis de ponta a ponta contra um banco real, mesma razao ja estabelecida na feature 002.
