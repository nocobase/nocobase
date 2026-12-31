<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="Licença"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="Documentação"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="Fórum da comunidade"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | Português | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**Crie com IA. Use o NocoBase.**

O NocoBase é a base de código aberto para criar software empresarial com IA. Com mais de 30 recursos corporativos prontos para uso — como autenticação, permissões, estrutura organizacional e aprovações — os agentes de código trabalham sobre módulos validados e entregam mais rápido e com mais confiabilidade.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[Site](https://www.nocobase.com/pt-BR/) · [Recursos](https://www.nocobase.com/pt-BR/features/) · [Documentação](https://docs.nocobase.com/) · [Início rápido](#início-rápido) · [NocoBase Studio](https://www.nocobase.com/pt-BR/studio/) · [Apps open source](https://www.nocobase.com/pt-BR/solutions/) · [Edições e preços](https://www.nocobase.com/pt-BR/pricing/) · [Comunidade](https://forum.nocobase.com/)

> Procurando a plataforma no-code NocoBase 2? Veja a [branch `2.0`](https://github.com/nocobase/nocobase/tree/2.0) e [nocode.nocobase.com](https://nocode.nocobase.com/).

## Por que começar com o NocoBase

**A IA escreve código rápido. Por que refazer a base toda vez?**

- **É difícil criar funções comuns do zero**

  Autenticação, permissões granulares, aprovações e estruturas organizacionais são cheios de casos de borda. Recriar esses módulos e suas interfaces administrativas do zero com IA é trabalhoso, e falhas sutis passam fácil. O NocoBase entrega essa base open source mantida continuamente para que os agentes de código foquem na sua lógica de negócio.

- **A arquitetura muda com a equipe e os modelos**

  Cada desenvolvedor e cada modelo escreve código de um jeito. Depois de algumas rodadas de alterações, o projeto perde coerência e fica difícil de testar ou repassar. O NocoBase oferece estrutura padronizada, convenções no `AGENTS.md` e skills sincronizadas por versão para manter a arquitetura consistente ao longo do tempo.

- **Soluções provisórias limitam o crescimento**

  Quando um único app cresce para vários departamentos, múltiplos aplicativos ou entrega para vários clientes, uma arquitetura improvisada raramente aguenta. O NocoBase oferece extração pontual de código por página ou API (`eject`), além de multi-portal, multi-app, multi-tenant e alta disponibilidade, para evoluir sem reescrever tudo.

Todo o código do seu negócio fica no seu próprio repositório Git. Depois de publicado, cada aplicativo roda de forma independente, sem depender das ferramentas de código com IA nem do Studio.

## Mais de 30 recursos empresariais prontos para uso

| Área                            | Recursos incluídos                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identidade e acesso**         | [Autenticação](https://www.nocobase.com/pt-BR/features/authentication/) (OIDC, login social, LDAP, 2FA, passkeys, chaves de API), [Permissões](https://www.nocobase.com/pt-BR/features/permissions/) (página, ação, linha e campo), [Organização](https://www.nocobase.com/pt-BR/features/organization/), [Logs de auditoria](https://www.nocobase.com/pt-BR/features/audit/)                                          |
| **Workflow e colaboração**      | [Aprovações](https://www.nocobase.com/pt-BR/features/approvals/) (fluxos em código e editor visual, votação, delegação, pré-revisão por agente), [Ciclos de vida de registros](https://www.nocobase.com/pt-BR/features/lifecycles/), [Notificações](https://www.nocobase.com/pt-BR/features/notifications/) (no app, e-mail, SMS, Feishu, DingTalk, Web Push), [E-mail](https://www.nocobase.com/pt-BR/features/mail/) |
| **Dados e arquivos**            | [Banco de dados](https://www.nocobase.com/pt-BR/features/database/) (múltiplas conexões, migrações versionadas e rollback), [Armazenamento de arquivos](https://www.nocobase.com/pt-BR/features/storage/) (local e S3/OSS, pré-visualização no navegador, acesso por registro), [Impressão por modelo](https://www.nocobase.com/pt-BR/features/printing/) (Word / Excel / PowerPoint)                                  |
| **IA**                          | [Agentes de negócio](https://www.nocobase.com/pt-BR/features/agents/) (modelos em nuvem e locais, permissões herdadas, confirmação humana), [Base de conhecimento](https://www.nocobase.com/pt-BR/features/knowledge/) (versões e revisões, busca textual e semântica, citações)                                                                                                                                       |
| **Desenvolvimento e extensões** | [Código pronto para agentes](https://www.nocobase.com/pt-BR/features/agent-ready/) (estrutura consistente, convenções, skills e CLI), [Plugins e eject](https://www.nocobase.com/pt-BR/features/plugins/) (`eject` por página ou API), [Tarefas e mensageria](https://www.nocobase.com/pt-BR/features/jobs/) (agendamento, filas persistentes, mensageria transacional)                                                |
| **Multi-app e operações**       | [Implantação e atualizações](https://www.nocobase.com/pt-BR/features/deployment/) (atualizações padronizadas e rollback automático), [Multi-portal e multi-app](https://www.nocobase.com/pt-BR/features/multi-app/), [Multi-tenant](https://www.nocobase.com/pt-BR/features/multi-tenant/), [Alta disponibilidade](https://www.nocobase.com/pt-BR/features/high-availability/)                                         |

**Sem dependência de ferramentas de código, modelos ou bancos de dados:**

- **Agentes de código**: Claude Code, Codex, OpenCode, Cursor e mais de 20 outros
- **Modelos**: Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama (local) e qualquer API compatível com OpenAI
- **Bancos de dados**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, além de Dameng, KingbaseES e OceanBase

## Início rápido

Requer **Node.js 24+**, **pnpm 11.11+** e Git. No Windows, use WSL (Ubuntu). Os passos abaixo começam com SQLite, sem precisar de um servidor de banco de dados separado.

### 1. Crie e inicie um aplicativo

**Com um agente de código (recomendado):** Abra o Claude Code, Codex, Cursor, OpenCode ou outro agente em um diretório vazio e envie:

```text
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this empty directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

<details>
<summary>Ou crie manualmente pelo terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Faça login e construa seu primeiro recurso de negócio

Abra a URL retornada pelo agente ou pelo `pnpm dev` (por exemplo `http://127.0.0.1:13000/main/`, mantendo o `/main/` no final) e entre com a conta de administrador padrão: usuário `nocobase`, senha `admin123`.

Depois, na pasta raiz do projeto, descreva um requisito de negócio para o seu agente de código:

```text
Crie um cadastro de clientes. Cada cliente tem nome, dados de contato, observações, vendedor responsável, data do próximo acompanhamento e status (lead, em andamento ou ganho).
Usuários podem criar, visualizar, editar e excluir clientes, buscar por nome e filtrar por status.
Gerentes de vendas gerenciam todos os clientes; vendedores só visualizam os clientes atribuídos a eles e atualizam o status; usuários somente leitura visualizam todos os clientes sem alterar nada.
```

Descreva apenas as regras de negócio. O agente usa as skills integradas do projeto para criar migrações, rotas de API, permissões, telas e testes dentro da mesma arquitetura. Veja o [guia de início rápido](https://docs.nocobase.com/manual/start/create-and-start/) para outros bancos de dados e implantação em produção (Docker / PM2).

## Stack técnica e estrutura do projeto

O NocoBase usa uma stack TypeScript full-stack padrão e conhecida, sem linguagem proprietária nem metadados fechados:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (camada de dados baseada em Knex e migrações versionadas)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Qualidade e implantação**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

Todo app gerado já nasce com uma estrutura limpa para pessoas e agentes de código navegarem de imediato:

```text
my-app/
├── AGENTS.md                 # Regras de arquitetura e padrões carregados pelos agentes de código
├── .agents/skills/           # Skills sincronizadas por versão para desenvolvimento, plugins, upgrades e deploy
├── client/                   # Páginas React, componentes, idiomas e tema
├── server/                   # Rotas API com Hono, lógica de negócio e plugins
├── database/                 # Migrações de esquema e seeds (histórico imutável)
├── cli/                      # Comandos CLI próprios do aplicativo
└── tests/                    # Testes unitários, de permissões de API e de navegador com Playwright
```

Quando sai uma nova versão, `pnpm nocobase skills sync` atualiza as skills incluídas e incorpora melhorias do template sem sobrescrever seu código de negócio nem migrações já executadas.

<details>
<summary>Explorar a estrutura do repositório</summary>

| Diretório             | Conteúdo                                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Runtime da aplicação (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                      |
| `packages/plugins/`   | Plugins de produto (autenticação, autorização, organização, aprovações, arquivos, notificações, e-mail, agendador, agentes, conhecimento, releases e mais)                                   |
| `packages/libs/`      | Bibliotecas independentes (`db` e dialetos SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup` e mais) |
| `packages/templates/` | Template inicial gerado pelo `create-app` (`app-template-default`)                                                                                                                           |
| `packages/examples/`  | Plugins de referência demonstrando cada recurso integrado                                                                                                                                    |
| `packages/tools/`     | Ferramentas de criação, testes, instalação e build (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                             |
| `ui-library/`         | Biblioteca compartilhada de componentes React em Tailwind CSS e Base UI / shadcn                                                                                                             |
| `skills/`             | Skills globais para agentes (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                             |

</details>

## NocoBase Studio e apps open source

Você pode criar, implantar e manter sistemas em produção de forma independente apenas com o NocoBase. Quando quiser ir além, ele se integra com:

- **[NocoBase Studio](https://www.nocobase.com/pt-BR/studio/)** — Plataforma empresarial de desenvolvimento e entrega de apps com IA, implantada centralmente e totalmente opcional. A TI configura uma única vez ambientes, permissões, padrões de qualidade e políticas de publicação para que cada departamento envie demandas em linguagem natural pelo computador ou celular, valide prévias reais e publique automaticamente ao aprovar. As ferramentas de código trabalham em paralelo 24/7 com testes automatizados e revisões entre modelos; mesmo desativando o Studio, os apps publicados seguem rodando por conta própria. Veja [instalar o Studio](https://docs.nocobase.com/studio/setup/).
- **[NocoBase Apps](https://www.nocobase.com/pt-BR/solutions/)** — Aplicativos empresariais de código aberto com IA, prontos para uso e personalizáveis com ferramentas de código ou Studio:
  - [NocoCRM](https://www.nocobase.com/pt-BR/solution-crm/) (vendas e clientes)
  - [NocoITAM](https://www.nocobase.com/pt-BR/solution-itam/) (gestão de ativos de TI)
  - [NocoSupport](https://www.nocobase.com/pt-BR/solution-support/) (suporte e tickets)
  - [NocoReach](https://www.nocobase.com/solution-reach/) (conteúdo e crescimento)

## Edições, comunidade e licença

O NocoBase Community é gratuito e open source sob o [Contrato de Licença do NocoBase](./LICENSE.txt), sem limite de usuários ou apps — pronto para sistemas internos em produção e entregas a clientes. Quando precisar de aprovações visuais, login corporativo, multi-tenant, alta disponibilidade ou suporte oficial, Professional e Enterprise oferecem licenças perpétuas de pagamento único. Veja [Edições e preços](https://www.nocobase.com/pt-BR/pricing/) e [Licença](https://www.nocobase.com/license/).

- **Documentação**: [docs.nocobase.com](https://docs.nocobase.com/)
- **Fórum da comunidade**: [forum.nocobase.com](https://forum.nocobase.com/)
- **Bugs e sugestões**: [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **Contribuições**: Leia [AGENTS.md](./AGENTS.md) antes de fazer alterações neste repositório
