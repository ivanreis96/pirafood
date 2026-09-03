# Quickstart: Shopping Cart

## Prerequisites

- Backend API em execução local (`npm run dev:api` ou `npm run dev`) com banco de dados PostgreSQL iniciado (`npm run dev:db`).
- Pelo menos um estabelecimento com produtos ativos e inativos cadastrados (via Feature 003 e Feature 004).
- Frontend web em execução (`npm run dev:web` ou `npm run dev`).

## Start the Local Environment

1. Inicie o PostgreSQL: `npm run dev:db`
2. Inicie a API e o Frontend: `npm run dev`
3. Certifique-se de que existem produtos cadastrados no estabelecimento de teste.

## Validation Scenarios

### 1. Visualização Pública do Catálogo (User Story 1)

1. Em uma janela anônima (sem login), acesse a página pública do catálogo de um estabelecimento na rota `/e/:establishmentId`.
2. Verifique se os produtos exibidos possuem:
   - Nome do produto;
   - Descrição quando existente (produtos sem descrição não exibem bloco vazio);
   - Preço formatado em BRL (ex.: `R$ 25,00`);
   - Botão para adicionar ao carrinho.
3. Acesse a área administrativa em outra janela e desative um dos produtos.
4. Recarregue a página pública do consumidor.

**Resultado esperado**:
- Apenas produtos ativos (`isActive: true`) aparecem para o consumidor. O produto desativado deixa de aparecer na lista pública sem erros.
- A consulta é 100% acessível sem nenhuma solicitação de login.

### 2. Adicionar Itens ao Carrinho (User Story 2)

1. Na página pública do estabelecimento (`/e/:establishmentId`), clique em **"Adicionar"** em um produto (ex.: X-Burguer - R$ 25,00).
2. Observe que o carrinho exibe 1 item com subtotal de R$ 25,00.
3. Clique em **"Adicionar"** no mesmo produto novamente.

**Resultado esperado**:
- A quantidade do item no carrinho é incrementada para 2, com subtotal de R$ 50,00, sem criar uma linha duplicada.
- O subtotal geral do carrinho é atualizado para R$ 50,00.

### 3. Gestão e Regra de Quantidade Mínima (User Story 3)

1. Adicione um segundo produto ao carrinho (ex.: Refrigerante - R$ 7,50).
2. No carrinho, clique em `+` no Refrigerante (quantidade passa para 2, subtotal R$ 15,00).
3. Clique em `-` no Refrigerante (quantidade volta para 1, subtotal R$ 7,50).
4. Observe que o botão `-` fica **desabilitado/indisponível** quando a quantidade chega a 1.
5. Clique no botão de lixeira / **"Remover"** para excluir o Refrigerante.
6. Clique no botão **"Esvaziar carrinho"**.

**Resultado esperado**:
- O botão de decrementar quantidade não permite valores abaixo de 1.
- O botão "Remover" exclui o item imediatamente.
- O botão "Esvaziar carrinho" limpa todos os itens e exibe o estado de carrinho vazio.

### 4. Regra de Estabelecimento Único e Conflito (User Story 4)

1. Adicione itens do Estabelecimento A ao carrinho.
2. Navegue até o catálogo público do Estabelecimento B (`/e/:establishmentIdB`).
3. Tente adicionar um produto do Estabelecimento B.

**Resultado esperado**:
- O sistema intercepta a adição e exibe um diálogo/aviso informando que o carrinho já contém produtos do Estabelecimento A.
- O carrinho do Estabelecimento A **não** é descartado automaticamente.
- Se o consumidor clicar em "Cancelar", os itens do Estabelecimento A permanecem no carrinho.
- Se clicar em "Substituir carrinho", o carrinho é reinicializado contendo apenas o novo item do Estabelecimento B.

### 5. Reconciliação de Disponibilidade e Preço

1. Adicione dois produtos do Estabelecimento A ao carrinho: X-Burguer (R$ 25,00) e Refrigerante (R$ 7,50). Total: R$ 32,50 (2 itens).
2. Na área administrativa do Estabelecimento A:
   - Desative o Refrigerante (`isActive = false`);
   - Altere o preço do X-Burguer para R$ 28,00.
3. Na visualização pública (`/e/:establishmentIdA`), recarregue a página ou navegue pelo catálogo:
   - Observe a reconciliação automática dos itens no carrinho.
4. Na área administrativa, reative o Refrigerante (`isActive = true`) e recarregue a página pública.

**Resultado esperado**:
- **Ao desativar**: O Refrigerante permanece no carrinho sinalizado visualmente como "Indisponível", seus botões de quantidade (`+` e `-`) ficam desabilitados, seu botão "Remover" permanece ativo, e seu valor (R$ 7,50) é excluído do subtotal e da contagem de itens compráveis.
- **Ao alterar preço**: O X-Burguer atualiza seu preço de referência para R$ 28,00 e o subtotal geral derivado passa a ser R$ 28,00 (1 item comprável).
- **Ao reativar**: Uma nova consulta reconcilia o Refrigerante, revertendo seu status para disponível e reincorporando-o ao cálculo do subtotal geral (R$ 28,00 + R$ 7,50 = R$ 35,50).

### 6. Persistência da Experiência

1. Adicione itens ao carrinho.
2. Atualize a página do navegador (F5 / Refresh).
3. Feche a aba do navegador e reabra a página pública no mesmo navegador.

**Resultado esperado**:
- Os itens do carrinho, o estabelecimento vinculado, as quantidades e os subtotais permanecem preservados e acessíveis.

### 7. Acessibilidade por Teclado

1. Navegue por todo o catálogo público e pelos controles do carrinho (adicionar, aumentar, diminuir, remover, esvaziar) usando apenas as teclas `Tab`, `Shift+Tab`, `Space` e `Enter`.

**Resultado esperado**:
- Todos os controles interativos possuem foco visível e são totalmente operáveis por teclado sem exigir o uso de mouse.

### 8. Quality Gate

1. Execute no terminal:
   - `npm run lint`
   - `npm run format:check`
   - `npm run build`
   - `npm run test`

**Resultado esperado**:
- Todos os linters, verificadores de formato, compilação de pacotes e suítes de testes executam com 0 erros.
