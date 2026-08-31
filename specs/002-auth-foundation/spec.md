# Feature Specification: Auth Foundation

**Feature Branch**: `002-auth-foundation`

**Created**: 2026-08-31

**Status**: Draft

**Input**: User description: "Implementar a fundação de autenticação do PiraFood. O PiraFood deve permitir que usuários criem uma conta, se autentiquem, mantenham uma sessão autenticada e encerrem a sessão de forma segura. O modelo de autenticação deve representar um usuário do PiraFood independentemente de futuras entidades de negócio, como clientes e estabelecimentos."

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

### User Story 3 - Encerrar a sessao (Priority: P2)

Como pessoa autenticada no PiraFood, quero encerrar minha sessao de forma segura para impedir que outra pessoa continue com acesso autenticado no mesmo dispositivo.

**Why this priority**: Complementa o ciclo de autenticacao iniciado nas historias anteriores; sem logout confiavel, a seguranca da sessao fica incompleta, mas o produto ja e utilizavel sem esta capacidade em um primeiro momento.

**Independent Test**: Pode ser testada isoladamente autenticando uma conta, executando a acao de logout e confirmando que a aplicacao nao trata mais essa sessao como autenticada.

**Acceptance Scenarios**:

1. **Given** uma sessao autenticada ativa, **When** a pessoa usuaria aciona o logout, **Then** a sessao deixa de ser considerada autenticada imediatamente.
2. **Given** uma sessao encerrada por logout, **When** a pessoa tenta acessar uma area protegida, **Then** o acesso e negado e um caminho claro para autenticacao e apresentado.

### Edge Cases

- O que acontece quando a pessoa envia o formulario de cadastro com senha considerada fraca ou muito curta? O cadastro deve ser rejeitado com feedback especifico sobre o requisito nao atendido.
- Como o sistema lida com tentativas repetidas de login com credenciais invalidas para o mesmo e-mail? A resposta ao usuario deve permanecer generica, sem revelar se a conta existe.
- O que acontece se a sessao expira enquanto a pessoa esta navegando em uma area protegida? A proxima acao que exigir autenticacao deve negar o acesso e apresentar um caminho claro para autenticacao novamente.
- Como o sistema se comporta se a pessoa tenta se cadastrar com e-mail valido, mas contendo variacoes de maiusculas/minusculas de um e-mail ja existente? O e-mail deve ser tratado de forma normalizada para preservar unicidade.
- O que acontece quando uma requisicao para uma area protegida chega sem qualquer sessao ou com uma sessao invalida/corrompida? O acesso deve ser negado da mesma forma que uma sessao inexistente, sem expor detalhes internos do motivo da rejeicao.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: O sistema MUST permitir que uma pessoa visitante crie uma conta informando nome, endereco de e-mail e senha.
- **FR-002**: O sistema MUST tratar o endereco de e-mail como identificador unico de conta, rejeitando cadastros com e-mail ja existente (considerando normalizacao de caixa) sem revelar dados adicionais sobre a conta existente.
- **FR-003**: O sistema MUST validar os campos obrigatorios do cadastro e rejeitar formatos de e-mail invalidos, apresentando feedback especifico sobre o campo problematico.
- **FR-004**: O sistema MUST armazenar senhas apenas em forma protegida e nao recuperavel (hash com salt), nunca em texto puro, e nunca expor a senha ou seu hash em respostas da aplicacao.
- **FR-005**: O sistema MUST permitir que uma pessoa com conta existente entre informando e-mail e senha.
- **FR-006**: O sistema MUST rejeitar tentativas de login com credenciais invalidas usando uma mensagem generica que nao revele se o e-mail esta cadastrado ou se apenas a senha esta incorreta.
- **FR-007**: O sistema MUST manter a pessoa usuaria autenticada durante navegacao e recarregamento da aplicacao, de acordo com as regras de sessao definidas para o produto.
- **FR-008**: O sistema MUST permitir que uma pessoa autenticada encerre sua sessao explicitamente, e a aplicacao MUST deixar de considerar essa sessao autenticada imediatamente apos o logout.
- **FR-009**: O sistema MUST negar acesso a areas e operacoes protegidas para requisicoes sem sessao autenticada valida.
- **FR-010**: A aplicacao MUST apresentar um caminho claro para autenticacao sempre que uma pessoa nao autenticada tentar acessar uma area protegida.
- **FR-011**: As interfaces de cadastro e login MUST apresentar feedback claro de carregamento, sucesso, validacao de campos e falha, incluindo o motivo generico de falha quando aplicavel.
- **FR-012**: As interfaces de autenticacao MUST seguir o Design System do PiraFood e seus principios de acessibilidade (foco visivel, navegacao por teclado, contraste e indicacoes de estado nao dependentes apenas de cor).
- **FR-013**: A identidade do usuario autenticado MUST ser modelada de forma independente de conceitos de negocio futuros (clientes, estabelecimentos), de modo que essas associacoes possam ser adicionadas por especificacoes futuras sem redefinir o modelo de autenticacao.
- **FR-014**: O backend MUST ser a autoridade final para validar credenciais, emitir e validar sessoes, e autorizar acesso a areas protegidas; decisoes de autenticacao MUST NOT depender apenas de verificacoes no cliente.

