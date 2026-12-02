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

**IA + NocoBase. Construa sistemas de negócio confiáveis.**

NocoBase é a plataforma open source para empresas construírem e operarem sistemas de negócio com IA. As pessoas definem as necessidades e tomam decisões; os agentes escrevem o código e executam o trabalho; o NocoBase mantém os sistemas confiáveis e o processo sob controle.

Este repositório contém o código-fonte do **NocoBase Core**, a base de aplicações open source projetada para desenvolvimento com IA. Cada nova aplicação nasce com mais de 30 módulos prontos, uma arquitetura consistente e recursos de IA integrados, para que os agentes de programação foquem na sua lógica de negócio e os sistemas publicados funcionem de forma independente.

https://github.com/user-attachments/assets/0d0eced6-9384-4bdb-ac25-982f951bc73a

[Site](https://www.nocobase.com/pt-BR/) · [Visão geral do Core](https://www.nocobase.com/pt-BR/core/) · [Documentação](https://docs.nocobase.com/) · [Início rápido](#início-rápido) · [Studio](https://www.nocobase.com/pt-BR/studio/) · [Apps open source](https://www.nocobase.com/pt-BR/solutions/) · [Comunidade](https://forum.nocobase.com/)

> Procurando a plataforma no-code NocoBase 2? Veja a [branch `2.0`](https://github.com/nocobase/nocobase/tree/2.0) e [nocode.nocobase.com](https://nocode.nocobase.com/).

## Por que o NocoBase Core

**A IA escreve código rápido. Construir sistemas de negócio confiáveis continua difícil.**

Mesmo quando sua equipe já desenvolve com Claude Code, Codex, Cursor, OpenCode ou Antigravity, transformar geração rápida de código em sistemas de negócio de produção esbarra em três problemas recorrentes de engenharia:

- **Reconstruir módulos básicos do zero**

  Permissões, autenticação, motores de workflow, aprovações e armazenamento de arquivos são complexos, cheios de casos-limite e caros de validar quando gerados do zero por IA em cada projeto. O **NocoBase Core** fornece e mantém mais de 30 módulos testados prontos para uso, para que os agentes de programação escrevam apenas a sua lógica de negócio e os testes fiquem focados nas suas funcionalidades.

- **A arquitetura sai do controle**

  Troque de desenvolvedor, de modelo ou até de sessão, e a IA tende a improvisar de um jeito diferente a cada vez, deixando a base de código mais difícil de manter ao longo do tempo. O **NocoBase Core** traz uma única estrutura de projeto, regras de arquitetura em `AGENTS.md` e Skills de desenvolvimento versionadas que sincronizam a cada atualização, mantendo o sistema consistente por anos.

- **Assistentes de IA genéricos ficam fora dos sistemas de negócio**

  Assistentes de IA isolados não conseguem ler dados reais do negócio com segurança, não têm escopos de permissão nem registros de auditoria e só respondem perguntas em vez de executar o trabalho operacional. O **NocoBase Core** inclui serviços de modelos, orquestração de agentes de negócio e uma base de conhecimento de IA versionada, permitindo que agentes de negócio atuem dentro da sua aplicação 24/7 sob as permissões do proprietário e peçam confirmação humana nas ações críticas.

O código-fonte do seu negócio permanece no seu próprio repositório Git, e as aplicações publicadas rodam de forma independente, sem aprisionamento à plataforma.

## Início rápido

Requer Node.js 24+ e pnpm 11. No Windows, use o WSL. Os passos abaixo usam SQLite por padrão, sem necessidade de um servidor de banco de dados separado.

### 1. Crie e inicie uma aplicação

**Com um agente de programação (recomendado):** Abra o Claude Code, Codex, Cursor, OpenCode, Antigravity ou qualquer agente de programação em um diretório vazio e envie:

```text
Leia https://docs.nocobase.com/getting-started/develop-your-first-app/ e crie uma aplicação local NocoBase 3 neste diretório vazio usando o template padrão e SQLite. Inicie a aplicação e informe a URL local e as credenciais iniciais de acesso.
```

<details>
<summary>Ou crie manualmente pelo terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Faça login

Abra a URL `Local:` informada pelo agente de programação ou exibida por `pnpm dev` (por exemplo `http://127.0.0.1:13000/main/`) e entre com a conta de administrador padrão: usuário `nocobase`, senha `admin123`.

Após entrar, a página inicial lista os módulos integrados do Core junto com prompts iniciais prontos para copiar:

![Página inicial do NocoBase Core](https://github.com/user-attachments/assets/62048a51-476d-4479-bd6c-f5ba13a6d0b0)

Abra **System settings** no canto inferior esquerdo da barra lateral para explorar os recursos integrados prontos para uso, incluindo usuários e permissões de função, métodos de login, workflows, notificações, serviços de modelos de IA, armazenamento de arquivos, explorador de banco de dados e plugins:

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/171e041d-f712-41b6-9925-1307b1e437b2" alt="Funções e permissões"><br>
      <sub><b>Funções e permissões</b>: regras de acesso a páginas, ações e dados</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/94bcc4b4-5073-409e-8416-3db140052a3d" alt="Autenticação"><br>
      <sub><b>Autenticação</b>: senha, login via CLI, chaves de API, OIDC SSO, 2FA, passkeys</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/3084f9dd-0408-4a2e-b64e-ac2b335fd95b" alt="Serviços de modelos"><br>
      <sub><b>Serviços de modelos</b>: modelos em nuvem e locais em uma única interface</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/80933e77-c4cd-430a-bc55-ae40736ad24f" alt="Plugins"><br>
      <sub><b>Plugins</b>: recursos modulares ativados e gerenciados via CLI</sub>
    </td>
  </tr>
</table>

### 3. Construa sua primeira funcionalidade de negócio

No diretório raiz da aplicação, envie um requisito de negócio ao seu agente de programação:

```text
Crie um módulo de gestão de clientes. Cada cliente tem nome, dados de contato, observações, vendedor responsável, data do próximo acompanhamento e status (lead, em andamento ou fechado).
Os usuários podem criar, visualizar, editar e excluir clientes, buscar por nome e filtrar por status.
Gerentes de vendas gerenciam todos os clientes; vendedores só podem ver os clientes atribuídos a eles e atualizar o status; usuários somente leitura podem ver todos os clientes sem fazer alterações.
```

Descreva apenas as regras de negócio. Seu agente de programação usa as Skills sincronizadas do Core para criar migrações de banco de dados, rotas de API, permissões baseadas em funções, páginas de interface, localização e testes em uma arquitetura consistente.

Consulte o [guia de início rápido](https://docs.nocobase.com/getting-started/develop-your-first-app/) para PostgreSQL, MySQL, SQL Server, Oracle e deploy em produção com Docker ou PM2.

## Comparativo do NocoBase Core

| Dimensão                            | Ferramentas de código isoladas (vibe coding)                                                    | Plataformas low-code tradicionais                                                                      | NocoBase Core + ferramentas de código                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| **Módulos básicos**                 | A IA reconstrói permissões, autenticação, workflows e aprovações do zero a cada projeto         | Módulos pré-construídos presos a configurações proprietárias de runtime                                | Mais de 30 módulos open source testados, prontos para uso e mantidos continuamente                                |
| **Arquitetura ao longo do tempo**   | A estrutura se degrada conforme mudam desenvolvedores, modelos ou sessões                       | Limitada por esquemas pré-definidos e restrições de extensão                                           | Uma única estrutura de projeto, padrões em `AGENTS.md` e Skills versionadas entregues com o Core                  |
| **Limite de capacidade**            | Alto, mas o custo de engenharia cresce rápido em sistemas complexos                             | Exige gambiarras para regras de negócio personalizadas, interfaces sob medida ou integrações profundas | Código-fonte TypeScript padrão sem teto proprietário                                                              |
| **Propriedade do código e runtime** | Você é dono do código-fonte                                                                     | Depende de metadados proprietários e do runtime da plataforma                                          | O código do negócio fica no seu repositório Git e roda de forma independente após o release                       |
| **Operações diárias com IA**        | Exige construir manualmente integração de modelos, permissões de agentes e trilhas de auditoria | Produz software convencional operado manualmente por pessoas                                           | Serviços de modelos integrados, agentes de negócio sob as permissões do proprietário e base de conhecimento de IA |

## O que vem incluído no Core

Cada aplicação inicializada traz módulos prontos para uso sustentados por pacotes e plugins modulares neste repositório:

| Área                       | Módulos incluídos                                                                                                                                                                                                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Usuários e acesso**      | Login e sessões (senha, redefinição, OIDC, SSO corporativo, 2FA, passkeys e login de dispositivo CLI via Better Auth), gestão de usuários, RBAC para páginas e ações, regras de acesso a dados (escopo padrão, regras de compartilhamento, regras de restrição), chaves de API e códigos de verificação de uso único                        |
| **Dados e arquivos**       | Modelos de dados e migrações (`@nocobase/db`) em SQLite, PostgreSQL, MySQL, SQL Server e Oracle, explorador de banco de dados somente leitura, armazenamento de arquivos com upload/pré-visualização/ACLs, impressão de templates Office, extração local de texto de documentos e backup e restauração de banco de dados e arquivos         |
| **Workflows e automação**  | Ciclos de vida declarativos de registros e aprovações em múltiplas etapas com histórico completo de auditoria, tarefas agendadas, filas persistentes e jobs recorrentes (em processo ou BullMQ), message broker transacional (outbox/inbox) e travas de concorrência                                                                        |
| **Mensagens e tempo real** | Runtime de notificações com logs de entrega, caixa de entrada autenticada na aplicação, canais integrados (SMTP, Resend, Feishu, DingTalk), Web Push no navegador, sincronização retomável e envio de caixas de e-mail e tópicos WebSocket autorizados em tempo real                                                                        |
| **IA integrada**           | Serviços unificados de modelos para modelos em nuvem ou locais, orquestração de agentes de negócio e histórico de execuções sob as permissões do proprietário, base de conhecimento de IA em Markdown versionada com busca e propostas, e sessões Agent Client Protocol (ACP)                                                               |
| **UI, operações e devex**  | Framework de páginas reutilizáveis e biblioteca de componentes de interface (tabelas de dados, diagramas de fluxo, texto rico, gráficos, temas claro/escuro), internacionalização (i18n) multilíngue, criptografia e rotação versionada de segredos AES-256-GCM, auditoria de requisições, cache, modo demo e build/deploy/rollback via CLI |

<details>
<summary>Explorar a estrutura do repositório</summary>

| Diretório             | Conteúdo                                                                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Runtime da aplicação (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                        |
| `packages/plugins/`   | Plugins de funcionalidades do produto (autenticação, autorização, usuários, arquivos, notificações, e-mail, agendador, agentes, base de conhecimento, releases e mais)                         |
| `packages/libs/`      | Bibliotecas independentes (`db` + 5 dialetos SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup` e mais) |
| `packages/templates/` | Templates iniciais executáveis gerados pelo `create-app` (`app-template-default`, `app-template-examples`)                                                                                     |
| `packages/examples/`  | Plugins de referência legíveis demonstrando módulos individuais do Core                                                                                                                        |
| `packages/tools/`     | Ferramentas de scaffolding, testes, deploy e build (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                               |
| `ui-library/`         | Registro compartilhado de componentes React de interface baseado em Tailwind CSS e Base UI / shadcn                                                                                            |
| `skills/`             | Skills globais de agentes (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                                 |

</details>

## Arquitetura e stack tecnológica

O Core é construído sobre uma stack TypeScript padrão e amplamente conhecida, sem linguagem proprietária nem aprisionamento a metadados:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (camada de consulta e migrações baseada em Knex para SQLite, PostgreSQL, MySQL, SQL Server e Oracle)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table e Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Qualidade e deploy**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2 e `@nocobase/app-installer`

Cada aplicação gerada começa com uma estrutura limpa que tanto humanos quanto agentes de programação conseguem navegar imediatamente:

```text
my-app/
├── AGENTS.md                 # Regras de arquitetura do projeto carregadas pelos agentes de programação
├── .agents/skills/           # Skills versionadas do Core para desenvolvimento, plugins, upgrade e deploy
├── client/                   # Páginas React, componentes, arquivos de idioma e tema
├── server/                   # Rotas de API Hono, lógica de negócio e plugins
├── database/                 # Migrações de esquema e seeds (histórico imutável)
├── cli/                      # Comandos de CLI próprios da aplicação
└── tests/                    # Testes unitários, de permissão de API e de navegador com Playwright
```

Quando uma nova versão do Core é lançada, `pnpm nocobase skills sync` atualiza as Skills embutidas e a Skill `nocobase-app-upgrade` integra as atualizações do template sem sobrescrever seu código de negócio nem as migrações já executadas.

## Indo além com o NocoBase

Você pode começar diretamente com o Core e rodar suas aplicações de negócio em produção por conta própria. Quando quiser escalar para equipes maiores ou partir de uma aplicação pronta, o restante da plataforma NocoBase se conecta sem atrito:

- **[NocoBase Studio](https://www.nocobase.com/pt-BR/studio/)** (ambiente de desenvolvimento para equipes)

  Quando os projetos se multiplicam e você precisa de colaboração em equipe, governança e verificações automatizadas de qualidade, o Studio reúne Claude Code, Codex, OpenCode e outras ferramentas de programação de computadores pessoais e servidores da equipe em um único time de agentes operando 24/7. Usuários de negócio e líderes técnicos enviam demandas, inspecionam ambientes de teste ao vivo e aprovam releases no desktop ou no celular. O Studio Community Edition é gratuito para começar, e as aplicações Core publicadas rodam de forma independente, sem o Studio no caminho das requisições.

- **[NocoBase Solution](https://www.nocobase.com/pt-BR/solutions/)** (apps de negócio open source)

  Uma linha de aplicações corporativas gratuitas e open source construídas sobre o Core, incluindo NocoCRM, NocoITAM e NocoReach. Agentes de negócio cuidam da execução rotineira e as pessoas tomam as decisões importantes. Instale e use prontas para produção, ou personalize com suas ferramentas de programação ou no Studio.

## Comunidade, contribuições e licença

- Faça perguntas e compartilhe padrões no [fórum da comunidade](https://forum.nocobase.com/).
- Relate bugs reproduzíveis e solicite melhorias no [GitHub Issues](https://github.com/nocobase/nocobase/issues).
- Leia a [documentação](https://docs.nocobase.com/) para guias de instalação, referências de recursos e tutoriais.

Contribuições são bem-vindas. Antes de alterar este repositório, leia [AGENTS.md](./AGENTS.md) e as instruções de desenvolvimento relevantes para a sua alteração.

O NocoBase Core é gratuito e open source sob o [NocoBase License Agreement](./LICENSE.txt), pronto para produção e entrega a clientes. Veja [Edições e Preços](https://www.nocobase.com/pt-BR/pricing/) e [Licença](https://www.nocobase.com/pt-BR/license/) para detalhes sobre as edições Community, Professional e Enterprise.
