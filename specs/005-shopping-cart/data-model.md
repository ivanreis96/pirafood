# Data Model: Shopping Cart

**Feature Branch**: `005-shopping-cart` | **Date**: 2026-09-03

Este documento especifica o modelo de dados conceitual, contratos de dados no cliente e interfaces compartilhadas para a **Feature 005 - Shopping Cart**.

---

## 1. Persistência de Dados no Backend

> **Nota de Arquitetura**: Esta feature **não introduz tabelas adicionais no PostgreSQL nem altera modelos no Prisma**. Não há tabela `Cart` ou `CartItem` no banco de dados.

A persistência do carrinho nesta etapa é exclusivamente gerenciada no lado do cliente (navegador do consumidor), mantendo o backend desacoplado da gestão de sessões de visitantes antes da criação de pedidos.

O backend apenas expõe a leitura dos produtos ativos através do modelo já existente `Product`:

```prisma
// Modelo existente utilizado na consulta pública (filtrando sempre isActive == true):
model Product {
  id              String        @id @default(uuid())
  establishmentId String
  name            String
  description     String?
  priceInCents    Int
  isActive        Boolean       @default(true)
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  establishment   Establishment @relation(fields: [establishmentId], references: [id])

  @@index([establishmentId])
}
```

---

## 2. Entidades Conceituais e Interfaces TypeScript

### `PublicProduct`

Representação pública de um item disponível do catálogo para o consumidor:

```typescript
export interface PublicProduct {
  id: string;
  name: string;
  description: string | null;
  priceInCents: number;
}
```

### `CartItem` (Estado em Memória com Campos Derivados)

Item individual dentro do carrinho de compras consumido pela interface e hooks:

```typescript
export interface CartItem {
  productId: string;
  name: string;
  description?: string | null;
  priceInCents: number;      // Preço de referência (atualizado pela reconciliação)
  quantity: number;          // Inteiro estritamente >= 1
  subtotalInCents: number;   // Derivado em memória: priceInCents * quantity
  isUnavailable?: boolean;   // Derivado em memória: true se ausente no catálogo ativo da última consulta
}
```

### `Cart` (Visão Completa do Carrinho com Valores Derivados)

Estrutura completa do carrinho associada a um único estabelecimento:

```typescript
export interface Cart {
  establishmentId: string;
  items: CartItem[];
  totalItems: number;       // Derivado em memória: soma das quantidades dos itens disponíveis
  subtotalInCents: number;  // Derivado em memória: soma dos subtotais dos itens disponíveis
}
```

### `PersistedCart` (Estado Mínimo Persistido no `localStorage`)

Estrutura mínima gravada no cliente sob a chave `pirafood:cart` (sem duplicar estado calculável):

```typescript
export interface PersistedCartItem {
  productId: string;
  name: string;
  description?: string | null;
  priceInCents: number;
  quantity: number;
}

export interface PersistedCart {
  establishmentId: string;
  items: PersistedCartItem[];
}
```

---

## 3. Regras de Validação, Reconciliação e Estado Derivado

1. **Persistência Mínima vs Estado Derivado**:
   - O `localStorage` persiste apenas `PersistedCart` (`establishmentId` e itens com `productId`, `name`, `description`, `priceInCents`, `quantity`).
   - `subtotalInCents` de cada item, `totalItems` e `subtotalInCents` do carrinho são **valores derivados** calculados dinamicamente em memória.
   - `isUnavailable` é um estado em memória conhecido a partir da última reconciliação, não uma verdade permanente no storage.
2. **Reconciliação de Disponibilidade**:
   - Ao consultar o catálogo público do estabelecimento atual (`GET /public/establishments/:establishmentId/products`), o frontend compara os `productId`s do carrinho com os produtos ativos retornados.
   - Produtos ausentes na resposta pública ativa são marcados com `isUnavailable = true`.
   - Itens indisponíveis não são removidos automaticamente; seus botões de alteração de quantidade ficam desabilitados, seu valor é excluído do `subtotalInCents` e `totalItems`, permitindo apenas a remoção explícita.
   - Se um produto for reativado no catálogo, uma nova consulta reconcilia o estado e restaura `isUnavailable = false`.
3. **Reconciliação de Preço**:
   - Para produtos ativos retornados na consulta pública, o `priceInCents` de referência no carrinho é atualizado para o valor atual do backend, recalculando os subtotais derivados.
   - O preço do carrinho permanece estritamente como valor de referência; a futura criação de pedidos revalidará o preço e a disponibilidade no backend.
4. **Quantidade Mínima**:
   - `quantity >= 1` para todo item presente no carrinho.
   - Operação de decremento permitida apenas quando `quantity > 1`.
5. **Estabelecimento Único**:
   - `cart.establishmentId` é único. Um carrinho só pode conter itens pertencentes ao mesmo `establishmentId`.
6. **Moeda**:
   - Todos os valores monetários são inteiros em centavos BRL (`priceInCents`, `subtotalInCents`).

---

## 4. Diagrama de Transição de Estados do Carrinho

```mermaid
stateDiagram-v2
    [*] --> CarrinhoVazio : Inicialização / Esvaziar
    CarrinhoVazio --> CarrinhoComItens : Adicionar primeiro produto (Estabelecimento A)
    CarrinhoComItens --> CarrinhoComItens : Adicionar produto (Mesmo estabelecimento) / Incrementar / Decrementar
    CarrinhoComItens --> ConflitoEstabelecimento : Tentar adicionar produto do Estabelecimento B
    ConflitoEstabelecimento --> CarrinhoComItens : Confirmar substituição (Limpa A e inicia com B)
    ConflitoEstabelecimento --> CarrinhoComItens : Cancelar substituição (Preserva A)
    CarrinhoComItens --> CarrinhoVazio : Remover último item / Esvaziar carrinho
```
