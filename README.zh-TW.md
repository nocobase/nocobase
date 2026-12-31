<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="License"></a>
  <a href="https://docs.nocobase.com/zh-CN/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="文件"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="社群論壇"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | 繁體中文 | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**用 AI 開發商務系統，從 NocoBase 開始。**

NocoBase 是用 AI 開發商務系統的開源基礎平台。內建驗證、權限、組織架構、簽核等 30 多項企業級通用功能，讓 Coding Agent 直接站在經過驗證的模組上專注撰寫商業邏輯，交付更快、系統更可靠。

https://github.com/user-attachments/assets/b7631123-7f15-4878-af9f-38646a550b4c

[官網](https://www.nocobase.com/zh-TW/) · [全部特性](https://www.nocobase.com/zh-TW/features/) · [文件](https://docs.nocobase.com/zh-CN/) · [快速開始](#快速開始) · [NocoBase Studio](https://www.nocobase.com/zh-TW/studio/) · [開源應用](https://www.nocobase.com/zh-TW/solutions/) · [版本與價格](https://www.nocobase.com/zh-TW/pricing/) · [社群論壇](https://forum.nocobase.com/)

> 正在尋找 NocoBase 2 無程式碼平台？請參閱 [`2.0` 分支](https://github.com/nocobase/nocobase/tree/2.0) 與 [nocode.nocobase.com](https://nocode.nocobase.com/)。

## 為什麼從 NocoBase 開始

**AI 寫程式很快，但可靠的商務系統不能每次都從零開始。**

- **複雜的通用功能很難從零做好**

  驗證、細部權限、簽核和組織架構邊界多、容錯低。靠 AI 從零做出企業級功能和管理介面難度很高，隱藏漏洞也難以逐一驗證。NocoBase 將這些模組沉澱為持續維護的開源基礎平台，讓 Coding Agent 專心撰寫你的業務程式碼。

- **換人或換模型，架構容易偏離**

  不同開發者、不同模型各有寫法，系統改過幾輪就容易結構失控，難以回歸測試，也難以交接維護。NocoBase 提供統一的專案結構、`AGENTS.md` 開發規範與隨版本同步的 Skills，換人、換模型架構依然一致。

- **業務擴大後，臨時架構難以延伸**

  系統從單一應用成長為跨部門、多應用或多客戶交付時，臨時拼湊的架構往往只能推倒重來。NocoBase 原生支援依頁面或介面局部接管原始碼（`eject`），以及多入口網站、多應用、多租戶與叢集高可用，能隨業務自然演進。

所有業務原始碼都保留在你自己的 Git 倉庫中，上線後獨立運行，不依賴開發時的編碼工具，也不依賴 Studio。

## 30 多項企業級功能，開箱即用

| 分組             | 內建能力                                                                                                                                                                                                                                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **身分與權限**   | [驗證與登入](https://www.nocobase.com/zh-TW/features/authentication/)（OIDC、社群登入、LDAP、2FA、通行密鑰、API 金鑰）、[角色與細部權限](https://www.nocobase.com/zh-TW/features/permissions/)（頁面、操作、資料列與欄位）、[組織架構](https://www.nocobase.com/zh-TW/features/organization/)、[稽核日誌](https://www.nocobase.com/zh-TW/features/audit/) |
| **流程與協作**   | [簽核](https://www.nocobase.com/zh-TW/features/approvals/)（程式碼定義與線上設計器、會簽、委託與 Agent 預審）、[業務流轉](https://www.nocobase.com/zh-TW/features/lifecycles/)、[通知](https://www.nocobase.com/zh-TW/features/notifications/)（站內信、郵件、簡訊、飛書、釘釘、Web Push）、[信箱](https://www.nocobase.com/zh-TW/features/mail/)         |
| **資料與檔案**   | [資料庫](https://www.nocobase.com/zh-TW/features/database/)（多資料庫連線、版本化遷移與還原）、[檔案儲存](https://www.nocobase.com/zh-TW/features/storage/)（地端與 S3/OSS、線上預覽、記錄級權限）、[範本列印](https://www.nocobase.com/zh-TW/features/printing/)（Word / Excel / PPT）                                                                   |
| **AI**           | [業務 Agent](https://www.nocobase.com/zh-TW/features/agents/)（雲端與地端模型、權限繼承、關鍵操作人工確認）、[知識庫](https://www.nocobase.com/zh-TW/features/knowledge/)（版本與審閱、全文與語意檢索、引用原文）                                                                                                                                         |
| **開發與擴充**   | [Agent 友善的工程](https://www.nocobase.com/zh-TW/features/agent-ready/)（統一結構、規範、Skills 與 CLI）、[外掛與局部接管](https://www.nocobase.com/zh-TW/features/plugins/)（依頁面或介面 `eject`）、[背景工作與訊息](https://www.nocobase.com/zh-TW/features/jobs/)（排程任務、持久化佇列、交易訊息）                                                  |
| **多應用與維運** | [部署與升級](https://www.nocobase.com/zh-TW/features/deployment/)（標準化升級與自動還原）、[多入口網站與多應用](https://www.nocobase.com/zh-TW/features/multi-app/)、[多租戶](https://www.nocobase.com/zh-TW/features/multi-tenant/)、[叢集高可用](https://www.nocobase.com/zh-TW/features/high-availability/)                                            |

**不綁定開發工具、模型和資料庫：**

- **Coding Agent**：Claude Code、Codex、OpenCode、Cursor 等 20+ 種主流編碼工具
- **大模型**：Claude、GPT、Gemini、DeepSeek、Qwen、Kimi、GLM、Ollama 地端模型及任何 OpenAI 相容介面
- **資料庫**：PostgreSQL、MySQL、SQL Server、Oracle、SQLite，以及達夢、人大金倉、OceanBase

## 快速開始

需要 **Node.js 24+**、**pnpm 11.11+** 與 Git；Windows 使用者請使用 WSL（Ubuntu）。以下預設使用 SQLite 啟動，不需額外安裝資料庫伺服器。

### 1. 建立並啟動應用

**使用 Coding Agent（推薦）：** 在空目錄開啟 Claude Code、Codex、Cursor、OpenCode 等任意 Coding Agent，直接貼上以下提示詞：

```text
請閱讀 https://docs.nocobase.com/zh-CN/manual/start/create-and-start/ ，依文件在目前空目錄建立一個本地開發用的 NocoBase 3 應用（使用預設範本與 SQLite），啟動後告訴我網址與首次登入帳號。
```

<details>
<summary>或透過終端機指令手動建立</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. 登入並打造第一個業務功能

開啟終端機或 Agent 回傳的網址（例如 `http://127.0.0.1:13000/main/`，請保留結尾的 `/main/`），使用預設管理員帳號登入：帳號 `nocobase`，密碼 `admin123`。

接著在專案根目錄，直接向 Coding Agent 描述業務需求：

```text
幫我做客戶管理。客戶有名稱、聯絡方式、備註、負責業務、下次跟進日期，狀態分為潛在、跟進中、已成交。
可以新增、檢視、編輯、刪除客戶，依名稱搜尋、依狀態篩選。
業務主管管理全部客戶；業務只能檢視自己負責的客戶並更新狀態；唯讀使用者可檢視全部客戶但不能修改。
```

你只需說明業務規則。Coding Agent 會依專案內建的 Skills，在統一架構上完成資料庫遷移、API 路由、權限規則、頁面與測試。更多資料庫設定與正式環境部署（Docker / PM2）請見[快速開始文件](https://docs.nocobase.com/zh-CN/manual/start/create-and-start/)。

## 技術棧與專案結構

NocoBase 採用標準的 TypeScript 全端技術棧，沒有專有腳本語言或專有設定中繼資料：

- **後端**：Node.js 24+、TypeScript、Hono、Better Auth、`@nocobase/db`（基於 Knex 的統一資料存取與版本化遷移層）
- **前端**：React、Vite、Tailwind CSS、Base UI / shadcn（`ui-library`）、TanStack Table / Query、React Router、React Hook Form、ECharts、TipTap、React Flow
- **品質與部署**：Vitest、Playwright、Oxlint、Prettier、Docker、PM2、`@nocobase/app-installer`

新建立的應用具備清晰的目錄結構，人與 Coding Agent 都能立即上手：

```text
my-app/
├── AGENTS.md                 # Coding Agent 自動載入的專案架構與開發規範
├── .agents/skills/           # 隨 NocoBase 版本同步的開發、外掛、升級與部署技能
├── client/                   # React 頁面、元件、多語系與佈景主題
├── server/                   # Hono API 路由、商業邏輯與外掛
├── database/                 # 資料庫遷移與初始資料（歷史遷移不可修改）
├── cli/                      # 應用自訂命令列指令
└── tests/                    # 單元測試、API 權限測試與 Playwright 瀏覽器測試
```

版本升級時，透過 `pnpm nocobase skills sync` 同步最新技能並合併範本更新，不會覆蓋你的業務程式碼與已執行的遷移。

<details>
<summary>查看本倉庫的目錄結構</summary>

| 目錄                  | 說明                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/app/`       | 應用執行時期（`app-server`、`app-client`、`app-cli`、`app-skills`、`app-websocket`、`app-host`、`agent-runner`）                                                               |
| `packages/plugins/`   | 產品功能外掛（驗證、授權、組織、簽核、檔案、通知、信箱、排程、Agent、知識庫、發布管理等）                                                                                      |
| `packages/libs/`      | 獨立基礎函式庫（`db` 與多資料庫方言、`lifecycle`、`authorization`、`secrets`、`audit`、`queue`、`jobs`、`message-broker`、`realtime`、`drive`、`i18n`、`mailer`、`backup` 等） |
| `packages/templates/` | `create-app` 使用的應用範本（`app-template-default`）                                                                                                                          |
| `packages/examples/`  | 示範各項基礎能力用法的參考範例外掛                                                                                                                                             |
| `packages/tools/`     | 腳手架、測試、安裝部署與建置工具（`create-app`、`create-plugin`、`app-installer`、`app-testing`、`dev-config`）                                                                |
| `ui-library/`         | 基於 Tailwind CSS 與 Base UI / shadcn 的 React UI 元件庫                                                                                                                       |
| `skills/`             | 全域 Agent 技能（`nocobase-create-app`、`nocobase-app-installer`、`nocobase-app-plugin-development`）                                                                          |

</details>

## NocoBase Studio 與開源應用

你可以只使用本倉庫的 NocoBase 基礎平台獨立開發、部署並長期運行業務系統。需要進一步擴展時，還可搭配：

- **[NocoBase Studio](https://www.nocobase.com/zh-TW/studio/)** — 企業統一部署的 AI 應用開發與交付平台，可依需求採用。IT 一次設定好環境、權限、品質標準與發布策略，各部門便能在電腦或手機上用工作語言提需求、驗收並自動上線；多台裝置上的編碼工具 24 小時並行推進，內建自動測試與跨模型審查。即使停用 Studio，已上線的業務系統仍獨立運作。請參閱 [Studio 快速安裝](https://docs.nocobase.com/zh-CN/studio/setup/)。
- **[NocoBase Apps](https://www.nocobase.com/zh-TW/solutions/)** — 基於 NocoBase 打造的開源商務應用，AI 驅動、開箱即用，也可用編碼工具或 Studio 繼續客製化：
  - [NocoCRM](https://www.nocobase.com/zh-TW/solution-crm/)（銷售與客戶管理）
  - [NocoITAM](https://www.nocobase.com/zh-TW/solution-itam/)（IT 資產管理）
  - [NocoSupport](https://www.nocobase.com/zh-TW/solution-support/)（客戶支援與工單）
  - [NocoReach](https://www.nocobase.com/zh-CN/solution-reach/)（內容與成長）

## 版本、社群與授權

NocoBase 社群版依 [NocoBase 授權協議](./LICENSE.txt) 開源免費，不限人數與應用數量，可直接用於企業內部正式環境與客戶商業交付。需要視覺化簽核、企業帳號整合、多租戶、叢集高可用或官方支援時，專業版與企業版提供一次買斷、永久授權方案。詳情請參閱[版本與價格](https://www.nocobase.com/zh-TW/pricing/)與[授權協議](https://www.nocobase.com/zh-CN/license/)。

- **文件**：[docs.nocobase.com/zh-CN/](https://docs.nocobase.com/zh-CN/)
- **社群討論**：[forum.nocobase.com](https://forum.nocobase.com/)
- **問題回報**：[GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **參與貢獻**：修改本倉庫前請先閱讀 [AGENTS.md](./AGENTS.md)
