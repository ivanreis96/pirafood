# 🎨 PiraFood — Design System Foundation

## 🎯 Objetivo

Este documento define os **fundamentos visuais e de implementação da interface do PiraFood**.

Ele funciona simultaneamente como:

- referência humana para decisões de UI;
- fonte de contexto para Copilot e Agents em tarefas relacionadas à interface;
- base para implementação de tokens, tema e componentes;
- referência para Specs e Plans que envolvam frontend.

Ele não pretende antecipar todos os componentes do produto.

Princípio:

> **O Design System deve orientar a interface sem engessar a evolução do produto.**

---

# 1. Direção Visual

O PiraFood deverá possuir uma identidade:

- quente;
- acolhedora;
- moderna;
- simples;
- ligada ao universo de alimentação;
- sem aparência excessivamente infantil ou saturada.

A interface deverá transmitir proximidade com estabelecimentos locais e, ao mesmo tempo, manter aparência suficientemente neutra para atender diferentes tipos de negócios.

Princípio visual:

> **A comida deve trazer a personalidade; a interface deve trazer clareza.**

Por isso, cores fortes deverão ser utilizadas principalmente para:

- ações importantes;
- identidade da marca;
- estados;
- destaques relevantes.

Grandes áreas da interface deverão permanecer relativamente neutras.

---

# 2. Base Técnica

O Design System será construído sobre:

```text
Tailwind CSS
      +
shadcn/ui
      +
Tokens semânticos do PiraFood
      +
Componentes próprios quando necessários
```

O `shadcn/ui` será a base técnica de componentes, e não o Design System completo.

---

# 3. Mobile First

Toda interface deverá ser pensada inicialmente para smartphones.

```text
Mobile
   ↓
Tablet
   ↓
Desktop
```

A experiência do consumidor terá prioridade mobile.

A área administrativa também deverá permanecer funcional em telas pequenas.

---

# 4. Paleta de Cores

A identidade utilizará uma **paleta quente**, apropriada para alimentação, combinada com neutros suaves.

## Primary — Terracotta / Warm Orange

Direção inicial:

```text
Primary: terracota / laranja queimado
```

Referência conceitual:

```text
#E85D3F
```

Uso:

- CTA principal;
- marca;
- elementos selecionados;
- destaques importantes;
- foco visual.

A tonalidade deverá evitar tanto vermelho agressivo quanto laranja excessivamente vibrante.

---

## Primary Hover / Strong

Tom ligeiramente mais escuro:

```text
#CF4930
```

Uso:

- hover;
- pressed;
- variações de maior contraste.

---

## Accent — Warm Amber

Cor complementar quente:

```text
#F2A33A
```

Uso moderado em:

- pequenos destaques;
- indicadores;
- elementos promocionais;
- detalhes visuais.

Não deverá competir com a cor Primary.

---

## Background

Fundo principal deverá permanecer claro e quente, em vez de branco azulado.

Referência:

```text
#FFF9F5
```

ou branco neutro quando maior contraste for necessário.

---

## Surface

Cards e elementos elevados:

```text
#FFFFFF
```

Permitindo contraste discreto contra o background quente.

---

## Foreground

Texto principal:

```text
#292524
```

Preferir tons próximos a charcoal/warm gray em vez de preto absoluto.

---

## Muted

Textos e superfícies secundárias deverão utilizar neutros quentes.

Exemplos conceituais:

```text
Muted background: #F5F1EE
Muted foreground: #78716C
Border: #E7E1DC
```

---

## Estados Semânticos

Cores de estado não precisam seguir exclusivamente a paleta da marca.

### Success

Verde natural e moderado.

Uso:

- estabelecimento aberto;
- pedido entregue;
- operação concluída.

### Warning

Âmbar.

Uso:

- atenção;
- status intermediários;
- alertas não críticos.

### Destructive

Vermelho.

Uso:

- erros;
- cancelamentos;
- exclusão;
- ações destrutivas.

### Information

Tom neutro ou azul moderado quando necessário.

---

## Regra de Cor

> **Cor deve transmitir hierarquia e significado, não decoração.**

Evitar grandes áreas saturadas sem função clara.

A cor nunca deverá ser o único indicador de estado.

---

# 5. Tipografia

A tipografia deverá complementar a identidade quente sem prejudicar legibilidade.

A direção recomendada será uma **sans-serif moderna, levemente amigável e muito legível**.

Opções adequadas para avaliação:

```text
Inter
Manrope
DM Sans
Plus Jakarta Sans
```

Direção preferencial inicial:

> **DM Sans ou Manrope**

