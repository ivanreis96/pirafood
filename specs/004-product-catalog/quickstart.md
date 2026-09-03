# Quickstart: Product Catalog

## Prerequisites

- Feature 002 (Authentication) e Feature 003 (Establishments) funcionando localmente: PostgreSQL, API e Web em execução.
- Migration da feature 004 aplicada (`npm run prisma:migrate -w @pirafood/api`), criando a tabela `Product`.
- Pelo menos um estabelecimento cadastrado e administrado pela pessoa autenticada de teste.

## Start the Local Environment

1. Inicie o PostgreSQL com `npm run dev:db`.
2. Aplique a migração de banco com `npm run prisma:migrate -w @pirafood/api`.
3. Inicie a API e o Frontend com `npm run dev`.
4. Autentique-se via `/login` e selecione/crie um estabelecimento para administrar seu catálogo.

## Validation Scenarios

### 1. Criar e listar produtos (User Story 1)

1. Como administradora do estabelecimento A, acesse a área do catálogo em `/establishments/:establishmentId/products`.
2. Preencha o formulário informando nome (ex: "X-Burguer"), preço em R$ (ex: "25.00") e uma descrição opcional.
3. Envie o formulário. Repita para criar um produto sem descrição (ex: "Refrigerante 350ml", R$ "7.50").

**Resultado esperado**:
- Os dois produtos são registrados com status ativo (`isActive: true`).
- A lista atualizada exibe os dois itens com os respectivos nomes, preços formatados em BRL (`R$ 25,00` e `R$ 7,50`), descrição quando existente e o selo "Ativo".

### 2. Validação de erros na criação

1. Tente criar um produto deixando o nome em branco ou preenchido apenas com espaços.
2. Tente criar um produto com preço igual a zero (`0.00`) ou valor negativo (`-10.00`).

**Resultado esperado**:
- O backend rejeita ambas as tentativas com status HTTP `400`.
- A interface exibe mensagens de validação específicas nos campos correspondentes sem criar produtos no catálogo.

### 3. Consultar e editar produto (User Story 2)

1. Selecione um produto na lista do estabelecimento A e altere seu nome, descrição ou preço para valores válidos.
2. Salve a edição. Em seguida, edite o produto novamente limpando o campo de descrição.

**Resultado esperado**:
- O produto é atualizado via `PATCH /establishments/:establishmentId/products/:productId`.
- A interface e a API refletem os novos dados salvos.
- Remover a descrição salva o campo como `null` sem erros.

### 4. Controle de disponibilidade administrativa (Ativar/Desativar) (User Story 3)

1. Na lista de produtos do estabelecimento A, clique na ação "Desativar" de um produto ativo.
2. Observe que o produto permanece visível na lista administrativa com o indicador "Inativo".
3. Clique em "Desativar" novamente (ou envie nova requisição de desativação).
4. Em seguida, clique em "Ativar" para restaurar o produto ao status ativo.

**Resultado esperado**:
- A desativação altera `isActive` para `false` sem remover o registro.
- A segunda desativação preserva o status `false` sem gerar erros nem duplicar registros (idempotência).
- A ativação restaura `isActive` para `true`.

### 5. Isolamento entre estabelecimentos e proteção de acesso (FR-014)

1. Autentique uma segunda pessoa (Pessoa B) que administra apenas o Estabelecimento B (ou não administra o Estabelecimento A).
2. Tente acessar `GET /establishments/{establishmentIdA}/products` usando a sessão da Pessoa B.
3. Tente acessar `GET /establishments/{establishmentIdA}/products/{productIdA}` usando a sessão da Pessoa B.
4. Tente acessar um produto com ID inexistente no contexto do Estabelecimento B (`GET /establishments/{establishmentIdB}/products/{productIdInexistente}`).

**Resultado esperado**:
- Para o Estabelecimento A (que a Pessoa B não administra): as tentativas 2 e 3 retornam HTTP `404` com payload e mensagem `"Establishment not found."` exatamente idênticos à tentativa de consultar um ID de estabelecimento inexistente.
- Para produto inexistente ou pertencente a outro estabelecimento em `GET /establishments/{establishmentIdB}/products/{productIdInexistente}`: retorna HTTP `404` com payload e mensagem `"Product not found."` exatamente idênticos.
- Em todas as situações de recurso sem autorização e de recurso inexistente, o código HTTP 404, a estrutura do payload JSON e a mensagem de erro são observavelmente equivalentes, impedindo inferir a existência de qualquer produto ou estabelecimento protegido.

### 6. Acessibilidade por teclado e foco visível

1. Navegue por todas as ações da tela de catálogo (criar, editar, ativar/desativar) utilizando apenas `Tab`, `Shift+Tab`, `Space` e `Enter`.

**Resultado esperado**:
- Todos os controles interativos possuem foco visível e são totalmente operáveis por teclado sem exigir uso de mouse (SC-007).

### 7. Quality Gate

1. Execute no terminal:
   - `npm run lint`
   - `npm run format:check`
   - `npm run build`
   - `npm run test`

**Resultado esperado**:
- Todos os linters, verificadores de formato, compilação de tipos e suítes de testes passam sem erros.
