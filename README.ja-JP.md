<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="ライセンス"></a>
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

**AI + NocoBase。信頼できる業務システムを構築する。**

NocoBase は、企業が AI とともに業務システムを構築・運用するためのオープンソースプラットフォームです。人が要件を定義して意思決定を行い、エージェントがコードを書いて実行し、NocoBase がシステムの信頼性とプロセスの統制を支えます。

このリポジトリは、AI 開発向けに設計されたオープンソースのアプリケーション基盤 **NocoBase Core** のソースコードです。新しいアプリを初期化するだけで、30 以上のすぐに使える共通機能、一貫したアーキテクチャ、組み込みの AI 機能が整うため、コーディングエージェントは自社の業務ロジックに専念でき、リリースしたシステムは独立して稼働します。

https://github.com/user-attachments/assets/2937ab72-9a33-4bb1-ba46-73901ce1d12a

[公式サイト](https://www.nocobase.com/ja-JP/) · [Core 概要](https://www.nocobase.com/ja-JP/core/) · [ドキュメント](https://docs.nocobase.com/ja-JP/) · [クイックスタート](#クイックスタート) · [Studio](https://www.nocobase.com/ja-JP/studio/) · [オープンソースアプリ](https://www.nocobase.com/ja-JP/solutions/) · [コミュニティ](https://forum.nocobase.com/)

> NocoBase 2 ノーコードプラットフォームをお探しですか？[`2.0` ブランチ](https://github.com/nocobase/nocobase/tree/2.0) と [nocode.nocobase.com](https://nocode.nocobase.com/) をご覧ください。

## なぜ NocoBase Core なのか

**AI はコードを速く書けます。それでも、信頼できる業務システムをつくるのは簡単ではありません。**

すでに Claude Code、Codex、Cursor、OpenCode、Antigravity で開発しているチームでも、高速なコード生成を本番の業務システムへつなげる過程では、次の 3 つのエンジニアリング課題が繰り返し発生します。

- **基盤モジュールを毎回ゼロから作り直すことになる**

  権限管理、認証、ワークフローエンジン、承認、ファイルストレージといった基盤モジュールは複雑でエッジケースが多く、プロジェクトごとに AI でゼロから生成すると検証コストが大きく膨らみます。**NocoBase Core** は実績のある 30 以上の共通機能を標準で提供し継続的に保守しているため、コーディングエージェントは業務ロジックだけを書けばよく、テストも独自機能に集中できます。

- **アーキテクチャが徐々に崩れて制御不能になる**

  担当者やモデル、さらにはセッションが変わるたびに、AI はその場に応じた異なる実装を選びがちで、コードベースは時間とともに保守しにくくなります。**NocoBase Core** は統一されたプロジェクト構造、`AGENTS.md` のアーキテクチャ規約、アップグレードに合わせて同期されるバージョン管理済みの開発 Skills を同梱しており、長期にわたってシステムの一貫性を保てます。

- **汎用 AI アシスタントは業務システムの外側にとどまる**

  独立した AI アシスタントは稼働中の業務データへ安全にアクセスできず、権限範囲や監査記録も持たないため、質問に答えるだけで実務を処理できません。**NocoBase Core** はモデルサービス、業務エージェントのオーケストレーション、バージョン管理された AI ナレッジベースを内蔵しており、業務エージェントが所有者の権限のもとでアプリ内から 24 時間業務を処理し、重要な操作では人に確認を求めます。

業務のソースコードはすべて自社の Git リポジトリに置かれ、リリース後のアプリはプラットフォームに縛られず独立して稼働します。

## クイックスタート

Node.js 24 以降と pnpm 11 が必要です。Windows 環境では WSL を使用してください。以下の手順ではデフォルトで SQLite を使用するため、別途データベースサーバーを用意する必要はありません。

### 1. アプリを作成して起動する

**コーディングエージェントを使う（推奨）：** 空のディレクトリで Claude Code、Codex、Cursor、OpenCode、Antigravity などのコーディングエージェントを開き、次のプロンプトを送信します。

```text
https://docs.nocobase.com/ja-JP/getting-started/develop-your-first-app/ を読み、デフォルトテンプレートと SQLite を使って、この空のディレクトリにローカル開発用の NocoBase 3 アプリを作成してください。起動したら、ローカル URL と初期ログイン情報を教えてください。
```

<details>
<summary>またはターミナルから手動で作成する</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. サインインする

コーディングエージェントが返した URL、または `pnpm dev` が表示する `Local:` の URL（例：`http://127.0.0.1:13000/main/`）をブラウザで開き、デフォルトの管理者アカウント（ユーザー名 `nocobase`、パスワード `admin123`）でサインインします。

サインインすると、ホーム画面に Core の組み込み機能とそのままコピーして使えるスタータープロンプトが表示されます。

![NocoBase Core ホーム画面](https://github.com/user-attachments/assets/62048a51-476d-4479-bd6c-f5ba13a6d0b0)

左下のサイドバーから **System settings**（システム設定）を開くと、ユーザーとロール権限、ログイン方式、ワークフロー、通知、AI モデルサービス、ファイルストレージ、データベースエクスプローラー、プラグインなど、すぐに使える標準機能を確認できます。

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/171e041d-f712-41b6-9925-1307b1e437b2" alt="ロールと権限"><br>
      <sub><b>ロールと権限</b>：ページ・操作・データアクセスの制御ルール</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/94bcc4b4-5073-409e-8416-3db140052a3d" alt="認証"><br>
      <sub><b>認証</b>：パスワード、CLI ログイン、API キー、OIDC SSO、2FA、パスキー</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/3084f9dd-0408-4a2e-b64e-ac2b335fd95b" alt="モデルサービス"><br>
      <sub><b>モデルサービス</b>：クラウドモデルとローカルモデルを単一インターフェースで統合</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/80933e77-c4cd-430a-bc55-ae40736ad24f" alt="プラグイン"><br>
      <sub><b>プラグイン</b>：CLI で有効化・管理できるモジュール式の共通機能</sub>
    </td>
  </tr>
</table>

### 3. 最初の業務機能を構築する

アプリのルートディレクトリで、コーディングエージェントに業務要件を送ります。

```text
顧客管理機能を作ってください。顧客には名前、連絡先、メモ、担当営業、次回フォロー日、ステータス（見込み、進行中、受注）があります。
ユーザーは顧客の作成・閲覧・編集・削除、名前での検索、ステータスでの絞り込みができます。
営業マネージャーはすべての顧客を管理でき、営業担当は自分が担当する顧客のみ閲覧してステータスを更新でき、閲覧専用ユーザーはすべての顧客を閲覧できますが変更はできません。
```

記述するのは業務ルールだけです。コーディングエージェントは Core に同期された Skills を使い、データベースマイグレーション、API ルート、ロールベースの権限、UI ページ、多言語対応、テストを一貫したアーキテクチャの上で構築します。

PostgreSQL、MySQL、SQL Server、Oracle の利用や、Docker・PM2 を使った本番デプロイについては、[クイックスタートガイド](https://docs.nocobase.com/ja-JP/getting-started/develop-your-first-app/)をご覧ください。

## NocoBase Core の比較

| 比較項目                   | コーディングツール単体（バイブコーディング）                               | 従来のローコードプラットフォーム                            | NocoBase Core + コーディングツール                                                       |
| -------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **基盤モジュール**         | 権限、認証、ワークフロー、承認をプロジェクトごとに AI がゼロから再構築する | 事前構築モジュールはあるが独自のランタイム設定に依存する    | 実績のある 30 以上のオープンソース基盤機能を標準搭載し継続的に保守                       |
| **長期的なアーキテクチャ** | 担当者やモデル、セッションが変わるたびに構造がぶれる                       | 定義済みスキーマや拡張制約に縛られる                        | 統一されたプロジェクト構造、`AGENTS.md` 規約、Core に同梱されたバージョン管理済み Skills |
| **機能の拡張上限**         | 高いが、複雑なシステムほどエンジニアリング保守コストが急増する             | 複雑な業務ルール、独自 UI、深い外部連携で回避策が必要になる | 標準の TypeScript ソースコードで独自仕様による上限がない                                 |
| **コード所有権と実行環境** | ソースコードは自社所有                                                     | 独自のメタデータとプラットフォーム実行環境に依存する        | 業務ソースコードは自社 Git リポジトリで管理し、リリース後は独立稼働                      |
| **日々の AI 業務運用**     | モデル連携、エージェント権限、監査ログをすべて自前実装する必要がある       | 人が手動で操作する従来型ソフトウェアにとどまる              | モデルサービス、所有者権限で動く業務エージェント、AI ナレッジベースを標準内蔵            |

## Core に含まれる機能

初期化したすべてのアプリには、このリポジトリのモジュール式パッケージとプラグインによって提供される次の共通機能が最初から組み込まれています。

| 領域                             | 含まれる共通機能                                                                                                                                                                                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **ユーザーとアクセス制御**       | サインインとセッション（パスワード、パスワードリセット、OIDC、エンタープライズ SSO、2FA、パスキー、Better Auth ベースの CLI デバイスログイン）、ユーザー管理、ページおよび操作の RBAC、データアクセスルール（既定スコープ・共有ルール・制限ルール）、API キー、ワンタイム認証コード                                |
| **データとファイル**             | SQLite・PostgreSQL・MySQL・SQL Server・Oracle 対応のデータモデルとマイグレーション（`@nocobase/db`）、読み取り専用データベースエクスプローラー、アップロード・プレビュー・ACL 対応ファイルストレージ、Office テンプレート印刷、ローカル文書テキスト抽出、データベースとファイルのバックアップおよび復元            |
| **ワークフローと自動化**         | 監査履歴付きの宣言的レコードライフサイクルと多段階承認、スケジュールジョブ、永続キューと定期ジョブ（インプロセスまたは BullMQ）、トランザクショナルメッセージブローカー（Outbox/Inbox）、同時実行ロック                                                                                                            |
| **メッセージングとリアルタイム** | 配信ログ付き通知ランタイム、認証済みアプリ内受信トレイ、標準チャネル（SMTP、Resend、Feishu、DingTalk）、ブラウザ Web Push、再開可能なメールボックス同期・送信、認可付き WebSocket リアルタイムトピック                                                                                                             |
| **組み込み AI**                  | クラウド・ローカルホスト対応の統合モデルサービス、所有者権限のもとで動作する業務エージェントのオーケストレーションと実行履歴、検索・改訂提案機能を備えたバージョン管理 Markdown AI ナレッジベース、Agent Client Protocol（ACP）セッション                                                                          |
| **UI・運用・開発者体験**         | 再利用可能なページフレームワークと UI コンポーネントライブラリ（データテーブル、フロー図、リッチテキスト、チャート、ライト／ダークテーマ）、多言語 i18n、バージョン管理された AES-256-GCM シークレット暗号化とローテーション、リクエスト監査ログ、キャッシュ、デモモード、CLI によるビルド・デプロイ・ロールバック |

<details>
<summary>リポジトリ構造を見る</summary>

| ディレクトリ          | 内容                                                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | アプリケーションランタイム（`app-server`、`app-client`、`app-cli`、`app-skills`、`app-websocket`、`app-host`、`agent-runner`）                                                                           |
| `packages/plugins/`   | 機能プラグイン（認証、認可、ユーザー、ファイル、通知、メール、スケジューラ、エージェント、ナレッジ、リリース管理など）                                                                                   |
| `packages/libs/`      | スタンドアロンライブラリ（`db` と 5 種類の SQL ダイアレクト、`lifecycle`、`authorization`、`secrets`、`audit`、`queue`、`jobs`、`message-broker`、`realtime`、`drive`、`i18n`、`mailer`、`backup` など） |
| `packages/templates/` | `create-app` が生成する実行可能なスターターテンプレート（`app-template-default`）                                                                                                                        |
| `packages/examples/`  | 各 Core 共通機能の使い方を示すリファレンスプラグイン                                                                                                                                                     |
| `packages/tools/`     | スキャフォールディング、テスト、デプロイ、ビルド用ツール（`create-app`、`create-plugin`、`app-installer`、`app-testing`、`dev-config`）                                                                  |
| `ui-library/`         | Tailwind CSS と Base UI / shadcn で構築された共通 React UI コンポーネントレジストリ                                                                                                                      |
| `skills/`             | グローバルエージェント Skills（`nocobase-create-app`、`nocobase-app-installer`、`nocobase-app-plugin-development`）                                                                                      |

</details>

## アーキテクチャと技術スタック

Core は広く使われている標準的な TypeScript スタック上に構築されており、独自言語やメタデータによるロックインはありません。

- **バックエンド**：Node.js 24+、TypeScript、Hono、Better Auth、`@nocobase/db`（SQLite、PostgreSQL、MySQL、SQL Server、Oracle 対応の Knex ベースクエリ・マイグレーション層）
- **フロントエンド**：React、Vite、Tailwind CSS、Base UI / shadcn（`ui-library`）、TanStack Table / Query、React Router、React Hook Form、ECharts、TipTap、React Flow
- **品質とデプロイ**：Vitest、Playwright、Oxlint、Prettier、Docker、PM2、`@nocobase/app-installer`

生成されるアプリはすべて、人にもコーディングエージェントにも見通しのよい単一のディレクトリ構成で始まります。

```text
my-app/
├── AGENTS.md                 # コーディングエージェントが読み込むアーキテクチャ規約
├── .agents/skills/           # バージョン管理された Core 開発・プラグイン・アップグレード・デプロイ用 Skills
├── client/                   # React ページ、コンポーネント、ロケール、テーマ
├── server/                   # Hono API ルート、業務ロジック、プラグイン
├── database/                 # スキーママイグレーションとシード（履歴は不変）
├── cli/                      # アプリ固有の CLI コマンド
└── tests/                    # 単体テスト、API 権限テスト、Playwright ブラウザテスト
```

Core の新バージョンがリリースされたら、`pnpm nocobase skills sync` で同梱 Skills を最新化し、`nocobase-app-upgrade` スキルを使って業務コードや実行済みマイグレーションを上書きすることなくテンプレート更新をマージできます。

## NocoBase プラットフォームへの拡張

まずは Core 単体で業務アプリを本番稼働させることができます。複数チームへの展開や完成済みアプリからの立ち上げが必要になったときは、NocoBase プラットフォームの他コンポーネントとスムーズに連携できます。

- **[NocoBase Studio](https://www.nocobase.com/ja-JP/studio/)**（チーム開発ワークベンチ）

  プロジェクトが増えてチーム協働、ガバナンス、自動品質ゲートが必要になったら、Studio が個人の PC やチームサーバー上の Claude Code、Codex、OpenCode などのコーディングツールをひとつの 24 時間稼働エージェントチームに統合します。業務担当者やテックリードは PC やモバイルから要望を出し、稼働中のテスト環境を確認してリリースを承認できます。Studio Community Edition は無料で始められ、リリース済みの Core アプリはリクエスト経路に Studio を挟まず独立稼働します。

- **[NocoBase Solution](https://www.nocobase.com/ja-JP/solutions/)**（オープンソース業務アプリ）

  NocoCRM、NocoITAM、NocoReach をはじめ、Core 上に構築された無料のオープンソース業務アプリ群です。定型業務は業務エージェントが担い、重要な判断は人が行います。インストールしてすぐ使い始めることも、手元のコーディングツールや Studio でカスタマイズすることもできます。

## コミュニティ・貢献・ライセンス

- 質問や知見の共有は[コミュニティフォーラム](https://forum.nocobase.com/)をご利用ください。
- 再現可能な不具合報告や改善提案は [GitHub Issues](https://github.com/nocobase/nocobase/issues) にお寄せください。
- セットアップ手順、機能リファレンス、チュートリアルは[ドキュメント](https://docs.nocobase.com/ja-JP/)をご覧ください。

貢献を歓迎します。このリポジトリに変更を加える前に、[AGENTS.md](./AGENTS.md) と関連する開発ガイドをお読みください。

NocoBase Core は [NocoBase ライセンス契約](./LICENSE.txt) のもとで無料かつオープンソースとして提供されており、本番運用や顧客納品に利用できます。Community、Professional、Enterprise の各エディションの詳細は[エディションと価格](https://www.nocobase.com/ja-JP/pricing/)および[ライセンス](https://www.nocobase.com/ja-JP/license/)をご覧ください。
