# Feature Specification: Auth Foundation

**Feature Branch**: `002-auth-foundation`

**Created**: 2026-08-31

**Status**: Draft

**Input**: User description: "Implementar a fundação de autenticação do PiraFood. O PiraFood deve permitir que usuários criem uma conta, se autentiquem, mantenham uma sessão autenticada e encerrem a sessão de forma segura. O modelo de autenticação deve representar um usuário do PiraFood independentemente de futuras entidades de negócio, como clientes e estabelecimentos."

## Clarifications

### Session 2026-08-31

- Q: A autenticacao deve ser obrigatoria para todas as funcionalidades do PiraFood, incluindo a futura criacao de pedidos? → A: Nao. Acesso publico e pedidos como convidado (a serem implementados em features futuras) nao podem depender de um Usuario autenticado; esta feature nao deve criar essa dependencia.
- Q: O Usuario desta feature deve representar automaticamente um cliente, estabelecimento, proprietario ou funcionario? → A: Nao. O Usuario representa exclusivamente identidade autenticavel do PiraFood; associacoes a esses papeis serao definidas por features futuras.
- Q: Qual deve ser a politica minima de senha exigida no cadastro? → A: Minimo 8 caracteres, sem regra de composicao obrigatoria (maiusculas/numeros/simbolos), priorizando comprimento sobre complexidade artificial.
- Q: Qual e o conceito minimo de area protegida necessario para validar a autenticacao nesta feature? → A: Uma unica rota/endpoint protegido que retorna os dados basicos do Usuario autenticado, usado apenas para validar o controle de acesso; nao antecipa dashboard, painel administrativo ou perfil de cliente/estabelecimento.
- Q: A especificacao deve definir o mecanismo tecnico de sessao (cookie, JWT, refresh token)? → A: Nao. A especificacao descreve apenas o comportamento esperado da sessao; o mecanismo tecnico fica a criterio do implementation plan.
- Q: Qual deve ser a prioridade do logout em relacao as demais historias? → A: P1. Cadastro, login, continuidade de sessao, protecao de acesso e logout compoem o ciclo minimo completo de autenticacao segura desta feature.
- Q: `User` deve modelar desde ja dados pessoais, enderecos, preferencias, associacao de pedidos ou historico? → A: Nao. `User` permanece exclusivamente a identidade autenticavel, independente de estabelecimento, proprietario ou funcionario, mas e uma identidade persistente na plataforma que podera futuramente servir de referencia para funcionalidades pessoais associadas a conta (dados pessoais editaveis, enderecos salvos, preferencias, associacao opcional de pedidos realizados enquanto autenticado, historico de pedidos). Nenhuma dessas funcionalidades, nem `Customer`, `Profile`, `Address`, `Order`, `OrderHistory`, `Preference` ou relacionamento correspondente, e criada ou modelada nesta feature. Guest ordering permanece obrigatorio: pedidos futuros poderao ser feitos como convidado, sem `User`, ou por pessoa autenticada com associacao opcional ao seu `User`; a modelagem exata dessa associacao (incluindo `userId`/relacionamentos Prisma em `Order`) pertence a futura feature de pedidos. Historico pertence conceitualmente a identidade da pessoa e podera futuramente ser filtrado/contextualizado pelo estabelecimento acessado, preservando a possibilidade de uma mesma identidade acessar diferentes estabelecimentos; nenhuma estrutura de persistencia para historico e criada agora.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Criar uma conta (Priority: P1)

Como pessoa visitante do PiraFood, quero criar uma conta com meu nome, e-mail e senha para poder acessar futuramente areas e funcionalidades que exigem identidade reconhecida.

**Why this priority**: Sem a capacidade de cadastro nao existe usuario autenticavel; e o ponto de entrada de qualquer outro fluxo desta feature.

**Independent Test**: Pode ser testada isoladamente preenchendo o formulario de cadastro com dados validos e confirmando que uma conta e criada e a senha nunca e exibida ou armazenada em texto legivel.

**Acceptance Scenarios**:

1. **Given** um formulario de cadastro vazio, **When** a pessoa visitante informa nome, e-mail valido e senha, e envia o formulario, **Then** a conta e criada e a pessoa recebe confirmacao de sucesso.
2. **Given** um e-mail ja cadastrado, **When** a pessoa visitante tenta se cadastrar com esse mesmo e-mail, **Then** o cadastro e rejeitado com mensagem clara de que o e-mail ja esta em uso, sem revelar dados adicionais da conta existente.
3. **Given** um e-mail com formato invalido ou um campo obrigatorio vazio, **When** a pessoa visitante envia o formulario, **Then** o cadastro e rejeitado e a pessoa recebe feedback especifico sobre qual campo precisa de correcao.
4. **Given** um cadastro concluido com sucesso, **When** os dados da conta sao inspecionados no armazenamento, **Then** a senha nao esta presente em texto puro nem em forma recuperavel.

