<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="License"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="Documentation"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="Community Forum"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  English | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**Build with AI. Build on NocoBase.**

NocoBase is the open-source foundation for building business software with AI. With 30+ built-in enterprise capabilities including authentication, permissions, organization management, and approvals, coding agents build directly on proven modules and ship faster and more reliably.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[Website](https://www.nocobase.com/) · [Features](https://www.nocobase.com/features/) · [Documentation](https://docs.nocobase.com/) · [Quick Start](#quick-start) · [NocoBase Studio](https://www.nocobase.com/studio/) · [Open-Source Apps](https://www.nocobase.com/solutions/) · [Editions & Pricing](https://www.nocobase.com/pricing/) · [Community](https://forum.nocobase.com/)

> Looking for the NocoBase 2 no-code platform? See the [`2.0` branch](https://github.com/nocobase/nocobase/tree/2.0) and [nocode.nocobase.com](https://nocode.nocobase.com/).

## Why NocoBase

**AI writes code fast. Reliable business software shouldn't be built from scratch every time.**

- **Complex foundations are hard to get right from scratch**

  Authentication, fine-grained permissions, approvals, and org structures are full of edge cases. Getting them and their admin UIs right with AI is tough, and subtle flaws are easy to miss. NocoBase ships these modules as a continuously maintained open-source foundation so coding agents focus on your business logic.

- **Architecture drifts across people and models**

  Different developers and models each write code their own way. After a few rounds of changes, the codebase loses coherence and becomes hard to test or hand off. NocoBase provides a consistent project structure, `AGENTS.md` conventions, and version-synced skills so the architecture stays aligned across people and models.

- **Ad-hoc architectures break down as the business grows**

  When a single app expands across departments, apps, or customers, an ad-hoc architecture rarely scales. NocoBase natively supports per-page or per-API source ejection (`eject`), along with multi-portal, multi-app, multi-tenancy, and high availability, so your systems evolve without a rewrite.

Your application source code lives in your own Git repository. Once deployed, every app runs independently without depending on your AI coding tools or Studio.

## 30+ enterprise capabilities, ready out of the box

| Area                            | Built-in capabilities                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identity & Access**           | [Authentication](https://www.nocobase.com/features/authentication/) (OIDC, social login, LDAP, 2FA, passkeys, API keys), [Permissions](https://www.nocobase.com/features/permissions/) (page, action, row-level, and field), [Organization](https://www.nocobase.com/features/organization/), [Audit Logs](https://www.nocobase.com/features/audit/)                         |
| **Workflow & Collaboration**    | [Approvals](https://www.nocobase.com/features/approvals/) (flows as code and visual designer, voting, delegation, agent pre-review), [Record Lifecycles](https://www.nocobase.com/features/lifecycles/), [Notifications](https://www.nocobase.com/features/notifications/) (in-app, email, SMS, Feishu, DingTalk, Web Push), [Mail](https://www.nocobase.com/features/mail/) |
| **Data & Files**                | [Database](https://www.nocobase.com/features/database/) (multi-connection, versioned migrations and rollbacks), [File Storage](https://www.nocobase.com/features/storage/) (local and S3/OSS, browser previews, record-level access), [Template Printing](https://www.nocobase.com/features/printing/) (Word / Excel / PowerPoint)                                           |
| **AI**                          | [Business Agents](https://www.nocobase.com/features/agents/) (cloud and local models, inherited permissions, human sign-off), [Knowledge Base](https://www.nocobase.com/features/knowledge/) (versions and reviews, full-text and semantic search, citations)                                                                                                                |
| **Development & Extensibility** | [Agent-Ready Codebase](https://www.nocobase.com/features/agent-ready/) (consistent layout, conventions, skills, and CLI), [Plugins & Eject](https://www.nocobase.com/features/plugins/) (per-page or per-API `eject`), [Jobs & Messaging](https://www.nocobase.com/features/jobs/) (scheduled jobs, persistent queues, transactional messaging)                              |
| **Multi-App & Operations**      | [Deployment & Upgrades](https://www.nocobase.com/features/deployment/) (standardized upgrades and auto-rollback), [Multi-Portal & Multi-App](https://www.nocobase.com/features/multi-app/), [Multi-Tenancy](https://www.nocobase.com/features/multi-tenant/), [High Availability](https://www.nocobase.com/features/high-availability/)                                      |

**No lock-in to coding tools, models, or databases:**

- **Coding agents**: Claude Code, Codex, OpenCode, Cursor, and 20+ more
- **Models**: Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama (local), and any OpenAI-compatible API
- **Databases**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, plus Dameng, KingbaseES, and OceanBase

## Quick start

Requires **Node.js 24+**, **pnpm 11.11+**, and Git. Windows users should use WSL (Ubuntu). The steps below start with SQLite, so no separate database server is needed.

### 1. Create and start an app

**With a coding agent (recommended):** Open Claude Code, Codex, Cursor, OpenCode, or any coding agent in an empty directory and send:

```text
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this empty directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

<details>
<summary>Or create it manually from the terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Sign in and build your first business feature

Open the URL returned by your coding agent or `pnpm dev` (for example `http://127.0.0.1:13000/main/`, keeping the trailing `/main/`) and sign in with the default administrator account: username `nocobase`, password `admin123`.

Then, in the project root directory, send a business requirement to your coding agent:

```text
Build customer management. Customers have a name, contact details, notes, assigned sales rep, next follow-up date, and status (lead, in progress, or won).
Users can create, view, edit, and delete customers, search by name, and filter by status.
Sales managers manage all customers; sales reps can only view customers assigned to them and update their status; read-only users can view all customers without modifying them.
```

Describe only the business rules. Your coding agent uses the project's built-in skills to build database migrations, API routes, permission rules, UI pages, and tests on one consistent architecture. See the [Quick Start guide](https://docs.nocobase.com/manual/start/create-and-start/) for other databases and production deployment (Docker / PM2).

## Tech stack and project structure

NocoBase is built on a standard full-stack TypeScript stack with zero proprietary languages or configuration metadata:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (Knex-based data layer and versioned migrations)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Quality & deployment**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

Every generated app starts with a clean layout that both people and coding agents can navigate right away:

```text
my-app/
├── AGENTS.md                 # Project architecture and conventions loaded by coding agents
├── .agents/skills/           # Version-synced development, plugin, upgrade, and deployment skills
├── client/                   # React pages, components, locales, and theme
├── server/                   # Hono API routes, business logic, and plugins
├── database/                 # Schema migrations and seeds (immutable history)
├── cli/                      # Application-owned CLI commands
└── tests/                    # Unit, API permission, and Playwright browser tests
```

When a new version ships, `pnpm nocobase skills sync` updates your bundled skills and merges template updates without overwriting your business code or executed migrations.

<details>
<summary>Explore the repository structure</summary>

| Directory             | Contents                                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Application runtime (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                       |
| `packages/plugins/`   | Product feature plugins (authentication, authorization, organization, approvals, files, notifications, mail, scheduler, agents, knowledge, releases, and more)                               |
| `packages/libs/`      | Standalone libraries (`db` and SQL dialects, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup`, and more) |
| `packages/templates/` | Application starter template scaffolded by `create-app` (`app-template-default`)                                                                                                             |
| `packages/examples/`  | Reference plugins demonstrating individual built-in capabilities                                                                                                                             |
| `packages/tools/`     | Scaffolding, testing, deployment, and build tooling (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                            |
| `ui-library/`         | Shared React UI component library built on Tailwind CSS and Base UI / shadcn                                                                                                                 |
| `skills/`             | Global agent skills (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                                     |

</details>

## NocoBase Studio and open-source apps

You can build, deploy, and run production business systems independently with NocoBase alone. When you want to go further, it pairs cleanly with:

- **[NocoBase Studio](https://www.nocobase.com/studio/)** — An enterprise AI app development and delivery platform, deployed centrally and completely optional. IT sets up environments, permissions, quality standards, and release policies once so every department can submit requirements in plain language from desktop or mobile, review live previews, and auto-deploy on sign-off. Coding tools run in parallel 24/7 across machines, backed by automated tests and cross-model reviews. Even if you turn Studio off, every deployed app keeps running independently. See [Install Studio](https://docs.nocobase.com/studio/setup/).
- **[NocoBase Apps](https://www.nocobase.com/solutions/)** — Open-source business apps built on NocoBase, AI-driven and ready out of the box, customizable with coding tools or Studio:
  - [NocoCRM](https://www.nocobase.com/solution-crm/) (sales and customer management)
  - [NocoITAM](https://www.nocobase.com/solution-itam/) (IT asset management)
  - [NocoSupport](https://www.nocobase.com/solution-support/) (customer support and tickets)
  - [NocoReach](https://www.nocobase.com/solution-reach/) (content and growth)

## Editions, community, and license

NocoBase Community is free and open source under the [NocoBase License Agreement](./LICENSE.txt), with no user or app limits—ready for internal production systems and client delivery. When you need visual approvals, enterprise sign-in, multi-tenancy, high availability, or official support, Professional and Enterprise offer one-time perpetual licenses. See [Editions & Pricing](https://www.nocobase.com/pricing/) and [License](https://www.nocobase.com/license/).

- **Documentation**: [docs.nocobase.com](https://docs.nocobase.com/)
- **Community forum**: [forum.nocobase.com](https://forum.nocobase.com/)
- **Bug reports & feature requests**: [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **Contributing**: Please read [AGENTS.md](./AGENTS.md) before making changes to this repository
