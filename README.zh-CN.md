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

**AI + NocoBase，构建可靠的业务系统。**

NocoBase 是企业用 AI 开发和运行业务系统的开源平台。人提需求、做决策；Agent 写代码、做执行；NocoBase 确保系统可靠、过程可控。

本仓库是 **NocoBase 应用底座（Core）** 的开源源码。初始化新应用即具备 30 多项开箱即用的基础能力、统一架构和内置 AI 能力，让 Coding Agent 专心写业务，搭配你熟悉的 Claude Code、Codex、Cursor、OpenCode、Antigravity 等编码工具即可独立起步，系统发布后独立运行。

https://github.com/user-attachments/assets/2899e714-40c2-4636-ab36-1b1333645ecc

[官网](https://www.nocobase.com/zh-CN/) · [Core 介绍](https://www.nocobase.com/zh-CN/core/) · [文档](https://docs.nocobase.com/zh-CN/) · [快速开始](#快速开始) · [工作台（Studio）](https://www.nocobase.com/zh-CN/studio/) · [开源应用](https://www.nocobase.com/zh-CN/solutions/) · [社区论坛](https://forum.nocobase.com/)

> 在寻找 NocoBase 2 无代码平台？请参阅 [`2.0` 分支](https://github.com/nocobase/nocobase/tree/2.0) 和 [nocode.nocobase.com](https://nocode.nocobase.com/)。

## 为什么需要 NocoBase Core

**AI 写代码很快，但构建可靠的业务系统依然不简单。**

即使团队已经在用 Claude Code、Codex、Cursor、OpenCode 或 Antigravity 做开发，代码写得很快，但真正落地正式业务系统时，依然会遇到三个绕不开的工程问题：

- **底层能力每个项目都要从零建设**

  权限、登录认证、工作流引擎、审批、文件存储等底层模块设计难度高、边界情况多，每个项目让 AI 从零生成既耗时又很难逐一验证。**NocoBase Core** 内置 30 多项现成基础能力并持续维护升级，Coding Agent 只写你的业务源码，测试和安全审查也能集中在新写的业务部分。

- **换人、换模型后架构随机漂移**

  换开发者、换大模型甚至换一个会话，AI 都可能即兴发挥出不同写法，系统越做越难维护。**NocoBase Core** 提供统一的项目脚手架、`AGENTS.md` 开发规范和随底座版本同步的开发技能，让不同的人和模型写出来的代码始终保持同一套结构，长期稳定迭代。

- **通用 AI 助手游离在业务系统之外，无法真正参与日常业务**

  独立的 AI 助手读不到受控的业务数据，也没有权限继承和审计记录，只能回答问题而不能处理具体事务。**NocoBase Core** 内置模型接入、业务 Agent 调度和 AI 知识库，业务 Agent 可以直接入驻业务系统，继承负责人的权限 24 小时处理日常事务，关键操作请求人确认。

所有业务源码都保存在你自己的 Git 仓库里，发布后独立运行，没有平台锁定。

## 快速开始

需要 Node.js 24+ 和 pnpm 11，Windows 用户请使用 WSL。以下示例默认使用 SQLite，无需单独安装数据库服务。

### 1. 创建并启动应用

**使用 Coding Agent（推荐）：** 在空目录中打开 Claude Code、Codex、Cursor、OpenCode、Antigravity 等任意 Coding Agent，直接发送下面这段提示词：

```text
请阅读 https://docs.nocobase.com/zh-CN/getting-started/develop-your-first-app/ ，按文档在当前空目录创建一个本地开发用的 NocoBase 3 应用（使用默认模板和 SQLite），启动后告诉我访问地址和首次登录账号。
```

<details>
<summary>或通过终端命令行手动创建</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. 登录应用

在浏览器中打开 Coding Agent 返回的地址（或 `pnpm dev` 输出的 `Local:` 地址，例如 `http://127.0.0.1:13000/main/`），使用默认管理员账号登录：用户名 `nocobase`，密码 `admin123`。

登录后，首页直接展示 Core 的内置能力与可复制的起步提示词：

![NocoBase Core 首页](https://github.com/user-attachments/assets/b87be443-627e-4132-afd9-6db90ccbee05)

点击左下角 **系统设置**，即可查看开箱即用的各项基础能力，涵盖用户与角色权限、身份认证、流程管理、通知、AI 模型服务、文件存储、数据库与插件等：

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/471133c8-f4aa-40f3-9996-37d7eaac8b22" alt="角色与权限"><br>
      <sub><b>角色与权限</b>：页面、操作与数据权限规则</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/5884c64d-c91f-4a12-85e5-2011f5e3f4dd" alt="身份认证"><br>
      <sub><b>身份认证</b>：账号密码、CLI 登录、API 密钥、企业 SSO、2FA 与通行密钥</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/68a10264-1d20-4ad1-8d70-6ff2b82a0b82" alt="模型服务"><br>
      <sub><b>模型服务</b>：统一接入云端大模型与本地部署模型</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/0a6293c4-60d2-428e-a491-d46c5d949d1c" alt="插件管理"><br>
      <sub><b>插件</b>：开箱即用的模块化基础能力，通过 CLI 管理</sub>
    </td>
  </tr>
</table>

### 3. 提出第一个业务需求

在应用根目录下，向 Coding Agent 发送一条真实业务需求：

```text
帮我做客户管理。客户有名称、联系方式、备注、负责销售、下次跟进日期，状态分潜在、跟进中、已成交。
可以新建、查看、编辑、删除客户，按名称搜索，按状态筛选。
销售主管管理全部客户；销售只能查看自己负责的客户，并更新它们的状态；只读用户可以查看全部客户，不能修改。
```

需求只写业务规则。Coding Agent 会按项目自带的 Skill，在统一架构上自动完成数据库迁移、API 路由、角色权限控制、界面页面、多语言文案和测试验证。

如需连接 PostgreSQL、MySQL、SQL Server、Oracle，或使用 Docker、PM2 部署到生产环境，请参阅[快速开始文档](https://docs.nocobase.com/zh-CN/getting-started/develop-your-first-app/)。

## 与纯 Vibe Coding、传统低代码平台的对比

| 维度               | 只用编码工具（Vibe Coding）                                            | 传统低代码平台                                   | NocoBase Core + 编码工具                                             |
| ------------------ | ---------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------- |
| **基础能力**       | 权限、认证、工作流、审批等底层模块每个项目由 AI 从零生成，难以保证可靠 | 提供预置模块，但绑定专有运行时与配置机制         | 内置 30 多项现成开源基础能力并持续维护升级，Agent 只写业务部分       |
| **架构与长期迭代** | 换人、换模型、换会话时 AI 容易随机发挥，架构逐渐漂移                   | 受限于平台预设数据模型和扩展规则                 | 统一项目结构、`AGENTS.md` 规范与随版本同步的开发技能，可长期稳定迭代 |
| **能力上限**       | 上限高，但复杂系统的工程维护成本增长很快                               | 遇到复杂业务规则、定制交互或深度集成时容易碰壁   | 产出标准 TypeScript 源码，按标准工程方式实现，几乎没有功能天花板     |
| **代码归属与运行** | 源码归自己所有                                                         | 依赖平台运行时和专有配置元数据，难以脱离平台迁移 | 业务源码保存在自己的 Git 仓库里，发布后独立运行，无平台锁定          |
| **日常业务运行**   | 模型接入、业务 Agent 权限继承与审计记录都需要自行开发                  | 搭建出来的仍是靠人操作的传统系统                 | 天然内置模型服务、按负责人权限工作的业务 Agent 和 AI 知识库          |

## Core 内置的 30 多项基础能力

初始化新应用后，以下基础能力开箱即用，由本仓库的模块化插件与基础库提供支撑：

| 模块分组                 | 内置基础能力                                                                                                                                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **用户与权限**           | 登录认证与会话（密码、密码重置、OIDC、企业 SSO、两步验证 2FA、Passkeys、CLI 设备登录，基于 Better Auth）、用户管理、页面与操作 RBAC 权限、数据权限规则（默认访问范围、共享规则、限制规则）、API Key、一次性验证码 |
| **数据与文件**           | 数据模型与迁移（`@nocobase/db`，支持 SQLite、PostgreSQL、MySQL、SQL Server、Oracle）、只读数据库浏览器、文件上传存储与预览及 ACL 权限、Office 模板打印、本地文档文本提取、数据库与文件备份恢复                    |
| **流程与自动化**         | 声明式记录生命周期与多级审批（完整流转与审计记录）、定时任务调度、持久化任务与队列（进程内或 BullMQ）、事务性消息代理（Outbox/Inbox）、业务并发锁                                                                 |
| **消息与实时通信**       | 通知运行时与投递日志、站内信收件箱、多渠道投递（SMTP、Resend、飞书、钉钉）、浏览器 Web Push、可断点续传的邮箱同步与收发、带权限校验的 WebSocket 实时推送                                                          |
| **内置 AI 能力**         | 统一模型服务接入（支持云端大模型与本地部署模型，不绑定厂商）、业务 Agent 调度与运行记录（继承负责人权限、关键操作请求人确认）、版本化 Markdown AI 知识库（检索与修订提案）、ACP 协议会话接入                      |
| **界面、运维与开发体验** | 复用页面框架与 UI 组件库（数据表、流程图、富文本、图表、浅色/深色主题）、多语言国际化 i18n、AES-256-GCM 密钥加密与轮换、请求审计日志、缓存、演示模式，以及命令行打包、部署与回滚                                  |

<details>
<summary>查看本仓库的目录结构</summary>

| 目录                  | 说明                                                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | 应用运行时（`app-server`、`app-client`、`app-cli`、`app-skills`、`app-websocket`、`app-host`、`agent-runner`）                                                                |
| `packages/plugins/`   | 产品功能插件（认证、授权、用户、文件、通知、邮件、定时任务、Agent、知识库、发布管理等）                                                                                       |
| `packages/libs/`      | 独立基础库（`db` 及 5 种数据库方言、`lifecycle`、`authorization`、`secrets`、`audit`、`queue`、`jobs`、`message-broker`、`realtime`、`drive`、`i18n`、`mailer`、`backup` 等） |
| `packages/templates/` | `create-app` 生成项目使用的完整应用模板（`app-template-default`）                                                                                                             |
| `packages/examples/`  | 用于演示各项基础能力用法的参考示例插件                                                                                                                                        |
| `packages/tools/`     | 脚手架、测试、安装部署与构建工具（`create-app`、`create-plugin`、`app-installer`、`app-testing`、`dev-config`）                                                               |
| `ui-library/`         | 基于 Tailwind CSS 和 Base UI / shadcn 的 React UI 组件库                                                                                                                      |
| `skills/`             | 全局 Agent 技能（`nocobase-create-app`、`nocobase-app-installer`、`nocobase-app-plugin-development`）                                                                         |

</details>

## 技术栈与项目结构

Core 基于标准、主流的 TypeScript 技术栈构建，没有专有脚本语言或专有配置元数据：

- **后端**：Node.js 24+、TypeScript、Hono、Better Auth、`@nocobase/db`（基于 Knex 的数据访问与迁移层，支持 SQLite、PostgreSQL、MySQL、SQL Server、Oracle）
- **前端**：React、Vite、Tailwind CSS、Base UI / shadcn（`ui-library`）、TanStack Table / Query、React Router、React Hook Form、ECharts、TipTap、React Flow
- **质量与部署**：Vitest、Playwright、Oxlint、Prettier、Docker、PM2、`@nocobase/app-installer`

新创建的应用具备清晰的目录结构，人和 Coding Agent 都能直接上手：

```text
my-app/
├── AGENTS.md                 # Coding Agent 自动加载的项目架构与开发规范
├── .agents/skills/           # 随 Core 版本同步的开发、插件、升级与部署技能
├── client/                   # React 页面、组件、多语言与主题
├── server/                   # Hono API 路由、业务逻辑与插件
├── database/                 # 数据库迁移与初始化数据（历史迁移不可修改）
├── cli/                      # 应用自定义命令行命令
└── tests/                    # 单元测试、接口权限测试与 Playwright 浏览器测试
```

当 Core 发布新版本时，`pnpm nocobase skills sync` 会自动同步最新技能，借助 `nocobase-app-upgrade` 技能合并模板更新，不会覆盖你自己的业务代码和已执行的迁移。

## 从 Core 延伸到完整 NocoBase 平台

你可以直接从应用底座（Core）起步，把业务系统部署上线并独立运行。当团队规模扩大，或希望从现成业务应用出发时，NocoBase 还提供：

- **[NocoBase 工作台（Studio）](https://www.nocobase.com/zh-CN/studio/)**

  当项目变多、需要多人协作、流程把关和全自动质量测试时，Studio 可以把个人电脑和团队服务器上的 Claude Code、Codex、OpenCode 等编码工具组建成一支 24 小时工作的 Agent 团队。业务人员和技术负责人可在电脑或手机上提需求、在测试环境里验收并批准上线。工作台社区版免费起步，业务应用发布后依然独立运行，日常请求不经过工作台。

- **[NocoBase Solution（开源业务应用）](https://www.nocobase.com/zh-CN/solutions/)**

  基于 Core 构建的一系列开源企业业务应用，包括 NocoCRM、NocoITAM、NocoReach 等。业务 Agent 承担大部分日常执行工作，人负责关键决策；开源免费，可直接部署使用，也可以用你熟悉的编码工具或在工作台里按需定制。

## 社区、贡献与许可

- 在[社区论坛](https://forum.nocobase.com/)提问、交流经验与分享实践。
- 通过 [GitHub Issues](https://github.com/nocobase/nocobase/issues) 反馈可复现的问题或提出改进建议。
- 阅读[官方文档](https://docs.nocobase.com/zh-CN/)，获取环境准备、能力指南与教程。

欢迎参与贡献。修改本仓库前，请先阅读 [AGENTS.md](./AGENTS.md) 以及与改动相关的开发指引。

NocoBase Core 遵循 [NocoBase 许可协议](./LICENSE.txt)开源免费，可直接用于生产和商业交付。关于社区版、专业版与企业版的完整说明，请参阅[版本与价格](https://www.nocobase.com/zh-CN/pricing/)和[许可协议](https://www.nocobase.com/zh-CN/license/)。
