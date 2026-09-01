# Feature Specification: Establishments

**Feature Branch**: `003-establishments`

**Created**: 2026-08-31

**Status**: Draft

**Input**: User description: "Introduzir o conceito de Establishment e permitir que uma pessoa autenticada crie e administre inicialmente um estabelecimento no PiraFood, estabelecendo a fronteira de pertencimento necessaria para futuras features (catalogo, pedidos, disponibilidade) sem misturar esses dominios agora."

## Clarifications

### Session 2026-08-31

- Q: Esta feature deve implementar alguma operacao de escrita/modificacao (edicao ou exclusao) sobre um estabelecimento ja criado, ou apenas criacao (create) e visualizacao (read)? → A: Apenas Create + Read. Edicao e exclusao de estabelecimento estao fora do escopo desta feature e pertencem a uma feature futura. O backend permanece a autoridade de autorizacao e a fronteira de autorizacao criada aqui (vinculo administrativo) MUST ser reutilizada por qualquer operacao futura de escrita sobre o estabelecimento ou sobre recursos pertencentes a ele, sem redefinicao. Nenhum endpoint de escrita e criado artificialmente apenas para validar autorizacao nesta feature; a negacao de acesso nao autorizado e verificada pelas operacoes de leitura ja existentes (User Story 3).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Criar um estabelecimento (Priority: P1)

Como pessoa autenticada no PiraFood, quero criar um estabelecimento informando apenas os dados minimos necessarios para identifica-lo, para passar a ter um canal proprio administravel na plataforma.

**Why this priority**: Sem a capacidade de criar um estabelecimento nao existe fronteira de pertencimento para nenhuma funcionalidade futura; e o ponto de entrada de todo o restante desta feature.

**Independent Test**: Pode ser testada isoladamente autenticando uma pessoa, enviando o formulario de criacao com um nome valido, e confirmando que um estabelecimento e criado com essa pessoa como administradora.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada sem estabelecimentos, **When** ela informa um nome valido e confirma a criacao, **Then** o estabelecimento e criado e ela recebe confirmacao de sucesso.
2. **Given** uma pessoa autenticada, **When** ela tenta criar um estabelecimento com o nome vazio ou composto apenas por espacos, **Then** a criacao e rejeitada com feedback especifico sobre o campo.
3. **Given** um estabelecimento recem-criado, **When** os dados sao inspecionados, **Then** existe exatamente um vinculo administrativo, associando a pessoa criadora a esse estabelecimento.
4. **Given** uma pessoa nao autenticada, **When** ela tenta acessar a criacao de estabelecimento, **Then** o acesso e negado e um caminho claro para autenticacao e apresentado.

---

### User Story 2 - Visualizar os dados administrativos do estabelecimento (Priority: P1)

Como pessoa administradora de um estabelecimento, quero visualizar os dados administrativos basicos do meu estabelecimento a partir da area autenticada, para confirmar que ele existe e que estou vinculada a ele.

**Why this priority**: Sem uma forma de visualizar o estabelecimento criado, a criacao nao tem valor pratico verificavel para quem administra.

**Independent Test**: Pode ser testada isoladamente autenticando uma pessoa com um estabelecimento ja existente e confirmando que ela consegue visualizar os dados administrativos basicos desse estabelecimento a partir da area autenticada, sem precisar fornecer manualmente identificadores internos.

**Acceptance Scenarios**:

1. **Given** uma pessoa administradora autenticada com um estabelecimento existente, **When** ela acessa a area administrativa a partir da area autenticada, **Then** ela visualiza os dados administrativos basicos desse estabelecimento.
2. **Given** uma pessoa administradora com mais de um estabelecimento, **When** ela acessa a area autenticada, **Then** consegue identificar e acessar os dados administrativos de cada estabelecimento que administra.
3. **Given** uma pessoa autenticada sem nenhum estabelecimento, **When** ela acessa a area autenticada, **Then** encontra um estado vazio claro que orienta a criacao de um estabelecimento.

---

### User Story 3 - Isolamento entre estabelecimentos (Priority: P1)

Como plataforma PiraFood, preciso impedir que uma pessoa sem vinculo administrativo com um estabelecimento visualize os dados administrativos desse estabelecimento, para preservar o isolamento entre estabelecimentos distintos. Esta feature nao implementa nenhuma operacao de edicao ou exclusao de estabelecimento (ver Clarifications); a mesma fronteira de autorizacao aqui validada por leitura MUST ser reutilizada quando operacoes de escrita forem especificadas em features futuras.

**Why this priority**: Sem esse isolamento, a fronteira de pertencimento criada por esta feature nao e confiavel para nenhuma funcionalidade futura que dependa dela; e um requisito de seguranca essencial, nao incremental.

