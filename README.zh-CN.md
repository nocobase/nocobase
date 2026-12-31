<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="License"></a>
  <a href="https://docs.nocobase.com/zh-CN/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="文档"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="社区论坛"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | 简体中文 | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**用 AI 开发业务系统，从 NocoBase 开始。**

NocoBase 是用 AI 开发业务系统的开源底座。内置认证、权限、组织架构、审批等 30 多项企业级通用能力，让 Coding Agent 直接站在经过验证的模块上专注写业务逻辑，交付更快、系统更可靠。

https://github.com/user-attachments/assets/b7631123-7f15-4878-af9f-38646a550b4c

[官网](https://www.nocobase.com/zh-CN/) · [全部特性](https://www.nocobase.com/zh-CN/features/) · [文档](https://docs.nocobase.com/zh-CN/) · [快速开始](#快速开始) · [NocoBase Studio](https://www.nocobase.com/zh-CN/studio/) · [开源应用](https://www.nocobase.com/zh-CN/solutions/) · [版本与价格](https://www.nocobase.com/zh-CN/pricing/) · [社区论坛](https://forum.nocobase.com/)

> 在寻找 NocoBase 2 无代码平台？请参阅 [`2.0` 分支](https://github.com/nocobase/nocobase/tree/2.0) 和 [nocode.nocobase.com](https://nocode.nocobase.com/)。

## 为什么从 NocoBase 开始

**AI 写代码很快，但可靠的业务系统不能每次从零写起。**

- **复杂通用能力很难从零做好**

  认证、精细权限、审批和组织架构边界多、容错低。靠 AI 从零做出企业级能力和管理界面难度很大，隐藏漏洞也难以逐一验证。NocoBase 把这些模块做成持续维护的开源底座，Coding Agent 只需专注编写你的业务代码。

- **换人、换模型后，架构容易漂移**

  不同开发者、不同模型各有写法，系统改过几轮就容易结构失控，难以回归测试，也难以交接维护。NocoBase 提供统一的项目结构、`AGENTS.md` 开发规范和随版本同步的 Skills，换人、换模型架构依然一致。

- **业务变复杂后，临时架构承接不住**

  系统从单应用成长为多部门、多应用或多客户交付时，临时拼出来的架构往往只能推倒重来。NocoBase 原生支持按页面或接口局部接管源码（`eject`），以及多门户、多应用、多租户与集群高可用，随着业务自然演进。

所有业务源码都留在你自己的 Git 仓库里，发布后独立运行，不依赖开发时的编程工具，也不依赖 Studio。

## 30 多项企业级通用能力，开箱即用

| 分组             | 内置能力                                                                                                                                                                                                                                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **身份与权限**   | [认证与登录](https://www.nocobase.com/zh-CN/features/authentication/)（OIDC、社交登录、LDAP、2FA、通行密钥、API 密钥）、[角色与精细权限](https://www.nocobase.com/zh-CN/features/permissions/)（页面、操作、行级数据与字段）、[组织架构](https://www.nocobase.com/zh-CN/features/organization/)、[审计日志](https://www.nocobase.com/zh-CN/features/audit/) |
| **流程与协作**   | [审批](https://www.nocobase.com/zh-CN/features/approvals/)（代码化定义与在线设计器、会签、委托与 Agent 预审）、[业务流转](https://www.nocobase.com/zh-CN/features/lifecycles/)、[通知](https://www.nocobase.com/zh-CN/features/notifications/)（站内信、邮件、短信、飞书、钉钉、Web Push）、[邮箱](https://www.nocobase.com/zh-CN/features/mail/)           |
| **数据与文件**   | [数据库](https://www.nocobase.com/zh-CN/features/database/)（多数据库连接、版本化迁移与回滚）、[文件存储](https://www.nocobase.com/zh-CN/features/storage/)（本地与 S3/OSS、在线预览、记录级权限）、[模板打印](https://www.nocobase.com/zh-CN/features/printing/)（Word / Excel / PPT）                                                                     |
| **AI**           | [业务 Agent](https://www.nocobase.com/zh-CN/features/agents/)（云端与本地模型、权限继承、关键操作人工确认）、[知识库](https://www.nocobase.com/zh-CN/features/knowledge/)（版本与审阅、全文与语义检索、引用原文）                                                                                                                                           |
| **开发与扩展**   | [Agent 友好的工程](https://www.nocobase.com/zh-CN/features/agent-ready/)（统一结构、规范、Skills 与 CLI）、[插件与局部接管](https://www.nocobase.com/zh-CN/features/plugins/)（按页面或接口 `eject`）、[后台任务与消息](https://www.nocobase.com/zh-CN/features/jobs/)（定时任务、持久化队列、事务消息）                                                    |
| **多应用与运维** | [部署与升级](https://www.nocobase.com/zh-CN/features/deployment/)（标准化升级与自动回滚）、[多门户与多应用](https://www.nocobase.com/zh-CN/features/multi-app/)、[多租户](https://www.nocobase.com/zh-CN/features/multi-tenant/)、[集群高可用](https://www.nocobase.com/zh-CN/features/high-availability/)                                                  |

**不绑定编码工具、模型和数据库：**

- **Coding Agent**：Claude Code、Codex、OpenCode、Cursor 等 20+ 种主流编码工具
- **大模型**：Claude、GPT、Gemini、DeepSeek、Qwen、Kimi、GLM、Ollama 本地模型及任意 OpenAI 兼容接口
- **数据库**：PostgreSQL、MySQL、SQL Server、Oracle、SQLite，以及达梦、人大金仓、OceanBase

## 快速开始

需要 **Node.js 24+**、**pnpm 11.11+** 和 Git；Windows 用户请使用 WSL（Ubuntu）。以下默认用 SQLite 启动，无需单独安装数据库。

### 1. 创建并启动应用

**用 Coding Agent（推荐）：** 在空目录打开 Claude Code、Codex、Cursor、OpenCode 等任意 Coding Agent，发送下面这段提示词：

```text
请阅读 https://docs.nocobase.com/zh-CN/manual/start/create-and-start/ ，按文档在当前空目录创建一个本地开发用的 NocoBase 3 应用（使用默认模板和 SQLite），启动后告诉我访问地址和首次登录账号。
```

<details>
<summary>或通过终端命令行手动创建</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. 登录并搭建第一个业务功能

打开终端或 Agent 返回的访问地址（例如 `http://127.0.0.1:13000/main/`，注意保留末尾的 `/main/`），使用默认管理员登录：用户名 `nocobase`，密码 `admin123`。

然后在项目根目录里，直接向 Coding Agent 描述业务需求：

```text
帮我做客户管理。客户有名称、联系方式、备注、负责销售、下次跟进日期，状态分潜在、跟进中、已成交。
可以新建、查看、编辑、删除客户，按名称搜索，按状态筛选。
销售主管管理全部客户；销售只能查看自己负责的客户，并更新它们的状态；只读用户可以查看全部客户，不能修改。
```

你只需讲清业务规则。Coding Agent 会按项目内置的 Skills，在统一架构上完成数据库迁移、API 路由、权限规则、页面与测试。更多数据库配置与生产部署（Docker / PM2）见[快速开始文档](https://docs.nocobase.com/zh-CN/manual/start/create-and-start/)。

## 技术栈与项目结构

NocoBase 基于标准 TypeScript 全栈技术栈，没有专有脚本语言或专有配置元数据：

- **后端**：Node.js 24+、TypeScript、Hono、Better Auth、`@nocobase/db`（基于 Knex 的统一数据访问与版本化迁移层）
- **前端**：React、Vite、Tailwind CSS、Base UI / shadcn（`ui-library`）、TanStack Table / Query、React Router、React Hook Form、ECharts、TipTap、React Flow
- **质量与部署**：Vitest、Playwright、Oxlint、Prettier、Docker、PM2、`@nocobase/app-installer`

新创建的应用目录清晰，人和 Coding Agent 都能直接上手：

```text
my-app/
├── AGENTS.md                 # Coding Agent 自动加载的项目架构与开发规范
├── .agents/skills/           # 随 NocoBase 版本同步的开发、插件、升级与部署技能
├── client/                   # React 页面、组件、多语言与主题
├── server/                   # Hono API 路由、业务逻辑与插件
├── database/                 # 数据库迁移与初始化数据（历史迁移不可修改）
├── cli/                      # 应用自定义命令行命令
└── tests/                    # 单元测试、接口权限测试与 Playwright 浏览器测试
```

版本升级时，通过 `pnpm nocobase skills sync` 同步最新技能并合并模板更新，不会覆盖你的业务代码和已执行的迁移。

<details>
<summary>查看本仓库的目录结构</summary>

| 目录                  | 说明                                                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | 应用运行时（`app-server`、`app-client`、`app-cli`、`app-skills`、`app-websocket`、`app-host`、`agent-runner`）                                                             |
| `packages/plugins/`   | 产品功能插件（认证、授权、组织、审批、文件、通知、邮件、定时任务、Agent、知识库、发布管理等）                                                                              |
| `packages/libs/`      | 独立基础库（`db` 及多数据库方言、`lifecycle`、`authorization`、`secrets`、`audit`、`queue`、`jobs`、`message-broker`、`realtime`、`drive`、`i18n`、`mailer`、`backup` 等） |
| `packages/templates/` | `create-app` 使用的应用模板（`app-template-default`）                                                                                                                      |
| `packages/examples/`  | 演示各项基础能力用法的参考示例插件                                                                                                                                         |
| `packages/tools/`     | 脚手架、测试、安装部署与构建工具（`create-app`、`create-plugin`、`app-installer`、`app-testing`、`dev-config`）                                                            |
| `ui-library/`         | 基于 Tailwind CSS 和 Base UI / shadcn 的 React UI 组件库                                                                                                                   |
| `skills/`             | 全局 Agent 技能（`nocobase-create-app`、`nocobase-app-installer`、`nocobase-app-plugin-development`）                                                                      |

</details>

## NocoBase Studio 与开源应用

你可以只用本仓库的 NocoBase 底座独立开发、部署并长期运行业务系统。有进一步需要时，还可以搭配：

- **[NocoBase Studio](https://www.nocobase.com/zh-CN/studio/)** — 企业统一部署的 AI 应用开发与交付平台，按需采用。IT 一次配好环境、权限、质量标准和发布策略，各部门就能在电脑或手机上用工作语言提需求、验收并自动上线；多台设备上的编码工具 24 小时并行推进，内置自动测试与跨模型评审。即使停用 Studio，已上线的业务系统依然独立运行。参见 [Studio 快速安装](https://docs.nocobase.com/zh-CN/studio/setup/)。
- **[NocoBase Apps](https://www.nocobase.com/zh-CN/solutions/)** — 基于 NocoBase 构建的开源业务应用，AI 驱动、开箱即用，也可用编码工具或 Studio 继续定制：
  - [NocoCRM](https://www.nocobase.com/zh-CN/solution-crm/)（销售与客户管理）
  - [NocoITAM](https://www.nocobase.com/zh-CN/solution-itam/)（IT 资产管理）
  - [NocoSupport](https://www.nocobase.com/zh-CN/solution-support/)（客户支持与工单）
  - [NocoReach](https://www.nocobase.com/zh-CN/solution-reach/)（内容与增长）

## 版本、社区与许可

NocoBase 社区版遵循 [NocoBase 许可协议](./LICENSE.txt) 开源免费，不限人数与应用数，可直接用于企业内部生产和客户商业交付。需要高级审批、企业账号集成、多租户、集群高可用或官方支持时，专业版与企业版提供一次买断、永久授权方案。详见[版本与价格](https://www.nocobase.com/zh-CN/pricing/)与[许可协议](https://www.nocobase.com/zh-CN/license/)。

- **文档**：[docs.nocobase.com/zh-CN/](https://docs.nocobase.com/zh-CN/)
- **社区交流**：[forum.nocobase.com](https://forum.nocobase.com/)
- **问题反馈**：[GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **参与贡献**：修改本仓库前请先阅读 [AGENTS.md](./AGENTS.md)
