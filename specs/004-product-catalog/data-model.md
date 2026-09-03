# Data Model: Product Catalog

**Feature Branch**: `004-product-catalog` | **Date**: 2026-09-01

Este documento especifica o modelo de dados, relacionamentos, regras de validação e transições de estado para a feature **004 - Product Catalog**.

---

## 1. Entidades e Mapeamento no Banco de Dados

### `Product` (Tabela `Product`)

Representa um item do catálogo pertencente exclusivamente a um único estabelecimento.

```prisma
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

#### Alteração no modelo existente `Establishment`:

```prisma
model Establishment {
  id        String   @id @default(uuid())
  name      String
  createdAt DateTime @default(now())

  administrators EstablishmentAdministrator[]
  products       Product[]                    // Relação inversa adicionada
}
```

---

## 2. Descrição dos Campos

| Campo | Tipo Prisma | Tipo TS | Nulável | Descrição / Regras de Validação |
| --- | --- | --- | --- | --- |
| `id` | `String` | `string` | Não | Identificador único persistente (UUID v4). |
| `establishmentId` | `String` | `string` | Não | Chave estrangeira para `Establishment.id`. Define o isolamento multi-tenant do produto. |
| `name` | `String` | `string` | Não | Nome do produto. Obrigatorio; não pode ser vazio ou conter apenas espaços após `.trim()`. |
| `description` | `String?` | `string \| null` | Sim | Descrição detalhada opcional. Se enviada vazia ou com apenas espaços, e persistida como `null`. |
| `priceInCents` | `Int` | `number` | Não | Preço do produto em centavos BRL. Deve ser estritamente maior que zero (`priceInCents > 0`). |
| `isActive` | `Boolean` | `boolean` | Não | Indicador de disponibilidade administrativa. Padrão: `true` (ativo). |
| `createdAt` | `DateTime` | `string` (ISO) | Não | Data/hora de criação do registro. |
| `updatedAt` | `DateTime` | `string` (ISO) | Não | Data/hora da última atualização. |

---

## 3. Relacionamentos e Integridade Referencial

1. **Product -> Establishment (1:N)**:
   - Todo produto pertence a exatamente um `Establishment`.
   - A relação preserva a integridade referencial de forma conservadora sem definir `onDelete: Cascade`. A política de exclusão de estabelecimentos e seus impactos não pertence à feature 004 e deve ser tratada exclusivamente em uma feature que defina a exclusão de estabelecimentos.
2. **Sem relacionamentos com Categorias, Imagens ou Modificadores**:
   - Conforme FR-018 e FR-019, nenhuma tabela intermediária ou campo para categorias, imagens, estoque ou promoções é introduzido nesta etapa.

---

## 4. Transições de Estado (`isActive`)

```mermaid
stateDiagram-v2
    [*] --> Ativo : Criar Produto (FR-005)
    Ativo --> Inativo : Desativar Produto (FR-009)
    Inativo --> Ativo : Ativar Produto (FR-009)
    Ativo --> Ativo : Re-ativar (Idempotente - FR-009a)
    Inativo --> Inativo : Re-desativar (Idempotente - FR-009a)
```

- **Criado**: Todo produto recém-criado assume `isActive = true`.
- **Ativo**: Produto visível na administração com status ativo e elegível para consultas futuras de compra.
- **Inativo**: Produto visível na área administrativa como inativo; mantido no histórico, mas excluído de disponibilidade futura para compras.
- **Idempotência**: Solicitar ativação em um produto já ativo (ou desativação em um já inativo) preserva o status sem gerar registros duplicados ou erros.
