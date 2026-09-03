# Feature Specification: Shopping Cart

**Feature Branch**: `005-shopping-cart`

**Created**: 2026-09-03

**Status**: Draft

**Input**: User description: "Create feature 005 - Shopping Cart for PiraFood."

## Clarifications

### Session 2026-09-03

- Q: Como a interface do carrinho deve sinalizar visualmente um produto que foi desativado no catálogo pelo estabelecimento enquanto ainda constava no carrinho do consumidor? -> A: Exibir o item no carrinho marcado como "Indisponível", impedindo aumento de quantidade e permitindo remoção explícita.
- Q: Como o subtotal do carrinho deve tratar um item marcado como "Indisponível"? -> A: Excluir o valor dos itens indisponíveis do subtotal geral e exibir aviso de que o item não será cobrado.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Visualizar produtos disponíveis de um estabelecimento (Priority: P1)

Como consumidor (visitante ou autenticado), quero consultar a lista de produtos disponíveis de um estabelecimento específico, para escolher os itens que desejo comprar.

**Why this priority**: A visualização dos produtos ativos é a porta de entrada para qualquer fluxo de consumo. Sem a leitura pública do catálogo de um estabelecimento, não há itens para escolher ou adicionar ao carrinho.

**Independent Test**: Pode ser testada acessando publicamente a visualização do catálogo de um estabelecimento com produtos ativos e inativos, confirmando que apenas os ativos são retornados com nome, descrição (quando existente) e preço em BRL, sem exigir autenticação.

**Acceptance Scenarios**:

1. **Given** um estabelecimento com produtos ativos e inativos cadastrados, **When** um visitante ou pessoa autenticada acessa a visualização pública do catálogo desse estabelecimento, **Then** apenas os produtos com status ativo são exibidos, contendo nome, descrição (quando existente) e preço formatado em BRL.
2. **Given** um estabelecimento sem produtos cadastrados ou com todos os produtos inativos, **When** o catálogo público é consultado, **Then** a interface apresenta um estado de catálogo vazio informativo, sem erros.
3. **Given** uma requisição de consulta pública com um identificador de estabelecimento inexistente, **When** a consulta é processada, **Then** o sistema retorna resposta indicando que o estabelecimento não foi encontrado, sem vazar dados ou expor erros internos.
4. **Given** a consulta pública de catálogo, **When** a resposta é retornada, **Then** nenhuma informação administrativa interna (como identificadores de administradores, datas internas de auditoria desnecessárias ou dados de outros estabelecimentos) é exposta.

---

### User Story 2 - Adicionar produtos ao carrinho (Priority: P1)

Como consumidor (visitante ou autenticado), quero adicionar produtos disponíveis ao meu carrinho de compras, para reunir os itens que pretendo comprar antes do futuro checkout.

**Why this priority**: Adicionar itens compõe a intenção de compra do cliente. O carrinho deve funcionar sem exigir login para reduzir atritos na jornada do consumidor.

**Independent Test**: Pode ser testada adicionando um produto ativo ao carrinho a partir da página do estabelecimento, verificando o incremento de quantidade ao adicionar o mesmo item novamente e checando o cálculo correto da quantidade total e do subtotal em BRL.

**Acceptance Scenarios**:

1. **Given** um consumidor visualizando produtos disponíveis de um estabelecimento, **When** ele aciona a adição de um produto ao carrinho, **Then** o produto é incluído no carrinho com quantidade inicial 1, preço unitário em BRL e subtotal calculado.
2. **Given** um carrinho que já contém determinado produto, **When** o consumidor adiciona esse mesmo produto novamente, **Then** a quantidade do item existente é incrementada em 1, atualizando seu subtotal e o subtotal geral, sem criar linhas duplicadas para o mesmo produto.
3. **Given** qualquer ação de carrinho (criar, adicionar item, consultar ou alterar), **When** realizada por um visitante sem conta ou por uma pessoa autenticada, **Then** o comportamento é idêntico e nenhuma exigência de login é imposta.
4. **Given** múltiplos itens adicionados ao carrinho, **When** o carrinho é visualizado, **Then** ele apresenta a contagem total de itens e o subtotal geral acumulado em BRL.

---

### User Story 3 - Gerenciar itens do carrinho (Priority: P1)

Como consumidor, quero alterar quantidades, remover itens específicos ou esvaziar meu carrinho, para ajustar minha escolha antes de prosseguir para compras futuras.