### Key Entities _(include if feature involves data)_

- **Usuario (User)**: Representa a identidade de autenticacao de uma pessoa no PiraFood. Atributos conceituais: identificador unico, nome, endereco de e-mail (unico, normalizado), senha armazenada de forma protegida e nao recuperavel, e metadados de criacao. Nao representa cliente, estabelecimento ou qualquer papel de negocio; serve como base para associacoes futuras.
- **Sessao (Session)**: Representa um periodo de autenticacao ativo associado a um Usuario. Atributos conceituais: referencia ao usuario autenticado, momento de criacao, validade/expiracao, e estado (ativa ou encerrada). Determina se uma requisicao deve ser tratada como autenticada.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Uma pessoa visitante com dados validos consegue concluir o cadastro de conta em menos de 2 minutos, sem precisar de suporte externo.
- **SC-002**: 100% das tentativas de cadastro com e-mail invalido ou ja existente sao rejeitadas com feedback compreensivel, sem criar conta duplicada e sem revelar dados de contas existentes.
- **SC-003**: 100% das contas armazenadas nao possuem a senha em texto puro ou em forma recuperavel, verificavel por inspecao do armazenamento.
- **SC-004**: Uma pessoa com credenciais validas consegue autenticar-se e comecar a usar areas protegidas em menos de 10 segundos apos o envio do formulario, em condicoes normais de rede.
- **SC-005**: 100% das tentativas de login com credenciais invalidas sao rejeitadas com uma mensagem generica identica, independentemente de o e-mail existir ou nao.
- **SC-006**: Uma sessao autenticada permanece valida ao longo de navegacao entre paginas e recarregamento da aplicacao, sem exigir nova autenticacao, durante toda a janela de validade definida para a sessao.
- **SC-007**: Apos acionar logout, 100% das tentativas subsequentes de acessar areas protegidas na mesma sessao encerrada sao negadas.
- **SC-008**: 100% das tentativas de acesso a areas protegidas sem sessao autenticada valida sao negadas e redirecionadas para um caminho claro de autenticacao.
- **SC-009**: Em testes de acessibilidade por teclado, 100% dos elementos interativos das telas de cadastro e login sao alcancaveis e operaveis sem uso de mouse, com foco visivel em cada etapa.

## Assumptions

- O produto usa sessao baseada em servidor (ou token de sessao emitido pelo servidor) validada a cada requisicao a areas protegidas; o mecanismo especifico de transporte (cookie, header) e uma decisao tecnica do planejamento, nao desta especificacao.
- A janela de validade padrao de uma sessao segue praticas comuns de aplicacoes web (sessao de duracao limitada renovavel por uso continuo), a ser detalhada no plano tecnico.
- Recuperacao de senha, verificacao de e-mail, login social, multiplos papeis por conta e regras de autorizacao especificas de estabelecimento estao fora do escopo desta feature e serao tratadas por especificacoes futuras.
- Esta feature nao define nem implementa entidades de negocio (cliente, estabelecimento, catalogo, pedidos); apenas garante que a identidade do Usuario e adequada para associacao futura a essas entidades.
- Mensagens de erro do frontend seguem os componentes e padroes ja estabelecidos no Design System do PiraFood (`docs/design-system/foundation.md`).
