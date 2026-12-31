<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="License"></a>
  <a href="https://docs.nocobase.com/ja-JP/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="ドキュメント"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="コミュニティフォーラム"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | 日本語 | <a href="./README.ko-KR.md">한국어</a>
</p>

**AI で開発する。NocoBase から始める。**

NocoBase は、AI で業務システムを開発するためのオープンソース基盤です。認証、権限管理、組織管理、承認など 30 以上の企業向け共通機能をあらかじめ備えており、コーディングエージェントが検証済みモジュールの上で業務ロジックに集中できるため、開発が速く、信頼性の高いシステムに仕上がります。

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[公式サイト](https://www.nocobase.com/ja-JP/) · [機能一覧](https://www.nocobase.com/ja-JP/features/) · [ドキュメント](https://docs.nocobase.com/ja-JP/) · [クイックスタート](#クイックスタート) · [NocoBase Studio](https://www.nocobase.com/ja-JP/studio/) · [オープンソースアプリ](https://www.nocobase.com/ja-JP/solutions/) · [エディションと価格](https://www.nocobase.com/ja-JP/pricing/) · [コミュニティ](https://forum.nocobase.com/)

> ノーコード開発プラットフォーム NocoBase 2 をお探しですか？ [`2.0` ブランチ](https://github.com/nocobase/nocobase/tree/2.0) と [nocode.nocobase.com](https://nocode.nocobase.com/) をご覧ください。

## なぜ NocoBase から始めるのか

**AI はすぐにコードを書けます。基盤まで毎回作り直す必要があるでしょうか。**

- **共通機能をゼロから作るのは難しい**

  認証、細かな権限管理、承認、組織管理には例外ケースが多く、わずかなミスも許されません。企業レベルの機能と管理画面を AI だけでゼロから作り切るのは難しく、隠れた不具合も検証しきれません。NocoBase はこれらを継続的にメンテナンスされるオープンソース基盤として提供するため、コーディングエージェントは業務ロジックの実装に集中できます。

- **担当者やモデルが変わると設計がぶれる**

  開発者やモデルが変わるたびに書き方がばらつくと、改修を重ねるうちに構造が崩れ、回帰テストも引き継ぎも難しくなります。NocoBase は統一されたプロジェクト構成、`AGENTS.md` の開発ルール、バージョンに連動する Skills を備えており、人やモデルが変わっても一貫した設計を維持できます。

- **事業の拡大に仮の設計が追いつかない**

  単一アプリが部門横断、複数アプリ、複数顧客への展開へと広がるにつれ、場当たり的な設計は限界を迎えます。NocoBase は画面・API 単位でのソース引き取り（`eject`）や、マルチポータル、マルチアプリ、マルチテナント、クラスタ高可用性を標準で支えており、作り直さずに成長させられます。

業務ソースコードは自社 Git リポジトリに残り、デプロイ後は開発時のコーディングツールや Studio に依存せず独立して稼働します。

## すぐに使える 30 以上の企業向け機能

| カテゴリ                           | 内蔵機能                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ID とアクセス権限**              | [認証とログイン](https://www.nocobase.com/ja-JP/features/authentication/)（OIDC、ソーシャルログイン、LDAP、2FA、パスキー、API キー）、[ロールと権限](https://www.nocobase.com/ja-JP/features/permissions/)（画面・操作・行レベル・フィールド）、[組織管理](https://www.nocobase.com/ja-JP/features/organization/)、[監査ログ](https://www.nocobase.com/ja-JP/features/audit/)                     |
| **ワークフローとコラボレーション** | [承認](https://www.nocobase.com/ja-JP/features/approvals/)（コード定義・ビジュアルデザイナー、投票、代理承認、エージェント事前確認）、[レコードライフサイクル](https://www.nocobase.com/ja-JP/features/lifecycles/)、[通知](https://www.nocobase.com/ja-JP/features/notifications/)（アプリ内・メール・SMS・Feishu・DingTalk・Web Push）、[メール](https://www.nocobase.com/ja-JP/features/mail/) |
| **データとファイル**               | [データベース](https://www.nocobase.com/ja-JP/features/database/)（マルチ接続、バージョン管理されたマイグレーションとロールバック）、[ファイルストレージ](https://www.nocobase.com/ja-JP/features/storage/)（ローカル・S3/OSS、ブラウザプレビュー、レコード単位の権限）、[テンプレート印刷](https://www.nocobase.com/ja-JP/features/printing/)（Word / Excel / PowerPoint）                       |
| **AI**                             | [業務エージェント](https://www.nocobase.com/ja-JP/features/agents/)（クラウド・ローカルモデル、権限継承、重要操作の人間確認）、[ナレッジベース](https://www.nocobase.com/ja-JP/features/knowledge/)（版管理とレビュー、全文・セマンティック検索、引用元表示）                                                                                                                                     |
| **開発と拡張**                     | [エージェント対応コードベース](https://www.nocobase.com/ja-JP/features/agent-ready/)（統一構成、規約、Skills、CLI）、[プラグインと eject](https://www.nocobase.com/ja-JP/features/plugins/)（画面・API 単位での `eject`）、[ジョブとメッセージング](https://www.nocobase.com/ja-JP/features/jobs/)（スケジュール実行、永続キュー、トランザクションメッセージ）                                    |
| **マルチアプリと運用**             | [デプロイとアップグレード](https://www.nocobase.com/ja-JP/features/deployment/)（標準アップグレードと自動ロールバック）、[マルチポータルとマルチアプリ](https://www.nocobase.com/ja-JP/features/multi-app/)、[マルチテナント](https://www.nocobase.com/ja-JP/features/multi-tenant/)、[クラスタ高可用性](https://www.nocobase.com/ja-JP/features/high-availability/)                              |

**コーディングツール、モデル、データベースに縛られません：**

- **コーディングエージェント**：Claude Code、Codex、OpenCode、Cursor など 20 種類以上
- **モデル**：Claude、GPT、Gemini、DeepSeek、Qwen、Kimi、GLM、Ollama（ローカル）、および任意の OpenAI 互換 API
- **データベース**：PostgreSQL、MySQL、SQL Server、Oracle、SQLite、さらに Dameng、KingbaseES、OceanBase

## クイックスタート

**Node.js 24+**、**pnpm 11.11+**、Git が必要です。Windows では WSL（Ubuntu）をご利用ください。以下の手順は SQLite を使うため、別途データベースサーバーを用意する必要はありません。

### 1. アプリを作成して起動する

**コーディングエージェントを使う（推奨）：** 空のディレクトリで Claude Code、Codex、Cursor、OpenCode などのエージェントを開き、以下を送信してください。

```text
https://docs.nocobase.com/ja-JP/manual/start/create-and-start/ を読み、この空ディレクトリにデフォルトテンプレートと SQLite でローカル開発用の NocoBase 3 アプリを作成して起動してください。完了したらアクセス URL と初期ログイン情報を教えてください。
```

<details>
<summary>またはターミナルから手動で作成する</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. ログインして最初の業務機能を作る

エージェントまたは `pnpm dev` が表示した URL（例：`http://127.0.0.1:13000/main/`、末尾の `/main/` を含めます）をブラウザで開き、デフォルトの管理者アカウント（ユーザー名 `nocobase`、パスワード `admin123`）でログインします。

その後、プロジェクトのルートディレクトリでコーディングエージェントに業務要件を伝えます。

```text
顧客管理機能を作ってください。顧客には名称、連絡先、メモ、担当営業、次回フォロー日、ステータス（見込み・商談中・成約）を持たせます。
顧客の作成・閲覧・編集・削除、名称での検索、ステータスでの絞り込みができるようにしてください。
営業マネージャーは全顧客を管理でき、営業担当は自分が担当する顧客の閲覧とステータス更新のみ可能、閲覧専用ユーザーは全顧客の閲覧のみ可能にしてください。
```

業務ルールを伝えるだけで、コーディングエージェントが組み込みの Skills に沿ってマイグレーション、API、権限、画面、テストを一貫した設計で実装します。他データベースの利用や本番デプロイ（Docker / PM2）は[クイックスタートガイド](https://docs.nocobase.com/ja-JP/manual/start/create-and-start/)をご参照ください。

## 技術スタックとプロジェクト構成

NocoBase は標準的なフルスタック TypeScript で構成されており、独自言語や独自メタデータへのロックインはありません。

- **バックエンド**：Node.js 24+、TypeScript、Hono、Better Auth、`@nocobase/db`（Knex ベースのデータアクセス層とバージョン管理マイグレーション）
- **フロントエンド**：React、Vite、Tailwind CSS、Base UI / shadcn（`ui-library`）、TanStack Table / Query、React Router、React Hook Form、ECharts、TipTap、React Flow
- **品質とデプロイ**：Vitest、Playwright、Oxlint、Prettier、Docker、PM2、`@nocobase/app-installer`

生成されたアプリは、人にもコーディングエージェントにも見通しのよいディレクトリ構成になっています。

```text
my-app/
├── AGENTS.md                 # コーディングエージェントが読み込む設計ルールと規約
├── .agents/skills/           # NocoBase のバージョンに同期する開発・プラグイン・更新・デプロイ用 Skills
├── client/                   # React ページ、コンポーネント、多言語、テーマ
├── server/                   # Hono API ルート、業務ロジック、プラグイン
├── database/                 # スキーママイグレーションとシード（履歴は不変）
├── cli/                      # アプリ固有の CLI コマンド
└── tests/                    # 単体テスト、API 権限テスト、Playwright ブラウザテスト
```

アップグレード時は `pnpm nocobase skills sync` で最新の Skills を同期し、既存の業務コードや実行済みマイグレーションを上書きせずにテンプレート更新を取り込めます。

<details>
<summary>このリポジトリのディレクトリ構成</summary>

| ディレクトリ          | 内容                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | アプリケーションランタイム（`app-server`、`app-client`、`app-cli`、`app-skills`、`app-websocket`、`app-host`、`agent-runner`）                                                  |
| `packages/plugins/`   | 機能プラグイン（認証、権限、組織、承認、ファイル、通知、メール、スケジューラ、エージェント、ナレッジ、リリース管理など）                                                        |
| `packages/libs/`      | 独立ライブラリ（`db` と各 SQL 方言、`lifecycle`、`authorization`、`secrets`、`audit`、`queue`、`jobs`、`message-broker`、`realtime`、`drive`、`i18n`、`mailer`、`backup` など） |
| `packages/templates/` | `create-app` で生成されるスターターテンプレート（`app-template-default`）                                                                                                       |
| `packages/examples/`  | 各内蔵機能の実装例を示すリファレンスプラグイン                                                                                                                                  |
| `packages/tools/`     | スキャフォールディング、テスト、導入、ビルドツール（`create-app`、`create-plugin`、`app-installer`、`app-testing`、`dev-config`）                                               |
| `ui-library/`         | Tailwind CSS と Base UI / shadcn ベースの共通 React UI コンポーネントライブラリ                                                                                                 |
| `skills/`             | グローバルエージェントスキル（`nocobase-create-app`、`nocobase-app-installer`、`nocobase-app-plugin-development`）                                                              |

</details>

## NocoBase Studio とオープンソースアプリ

NocoBase 単体で業務システムを開発・デプロイし、独立して本番運用できます。さらに広げたい場合は、以下と組み合わせて利用できます。

- **[NocoBase Studio](https://www.nocobase.com/ja-JP/studio/)** — 全社で一元導入できる AI アプリ開発・デリバリープラットフォーム（導入は任意）。IT 部門が環境、権限、品質基準、リリース方針を一度整えておけば、各部署が PC やスマートフォンから普段の言葉で要望を出し、テスト環境で確認してそのまま本番リリースできます。自動テストとクロスモデルレビューを備え、Studio を停止してもデプロイ済みアプリは独立して動き続けます。詳しくは [Studio のセットアップ](https://docs.nocobase.com/ja-JP/studio/setup/) をご覧ください。
- **[NocoBase Apps](https://www.nocobase.com/ja-JP/solutions/)** — AI を活用した、すぐに使えるオープンソース業務アプリ。コーディングツールや Studio で自由にカスタマイズできます。
  - [NocoCRM](https://www.nocobase.com/ja-JP/solution-crm/)（営業・顧客管理）
  - [NocoITAM](https://www.nocobase.com/ja-JP/solution-itam/)（IT 資産管理）
  - [NocoSupport](https://www.nocobase.com/ja-JP/solution-support/)（カスタマーサポート・チケット）
  - [NocoReach](https://www.nocobase.com/solution-reach/)（コンテンツ・グロース）

## エディション、コミュニティ、ライセンス

NocoBase Community は [NocoBase ライセンス契約](./LICENSE.txt) のもとでオープンソースかつ無料で提供されており、ユーザー数やアプリ数の制限なく社内本番運用や顧客納品にそのまま使えます。ビジュアル承認、エンタープライズ認証、マルチテナント、クラスタ高可用性、公式サポートが必要な場合は、買い切り型・永久ライセンスの Professional / Enterprise をご用意しています。詳しくは[エディションと価格](https://www.nocobase.com/ja-JP/pricing/)および[ライセンス](https://www.nocobase.com/license/)をご覧ください。

- **ドキュメント**：[docs.nocobase.com/ja-JP/](https://docs.nocobase.com/ja-JP/)
- **コミュニティフォーラム**：[forum.nocobase.com](https://forum.nocobase.com/)
- **バグ報告・機能要望**：[GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **コントリビューション**：変更を加える前に [AGENTS.md](./AGENTS.md) をお読みください
