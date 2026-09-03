# Feature Specification: Product Catalog

**Feature Branch**: `004-product-catalog`

**Created**: 2026-09-01

**Status**: Draft

**Input**: User description: "Create feature 004 - Product Catalog for PiraFood."

## Clarifications

### Session 2026-09-01

- Q: Quais sao as regras confirmadas para preco, descricao e nomes de produtos? -> A: O preco e estritamente maior que zero e a moeda desta feature e exclusivamente BRL; descricao vazia ou composta apenas por espacos e tratada como ausente; nomes nao precisam ser unicos, inclusive no mesmo estabelecimento.
- Q: Qual e o status inicial e como deve funcionar a alteracao de status? -> A: Todo produto recem-criado inicia ativo; ativar um produto ja ativo ou desativar um produto ja inativo e idempotente, sem registros duplicados ou efeitos colaterais indesejados.
- Q: Como um produto deixa de estar disponivel para compra futura? -> A: Esta feature nao permite excluir produtos; a desativacao preserva seus dados na area administrativa e e o unico mecanismo para retira-lo da disponibilidade futura.
- Q: O criterio de sucesso baseado em pessoas administradoras de teste permanece? -> A: Nao. A feature nao preve estudo formal de usabilidade; os criterios de sucesso devem ser objetivamente verificaveis durante desenvolvimento e validacao planejada.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Criar e listar produtos (Priority: P1)

Como pessoa administradora de um estabelecimento, quero cadastrar e visualizar os produtos do meu catalogo, para manter uma relacao basica do que meu estabelecimento pode oferecer futuramente.

**Why this priority**: A criacao e a listagem formam o catalogo minimo utilizavel. Sem elas, nao ha produtos que possam ser administrados ou preparados para os fluxos publicos futuros.

**Independent Test**: Pode ser testada isoladamente autenticando uma pessoa administradora, criando produtos com os dados obrigatorios e opcionais, e confirmando que eles aparecem apenas na lista do estabelecimento escolhido.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada que administra um estabelecimento, **When** ela informa nome, preco e, opcionalmente, descricao para criar um produto, **Then** o produto e registrado naquele estabelecimento e aparece na lista administrativa.
2. **Given** uma pessoa administradora que cria um produto sem descricao, **When** a criacao e concluida, **Then** o produto e registrado sem exigir descricao.
3. **Given** uma pessoa administradora, **When** ela tenta criar um produto com nome vazio, apenas espacos ou preco igual ou inferior a zero, **Then** a criacao e rejeitada com feedback claro e nenhum produto e registrado.
4. **Given** uma pessoa autenticada que nao administra o estabelecimento, **When** ela tenta criar ou listar produtos desse estabelecimento, **Then** o acesso e negado sem revelar os produtos existentes.

---

### User Story 2 - Consultar e editar um produto (Priority: P1)

Como pessoa administradora de um estabelecimento, quero consultar os detalhes e alterar nome, descricao ou preco de um produto, para manter o catalogo administrativo correto.

**Why this priority**: Um catalogo so permanece confiavel se a pessoa administradora puder revisar e corrigir as informacoes de cada produto depois da criacao.

**Independent Test**: Pode ser testada isoladamente com um produto existente de um estabelecimento administrado, acessando seus detalhes, alterando cada dado editavel e confirmando a exibicao dos valores atualizados.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada que administra um estabelecimento com produtos, **When** ela seleciona um produto na lista, **Then** visualiza seu nome, descricao quando existente, preco e status.
2. **Given** uma pessoa administradora visualizando um produto proprio, **When** ela altera nome, descricao ou preco por valores validos e confirma a edicao, **Then** os detalhes e a lista passam a mostrar as informacoes atualizadas.
3. **Given** uma pessoa administradora editando um produto, **When** ela remove a descricao, **Then** o produto permanece salvo sem descricao.
4. **Given** uma pessoa autenticada sem vinculo administrativo com o estabelecimento, **When** ela tenta consultar ou editar diretamente um produto daquele estabelecimento, **Then** recebe a mesma negacao observavel usada para um recurso inexistente.

---

### User Story 3 - Controlar disponibilidade administrativa (Priority: P1)

Como pessoa administradora de um estabelecimento, quero ativar ou desativar um produto sem apaga-lo, para manter o catalogo historico e impedir que produtos inativos sejam considerados disponiveis para compra no futuro.

**Why this priority**: O status permite preparar o catalogo para consumo publico sem perder os dados de produtos temporaria ou permanentemente indisponiveis.

