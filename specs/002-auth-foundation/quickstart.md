# Quickstart: Auth Foundation

## Prerequisites

- Fundacao do PiraFood ja funcionando localmente (ver [specs/001-project-foundation/quickstart.md](../001-project-foundation/quickstart.md)): Node.js LTS, Docker/PostgreSQL, dependencias instaladas.
- Arquivos de ambiente locais atualizados com as novas variaveis desta feature: `AUTH_JWT_SECRET` em `pirafood-api`, com no minimo 32 caracteres e sem usar valores obviamente fracos (ex. `changeme`, `secret`); um valor de exemplo pode ser gerado localmente com `openssl rand -hex 32`. Nenhum valor real e versionado.
- Migration do Prisma para a tabela `User` aplicada (`npm run prisma:migrate -w @pirafood/api` ou script equivalente definido em tasks).

## Start the Local Environment

1. Inicie o PostgreSQL com `npm run dev:db`.
2. Gere o client Prisma e aplique a migration desta feature na API.
3. Inicie API e web com `npm run dev` (ou `npm run dev:api` / `npm run dev:web` separadamente).
4. Abra a URL da aplicacao web mostrada pelo servidor de desenvolvimento.

## Validation Scenarios

### Cadastro valido (User Story 1)

1. Acesse `/register` e preencha nome, e-mail e senha com 8 ou mais caracteres.
2. Envie o formulario.

Expected result: `POST /auth/register` responde `201` com [`AuthenticatedUser`](contracts/auth.openapi.yaml) (sem senha ou hash); a interface confirma sucesso e direciona para `/login`.

### Rejeicao de cadastro invalido

1. Tente cadastrar novamente com o mesmo e-mail usado no cenario anterior (incluindo uma variacao de maiusculas/minusculas).
2. Tente cadastrar com um e-mail em formato invalido.
3. Tente cadastrar com uma senha de menos de 8 caracteres.

Expected result: cada tentativa retorna `400` (dados invalidos) ou `409` (e-mail ja cadastrado) conforme [contracts/auth.openapi.yaml](contracts/auth.openapi.yaml), sem criar conta duplicada; a interface exibe feedback especifico por campo.

### Login e continuidade de sessao (User Story 2)

1. Acesse `/login` com o e-mail e a senha cadastrados no primeiro cenario.
2. Apos o login, acesse `/account` (area protegida minima).
3. Recarregue a aplicacao com `/account` ainda aberta.

Expected result: `POST /auth/login` responde `200` e emite o cookie de sessao `pirafood_session`; `GET /auth/me` responde `200` com os dados basicos do Usuario tanto apos o login quanto apos o reload, sem exigir novo login.

### Login invalido

1. Tente entrar com um e-mail nao cadastrado.
2. Tente entrar com o e-mail cadastrado e uma senha incorreta.

Expected result: ambas as tentativas retornam `401` com a mesma mensagem generica, sem indicar qual dado estava incorreto.

### Protecao de rota sem autenticacao

1. Sem ter feito login (ou apos limpar os cookies do navegador), acesse `/account` diretamente.

Expected result: `GET /auth/me` responde `401`; a interface redireciona para `/login` com um caminho claro para autenticacao, sem expor o conteudo protegido.

### Sessao que deixa de ser valida durante o uso

1. Com uma sessao autenticada ativa em `/account`, remova manualmente o cookie `pirafood_session` pelas ferramentas de desenvolvedor do navegador (simulando expiracao ou invalidacao), sem recarregar a pagina.
2. Dispare uma nova execucao da consulta `['auth', 'me']` (ex. navegando para outra rota protegida, ou voltando o foco para a aba).

Expected result: `GET /auth/me` responde `401`; `ProtectedRoute` deixa de renderizar o conteudo protegido assim que a query resolve e direciona a pessoa para `/login`, sem exigir logica adicional no cliente para distinguir a causa da invalidacao.

### Logout (User Story 3)

1. Com uma sessao autenticada ativa em `/account`, acione o logout.
2. Tente acessar `/account` novamente na mesma aba/navegador.

Expected result: `POST /auth/logout` responde `204` e remove o cookie de sessao `pirafood_session`; a tentativa seguinte de `GET /auth/me` responde `401`, e a interface redireciona para `/login`.

### Rejeicao por Origin/Referer invalido ou ausente (defesa em profundidade contra CSRF)

1. Envie diretamente uma requisicao `POST /auth/login` (ou `/auth/register`/`/auth/logout`) com um cabecalho `Origin` que nao esteja na lista configurada em `WEB_ORIGIN` (ex. via `curl` ou uma ferramenta de API, fora do navegador/frontend oficial).
2. Repita sem o cabecalho `Origin`, mas com um `Referer` que nao corresponda a `WEB_ORIGIN`.
3. Repita sem os cabecalhos `Origin` e `Referer`.
4. Para comparacao, envie a mesma requisicao com `Origin` correspondente a `WEB_ORIGIN` (ou, na ausencia de `Origin`, com `Referer` correspondente a `WEB_ORIGIN`).

Expected result: os cenarios 1 a 3 respondem `403` conforme [contracts/auth.openapi.yaml](contracts/auth.openapi.yaml), sem processar a autenticacao; o cenario 4 e processado normalmente. Nenhuma combinacao de headers ausentes/invalidos resulta em comportamento diferente de `403`.

### Falha rapida com `AUTH_JWT_SECRET` fraco

1. Configure `AUTH_JWT_SECRET` localmente com um valor curto ou obviamente fraco (ex. `changeme`) e tente iniciar a API.

Expected result: a API recusa iniciar e encerra com um erro claro indicando que `AUTH_JWT_SECRET` nao atende ao requisito minimo, no mesmo padrao ja usado para `DATABASE_URL`/`API_PORT`.

### Acessibilidade por teclado em `/register` e `/login`

1. Acesse `/register` e navegue pela tela usando somente `Tab`/`Shift+Tab` (sem usar o mouse).
2. Confirme que todos os controles interativos do formulario (campos e botao de envio) sao alcancaveis nessa navegacao.
3. Confirme que o elemento atualmente focado possui indicacao visual perceptivel de foco a cada etapa.
4. Preencha e envie o formulario de cadastro usando somente o teclado.
5. Repita os passos 1 a 4 em `/login`.
6. Provoque uma falha de validacao (ex. e-mail invalido) em qualquer um dos formularios e confirme que a mensagem de erro e compreensivel sem depender apenas de cor para ser percebida.

Expected result: em ambas as telas, cadastro e login sao completamente operaveis sem mouse, o foco visivel acompanha a navegacao por teclado em uma ordem utilizavel, e o feedback de validacao/erro permanece compreensivel sem depender apenas de cor (SC-009, FR-012).

### Quality Gate

1. Execute `npm run lint`, `npm run format:check`, `npm run build` e `npm run test` na raiz.

Expected result: cada comando termina com sucesso; os testes desta feature (unitarios, integracao HTTP e contrato OpenAPI da API, alem dos testes de componente do frontend) passam junto dos ja existentes da Foundation.