---

### User Story 2 - Entrar e manter uma sessao autenticada (Priority: P1)

Como pessoa com conta no PiraFood, quero entrar com meu e-mail e senha e permanecer autenticada enquanto uso a aplicacao, para acessar areas protegidas sem precisar me autenticar novamente a cada acao.

**Why this priority**: Autenticacao e continuidade de sessao sao indispensaveis para qualquer uso real da conta criada na User Story 1; sem isso o cadastro nao tem valor pratico.

**Independent Test**: Pode ser testada isoladamente entrando com credenciais validas de uma conta existente, navegando entre paginas ou recarregando a aplicacao, e confirmando que a sessao permanece autenticada.

**Acceptance Scenarios**:

1. **Given** uma conta existente, **When** a pessoa usuaria informa e-mail e senha corretos, **Then** ela e autenticada e redirecionada para uma area apropriada da aplicacao.
2. **Given** credenciais incorretas, **When** a pessoa usuaria tenta entrar, **Then** o login e rejeitado com uma mensagem generica que nao revela se o e-mail existe ou se apenas a senha estava incorreta.
3. **Given** uma sessao autenticada ativa, **When** a pessoa usuaria navega entre paginas ou recarrega a aplicacao, **Then** ela continua autenticada de acordo com as regras de sessao definidas para o produto.
4. **Given** uma tentativa de acessar uma area protegida sem sessao autenticada, **When** a pessoa visitante tenta acessa-la, **Then** o acesso e negado e um caminho claro para autenticacao e apresentado.

---

### User Story 3 - Encerrar a sessao (Priority: P1)

Como pessoa autenticada no PiraFood, quero encerrar minha sessao de forma segura para impedir que outra pessoa continue com acesso autenticado no mesmo dispositivo.

**Why this priority**: Cadastro, login, continuidade de sessao, protecao de acesso e logout compoem o ciclo minimo completo de autenticacao segura desta feature; sem logout confiavel, esse ciclo fica incompleto e a feature nao pode ser considerada pronta.

**Independent Test**: Pode ser testada isoladamente autenticando uma conta, executando a acao de logout e confirmando que a aplicacao nao trata mais essa sessao como autenticada.

**Acceptance Scenarios**:

1. **Given** uma sessao autenticada ativa, **When** a pessoa usuaria aciona o logout, **Then** a sessao deixa de ser considerada autenticada imediatamente.
2. **Given** uma sessao encerrada por logout, **When** a pessoa tenta acessar uma area protegida, **Then** o acesso e negado e um caminho claro para autenticacao e apresentado.

### Edge Cases

