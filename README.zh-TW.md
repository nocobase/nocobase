<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="授權條款"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="文件"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="社群論壇"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | 繁體中文 | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**AI + NocoBase，打造可靠的業務系統。**

NocoBase 是企業以 AI 開發和運行業務系統的開源平台。人提需求、做決策；Agent 寫程式、做執行；NocoBase 確保系統可靠、過程可控。

本儲存庫是 **NocoBase Core**（開源應用基礎平台）的原始碼。初始化新應用程式即具備 30 多項開箱即用的基礎能力、統一架構與內建 AI 能力，讓 Coding Agent 專心撰寫業務邏輯，搭配你熟悉的 Claude Code、Codex、Cursor、OpenCode、Antigravity 等開發工具即可獨立起步，系統發布後也能獨立運行。

https://github.com/user-attachments/assets/e5f41caa-00b9-4782-bb3b-e4f1eb7e4eaa

[官網](https://www.nocobase.com/zh-TW/) · [Core 介紹](https://www.nocobase.com/zh-TW/core/) · [文件](https://docs.nocobase.com/) · [快速開始](#快速開始) · [NocoBase Studio](https://www.nocobase.com/zh-TW/studio/) · [開源應用](https://www.nocobase.com/zh-TW/solutions/) · [社群論壇](https://forum.nocobase.com/)

> 正在尋找 NocoBase 2 無程式碼平台？請參閱 [`2.0` 分支](https://github.com/nocobase/nocobase/tree/2.0) 與 [nocode.nocobase.com](https://nocode.nocobase.com/)。

## 為什麼需要 NocoBase Core

**AI 寫程式很快，但打造可靠的業務系統依然不簡單。**

即使團隊已經在使用 Claude Code、Codex、Cursor、OpenCode 或 Antigravity 進行開發，程式碼產出很快，但真正要上線正式業務系統時，依然會遇到三個避不開的工程問題：

- **底層能力每個專案都要從零打造**

  權限、登入驗證、工作流程引擎、簽核、檔案儲存等底層模組設計難度高、邊界情況多，每個專案都讓 AI 從零生成不僅耗時，也很難逐一驗證。**NocoBase Core** 內建 30 多項現成基礎能力並持續維護升級，Coding Agent 只需撰寫你的業務原始碼，測試與安全審查也能聚焦在新寫的業務部分。

- **換人、換模型後架構隨機漂移**

  換開發者、換大型語言模型，甚至只換一個對話工作階段，AI 都可能即興發揮出不同寫法，系統越做越難維護。**NocoBase Core** 提供統一的專案結構、`AGENTS.md` 開發規範與隨版本同步的開發技能，讓不同的人與模型寫出來的程式碼始終維持同一套架構，長期穩定迭代。

- **通用 AI 助手游離在業務系統之外，無法真正參與日常業務**

  獨立的 AI 助手讀不到受控的業務資料，也缺少權限繼承與稽核紀錄，只能回答問題而不能處理具體事務。**NocoBase Core** 內建模型服務、業務 Agent 調度與版本化 AI 知識庫，讓業務 Agent 直接在應用程式內運作，繼承負責人的權限 24 小時處理日常事務，並在關鍵操作時請人確認。

所有業務原始碼都保存在你自己的 Git 儲存庫中，發布後獨立運行，沒有平台鎖定。

## 快速開始

需要 Node.js 24+ 和 pnpm 11，Windows 使用者請使用 WSL。以下範例預設使用 SQLite，無需另外安裝資料庫服務。

### 1. 建立並啟動應用程式

**使用 Coding Agent（推薦）：** 在空目錄中開啟 Claude Code、Codex、Cursor、OpenCode、Antigravity 等任意 Coding Agent，直接傳送下面這段提示詞：

```text
請閱讀 https://docs.nocobase.com/getting-started/develop-your-first-app/ ，依照文件在目前的空目錄建立一個本地開發用的 NocoBase 3 應用程式（使用預設範本和 SQLite），啟動後告訴我本機網址和初始登入帳號密碼。
```

<details>
<summary>或透過終端機命令列手動建立</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. 登入應用程式

在瀏覽器中開啟 Coding Agent 回傳的網址（或 `pnpm dev` 輸出的 `Local:` 網址，例如 `http://127.0.0.1:13000/main/`），使用預設管理員帳號登入：使用者名稱 `nocobase`，密碼 `admin123`。

登入後，首頁直接列出 Core 的內建基礎能力與可複製的起步提示詞：

![NocoBase Core 首頁](https://github.com/user-attachments/assets/b87be443-627e-4132-afd9-6db90ccbee05)

點擊左下角 **系統設定**，即可檢視開箱即用的各項基礎能力，涵蓋使用者與角色權限、登入驗證、流程管理、通知、AI 模型服務、檔案儲存、資料庫瀏覽器與外掛等：

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/471133c8-f4aa-40f3-9996-37d7eaac8b22" alt="角色與權限"><br>
      <sub><b>角色與權限</b>：頁面、操作與資料存取權限規則</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/5884c64d-c91f-4a12-85e5-2011f5e3f4dd" alt="身份驗證"><br>
      <sub><b>身份驗證</b>：帳號密碼、CLI 登入、API 金鑰、企業 SSO、2FA 與通行金鑰</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/68a10264-1d20-4ad1-8d70-6ff2b82a0b82" alt="模型服務"><br>
      <sub><b>模型服務</b>：統一整合雲端模型與本地部署模型</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/0a6293c4-60d2-428e-a491-d46c5d949d1c" alt="外掛管理"><br>
      <sub><b>外掛</b>：開箱即用的模組化基礎能力，透過 CLI 管理</sub>
    </td>
  </tr>
</table>

### 3. 提出第一個業務需求

在應用程式根目錄下，向 Coding Agent 傳送一條實際的業務需求：

```text
幫我做客戶管理。客戶有名稱、聯絡方式、備註、負責業務、下次跟進日期，狀態分為潛在、跟進中、已成交。
可以新增、檢視、編輯、刪除客戶，按名稱搜尋，按狀態篩選。
業務主管管理全部客戶；業務只能檢視自己負責的客戶並更新狀態；唯讀使用者可以檢視全部客戶，但不能修改。
```

需求只需描述業務規則。Coding Agent 會依據專案同步的 Skills，在統一架構上自動完成資料庫遷移、API 路由、角色權限控管、介面頁面、多語系文案與測試驗證。

如需連接 PostgreSQL、MySQL、SQL Server、Oracle，或使用 Docker、PM2 部署至正式環境，請參閱[快速開始文件](https://docs.nocobase.com/getting-started/develop-your-first-app/)。

## 與純 Vibe Coding、傳統低程式碼平台的比較

| 比較面向             | 只用開發工具（Vibe Coding）                                              | 傳統低程式碼平台                                     | NocoBase Core + 開發工具                                             |
| -------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------- |
| **基礎能力**         | 權限、驗證、工作流程、簽核等底層模組每個專案由 AI 從零生成，難以確保可靠 | 提供預設模組，但綁定專有執行環境與設定機制           | 內建 30 多項現成開源基礎能力並持續維護升級，Agent 只需撰寫業務邏輯   |
| **架構與長期迭代**   | 換人、換模型、換對話時 AI 容易即興發揮，架構逐漸漂移                     | 受限於平台預設資料模型與擴充規則                     | 統一專案結構、`AGENTS.md` 規範與隨版本同步的開發技能，可長期穩定迭代 |
| **能力上限**         | 上限高，但複雜系統的工程維護成本快速攀升                                 | 遇到複雜業務規則、客製互動或深度整合時容易受限       | 產出標準 TypeScript 原始碼，依標準工程方式實作，沒有專有架構限制     |
| **程式碼歸屬與運行** | 原始碼歸自己所有                                                         | 依賴平台執行環境與專有設定中繼資料，難以脫離平台遷移 | 業務原始碼保存在自己的 Git 儲存庫中，發布後獨立運行，無平台鎖定      |
| **日常 AI 業務運行** | 模型整合、業務 Agent 權限繼承與稽核紀錄都需要自行開發                    | 建置出來的仍是仰賴人工操作的傳統系統                 | 原生內建模型服務、依負責人權限執行的業務 Agent 與 AI 知識庫          |

## Core 內建的 30 多項基礎能力

初始化新應用程式後，以下基礎能力開箱即用，由本儲存庫的模組化外掛與獨立函式庫提供支援：

| 模組分類                 | 內建基礎能力                                                                                                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **使用者與權限**         | 登入驗證與工作階段（密碼、重設密碼、OIDC、企業 SSO、兩步驟驗證 2FA、Passkeys、CLI 裝置登入，基於 Better Auth）、使用者管理、頁面與操作 RBAC 權限、資料存取規則（預設存取範圍、共用規則、限制規則）、API 金鑰、一次性驗證碼 |
| **資料與檔案**           | 資料模型與遷移（`@nocobase/db`，支援 SQLite、PostgreSQL、MySQL、SQL Server、Oracle）、唯讀資料庫瀏覽器、檔案上傳儲存與預覽及 ACL 權限、Office 範本列印、本機文件文字擷取、資料庫與檔案備份還原                             |
| **流程與自動化**         | 宣告式紀錄生命週期與多層級簽核（完整流轉與稽核紀錄）、排程任務、持久化任務佇列與週期工作（行程內或 BullMQ）、交易式訊息代理（Outbox/Inbox）、業務併發鎖                                                                    |
| **訊息與即時通訊**       | 通知執行引擎與發送紀錄、站內通知收件匣、多管道發送（SMTP、Resend、飛書、釘釘）、瀏覽器 Web Push、可斷點續傳的信箱同步與收發、具權限驗證的 WebSocket 即時主題推送                                                           |
| **內建 AI 能力**         | 統一模型服務整合（支援雲端模型與本地部署模型，不綁定廠商）、業務 Agent 調度與執行紀錄（繼承負責人權限、關鍵操作請人確認）、版本化 Markdown AI 知識庫（檢索與修訂提案）、Agent Client Protocol（ACP）工作階段               |
| **介面、維運與開發體驗** | 可重複使用的頁面框架與 UI 元件庫（資料表、流程圖、富文本、圖表、淺色/深色主題）、多語系國際化 i18n、版本化 AES-256-GCM 密鑰加密與輪換、請求稽核日誌、快取、展示模式，以及命令列建置、部署與回滾                            |

<details>
<summary>檢視本儲存庫的目錄結構</summary>

| 目錄                  | 說明                                                                                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | 應用程式執行環境（`app-server`、`app-client`、`app-cli`、`app-skills`、`app-websocket`、`app-host`、`agent-runner`）                                                              |
| `packages/plugins/`   | 產品功能外掛（驗證、授權、使用者、檔案、通知、郵件、排程、Agent、知識庫、發布管理等）                                                                                             |
| `packages/libs/`      | 獨立基礎函式庫（`db` 與 5 種資料庫方言、`lifecycle`、`authorization`、`secrets`、`audit`、`queue`、`jobs`、`message-broker`、`realtime`、`drive`、`i18n`、`mailer`、`backup` 等） |
| `packages/templates/` | `create-app` 建立專案使用的完整應用程式範本（`app-template-default`）                                                                                                             |
| `packages/examples/`  | 用於示範各項 Core 基礎能力用法的參考範例外掛                                                                                                                                      |
| `packages/tools/`     | 專案建立、測試、安裝部署與建置工具（`create-app`、`create-plugin`、`app-installer`、`app-testing`、`dev-config`）                                                                 |
| `ui-library/`         | 基於 Tailwind CSS 與 Base UI / shadcn 的共用 React UI 元件庫                                                                                                                      |
| `skills/`             | 全域 Agent 技能（`nocobase-create-app`、`nocobase-app-installer`、`nocobase-app-plugin-development`）                                                                             |

</details>

## 技術架構與專案結構

Core 建構在標準、主流的 TypeScript 技術堆疊之上，沒有專有腳本語言或專有設定中繼資料鎖定：

- **後端**：Node.js 24+、TypeScript、Hono、Better Auth、`@nocobase/db`（基於 Knex 的查詢與遷移層，支援 SQLite、PostgreSQL、MySQL、SQL Server、Oracle）
- **前端**：React、Vite、Tailwind CSS、Base UI / shadcn（`ui-library`）、TanStack Table / Query、React Router、React Hook Form、ECharts、TipTap、React Flow
- **品質與部署**：Vitest、Playwright、Oxlint、Prettier、Docker、PM2、`@nocobase/app-installer`

每個新建立的應用程式都採用一致且清晰的目錄結構，人與 Coding Agent 都能立即上手：

```text
my-app/
├── AGENTS.md                 # Coding Agent 自動載入的專案架構與開發規範
├── .agents/skills/           # 隨 Core 版本同步的開發、外掛、升級與部署技能
├── client/                   # React 頁面、元件、多語系與主題
├── server/                   # Hono API 路由、業務邏輯與外掛
├── database/                 # 資料庫遷移與初始資料（歷史遷移不可修改）
├── cli/                      # 應用程式自訂命令列指令
└── tests/                    # 單元測試、API 權限測試與 Playwright 瀏覽器測試
```

當 Core 發布新版本時，`pnpm nocobase skills sync` 會自動同步最新技能，並可透過 `nocobase-app-upgrade` 技能合併範本更新，不會覆蓋你自己的業務程式碼和已執行的遷移。

## 從 Core 延伸至完整 NocoBase 平台

你可以直接從 NocoBase Core 起步，將業務系統部署上線並獨立運行。當團隊規模擴大，或想從現成業務應用程式出發時，NocoBase 平台的其他部分可以順暢銜接：

- **[NocoBase Studio](https://www.nocobase.com/zh-TW/studio/)**（團隊協作開發工作台）

  當專案變多、需要多人協作、治理把關與自動化品質測試時，Studio 可將個人電腦與團隊伺服器上的 Claude Code、Codex、OpenCode 等開發工具整合成一支 24 小時運作的 Agent 團隊。業務人員與技術負責人可在電腦或手機上提出需求、檢查線上測試環境並核准發布。Studio 社群版免費起步，已發布的 Core 應用程式依然獨立運行，日常請求不會經過 Studio。

- **[NocoBase Solution](https://www.nocobase.com/zh-TW/solutions/)**（開源業務應用）

  基於 Core 打造的一系列免費開源企業業務應用，包含 NocoCRM、NocoITAM、NocoReach 等。業務 Agent 負責大部分日常執行工作，人只做關鍵決策；可直接安裝使用，也能用自己的開發工具或在 Studio 中依需求客製調整。

## 社群、貢獻與授權

- 在[社群論壇](https://forum.nocobase.com/)提問、交流經驗與分享實務做法。
- 透過 [GitHub Issues](https://github.com/nocobase/nocobase/issues) 回報可重現的問題或提出改善建議。
- 閱讀[官方文件](https://docs.nocobase.com/)，取得環境建置指南、功能參考與教學。

歡迎參與貢獻。修改本儲存庫前，請先閱讀 [AGENTS.md](./AGENTS.md) 以及與變更相關的開發指引。

NocoBase Core 依 [NocoBase 授權協議](./LICENSE.txt)開源免費提供，可直接用於正式環境與客戶專案交付。關於社群版、專業版與企業版的詳細說明，請參閱[版本與定價](https://www.nocobase.com/zh-TW/pricing/)與[授權協議](https://www.nocobase.com/zh-TW/license/)。