**Independent Test**: Pode ser testada isoladamente autenticando duas pessoas distintas, cada uma com seu proprio estabelecimento, e confirmando que uma nao consegue visualizar os dados administrativos do estabelecimento da outra mesmo conhecendo ou informando um identificador daquele estabelecimento.

**Acceptance Scenarios**:

1. **Given** duas pessoas autenticadas, cada uma administradora de um estabelecimento diferente, **When** uma delas tenta visualizar os dados administrativos do estabelecimento da outra, **Then** o acesso e negado.
2. **Given** uma pessoa autenticada sem vinculo administrativo com um estabelecimento existente, **When** ela tenta acessar os dados administrativos desse estabelecimento diretamente (ex.: informando ou adivinhando um identificador), **Then** o acesso e negado da mesma forma.
3. **Given** uma tentativa de acesso a um estabelecimento usando um identificador que nao corresponde a nenhum estabelecimento existente, **When** a requisicao e processada, **Then** o acesso e negado de forma equivalente a uma tentativa nao autorizada, sem revelar se o identificador pertence a outro estabelecimento.

### Edge Cases

- O que acontece quando uma pessoa autenticada tenta criar um estabelecimento com nome composto apenas por espacos em branco? Deve ser rejeitado da mesma forma que um nome vazio.
- Como o sistema se comporta quando uma pessoa autenticada sem nenhum estabelecimento acessa a area autenticada? Deve apresentar um estado vazio claro que oriente a criacao de um estabelecimento, sem erro.
- O que acontece quando a mesma pessoa cria mais de um estabelecimento? Cada estabelecimento mantem seu proprio vinculo administrativo independente, e a identidade global da pessoa (`User`) permanece unica, sem duplicacao.
- Como o sistema responde a uma tentativa de acessar um estabelecimento por meio de um identificador valido em formato, mas inexistente ou pertencente a outro estabelecimento sem autorizacao? A resposta deve ser equivalente em ambos os casos, sem revelar detalhes internos que permitam distinguir "nao existe" de "existe, mas nao autorizado".

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: O sistema MUST permitir que uma pessoa autenticada crie um estabelecimento informando apenas o nome como dado minimo necessario para identifica-lo.
- **FR-002**: O sistema MUST validar que o nome do estabelecimento nao esta vazio nem composto apenas por espacos, rejeitando tentativas invalidas com feedback especifico.
- **FR-003**: O sistema MUST estabelecer automaticamente, no momento da criacao, um vinculo administrativo entre a pessoa autenticada criadora e o estabelecimento criado, sem exigir etapas adicionais.
- **FR-004**: O estabelecimento MUST possuir identidade propria e persistente, independente do `User`, permanecendo referenciavel mesmo que vinculos administrativos futuros mudem.
- **FR-005**: A identidade global do `User` MUST NOT ser duplicada por estabelecimento; a mesma identidade e reutilizada em todos os estabelecimentos aos quais a pessoa esta vinculada.
- **FR-006**: O modelo conceitual de vinculo administrativo MUST permitir estruturalmente que mais de uma pessoa venha a administrar o mesmo estabelecimento e que uma mesma pessoa venha a administrar mais de um estabelecimento, ainda que esta feature nao implemente um fluxo para adicionar novas pessoas administradoras a um estabelecimento existente.
- **FR-007**: O backend MUST ser a autoridade final para determinar se a pessoa autenticada esta autorizada a visualizar os dados administrativos de um estabelecimento especifico; essa decisao MUST NOT depender apenas de identificadores enviados pelo frontend. Esta mesma autoridade MUST ser reutilizada, sem redefinicao, por qualquer operacao futura de escrita sobre o estabelecimento ou sobre recursos a ele pertencentes.
- **FR-008**: O sistema MUST negar leitura dos dados administrativos de um estabelecimento para qualquer pessoa sem vinculo administrativo com esse estabelecimento, mesmo que ela esteja autenticada e administre outro estabelecimento. Esta feature MUST NOT implementar edicao ou exclusao de estabelecimento; nenhum endpoint de escrita MUST ser criado apenas para validar autorizacao.
- **FR-009**: O sistema MUST negar acesso as funcionalidades de criacao e visualizacao administrativa de estabelecimento para pessoas nao autenticadas, apresentando um caminho claro para autenticacao.
- **FR-010**: A interface MUST permitir que uma pessoa administradora autenticada visualize os dados administrativos basicos de cada estabelecimento que administra, a partir da area autenticada, sem precisar fornecer manualmente identificadores internos.
- **FR-011**: As interfaces de criacao e visualizacao de estabelecimento MUST apresentar feedback claro de carregamento, sucesso, validacao, estado vazio e falha, conforme aplicavel a cada tela.
- **FR-012**: As interfaces desta feature MUST seguir o Design System do PiraFood e seus principios de acessibilidade (mobile-first, navegacao por teclado, foco visivel, indicacoes de estado nao dependentes apenas de cor).
- **FR-013**: Esta feature MUST NOT implementar edicao ou exclusao de estabelecimento, catalogo de produtos, cardapio, carrinho, pedidos, enderecos de clientes, entrega, pagamentos, horarios de funcionamento, excecoes de horario, fechamento temporario, marketplace, busca de estabelecimentos, resolucao por subdominio, planos, cobranca, assinatura, equipe completa do estabelecimento, convites, ou um sistema generico de roles/permissions.
- **FR-014**: A identidade do estabelecimento e a fronteira de autorizacao estabelecidas nesta feature MUST ser adequadas para reuso por features futuras que associem recursos a um estabelecimento — incluindo futuras operacoes de escrita sobre o proprio estabelecimento ou sobre esses recursos — sem exigir redefinicao da identidade do estabelecimento ou da fronteira de autorizacao.

