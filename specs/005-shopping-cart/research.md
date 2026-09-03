# Research & Technical Decisions: Shopping Cart

**Feature Branch**: `005-shopping-cart` | **Date**: 2026-09-03

Este documento registra as pesquisas, decisões técnicas e justificativas de arquitetura para a **Feature 005 - Shopping Cart**.

---

## Decision 1: Consulta Pública de Catálogo (Endpoint Público vs Rotas Administrativas)

- **Decisão**: Criar um endpoint público dedicado `GET /public/establishments/:establishmentId/products` (ou sob o módulo de produtos sem guards administrativos), retornando apenas os produtos com `isActive: true`.
- **Justificativa**:
  - As rotas administrativas existentes em `/establishments/:establishmentId/products` utilizam `JwtAuthGuard` e `EstablishmentAccessGuard` para assegurar o isolamento do painel administrativo.
  - A rota pública não deve exigir autenticação e deve retornar apenas os dados estritamente necessários para o consumidor (identificador, nome, descrição quando existente e preço em centavos BRL), filtrando sempre `isActive: true` na consulta ao banco.
  - Se o estabelecimento for inexistente, retorna `404 Not Found` com mensagem uniforme `"Establishment not found."`.
- **Alternativas consideradas**:
  - Remover o guard da rota `/establishments/:establishmentId/products`: Descartado pois violaria o isolamento administrativo e vazaria produtos inativos na área pública.

---

## Decision 2: Estratégia de Persistência Mínima do Carrinho no Cliente e Estado Derivado

- **Decisão**: Gerenciar o estado do carrinho no frontend por meio de React Context + hook dedicado (`useCart`) encapsulado em `src/features/cart/`, persistindo no `localStorage` sob a chave `pirafood:cart` apenas o estado mínimo indispensável: `establishmentId` e a lista de itens com `productId`, `name`, `description`, `priceInCents` e `quantity`.
- **Justificativa**:
  - `subtotalInCents` por item, `totalItems` e `subtotalInCents` do carrinho são **valores derivados** calculados dinamicamente em memória a partir de `priceInCents`, `quantity` e da disponibilidade atual dos itens. Não devem ser gravados no `localStorage` para evitar duplicação de estado calculável e inconsistências.
  - O flag `isUnavailable` é um estado conhecido da última reconciliação em memória e não uma verdade permanente persistida.
  - Atende perfeitamente ao requisito de sobreviver à navegação normal, recarregamento de página (F5) e fechamento/reabertura posterior do mesmo navegador no mesmo dispositivo (FR-015), sem exigir banco de dados server-side ou Redis.
- **Alternativas consideradas**:
  - Persistir subtotais e totais pré-calculados no storage: Descartado por redundância e risco de divergência.
  - `sessionStorage`: Descartado pois não sobrevive ao fechamento e reabertura posterior do navegador.
  - Cookies / Server-side Session / Banco de dados: Descartado pois adiciona complexidade desnecessária para um carrinho anônimo antes da existência de checkout/pedidos.

---

## Decision 3: Tratamento de Conflito de Estabelecimento Único

- **Decisão**:
  - O carrinho armazena explicitamente o `establishmentId` do estabelecimento atual.
  - Ao tentar adicionar um produto de um `establishmentId` diferente:
    1. A ação de adição direta é bloqueada;
    2. O estado da aplicação sinaliza o conflito e a interface exibe um diálogo de confirmação acessível informando que o carrinho já contém itens de outro estabelecimento;
    3. Se o consumidor confirmar a substituição, o carrinho anterior é limpo e reinicializado com o novo item e o novo `establishmentId`;
    4. Se cancelar, o carrinho prévio é preservado intacto.
- **Justificativa**:
  - Cumpre integralmente os requisitos FR-012, FR-013 e FR-014, evitando qualquer descarte silencioso de itens.