**Why this priority**: O consumidor precisa de autonomia total para corrigir escolhas, ajustar volumes ou desistir de itens antes de qualquer finalização de compra.

**Independent Test**: Pode ser testada alterando a quantidade de itens existentes (+/-), verificando que a ação de diminuir fica indisponível quando a quantidade for 1, acionando a remoção explícita de item e esvaziando o carrinho, confirmando a consistência dos totais e o estado vazio da interface.

**Acceptance Scenarios**:

1. **Given** um item no carrinho com quantidade N, **When** o consumidor aumenta a quantidade, **Then** a quantidade passa a ser N+1 e os subtotais são recalculados.
2. **Given** um item no carrinho com quantidade maior que 1, **When** o consumidor diminui a quantidade, **Then** a quantidade passa a ser N-1 e os subtotais são recalculados.
3. **Given** um item no carrinho com quantidade igual a 1, **When** o consumidor visualiza as ações do item, **Then** a ação de diminuir quantidade permanece indisponível (desabilitada), garantindo quantidade mínima de 1.
4. **Given** um item no carrinho (com qualquer quantidade, inclusive 1), **When** o consumidor aciona a opção explícita de remoção desse item, **Then** o item é excluído do carrinho imediatamente.
5. **Given** um carrinho com um ou mais itens, **When** o consumidor aciona a ação de esvaziar o carrinho, **Then** todos os itens são removidos e a interface exibe o estado de carrinho vazio.

---

### User Story 4 - Garantir contexto de estabelecimento único (Priority: P1)

Como consumidor, quero ter clareza sobre qual estabelecimento meu carrinho pertence, para não misturar pedidos de locais diferentes.

**Why this priority**: Cada estabelecimento no PiraFood opera de forma independente. Permitir itens de múltiplos estabelecimentos geraria ambiguidades fiscais, operacionais e de entrega.

**Independent Test**: Pode ser testada adicionando produtos do Estabelecimento A ao carrinho, navegando até o Estabelecimento B e tentando adicionar um item do Estabelecimento B, confirmando que o sistema bloqueia a mistura, alerta o consumidor e exige confirmação explícita caso deseje substituir o carrinho.

**Acceptance Scenarios**:

1. **Given** um carrinho contendo produtos do Estabelecimento A, **When** o consumidor tenta adicionar um produto pertencente ao Estabelecimento B, **Then** a adição direta é impedida e o sistema informa claramente que o carrinho já possui itens de outro estabelecimento.
2. **Given** a tentativa de adicionar produto de outro estabelecimento, **When** o diálogo/aviso é apresentado, **Then** o carrinho existente NÃO é apagado silenciosamente.
3. **Given** a tentativa de adicionar produto de outro estabelecimento, **When** o consumidor decide conscientemente substituir o carrinho pelo novo item, **Then** os itens do estabelecimento anterior são descartados e o novo carrinho passa a pertencer exclusivamente ao Estabelecimento B com o novo item.
4. **Given** a tentativa de adicionar produto de outro estabelecimento, **When** o consumidor cancela a ação, **Then** o carrinho do Estabelecimento A é preservado intacto.

---

### Edge Cases

- **O que acontece quando o consumidor atualiza a página (F5), navega entre páginas ou fecha e reabre o navegador mais tarde?**
  O carrinho deve persistir e permanecer acessível no mesmo navegador durante a navegação normal, após atualização da página (refresh) e após fechamento e reabertura posterior do mesmo navegador, permitindo que a pessoa continue a montagem do pedido sem perda involuntária dos itens selecionados. A tecnologia concreta de persistência no cliente será definida na etapa de planejamento (Plan).
- **O que acontece se um produto já presente no carrinho sofrer alteração de preço ou se tornar inativo/indisponível no backend antes do checkout?**
  O preço registrado no carrinho é apenas o preço de referência conhecido durante a experiência de compra e não representa garantia de preço final ou reserva de estoque. O carrinho é uma intenção temporária de compra do lado do cliente e o backend é a autoridade final para disponibilidade e preço durante a futura criação de pedido (fora do escopo desta feature). Se um produto presente no carrinho se tornar inativo, a interface do carrinho deve exibi-lo como "Indisponível", impedindo aumentos de quantidade, excluindo seu valor do subtotal geral (com aviso claro) e permitindo apenas sua remoção explícita.