### Key Entities _(include if feature involves data)_

- **Establishment (Estabelecimento)**: Representa o canal proprio de atendimento de um negocio no PiraFood. Atributos conceituais: identificador unico e persistente, nome, e metadados de criacao. Independente de `User`; nao representa catalogo, cardapio, horarios, cobranca ou qualquer outro conceito de negocio futuro. Serve como a fronteira de pertencimento para funcionalidades futuras.
- **Vinculo Administrativo (Establishment Administrator Link)**: Representa que uma identidade `User` especifica esta autorizada a administrar um `Establishment` especifico. Conceito minimo necessario para esta feature — nao e um sistema generico de papeis ou permissoes. Estruturalmente permite multiplos vinculos por estabelecimento e por usuario, mas esta feature cria automaticamente apenas o vinculo da pessoa criadora.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Uma pessoa autenticada consegue concluir a criacao de um estabelecimento informando apenas o nome, sem etapas ou informacoes adicionais nao previstas nesta feature.
- **SC-002**: 100% das tentativas de criacao com nome vazio ou composto somente por espacos sao rejeitadas com feedback especifico e compreensivel.
- **SC-003**: 100% dos estabelecimentos recem-criados possuem exatamente um vinculo administrativo (a pessoa criadora), verificavel imediatamente apos a criacao.
- **SC-004**: 100% das tentativas de visualizacao dos dados administrativos de um estabelecimento por uma pessoa sem vinculo administrativo com ele sao negadas.
- **SC-005**: Uma pessoa administradora autenticada consegue localizar e visualizar os dados administrativos basicos de cada estabelecimento que administra a partir da area autenticada, sem fornecer manualmente identificadores internos.
- **SC-006**: 100% das tentativas nao autenticadas de acessar criacao ou administracao de estabelecimento sao negadas e direcionadas a um caminho claro de autenticacao.
- **SC-007**: Em testes de acessibilidade por teclado, 100% dos elementos interativos das telas de criacao e visualizacao de estabelecimento sao alcancaveis e operaveis sem uso de mouse, com foco visivel em cada etapa.

## Assumptions

- O dado minimo necessario para criar um estabelecimento nesta feature e apenas o nome; nenhuma classificacao de negocio, endereco, contato ou horario e exigido agora.
- Unicidade de nome de estabelecimento em toda a plataforma nao e exigida nesta feature; dois estabelecimentos podem ter o mesmo nome.
- Apenas a pessoa criadora recebe vinculo administrativo automaticamente nesta feature; adicionar novas pessoas administradoras a um estabelecimento existente (convites) pertence a uma feature futura.
- Nao ha limite numerico imposto nesta feature para quantos estabelecimentos uma pessoa pode criar/administrar, nem para quantas pessoas um estabelecimento podera eventualmente ter como administradoras (estruturalmente permitido, nao implementado).
- Presenca publica, subdominio, busca e marketplace sao explicitamente adiados; esta feature apenas garante que a identidade do estabelecimento nao impede essa evolucao futura.
- Autenticacao e sessao sao inteiramente reutilizadas da feature 002 — Authentication, sem modificacao do seu mecanismo.
- Esta feature implementa apenas Create e Read de `Establishment`; edicao e exclusao de estabelecimento pertencem a uma feature futura, que devera reutilizar a mesma fronteira de autorizacao (vinculo administrativo) ja estabelecida aqui.
- Esta feature nao define nem implementa entidades de negocio futuras (catalogo, pedidos, disponibilidade); apenas garante que `Establishment` e uma fronteira adequada para associacao futura a essas entidades.
- Mensagens de erro e estados da interface seguem os componentes e padroes ja estabelecidos no Design System do PiraFood (`docs/design-system/foundation.md`).