- O que acontece quando a pessoa envia o formulario de cadastro com senha com menos de 8 caracteres? O cadastro deve ser rejeitado com feedback especifico sobre o requisito de comprimento minimo nao atendido.
- Como o sistema lida com tentativas repetidas de login com credenciais invalidas para o mesmo e-mail? A resposta ao usuario deve permanecer generica, sem revelar se a conta existe.
- O que acontece se a sessao expira enquanto a pessoa esta navegando em uma area protegida? A proxima acao que exigir autenticacao deve negar o acesso e apresentar um caminho claro para autenticacao novamente.
- Como o sistema se comporta se a pessoa tenta se cadastrar com e-mail valido, mas contendo variacoes de maiusculas/minusculas de um e-mail ja existente? O e-mail deve ser tratado de forma normalizada para preservar unicidade.
- O que acontece quando uma requisicao para uma area protegida chega sem qualquer sessao ou com uma sessao invalida/corrompida? O acesso deve ser negado da mesma forma que uma sessao inexistente, sem expor detalhes internos do motivo da rejeicao.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: O sistema MUST permitir que uma pessoa visitante crie uma conta informando nome, endereco de e-mail e senha.
- **FR-002**: O sistema MUST tratar o endereco de e-mail como identificador unico de conta, rejeitando cadastros com e-mail ja existente (considerando normalizacao de caixa) sem revelar dados adicionais sobre a conta existente.
- **FR-003**: O sistema MUST validar os campos obrigatorios do cadastro e rejeitar formatos de e-mail invalidos, apresentando feedback especifico sobre o campo problematico.
- **FR-003a**: O sistema MUST exigir senha com no minimo 8 caracteres no cadastro, sem exigir regra adicional de composicao (maiuscula, numero ou simbolo), e MUST rejeitar senhas mais curtas com feedback especifico.
- **FR-004**: O sistema MUST armazenar senhas apenas em forma protegida e nao recuperavel (hash com salt), nunca em texto puro, e nunca expor a senha ou seu hash em respostas da aplicacao.
- **FR-005**: O sistema MUST permitir que uma pessoa com conta existente entre informando e-mail e senha.
- **FR-006**: O sistema MUST rejeitar tentativas de login com credenciais invalidas usando uma mensagem generica que nao revele se o e-mail esta cadastrado ou se apenas a senha esta incorreta.
- **FR-007**: O sistema MUST manter a pessoa usuaria autenticada durante navegacao e recarregamento da aplicacao, de acordo com as regras de sessao definidas para o produto.
- **FR-008**: O sistema MUST permitir que uma pessoa autenticada encerre sua sessao explicitamente, e a aplicacao MUST deixar de considerar essa sessao autenticada imediatamente apos o logout.
- **FR-009**: O sistema MUST negar acesso a areas e operacoes protegidas para requisicoes sem sessao autenticada valida.
- **FR-010**: A aplicacao MUST apresentar um caminho claro para autenticacao sempre que uma pessoa nao autenticada tentar acessar uma area protegida.
- **FR-011**: As interfaces de cadastro e login MUST apresentar feedback claro de carregamento, sucesso, validacao de campos e falha, incluindo o motivo generico de falha quando aplicavel.
- **FR-012**: As interfaces de autenticacao MUST seguir o Design System do PiraFood e seus principios de acessibilidade (foco visivel, navegacao por teclado, contraste e indicacoes de estado nao dependentes apenas de cor).
- **FR-013**: A identidade do usuario autenticado MUST ser modelada de forma independente de conceitos de negocio futuros (cliente, estabelecimento, proprietario ou funcionario), de modo que essas associacoes possam ser adicionadas por especificacoes futuras sem redefinir o modelo de autenticacao. Essa identidade MUST ser persistente na plataforma, adequada para servir futuramente como referencia de funcionalidades pessoais da conta (dados pessoais, enderecos, preferencias, associacao opcional de pedidos e historico), sem que esta feature crie ou modele qualquer uma dessas funcionalidades.
- **FR-014**: O backend MUST ser a autoridade final para validar credenciais, emitir e validar sessoes, e autorizar acesso a areas protegidas; decisoes de autenticacao MUST NOT depender apenas de verificacoes no cliente.
- **FR-015**: A existencia de um Usuario autenticado MUST NOT ser um requisito obrigatorio para o acesso a funcionalidades publicas do PiraFood; o sistema MUST permitir que pessoas visitantes nao autenticadas utilizem funcionalidades publicas, e esta especificacao MUST NOT criar dependencia entre autenticacao e funcionalidades de negocio futuras (ex.: pedidos como convidado).
- **FR-016**: Esta feature MUST expor apenas uma area protegida minima, suficiente para validar que o controle de acesso funciona (ex.: uma rota que retorna os dados basicos do Usuario autenticado); esta feature MUST NOT implementar dashboard, painel administrativo, perfil de cliente ou funcionalidades de estabelecimento.

### Key Entities _(include if feature involves data)_

