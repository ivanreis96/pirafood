# Phase 0 Research: Project Foundation

## Decisoes

### Monorepo com workspaces

**Decision**: Usar um workspace na raiz para coordenar `pirafood-web`, `pirafood-api` e `pirafood-contracts`, preservando scripts proprios por pacote e scripts agregados de desenvolvimento e qualidade.

**Rationale**: O compartilhamento local de um contrato pequeno e verificavel exige resolucao consistente entre os tres pacotes. Workspaces reduzem configuracao duplicada sem transformar os pacotes em uma implementacao unica.

**Alternatives considered**: Repositorios independentes foram rejeitados por adicionar publicacao e versionamento antes de haver mais de um contrato. Compartilhar arquivos-fonte por caminho relativo foi rejeitado porque quebra fronteiras de responsabilidade.

### Contrato de disponibilidade

**Decision**: Expor `GET /health` como o unico endpoint da Foundation. Ele devolve um contrato compartilhado com estado `healthy` quando API e PostgreSQL estao acessiveis e `database_unavailable` quando a API responde, mas o Prisma nao acessa o banco. A condicao de API inacessivel e representada por erro de rede ou resposta sem contrato no frontend. O caso saudavel responde `200`; a persistencia indisponivel responde `503` com o mesmo corpo estruturado.

**Rationale**: Um endpoint e suficiente para provar o fluxo completo. A resposta estruturada preserva a diferenca essencial para a interface, enquanto o codigo HTTP comunica corretamente degradacao de dependencia. Nenhum estado de dominio e necessario.

**Alternatives considered**: Endpoints separados para API e banco foram rejeitados por duplicar superficie e testes. Responder sucesso quando o banco falha foi rejeitado por esconder indisponibilidade. Criar tabela de teste foi rejeitado por introduzir entidade artificial.

### Persistencia local

**Decision**: Executar somente PostgreSQL em Docker, com volume local, configuracao por ambiente e verificacao do Prisma por consulta sem dependencia de modelo de negocio.

**Rationale**: Docker torna a dependencia reproduzivel. Uma consulta de conectividade confirma o caminho Prisma-PostgreSQL sem criar dados ou esquema de produto.

**Alternatives considered**: SQLite foi rejeitado por divergir da fundacao PostgreSQL exigida pela Constitution. Banco remoto foi rejeitado por credenciais e dependencia de rede. Modelos ficticios foram rejeitados por escopo.

### Fronteira de contratos

**Decision**: `pirafood-contracts` exporta somente o tipo serializavel e os valores permitidos pelo contrato de disponibilidade. Validacao de ambiente, cliente HTTP, DTOs do framework, acesso Prisma, servicos e regras ficam nos respectivos pacotes.

**Rationale**: Ambos os consumidores entendem exatamente a mesma resposta sem compartilhar implementacao. A API continua dona da validacao e a web continua dona da apresentacao.

**Alternatives considered**: Compartilhar classes do backend e esquema do Prisma foi rejeitado por acoplamento de implementacao. Adicionar contratos preventivos para dominios futuros foi rejeitado pela Constitution.

### Interface e Design System

**Decision**: Criar a rota inicial com React Router e uma tela Foundation que apresenta identidade basica e um cartao de integracao. Usar TanStack Query para a consulta manual e repetivel; aplicar somente tokens e componentes shadcn/ui necessarios ao cartao, botao e estados de feedback.

**Rationale**: A tela demonstra fundacao visual e fluxo de integracao no menor numero de elementos. TanStack Query trata carregamento, erro e nova consulta sem estado manual ad hoc. O cartao usa texto, icone e cor sem depender apenas de cor.

**Alternatives considered**: TanStack Router foi rejeitado porque o requisito determina React Router. Uma pagina de negocio, formulario de configuracao manual e catalogo completo de componentes foram rejeitados por ampliar escopo. Polling automatico foi rejeitado pois a verificacao manual ja satisfaz o objetivo com menor atividade em segundo plano.

### Qualidade e testes

**Decision**: Configurar ESLint, Prettier, build e Jest em cada pacote executavel, com scripts agregados na raiz. Cobrir o servico de disponibilidade nos resultados conectado e indisponivel, o mapeamento da interface para os tres estados e a forma do contrato compartilhado.

**Rationale**: Estes testes verificam os riscos concretos da feature: conexao, degradacao, comunicacao e apresentacao. Scripts por pacote mantem falhas localizaveis; os agregados permitem uma verificacao unica antes de integrar.

**Alternatives considered**: Meta de cobertura percentual, testes de interface por detalhes internos e automacao de navegador completa foram rejeitados porque nao aumentam proporcionalmente a confianca da Foundation.

### Configuracao e documentacao

**Decision**: Versionar somente exemplos de configuracao e documentar o inicio local, verificacoes de qualidade e cenarios de integracao. Publicar a documentacao OpenAPI junto da API e incluir nela o contrato `GET /health` e suas respostas.

**Rationale**: Permite que outra pessoa reproduza o ambiente sem expor segredos e reduz a chance de divergencia entre endpoint e documentacao.

**Alternatives considered**: Credenciais reais no repositorio e especificacao de API manual desacoplada foram rejeitadas por seguranca e risco de desatualizacao.