**Independent Test**: Pode ser testada isoladamente com um produto ativo, desativando-o, verificando que continua visivel na administracao com status inativo, e ativando-o novamente.

**Acceptance Scenarios**:

1. **Given** uma pessoa administradora e um produto ativo de seu estabelecimento, **When** ela o desativa, **Then** o produto permanece registrado e a area administrativa passa a indicar seu status inativo.
2. **Given** uma pessoa administradora e um produto inativo de seu estabelecimento, **When** ela o ativa, **Then** o produto permanece registrado e a area administrativa passa a indicar seu status ativo.
3. **Given** um produto inativo, **When** futuras funcionalidades de pedido consultarem produtos disponiveis para compra, **Then** esse produto nao deve ser tratado como disponivel.
4. **Given** uma pessoa autenticada sem vinculo administrativo com o estabelecimento, **When** ela tenta alterar o status de um produto daquele estabelecimento, **Then** o acesso e negado sem alterar dados nem revelar a existencia do produto.
5. **Given** uma pessoa administradora e um produto ja no status solicitado, **When** ela solicita novamente a ativacao ou desativacao, **Then** o produto permanece no mesmo status sem gerar registros duplicados ou outros efeitos colaterais.

### Edge Cases

- O que acontece quando uma pessoa administradora tenta acessar ou alterar um produto que nao existe no estabelecimento que administra? A operacao deve ser negada sem distinguir este caso de um produto existente sem acesso autorizado.
- O que acontece quando o identificador de produto pertence a outro estabelecimento administrado pela mesma pessoa? A operacao deve ser negada, pois cada produto pertence exclusivamente ao estabelecimento informado no contexto administrativo.
- O que acontece quando uma pessoa envia uma descricao vazia ou composta apenas por espacos? A descricao deve ser tratada como ausente, sem impedir a criacao ou edicao do produto.
- O que acontece quando um produto ja esta no status solicitado? A operacao deve manter o produto persistido no mesmo status e retornar um resultado administrativo coerente, sem criar registros duplicados.
- O que acontece quando uma pessoa nao autenticada tenta administrar o catalogo? O acesso deve ser negado e a interface deve apresentar um caminho claro para autenticacao.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: O sistema MUST permitir que uma pessoa autenticada com vinculo administrativo crie produtos para cada estabelecimento que administra.
- **FR-002**: Cada produto MUST pertencer a exatamente um estabelecimento e nunca deve ser compartilhado automaticamente entre estabelecimentos.
- **FR-003**: Todo produto MUST possuir uma identidade persistente, nome, preco monetario em BRL e status ativo ou inativo; a descricao e opcional.
- **FR-004**: O sistema MUST validar que o nome do produto nao esta vazio nem e composto somente por espacos, e que o preco em BRL e estritamente maior que zero, rejeitando entradas invalidas com feedback especifico.
- **FR-005**: O sistema MUST criar novos produtos como ativos.
- **FR-006**: O sistema MUST permitir que uma pessoa administradora autorizada liste somente os produtos pertencentes ao estabelecimento administrativo selecionado, incluindo produtos ativos e inativos com seu status identificavel.
- **FR-007**: O sistema MUST permitir que uma pessoa administradora autorizada consulte os detalhes de um produto pertencente ao estabelecimento que administra, incluindo nome, descricao quando existente, preco e status.
- **FR-008**: O sistema MUST permitir que uma pessoa administradora autorizada altere nome, descricao e preco de um produto pertencente ao estabelecimento que administra, aplicando as mesmas regras de validacao da criacao.
- **FR-009**: O sistema MUST permitir que uma pessoa administradora autorizada ative ou desative um produto de seu estabelecimento sem exclui-lo ou descartar seus dados.
- **FR-009a**: Solicitar a ativacao de um produto ja ativo ou a desativacao de um produto ja inativo MUST preservar o status atual sem criar registros duplicados ou outros efeitos colaterais.
- **FR-010**: Produtos inativos MUST permanecer persistidos e visiveis na administracao com indicacao clara de seu status.
- **FR-011**: Produtos inativos MUST NOT ser considerados disponiveis para compra por futuras funcionalidades publicas de pedido ou catalogo.
- **FR-012**: O backend MUST ser a autoridade final para autenticacao, validacao, autorizacao administrativa, pertencimento do produto ao estabelecimento e isolamento entre estabelecimentos. Nenhuma decisao critica pode depender apenas de dados enviados pela interface.
- **FR-013**: O sistema MUST reutilizar a fronteira de autorizacao administrativa de estabelecimentos ja existente, sem criar um modelo paralelo de autorizacao, papeis ou permissoes.
- **FR-014**: O sistema MUST negar leitura e modificacao de produtos quando a pessoa autenticada nao administra o estabelecimento correspondente; recursos inexistentes e recursos sem autorizacao devem ter resposta observavel equivalente, sem revelar a existencia do produto ou estabelecimento.
- **FR-015**: O sistema MUST negar as operacoes administrativas de catalogo para pessoas nao autenticadas e apresentar um caminho claro para autenticacao na interface.
- **FR-016**: A interface MUST disponibilizar o minimo necessario para criar, listar, consultar, editar, ativar e desativar produtos de um estabelecimento autorizado, com estados claros de carregamento, validacao, sucesso, lista vazia e falha quando aplicaveis.
- **FR-017**: As telas administrativas de catalogo MUST ser responsivas, operaveis por teclado, ter foco visivel e comunicar estados sem depender somente de cor.
- **FR-018**: Esta feature MUST NOT implementar carrinho, criacao ou ciclo de vida de pedidos, endereco de cliente, entrega, pagamentos, categorias, imagens ou upload de arquivos, modificadores, variacoes, estoque, promocoes, descontos, horarios ou disponibilidade de estabelecimento, marketplace, busca global, assinaturas, cobranca ou limites de plano.
- **FR-019**: O modelo de produto MUST preservar opcao de evolucao para categorias, imagens, modificadores, variacoes, disponibilidade, promocoes e consumo publico futuro, sem incluir essas capacidades nesta feature.
- **FR-020**: Esta feature MUST trabalhar exclusivamente com BRL e nao deve incluir suporte a multiplas moedas.

