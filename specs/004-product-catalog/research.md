# Research & Technical Decisions: Product Catalog

**Feature Branch**: `004-product-catalog` | **Date**: 2026-09-01

Este documento registra as pesquisas, decisões técnicas e razões adotadas para a implementação da feature **004 - Product Catalog**.

---

## Decision 1: Representação de Preço em BRL (Moeda)

- **Decisão**: Representar valores monetários como números inteiros em centavos BRL (`priceInCents: Int` no esquema Prisma, `number` em TypeScript e JSON REST).
- **Justificativa**:
  - Elimina problemas de arredondamento e precisão inerentes ao ponto flutuante (`Float` em JS/PostgreSQL).
  - Mantém a serialização JSON nativa e simples (números inteiros padrão), sem exigir bibliotecas de conversão `Decimal` (ex.: Decimal.js / Prisma.Decimal) nas respostas da API REST.
  - A formatação para exibição pública e administrativa (`R$ 19,90`) é uma função utilitária simples (`(priceInCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })`).
  - Garante validações exatas e diretas (`priceInCents > 0` e `Number.isInteger(priceInCents)`).
- **Alternativas consideradas**:
  - `Float`: Descartado por imprecisão financeira.
  - `Decimal` (`@db.Decimal(10, 2)`): Descartado pois o Prisma mapeia tipos `Decimal` para objetos complexos em TypeScript, adicionando complexidade de serialização em NestJS e REST sem necessidade para o escopo atual.

---

## Decision 2: Garantia de Isolamento Multi-tenant e Resposta 404 Equivalente (FR-014)

- **Decisão**:
  1. Atualizar o `EstablishmentAccessGuard` existente para checar `request.params.establishmentId ?? request.params.id`.
  2. Aplicar o `EstablishmentAccessGuard` na rota base `/establishments/:establishmentId/products`. Se a pessoa autenticada não for administradora do estabelecimento (ou se o estabelecimento não existir no banco), o guard lança `NotFoundException('Establishment not found.')` (HTTP 404) com payload exatamente idêntico `{"message": "Establishment not found.", "statusCode": 404}`.
  3. No `ProductsService`, todas as operações de consulta, edição ou alteração de status por produto exigem a combinação estrita do par `(id: productId, establishmentId)`. Se o produto não for encontrado no banco sob aquele `establishmentId` (seja por não existir ou por pertencer a outro estabelecimento), lança-se `NotFoundException('Product not found.')` (HTTP 404) com payload exatamente idêntico `{"message": "Product not found.", "statusCode": 404}`.
- **Justificativa**:
  - Cumpre integralmente o requisito **FR-014** e o critério **SC-006**: recursos inexistentes e recursos sem autorização produzem uma resposta observável equivalente (mesmo código HTTP 404, mesmo formato JSON e mensagens de erro idênticas), garantindo que não exista nenhuma diferença de payload, estrutura de resposta ou mensagem que permita inferir a existência de um estabelecimento ou produto protegido.
- **Alternativas consideradas**:
  - Lançar `403 Forbidden` ou mensagens de erro distintas para "sem permissão" vs "não encontrado": Descartado porque revelaria a existência de um recurso protegido a um usuário não autorizado.

---

## Decision 3: Idempotência nas Operações de Ativação e Desativação (FR-009a)

- **Decisão**:
  - Expor rotas explícitas de alteração de estado: `PATCH /establishments/:establishmentId/products/:productId/activate` e `PATCH /establishments/:establishmentId/products/:productId/deactivate`.
  - No `ProductsService`, ao receber a solicitação de ativação (ou desativação), o serviço verifica o status atual (`isActive`). Se o produto já se encontra no status solicitado, retorna a entidade inalterada, sem realizar escritas desnecessárias no banco de dados e sem lançar exceções.
- **Justificativa**:
  - Garante idempotência total conforme exigido pelo **FR-009a** e pelas clarificações do Spec, evitando efeitos colaterais ou exceções falsas quando acionado repetidamente na interface administrativa.
- **Alternativas consideradas**:
  - Endpoint genérico de "toggle" (`PATCH /toggle`): Descartado pois não é idempotente (duas chamadas invertem o estado em vez de garantir o estado final).

---

## Decision 4: Sanitização de Nome e Descrição Opcional

- **Decisão**:
  - Aplicar sanitização `.trim()` nos campos textuais recebidos do DTO (`name` e `description`).
  - Se `description` for uma string vazia ou contiver apenas caracteres de espaço após a sanitização, o serviço a persiste como `null`.
  - A validação rejeita qualquer produto cujo `name` fique vazio ou composto apenas por espaços após `.trim()`.
- **Justificativa**:
  - Atende o **FR-004** e as clarificações da Spec quanto ao tratamento de descrições ausentes vs descrições com espaços.

---

## Decision 5: Organização Frontend alinhada às Convenções de Engenharia

- **Decisão**:
  - Agrupar componentes, hooks, cliente de API e schemas Zod sob `pirafood-web/src/features/products/`.
  - Criar/compor a página administrativa do catálogo sob `pirafood-web/src/pages/products/products-page.tsx` para a rota protegida `/establishments/:establishmentId/products` (e/ou integrando a navegação a partir do estabelecimento).
- **Justificativa**:
  - Segue estritamente o guia `docs/engineering/frontend-conventions.md` e a Constitution, separando responsabilidades por domínio e mantendo o código modular e coeso.