- **Alternativas consideradas**:
  - Carrinho multi-estabelecimento: Explicitamente fora de escopo (FR-020).
  - Substituição automática e silenciosa: Rejeitada pela Spec por degradar a experiência do usuário.

---

## Decision 4: Quantidade Mínima, Incremento, Decremento e Remoção

- **Decisão**:
  - Quantidade mínima de qualquer item é 1.
  - Quando a quantidade for 1, o botão de decrementar quantidade fica desabilitado (`disabled`).
  - A remoção de itens (inclusive do último) ocorre exclusivamente através do botão explícito de "Remover".
  - O botão "Esvaziar carrinho" limpa todos os itens e redefine o carrinho para o estado inicial vazio.
- **Justificativa**:
  - Atende diretamente às clarificações e requisitos consolidados (FR-009, FR-010, FR-011).

---

## Decision 5: Reconciliação Natural de Disponibilidade e Preço com o Catálogo Público

- **Decisão**:
  - Durante a consulta do catálogo público do estabelecimento (`GET /public/establishments/:establishmentId/products`), o frontend compara os `productIds` armazenados no carrinho com a lista de produtos ativos retornada pelo backend:
    1. **Disponibilidade**: Itens do carrinho ausentes na resposta pública ativa são marcados em memória como `isUnavailable = true`. O item permanece visível no carrinho com o selo "Indisponível", com botões de alteração de quantidade desabilitados, permitindo apenas remoção explícita. Itens indisponíveis são excluídos automaticamente da quantidade comprável (`totalItems`) e do subtotal financeiro (`subtotalInCents`). Caso o item seja reativado no catálogo em uma consulta posterior, a nova reconciliação restaura seu status como disponível.
    2. **Preço de Referência**: Para itens que permanecem ativos, o `priceInCents` de referência no carrinho é atualizado para o valor retornado na resposta do backend, recalculando os subtotais derivados em memória.
  - Não há polling, WebSocket ou sincronização complexa em tempo real. A reconciliação ocorre de forma reativa natural no carregamento do catálogo pelo TanStack Query.
- **Justificativa**:
  - Garante clareza e fidelidade na intenção de compra sem criar sincronização em tempo real prematura, preservando a autoridade do backend e a premissa de que o preço do carrinho é apenas valor de referência até a futura criação do pedido (FR-008, FR-016).
- **Alternativas consideradas**:
  - Remoção automática de itens inativos: Descartado para não causar alterações silenciosas sem aviso ao consumidor.
  - WebSocket / SSE: Descartado por sobrecarga desproporcional ao estágio atual do produto.

---

## Decision 6: Rota Pública no Frontend e Endpoint REST

- **Decisão**:
  - Frontend: Adotar a rota pública padronizada `/e/:establishmentId` para a página pública do catálogo do estabelecimento.
  - Backend: Manter o endpoint REST `GET /public/establishments/:establishmentId/products`.
  - Não implementar slugs personalizados ou subdomínios nesta feature, preservando a possibilidade de evolução futura.
- **Justificativa**:
  - Define um padrão de rota conciso, limpo e direto (`/e/:establishmentId`), resolvendo ambiguidades sem introduzir modelos complexos de roteamento por subdomínio.

---

## Decision 7: Contratos Compartilhados em `@pirafood/contracts`

- **Decisão**:
  - Adicionar o tipo `PublicProduct` e os contratos de visualização/estado `Cart` / `CartItem` e `PersistedCart` em `pirafood-contracts/src/cart.ts`.
  - `PublicProduct`: `id`, `name`, `description`, `priceInCents`.
  - `CartItem`: `productId`, `name`, `description`, `priceInCents`, `quantity`, `subtotalInCents`, `isUnavailable`.
  - `Cart`: `establishmentId`, `items`, `totalItems`, `subtotalInCents`.
- **Justificativa**:
  - Mantém o acoplamento mínimo e tipos seguros (Princípio II da Constitution).