Elas possuem personalidade um pouco mais amigável que fontes extremamente neutras, mantendo boa leitura em interfaces.

Utilizar inicialmente **uma única família tipográfica**.

---

## Hierarquia

```text
Display
Heading
Subheading
Body
Label
Caption
```

A hierarquia deverá vir principalmente de:

- tamanho;
- peso;
- espaçamento;

e não de múltiplas fontes ou cores.

---

## Peso

Preferir aproximadamente:

```text
400 — texto
500 — labels / destaques leves
600 — títulos e ações
700 — uso pontual
```

Evitar excesso de elementos em bold.

---

# 6. Espaçamento

Utilizar preferencialmente a escala padrão do Tailwind.

Evitar valores arbitrários sem necessidade.

Hierarquia de espaçamento:

```text
Elemento
   ↓
Grupo
   ↓
Seção
   ↓
Página
```

Layouts deverão possuir espaço suficiente para evitar sensação visual comprimida.

---

# 7. Border Radius

O PiraFood utilizará **arredondamentos moderados**.

Objetivo:

- transmitir modernidade;
- manter aspecto amigável;
- evitar aparência excessivamente “fofa” ou inflada.

Direção inicial:

```text
Small: 6px
Medium: 8px
Large: 12px
```

O radius maior deverá ser reservado para elementos que realmente mereçam destaque.

Exemplos:

### Pequeno

Inputs, badges e pequenos controles.

### Médio

Buttons, cards comuns e componentes padrão.

### Grande

Dialogs, drawers, cards de maior destaque ou elementos especiais.

Evitar:

```text
rounded-3xl
rounded-full
```

como padrão indiscriminado.

`rounded-full` deverá ser utilizado principalmente quando a forma circular possuir intenção clara:

- avatar;
- indicador;
- chip específico;
- botão circular.

---

# 8. Sombras e Elevação

Sombras deverão ser utilizadas **com bastante cautela**.

A hierarquia visual deverá depender primeiro de:

1. espaçamento;
2. background;
3. bordas;
4. tipografia;
5. somente depois sombra.

Cards comuns deverão preferir:

```text
background + border
```

em vez de sombras perceptíveis.

Sombras serão mais apropriadas para elementos que realmente estão visualmente acima da página:

- dropdown;
- popover;
- dialog;
- drawer;
- menu flutuante.

Quando utilizadas, deverão ser suaves.

Princípio:

> **Se uma sombra chama atenção para si mesma, provavelmente está forte demais.**

---

# 9. Ícones

Utilizar uma única biblioteca de ícones.

Preferência inicial compatível com shadcn/ui:

```text
Lucide
```

Ícones deverão possuir estilo consistente e complementar texto.

Ações importantes não deverão depender exclusivamente de ícones sem label ou descrição acessível.

---

# 10. Design Tokens

A aplicação deverá priorizar tokens semânticos.

```text
background
foreground

card
card-foreground

primary
primary-foreground

secondary
secondary-foreground

muted
muted-foreground

accent
accent-foreground

destructive
destructive-foreground

border
input
ring
```

Preferir:

```text
bg-primary
text-muted-foreground
border-border
```

a cores arbitrárias espalhadas pela aplicação.

---

# 11. Componentes Base

Adicionar componentes conforme necessidade real.

Possíveis componentes iniciais:

```text
Button
Input
Textarea
Select
Checkbox
Radio
Switch
Badge
Card
Dialog
Sheet
Drawer
Dropdown Menu
Tabs
Table
Toast
Skeleton
Separator
Tooltip
```

Não instalar ou customizar todo o catálogo do shadcn/ui antecipadamente.

---

# 12. Variantes

Variantes deverão representar intenção.

Exemplo:

```text
default
secondary
outline
ghost
destructive
link
```

Evitar variantes como:

```text
orange-button
green-button
large-red-button
```

A aparência deverá ser consequência da intenção semântica.

---

# 13. Estados de Interface

Componentes deverão considerar:

```text
Default
Hover
Focus
Active
Disabled
Loading
Error
Empty
Success
```

Estados não deverão ser adicionados apenas depois que problemas aparecerem.

---

# 14. Loading

Preferir feedback localizado.

Utilizar quando apropriado:

- Skeleton;
- loading em botões;
- loading local;
- feedback progressivo.

Evitar bloquear a página inteira por uma pequena operação.

---

# 15. Empty States

Estados vazios deverão comunicar o que aconteceu e, quando possível, oferecer próximo passo.

Exemplo:

```text
Você ainda não possui produtos cadastrados.

[Adicionar produto]
```

---

# 16. Feedback de Ações