- **Usuario (User)**: Representa a identidade de autenticacao **persistente** de uma pessoa no PiraFood. Atributos conceituais: identificador unico, nome, endereco de e-mail (unico, normalizado, no maximo uma identidade `User` por e-mail normalizado), senha armazenada de forma protegida e nao recuperavel, e metadados de criacao. Nao representa cliente, estabelecimento, proprietario, funcionario ou qualquer papel de negocio. Por ser persistente, podera futuramente servir de referencia para funcionalidades pessoais da conta (dados pessoais editaveis, enderecos salvos, preferencias, associacao opcional de pedidos realizados enquanto autenticado, historico de pedidos filtravel por estabelecimento); nenhuma dessas funcionalidades, nem entidades como `Customer`, `Profile`, `Address`, `Order`, `OrderHistory` ou `Preference`, e criada ou modelada nesta feature.
- **Sessao (Session)**: Representa um periodo de autenticacao ativo associado a um Usuario. Atributos conceituais: referencia ao usuario autenticado, momento de criacao, validade/expiracao, e estado (ativa ou encerrada). Determina se uma requisicao deve ser tratada como autenticada.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Uma pessoa visitante com nome, e-mail e senha validos consegue concluir o cadastro de conta preenchendo apenas esses tres campos, sem etapas ou informacoes adicionais nao previstas nesta feature.
- **SC-002**: 100% das tentativas de cadastro com e-mail invalido ou ja existente sao rejeitadas com feedback compreensivel, sem criar conta duplicada e sem revelar dados de contas existentes.
- **SC-003**: 100% das contas armazenadas nao possuem a senha em texto puro ou em forma recuperavel, verificavel por inspecao do armazenamento.
- **SC-004**: Uma pessoa com credenciais validas consegue autenticar-se e, imediatamente apos o envio do formulario de login, acessar a area protegida minima desta feature sem etapas adicionais.
- **SC-005**: 100% das tentativas de login com credenciais invalidas sao rejeitadas com uma mensagem generica identica, independentemente de o e-mail existir ou nao.
- **SC-006**: Uma sessao autenticada permanece valida ao longo de navegacao entre paginas e recarregamento da aplicacao, sem exigir nova autenticacao, durante toda a janela de validade definida para a sessao.
- **SC-007**: Apos acionar logout, 100% das tentativas subsequentes de acessar areas protegidas na mesma sessao encerrada sao negadas.
- **SC-008**: 100% das tentativas de acesso a areas protegidas sem sessao autenticada valida sao negadas e redirecionadas para um caminho claro de autenticacao.
- **SC-009**: Em testes de acessibilidade por teclado, 100% dos elementos interativos das telas de cadastro e login sao alcancaveis e operaveis sem uso de mouse, com foco visivel em cada etapa.
- **SC-010**: 100% das funcionalidades publicas do PiraFood permanecem acessiveis a pessoas visitantes nao autenticadas, sem exigir criacao de conta ou login.
- **SC-011**: 100% das senhas com 8 ou mais caracteres sao aceitas no cadastro sem exigencia de composicao adicional; 100% das senhas com menos de 8 caracteres sao rejeitadas com feedback especifico.

## Assumptions

- Uma sessao autenticada e validada pelo backend a cada requisicao a areas protegidas; o mecanismo tecnico usado para representar e transportar essa sessao (ex.: cookie, token, header) e uma decisao do implementation plan, nao desta especificacao.
- A janela de validade padrao de uma sessao segue praticas comuns de aplicacoes web (sessao de duracao limitada renovavel por uso continuo), a ser detalhada no plano tecnico.
- A politica minima de senha exigida no cadastro e comprimento minimo de 8 caracteres, sem regra obrigatoria de composicao (maiuscula, numero ou simbolo).
- A area protegida usada para validar esta feature e minima (ex.: uma rota que retorna os dados basicos do Usuario autenticado) e nao representa dashboard, painel administrativo, perfil de cliente ou funcionalidades de estabelecimento.
- Funcionalidades futuras como pedidos poderao ser realizadas por pessoas convidadas nao autenticadas fornecendo os dados necessarios no checkout; esta feature nao implementa esse fluxo, apenas garante que nao cria dependencia obrigatoria de autenticacao para ele.
- `User` e uma identidade persistente que podera, no futuro, ser referenciada por dados pessoais editaveis, enderecos salvos, preferencias, associacao opcional de pedidos realizados enquanto autenticado e historico de pedidos (eventualmente filtravel/contextualizado pelo estabelecimento acessado); nenhuma dessas funcionalidades, nem `Customer`, `Profile`, `Address`, `Order`, `OrderHistory`, `Preference` ou relacionamentos Prisma correspondentes (incluindo `userId` em `Order`), e criada ou modelada nesta feature. A associacao opcional entre um pedido e o `User` que o realizou sera decidida pela futura feature de pedidos, nao por esta especificacao.
- Recuperacao de senha, verificacao de e-mail, login social, multiplos papeis por conta e regras de autorizacao especificas de estabelecimento estao fora do escopo desta feature e serao tratadas por especificacoes futuras.
- Esta feature nao define nem implementa entidades de negocio (cliente, estabelecimento, catalogo, pedidos); apenas garante que a identidade do Usuario e adequada para associacao futura a essas entidades.
- Mensagens de erro do frontend seguem os componentes e padroes ja estabelecidos no Design System do PiraFood (`docs/design-system/foundation.md`).