### Key Entities _(include if feature involves data)_

- **Product (Produto)**: Item basico do catalogo de um estabelecimento. Possui identidade propria e persistente, nome, descricao opcional, preco, status ativo ou inativo e metadados de criacao e atualizacao. Pertence a exatamente um estabelecimento.
- **Establishment (Estabelecimento)**: Fronteira de pertencimento ja existente. Define o contexto administrativo exclusivo de cada produto e a quem pode acessar seu catalogo.
- **Vinculo Administrativo de Estabelecimento**: Vinculo ja existente entre uma pessoa e um estabelecimento. Determina a autorizacao para administrar todos os produtos daquele estabelecimento, sem introduzir niveis adicionais de permissao.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Uma pessoa administradora autenticada consegue criar um produto valido com nome e preco, com ou sem descricao, e localiza-lo na lista administrativa do estabelecimento em uma unica sessao de uso.
- **SC-002**: 100% das tentativas com nome vazio ou composto apenas por espacos, ou preco igual ou inferior a zero, sao rejeitadas sem criar ou alterar produtos.
- **SC-003**: 100% dos produtos listados em um contexto administrativo pertencem ao estabelecimento selecionado, incluindo produtos ativos e inativos.
- **SC-004**: Uma pessoa administradora autenticada consegue consultar e atualizar os dados editaveis de um produto proprio e confirmar os valores atualizados sem fornecer identificadores internos manualmente.
- **SC-005**: 100% das desativacoes preservam o produto e seus dados administrativos, exibindo-o como inativo; 100% das ativacoes voltam a identifica-lo como ativo.
- **SC-006**: 100% das tentativas de uma pessoa sem vinculo administrativo de ler ou modificar produtos de outro estabelecimento sao negadas sem revelar dados ou diferenciar recursos inexistentes de recursos sem acesso.
- **SC-007**: Em testes de teclado, 100% dos controles interativos das telas de catalogo administrativo sao alcancaveis e operaveis sem mouse, com foco visivel.

## Assumptions

- O catalogo e administrado no contexto de um estabelecimento por vez, escolhido a partir dos estabelecimentos aos quais a pessoa ja possui vinculo administrativo.
- Impostos, arredondamentos especiais e precificacao promocional nao fazem parte desta feature.
- A pessoa administradora pode alterar o status depois da criacao; a edicao dos demais dados nao muda o status implicitamente.
- A interface de administracao reutiliza autenticacao e autorizacao de estabelecimentos existentes e mantem a organizacao por dominio para paginas e funcionalidades, sem criar abstracoes genericas antecipadas.
- A ausencia de consumo publico nesta feature nao autoriza que produtos inativos sejam considerados compraveis em funcionalidades futuras.