Utilizar feedback proporcional à importância.

Exemplos:

```text
Produto criado
Pedido atualizado
Configurações salvas
Erro ao concluir operação
```

Toast deverá ser utilizado com moderação.

---

# 17. Ações Destrutivas

Ações destrutivas deverão possuir tratamento visual consistente.

Exemplos:

- excluir;
- cancelar;
- remover dados importantes.

Quando necessário, utilizar confirmação.

```text
Excluir produto?

Essa ação não poderá ser desfeita.

[Cancelar] [Excluir]
```

---

# 18. Componentes de Domínio

Componentes específicos deverão surgir através das Specs.

Possibilidades:

```text
ProductCard
OrderCard
OrderStatusBadge
EstablishmentStatus
PriceDisplay
QuantitySelector
CartItem
AddressCard
OrderTimeline
```

Não implementar antecipadamente.

Fluxo:

```text
Spec
 ↓
Necessidade
 ↓
Componente
 ↓
Repetição real
 ↓
Design System
```

---

# 19. Status do Estabelecimento

Representação deverá combinar texto, cor e, quando apropriado, ícone.

```text
🟢 Aberto
Fecha às 23:00
```

```text
🔴 Fechado
Abre amanhã às 18:00
```

```text
🔴 Fechado temporariamente
```

Nunca depender apenas da cor.

---

# 20. Status do Pedido

Estados:

```text
PENDING
ACCEPTED
PREPARING
READY
OUT_FOR_DELIVERY
DELIVERED
CANCELLED
```

O domínio define o significado.

O Design System define sua representação:

- label;
- Badge;
- cor;
- ícone;
- timeline.

---

# 21. Formulários

Estrutura padrão:

```text
Label
Input
Helper text
Validation message
```

Erros deverão explicar como corrigir o problema.

Preferir:

```text
Informe um telefone válido com DDD.
```

em vez de:

```text
Campo inválido.
```

---

# 22. Acessibilidade

Acessibilidade será requisito.

Considerar:

- teclado;
- foco visível;
- labels;
- contraste;
- semantic HTML;
- ARIA quando necessário;
- estados acessíveis.

Customizações não deverão remover os comportamentos acessíveis fornecidos pelos componentes base.

---

# 23. Responsividade

Preferir adaptação progressiva.

```text
Mobile
1 coluna

Tablet
mais espaço / possíveis 2 colunas

Desktop
layout expandido
```

Utilizar preferencialmente breakpoints padrão do Tailwind.

---

# 24. Reutilização

Antes de criar componente novo:

1. existe algo no Design System?
2. existe componente adequado no shadcn/ui?
3. um componente existente pode receber uma variante?
4. existe repetição suficiente para justificar abstração?

Princípio:

> **Reutilizar quando existe repetição real. Abstrair quando existe necessidade real.**

---

# 25. Uso pela IA

Este documento deverá funcionar como **fonte de contexto para tarefas relacionadas à interface**.

Copilot e Agents deverão consultá-lo principalmente quando forem:

- criar páginas;
- criar componentes;
- modificar layout;
- escolher variantes;
- trabalhar com responsividade;
- alterar tokens;
- criar padrões visuais.

Não será necessário carregar esse contexto em tarefas exclusivamente relacionadas a backend ou infraestrutura.

Fluxo esperado:

```text
Spec
 ↓
Plan
 ↓
Design System Foundation
 ↓
Componentes existentes
 ↓
Implementação
```

Princípio:

> **Referenciar o Design System; não copiá-lo para cada prompt.**

---

# 26. Relação com a Constitution

A Constitution deverá conter somente regras globais derivadas deste documento.

Exemplos:

- mobile-first;
- acessibilidade;
- Tailwind + shadcn/ui como base;
- uso de tokens semânticos;
- consistência de componentes;
- evitar estilos arbitrários;
- reutilização antes de criação;
- abstrações somente quando justificadas.

Detalhes visuais permanecerão neste documento.

---

# 27. Project Foundation

Durante:

```text
001 — Project Foundation
```

implementar:

```text
Tailwind CSS
      +
shadcn/ui
      +
Theme
      +
Tokens
      +
Tipografia
      +
Radius
      +
Componentes base necessários
```

Não implementar antecipadamente componentes específicos do domínio.

---

# ✅ Regra Principal

O Design System deverá crescer com o produto.

```text
FOUNDATION
    ↓
FEATURE
    ↓
NOVO PADRÃO
    ↓
REUTILIZAÇÃO
    ↓
DESIGN SYSTEM EVOLUI
```

Sempre priorizando:

> **Consistência visual + clareza + moderação.**
