# Frontend Engineering Conventions

Este documento define convenções de organização e implementação para o frontend do PiraFood.

O objetivo é manter uma estrutura previsível conforme o projeto cresce, evitando decisões diferentes entre features que representam o mesmo tipo de responsabilidade.

Estas convenções complementam a Constitution e devem ser consideradas durante o planejamento e a implementação de novas features.

---

## 1. Organização por domínio

Código relacionado a uma funcionalidade de negócio deve, sempre que aplicável, ser agrupado pelo domínio ao qual pertence.

A organização deve favorecer:

- localização fácil do código relacionado;
- coesão entre arquivos da mesma feature;
- separação clara entre lógica de domínio, composição de páginas e componentes genéricos;
- crescimento incremental da estrutura.

Não devem ser criadas abstrações ou diretórios antecipadamente sem uma necessidade concreta.

---

## 2. Features

Funcionalidades específicas de um domínio devem ser organizadas em:

`src/features/<domain>`

Exemplo:

```text
src/features/
├── auth/
├── establishments/
├── integration/
└── products/
```

Uma feature pode conter, conforme a necessidade:

```text
features/products/
├── product-api.ts
├── product-schemas.ts
├── product-form.tsx
├── product-form.spec.tsx
├── products-list.tsx
├── products-list.spec.tsx
└── use-products.ts
```

Arquivos devem ser adicionados apenas quando a implementação exigir sua responsabilidade. Essa estrutura é ilustrativa, não um scaffold obrigatório para toda feature.

Componentes, hooks, schemas, integração com API e testes específicos de um domínio devem permanecer próximos da feature correspondente quando não forem reutilizáveis de forma genérica.

---

## 3. Pages

Páginas devem ser agrupadas pelo domínio correspondente em:

`src/pages/<domain>`

Exemplo:

```text
src/pages/
├── account/
│   ├── account-page.tsx
│   └── account-page.spec.tsx
├── auth/
│   ├── login-page.tsx
│   └── register-page.tsx
├── establishments/
└── foundation/
```

Uma página pertencente claramente a um domínio existente não deve ser criada diretamente na raiz de `src/pages`.

Evitar:

```text
src/pages/
├── account-page.tsx
├── login-page.tsx
├── register-page.tsx
├── products-page.tsx
└── establishment-page.tsx
```

Preferir:

```text
src/pages/
├── account/
├── auth/
├── establishments/
└── products/
```

A camada `pages` deve principalmente compor funcionalidades existentes para formar uma página ou destino de rota.

Regras de negócio e lógica reutilizável da feature não devem ser movidas para `pages` apenas porque são utilizadas por uma página.

---

## 4. Responsabilidades dos principais diretórios

### `src/features`

Contém funcionalidades específicas dos domínios da aplicação.

Pode incluir:

- componentes específicos da feature;
- hooks;
- integração com APIs;
- schemas e validações;
- estado relacionado à feature;
- testes correspondentes.

### `src/pages`

Contém páginas e composição de funcionalidades associadas às rotas da aplicação.

Pages devem preferencialmente consumir funcionalidades existentes em `features` em vez de concentrar regras de negócio.

### `src/components/ui`

Contém componentes genéricos e reutilizáveis de interface.

É também onde permanecem os componentes fundamentais relacionados ao Design System e à base fornecida pelo shadcn/ui.

Componentes específicos de um domínio não devem ser promovidos para `components/ui` apenas por serem reutilizados dentro daquela feature.

### `src/app`

Contém responsabilidades relacionadas à inicialização e composição global da aplicação.

Exemplos:

- router;
- providers;
- configuração global da aplicação.

Código específico de uma feature não deve ser colocado em `app`.

### `src/lib`

Contém utilitários e infraestrutura frontend reutilizáveis que não pertencem naturalmente a um domínio específico.

Código deve ser movido para `lib` apenas quando sua responsabilidade for realmente genérica.

`lib` não deve ser utilizado como diretório genérico para código cuja localização ainda não foi decidida.

---

## 5. Uso do objeto global

Quando for necessário acessar o objeto global JavaScript de maneira independente do ambiente, deve-se preferir `globalThis`.

Preferir:

```ts
globalThis.fetch = jest.fn();
```

Em vez de:

```ts
global.fetch = jest.fn();
```

ou:

```ts
window.fetch = jest.fn();
```

`globalThis` é o padrão da linguagem para acesso ao objeto global e evita acoplamento desnecessário a ambientes específicos como Node.js (`global`) ou browser (`window`).

`window` continua apropriado quando a implementação depende explicitamente de uma API específica do browser.

Da mesma forma, APIs específicas do Node.js podem utilizar seus mecanismos próprios quando essa dependência de ambiente for intencional.

A regra não é substituir indiscriminadamente todo uso de `window` ou `global`, mas preferir `globalThis` quando o objetivo for simplesmente acessar o escopo global.

---

## 6. Evolução das convenções

Estas convenções representam os padrões atualmente consolidados no projeto.

Novas regras devem ser adicionadas quando uma necessidade concreta surgir e um padrão for deliberadamente adotado.

O documento não deve antecipar estruturas, abstrações ou convenções para problemas que o projeto ainda não possui.