- **O que acontece quando a quantidade de um item no carrinho for 1?**
  A quantidade mínima permitida para um item no carrinho é 1. Quando a quantidade estiver em 1, o controle de diminuir quantidade permanece desabilitado/indisponível, impedindo decremento abaixo do mínimo. A exclusão de um item deve ocorrer unicamente através da ação explícita de remover.
- **O que acontece se uma pessoa autenticada como administradora de um estabelecimento navegar como consumidora?**
  Ela possui exatamente a mesma experiência de qualquer consumidor (visitante ou autenticado), sem privilégios ou comportamentos divergentes na visualização pública e montagem do carrinho.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: O sistema MUST disponibilizar uma forma pública para consulta e visualização dos produtos de um estabelecimento específico sem exigir autenticação, operando dentro de um contexto identificável de estabelecimento sem fixar formato prematuro de rota, identificador ou subdomínio.
- **FR-002**: A consulta pública de catálogo MUST retornar exclusivamente produtos com status ativo (`isActive: true`), omitindo produtos inativos.
- **FR-003**: A resposta pública do catálogo MUST conter apenas os dados estritamente necessários para exibição e inclusão no carrinho (identificador do produto, nome, descrição quando existente e preço monetário em BRL), sem expor dados administrativos sensíveis ou redundantes.
- **FR-004**: O sistema MUST permitir que qualquer pessoa (visitante não autenticado ou usuária autenticada) crie, consulte, adicione, altere e remova itens de seu carrinho de compras sem exigir login ou conta de usuário.
- **FR-005**: O carrinho MUST pertencer a exatamente UM estabelecimento por vez e registrar explicitamente o contexto desse estabelecimento.
- **FR-006**: Cada item do carrinho MUST conter a referência do produto, quantidade inteira estritamente maior que zero, preço unitário de referência em BRL e subtotal do item.
- **FR-006a**: O preço registrado no item do carrinho MUST ser tratado estritamente como valor de referência da experiência de compra, não constituindo garantia de preço final nem reserva de estoque.
- **FR-007**: Ao adicionar um produto que já consta no carrinho, o sistema MUST incrementar a quantidade desse item em vez de criar uma linha duplicada.
- **FR-008**: O carrinho MUST calcular e exibir a contagem total de itens compráveis e o subtotal geral dos produtos, operando exclusivamente na moeda BRL e excluindo itens marcados como indisponíveis do cálculo financeiro.
- **FR-009**: O sistema MUST permitir incrementar (+) e decrementar (-) a quantidade de cada item do carrinho quando a quantidade for maior que 1.
- **FR-010**: A quantidade mínima permitida para um item no carrinho MUST ser 1; quando a quantidade de um item for 1, a ação de diminuir quantidade MUST permanecer indisponível (desabilitada).
- **FR-011**: A remoção de um item do carrinho (inclusive com quantidade 1) MUST ocorrer exclusivamente por meio da ação explícita de remover; o sistema MUST disponibilizar também ação para esvaziamento completo do carrinho.
- **FR-012**: O sistema MUST impedir a coexistência de produtos de estabelecimentos diferentes no mesmo carrinho.
- **FR-013**: Ao tentar adicionar um produto de um estabelecimento diferente do carrinho atual, o sistema MUST alertar o consumidor sobre o conflito de estabelecimentos e NÃO deve descartar o carrinho existente de forma silenciosa ou automática.
- **FR-014**: A substituição de um carrinho por itens de outro estabelecimento MUST exigir confirmação explícita e consciente do consumidor.
- **FR-015**: O carrinho MUST persistir e preservar seus itens no mesmo navegador durante a navegação normal pelo catálogo, após recarregamento da página (refresh) e após fechamento e reabertura posterior do navegador, até que o consumidor o esvazie ou o substitua conscientemente. A definição do mecanismo técnico de persistência no cliente pertence à fase de planejamento.
- **FR-016**: O carrinho MUST ser tratado como uma representação temporária de intenção de compra, mantendo o backend como autoridade final para disponibilidade e preço na futura etapa de checkout/pedido. Caso um produto presente no carrinho se torne inativo no backend, a interface do carrinho MUST identificá-lo visualmente como "Indisponível", desabilitando incrementos de quantidade, excluindo seu valor do subtotal geral e permitindo sua remoção explícita.
- **FR-017**: A interface do catálogo público e do carrinho MUST apresentar estados claros de carregamento (loading), catálogo vazio, carrinho vazio, feedback de adição/remoção e erro quando aplicáveis.
- **FR-018**: As telas públicas e controles de carrinho MUST ser responsivos (mobile-first), totalmente operáveis por teclado, ter foco visivelmente identificável e não depender exclusivamente de cores ou ícones isolados para comunicar status e ações.
- **FR-019**: A introdução do catálogo público e do carrinho MUST NOT enfraquecer o isolamento multi-tenant e os guards de autorização administrativa (`JwtAuthGuard`, `EstablishmentAccessGuard`, `OriginGuard`) existentes nas rotas administrativas da Feature 004.
- **FR-020**: Esta feature MUST NOT implementar checkout, criação de pedido (`Order`), endereço de entrega, cálculo de frete, pagamento, cupons, promoções, estoque, adicionais/modificadores, variações, observações por item, avaliações, login obrigatório, sincronização entre dispositivos ou carrinho multi-estabelecimento.

### Key Entities _(include if feature involves data)_

- **Public Catalog (Catálogo Público)**: Visão de leitura dos produtos ativos de um determinado estabelecimento, acessível sem autenticação dentro do contexto do estabelecimento.
- **Cart (Carrinho de Compras)**: Estrutura conceitual temporária da feature que agrupa a intenção de compra de um consumidor para um único estabelecimento (contendo contexto do estabelecimento, lista de itens, contagem total e subtotal geral em BRL). A definição desta entidade não implica criação de tabelas, modelos Prisma ou persistência server-side.
- **Cart Item (Item do Carrinho)**: Linha conceitual do carrinho composta por referência do produto, nome, preço unitário de referência em BRL, quantidade (inteiro >= 1) e subtotal calculado. A definição desta entidade não implica criação de tabelas ou persistência server-side.
- **Establishment (Estabelecimento)**: Contexto delimitador e obrigatório do catálogo e do carrinho.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% dos produtos exibidos na consulta pública pertencem ao estabelecimento informado e possuem status ativo; 0% dos produtos inativos são exibidos para o consumidor.
- **SC-002**: Um visitante sem cadastro consegue acessar o catálogo de um estabelecimento, adicionar produtos, alterar quantidades e visualizar o subtotal em uma única sessão sem que lhe seja solicitado login ou senha.
- **SC-003**: 100% das tentativas de adicionar um produto já presente no carrinho resultam no incremento de sua quantidade, mantendo exatamente uma linha por produto no carrinho.
- **SC-004**: 100% das tentativas de adicionar produtos de um segundo estabelecimento enquanto houver itens de um primeiro no carrinho são interceptadas com aviso claro, sem descarte silencioso do carrinho prévio.
- **SC-005**: A quantidade total de itens e o subtotal monetário do carrinho refletem com exatidão a soma de cada item em 100% das operações de adição, incremento, decremento e remoção.
- **SC-006**: O conteúdo do carrinho permanece íntegro e recuperável após recarregamento da página (refresh) e após fechamento e reabertura do mesmo navegador.
- **SC-007**: Em testes de acessibilidade e navegação por teclado, 100% dos controles do catálogo e do carrinho (botões de adicionar, alterar quantidade, remover e esvaziar) são alcançáveis e operáveis sem uso de mouse, com foco visível.
- **SC-008**: Nenhuma rota ou funcionalidade de pedido (`Order`), pagamento ou checkout é criada ou exigida para o funcionamento do carrinho.

## Assumptions

- O catálogo e o carrinho operam no contexto de um estabelecimento identificável por vez, preservando a flexibilidade para futuros padrões de rota, identificador ou canais de acesso sem decisão técnica antecipada nesta Spec.
- A persistência temporária do carrinho no navegador do cliente ocorre no escopo local do mesmo navegador/dispositivo, sem necessidade de modelo relacional centralizado ou vínculo com contas de usuário nesta feature.
- O cálculo de frete, taxas de entrega e cupons de desconto não compõem o subtotal nesta feature, sendo responsabilidade do futuro checkout.
- Produtos com descrição vazia ou nula são exibidos sem bloco de descrição na interface pública, mantendo layout limpo e consistente.
- As rotas administrativas da Feature 004 permanecem intocadas e protegidas para os administradores do estabelecimento.

