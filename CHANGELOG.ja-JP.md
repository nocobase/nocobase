# 変更履歴

このファイルには NocoBase 3 の主な変更を、リリースごとに 1 セクションずつ記録します。`nocobase-v3-beta/<日付>.<連番>` はベータ版、`nocobase-v3/<日付>.<連番>` は正式版です。各リリースで公開されたパッケージのバージョンは対応する GitHub Release を、各パッケージ自体の変更はパッケージ内の CHANGELOG.md を参照してください。

## [nocobase-v3-beta/2026-12-11.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-11.1)

### 🎉 新機能

- **[Agent]**
  - Ollama Cloud のモデルサービスを使うチャットエージェントで、設定済みのサービスキーによるウェブ検索が利用できるようになりました。 ([#11960](https://github.com/nocobase/nocobase/pull/11960))
  - Runner で Command Code を有効にすると、コーディング Agent と ACP 個人セッションで利用できます。 ([#11989](https://github.com/nocobase/nocobase/pull/11989))
  - Runner で TRAE CLI を有効にしたり、個人の ACP セッションで使ったりできるようになりました。 ([#11990](https://github.com/nocobase/nocobase/pull/11990))
- **[設定]**
  - ビルド時に設定値を含まないアプリケーション設定ルールのマニフェストを出力し、選択したドライバーに属さない項目を警告します。 ([#11969](https://github.com/nocobase/nocobase/pull/11969))
  - 実行時の設定ストアを追加しました。既定では無効で、デプロイ側で有効にするとアプリの稼働中に対応する設定を保存できます。 ([#11975](https://github.com/nocobase/nocobase/pull/11975))
  - `/api/config` または `config set --target store` で実行中のアプリケーションの設定を表示・変更し、各値の出所と変更が反映されるタイミングを確認し、`config status` で各インスタンスの設定状態を確認できます。実行時設定ストアは既定で無効となっており、`config.store.type: database` で有効化できます。 ([#11981](https://github.com/nocobase/nocobase/pull/11981))
- **[CLI]** サーバーを起動せずに、コマンドラインからアプリの OpenAPI ドキュメントを検証およびエクスポートできます。 ([#11971](https://github.com/nocobase/nocobase/pull/11971))
- **[アプリホスティング]**
  - App Host は設定の変更を適用する前に実行中のアプリで検証し、以前の設定ファイルを戻せるよう保持し、再起動待ちの設定を報告し、単一ホストのアプリが自身を再起動できるようにします。 ([#11980](https://github.com/nocobase/nocobase/pull/11980))
  - App Host の運用担当者は、容量不足時にアイドル状態のアプリを維持し、別のアプリを起動できるか確認できます。 ([#11996](https://github.com/nocobase/nocobase/pull/11996))

### 🚀 改善

- **[Skills]**
  - アプリ開発 Skill のフロントエンド作業は、短い UI ベースラインとページパターンごとの UI リファレンス例から始まり、一つのフロントエンド判定ファイルでページを評価するようになりました。既定テンプレートの lint は、固定の色、他のアイコンライブラリ、状態表示の Badge、ブラウザー標準の検証をチェックします。 ([#11943](https://github.com/nocobase/nocobase/pull/11943))
  - 生成アプリで業務データの読み取りアクセス設定を検査でき、組み込みエージェントは利用できないエンドポイントの理由を説明します。 ([#11967](https://github.com/nocobase/nocobase/pull/11967))
- **[CLI]** OpenAPI コマンドのビジネスアクション修正案が明確になり、ログが簡潔になって、エクスポートのヘルプで稼働中のアプリとセッション Cookie 名を一致させる方法を確認できます。 ([#11977](https://github.com/nocobase/nocobase/pull/11977))
- **[設定]** 保存済みの機密設定を現在の鍵で復号できなくてもアプリケーションは起動し、その設定は既定値に戻り、ログと `config check` に表示されます。プラグインはフィールドの名前変更や削除の際に保存済みの値を移行できます。 ([#11984](https://github.com/nocobase/nocobase/pull/11984))
- **[アプリテンプレート]** NocoBase 2 との混同を避けるため、デフォルトの NocoBase 3 アプリテンプレートのバージョンを `3.0.0-beta.1` から開始します。 ([#11992](https://github.com/nocobase/nocobase/pull/11992))

### 🐛 不具合修正

- **[ナレッジベース]** デモモードでナレッジのスペースページとドキュメントページにインデックスの状態を表示します。 ([#11959](https://github.com/nocobase/nocobase/pull/11959))
- **[Agent]**
  - 既存の会話で選択したモデルが利用できない場合は許可リストの先頭から利用可能なモデルで会話を続け、利用可能なモデルがなければ明確なエラーを返します。 ([#11961](https://github.com/nocobase/nocobase/pull/11961))
  - 設定 API から既存の会話で利用できるモデルを更新し、保存済みのプロンプトとツールを維持したまま新しく有効になったモデルを選択できます。 ([#11962](https://github.com/nocobase/nocobase/pull/11962))
- **[CLI]** 設定 CLI は接続情報の機密値をより広くマスクし、空の YAML セクションに子項目を書き込めるようにし、読み取り成功時の JSON ステータスを `success` にします。 ([#11968](https://github.com/nocobase/nocobase/pull/11968))
- **[Agent ランナー]** ACP エージェントが会話のツール操作で報告した操作の種類とファイルの場所を保持します。 ([#11988](https://github.com/nocobase/nocobase/pull/11988))
- **[サーバー]** 設定ノード ID を指定しない場合に子アプリケーションのデプロイが失敗する問題を修正しました。 ([#11999](https://github.com/nocobase/nocobase/pull/11999))

## [nocobase-v3-beta/2026-12-09.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-09.1)

### 🎉 新機能

- **[バックグラウンドジョブ]**
  - CPU 負荷の高いキューコンシューマーを Worker スレッドで実行し、必要なアプリケーションサービスをコンパイル時に検証できます。 ([#11881](https://github.com/nocobase/nocobase/pull/11881))
  - バックグラウンドジョブと定期ジョブで、CPU 負荷の高い処理をワーカースレッドで実行し、そこからアプリケーションのサービスを呼び出せるため、リクエストの応答性が保たれます。 ([#11882](https://github.com/nocobase/nocobase/pull/11882))
- **[プラグイン開発]**
  - アプリケーションは、自身が所有しないページや API ルートを引き継げるようになりました。`nocobase plugin eject` がプラグインのソースを `client/overrides` または `server/overrides` にコピーし、そのコピーがプラグインのものを置き換えます。ルートの上書きは手書きもできます。ユーザー管理がエジェクトに対応する最初のプラグインです。 ([#11940](https://github.com/nocobase/nocobase/pull/11940))
  - `nocobase plugin eject` で、さらに 11 個の組み込みプラグインが提供するページと API エンドポイントをカスタマイズできるようになりました。 ([#11949](https://github.com/nocobase/nocobase/pull/11949))
  - 認証とアクセス設定のページや API エンドポイントをアプリに取り出してカスタマイズできます。 ([#11951](https://github.com/nocobase/nocobase/pull/11951))
- **[Agent]** Agents のページと API エンドポイントをアプリケーションに取り出してカスタマイズできます。 ([#11950](https://github.com/nocobase/nocobase/pull/11950))
- **[CLI]** アプリケーションは CLI 配布のマニフェスト、プラットフォーム別の解決、アーカイブのダウンロードを個別のルートとして登録できます。 ([#11963](https://github.com/nocobase/nocobase/pull/11963))
- **[設定]** 設定の有効値と取得元を確認し、コメントを保持して競合を確認しながら YAML 設定の変更をプレビューまたは適用できます。 ([#11965](https://github.com/nocobase/nocobase/pull/11965))
- **[ユーザー]** アプリケーションは `nocobase plugin eject users invite` でユーザープラグインの招待ページをイジェクトし、自分のコピーで変更できます。 ([#11966](https://github.com/nocobase/nocobase/pull/11966))

### 🚀 改善

- **[プラグイン開発]** アプリケーションでナレッジとメールのページや API を取り出してカスタマイズできます。 ([#11948](https://github.com/nocobase/nocobase/pull/11948))
- **[Skills]** Default テンプレートから作成した新しいアプリケーションで UI コンポーネントチェックが何も報告しなくなり、結果は自分のコードだけを指すようになります。 ([#11954](https://github.com/nocobase/nocobase/pull/11954))
- **[Agent]** ページは、紹介文を表示せずにコンテキストだけを付けて Agent の新しい会話を開けます。 ([#11956](https://github.com/nocobase/nocobase/pull/11956))
- **[アプリテンプレート]** ステータスバッジをコンパクトにし、枠線をなくして shadcn 標準のバッジに近づけました。 ([#11958](https://github.com/nocobase/nocobase/pull/11958))

### 🐛 不具合修正

- **[バックグラウンドジョブ]** 組み合わせた Worker RPC のホストメソッドが必要なインターフェースを満たすか、コンパイル時に確認できます。 ([#11942](https://github.com/nocobase/nocobase/pull/11942))

## [nocobase-v3-beta/2026-12-08.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-08.1)

### 🎉 新機能

- **[Agent]**
  - Agent パネルは、返信の推論とツール呼び出しをグループごとに折りたためる 1 行の概要として表示し、読みやすいコマンド出力、ファイルの差分、承認カード、実行失敗時の理由カードを示します。 ([#11856](https://github.com/nocobase/nocobase/pull/11856))
  - モデルサービスのチャットモデルを Chat Agent として追加し、チャットパネルで名前から選べるようにしました。1 つのドロワーでモデルを選ぶだけで Chat Agent と Coding Agent を追加でき、モデル ID でチャットモデルも追加できます。モデルサービスの保存時には、新しくチェックしたチャットモデルの Chat Agent を自動で追加できます。Agent 一覧の「現在利用不可」のツールチップに、理由と対処する場所が表示されます。 ([#11879](https://github.com/nocobase/nocobase/pull/11879))
- **[サーバー]** サーバープラグインで独自の WebSocket エンドポイントを登録し、組み込みのリアルタイムエンドポイントと併用できます。 ([#11861](https://github.com/nocobase/nocobase/pull/11861))
- **[CLI]** CLI のダウンロードパスを設定し、`nocobase cli build --package` でインストール済みの Node.js コマンドをパッケージ化できます。 ([#11862](https://github.com/nocobase/nocobase/pull/11862))
- **[通知]**
  - 送信側が通知ごとに配信チャネルを選べるようになり、管理者は送信側が選択するチャネルを確認できます。 ([#11931](https://github.com/nocobase/nocobase/pull/11931))
  - 管理者は対応する通知の件名と本文を言語ごとに編集・プレビューし、既定の文面に戻せます。 ([#11932](https://github.com/nocobase/nocobase/pull/11932))
- **[バックグラウンドジョブ]** タスクを専用の Node.js ワーカースレッドで実行し、キャンセルとリクエストへの応答ができるようになりました。 ([#11934](https://github.com/nocobase/nocobase/pull/11934))

### 🚀 改善

- **[Agent]**
  - Agent の会話にモデルエラーの対処方法が表示され、任意の拒否理由が保存され、保存済みのツール出力をすべて確認できます。 ([#11877](https://github.com/nocobase/nocobase/pull/11877))
  - Agent の返信が失敗・キャンセル・結果未確認になった場合、その返信の位置に状態カードを 1 枚だけ表示し、最新のターンでは再送信や履歴の更新ができます。 ([#11925](https://github.com/nocobase/nocobase/pull/11925))
  - Chat Agent の会話とデフォルト Agent の設定に「オンライン Agent」ではなく Chat Agent の実際の名前を表示し、名前の変更・無効化・削除後も表示します。 ([#11930](https://github.com/nocobase/nocobase/pull/11930))
- **[ユーザー]** ユーザーの選択条件をドラッグで並べ替え、複数選択が有効な画面では複数のロールを直接選べます。 ([#11880](https://github.com/nocobase/nocobase/pull/11880))
- **[アプリテンプレート]** Examples アプリケーションテンプレートを廃止しました。`create-app` の `--template examples` は使用できなくなり、Default が唯一のオープンソーステンプレートです。 ([#11935](https://github.com/nocobase/nocobase/pull/11935))
- **[バックグラウンドジョブ]** ワーカースレッドでタスクを実行し、型付きのホストメソッド呼び出し、進捗報告、キャンセルを利用できます。 ([#11939](https://github.com/nocobase/nocobase/pull/11939))

### 🐛 不具合修正

- **[Agent]** サイドパネルと会話ワークスペースの Agent 会話のスクロールバーが右端に沿って表示され、メッセージとスクロールバーの間に余白ができました。 ([#11917](https://github.com/nocobase/nocobase/pull/11917))
- **[CLI]** Windows で `pnpm dev` を実行した際に、Vite の起動待ちがタイムアウトしてアプリを開けないことがある問題を修正しました。 ([#11926](https://github.com/nocobase/nocobase/pull/11926))
- **[Agent ランナー]**
  - ツールのタイトルが長くても実行状況の更新が続き、サーバーがイベントを拒否した場合は Runner がエージェントを停止して理由を報告します。 ([#11929](https://github.com/nocobase/nocobase/pull/11929))
  - コーディングエージェントはモデルサービスの一時的な障害後も再試行でき、ランナーで引き続きモデルを利用できます。 ([#11938](https://github.com/nocobase/nocobase/pull/11938))

## [nocobase-v3-beta/2026-12-04.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-04.1)

### 🎉 新機能

- **[テーブル設定]** テーブル設定プラグインを追加しました。一覧の列、列幅、並べ替え、既定のフィルター、1 ページの件数を各自で設定して表示中のデータをエクスポートでき、管理者は全員の既定を設定できます。 ([#11852](https://github.com/nocobase/nocobase/pull/11852))

### 🚀 改善

- **[開発ツール]** `vi.spyOn(Date, 'now')` のように時計の一部だけを偽装するテストを lint で報告し、`vi.useFakeTimers({ toFake: ['Date'] })` への置き換えを案内します。 ([#11849](https://github.com/nocobase/nocobase/pull/11849))
- **[Agent]** Agent パネルを初めて開くときもすぐに表示されます。サインイン後にバックグラウンドで読み込み、読み込み中もすぐにプレースホルダーを表示します。 ([#11859](https://github.com/nocobase/nocobase/pull/11859))

### 🐛 不具合修正

- **[インターフェース]** Agent コンポーネントの依存先を公開済みの互換バージョンに更新し、UI Library の公開を復旧します。 ([#11857](https://github.com/nocobase/nocobase/pull/11857))

## [nocobase-v3-beta/2026-12-03.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-03.1)

### 🎉 新機能

- **[サーバー]** プラグインは、承認のノード画面などデータとして保存したフロントエンドコードを、アプリケーションのビルドに合わせてサーバーでコンパイルし、React、テーマ、UI コンポーネントを共有できます。 ([#11772](https://github.com/nocobase/nocobase/pull/11772))
- **[ユーザー]** 特定のユーザー、1 つまたは複数のロール、他のプラグインが追加する方法（部署や上位の責任者など）を組み合わせて対象者を選び、プレビューし、有効なユーザーを設定順に解決できるユーザー選択を追加しました。 ([#11817](https://github.com/nocobase/nocobase/pull/11817))
- **[アプリホスティング]** App Host はセット内の有効なデプロイを復元し、事前チェックに失敗したデプロイを個別に報告できます。 ([#11820](https://github.com/nocobase/nocobase/pull/11820))
- **[Agent]** エージェントはプラグインが全エージェント向けに宣言した業務アクションを、起動したユーザーの権限の範囲で使えます。「ロールと権限」にプラグインの業務が表示され、管理者が付与できます。 ([#11835](https://github.com/nocobase/nocobase/pull/11835))

### 🚀 改善

- **[Agent ランナー]** Runner は実行とジョブの報告を圧縮し、アップロード量を減らして、大きなバッチがプロキシのリクエストサイズ制限を通過しやすくします。 ([#11834](https://github.com/nocobase/nocobase/pull/11834))
- **[アプリテンプレート]** ワイド画面では、プラグインページや子ページを含むアプリケーションレイアウト内のページが、中央寄せの最大幅（既定 1440px、テーマで設定可能）に収まります。ボードや図のページはルートで全幅を宣言できます。 ([#11836](https://github.com/nocobase/nocobase/pull/11836))
- **[インターフェース]** プロジェクト、リリース、Agent セッションは Studio で管理され、Core UI Library からプロジェクトと課題のブロックが削除されます。 ([#11843](https://github.com/nocobase/nocobase/pull/11843))
- **[テストツール]** アプリケーションやプラグインのテスト実行後に最も遅いテストファイルを表示し、30 秒以上かかったファイルを GitHub Actions のジョブサマリーに追加します。 ([#11845](https://github.com/nocobase/nocobase/pull/11845))

### 🐛 不具合修正

- **[通知]** チャネルの障害ですべての必須通知を配信できない場合、復旧後に同じ冪等性キーで `notify()` を再試行すると、通知が一度だけ配信されます。 ([#11807](https://github.com/nocobase/nocobase/pull/11807))
- **[ユーザー]** スマートフォンでは、ユーザー設定ページで各ユーザーをステータスと操作付きのカードで表示し、検索・フィルター・並べ替えを 1 行にまとめます。 ([#11814](https://github.com/nocobase/nocobase/pull/11814))
- **[アプリテンプレート]**
  - ライフサイクル例の経費精算ページで、スマートフォンでもスクロールせずに最初の画面でレポート一覧の先頭が表示されるようになりました。 ([#11815](https://github.com/nocobase/nocobase/pull/11815))
  - ライフサイクル例のヘルプデスクページで、スマートフォンの最初の画面にチケット一覧の先頭が表示されるようにしました。 ([#11816](https://github.com/nocobase/nocobase/pull/11816))
- **[プロジェクト]**
  - スマートフォンではプロジェクト一覧をプロジェクトごとのカードで表示して並べ替えメニューで並べ替えられるようにし、「新規プロジェクト」をタイトルと同じ行に置き、ページ表示を 1 行に保ち、検索欄にプロジェクト名で検索することを示します。 ([#11819](https://github.com/nocobase/nocobase/pull/11819))
  - スマートフォンでもプロジェクト一覧はカードに切り替えず、表のまま表示します。 ([#11821](https://github.com/nocobase/nocobase/pull/11821))
  - 新規タスクフォームでタイトルを必須として表示し、未入力のまま送信するとタイトルにフォーカスを戻し、ページを再読み込みしても貼り付けた画像を含む入力内容を保持します。 ([#11824](https://github.com/nocobase/nocobase/pull/11824))
- **[インターフェース]** スマートフォンでは一覧ページの新規作成ボタンがタイトル横の「+」アイコンになり、スクリーンリーダーが各チップの削除ボタン名を読み上げます。 ([#11825](https://github.com/nocobase/nocobase/pull/11825))
- **[Agent ランナー]**
  - 共有マシンで開発サーバーを停止する際に、誤ってランナーを停止するリスクを減らします。 ([#11830](https://github.com/nocobase/nocobase/pull/11830))
  - ゲートウェイが報告を拒否した場合、Runner のログに HTTP ステータス、応答サーバー、機密情報を伏せた短い要約が表示されます。 ([#11831](https://github.com/nocobase/nocobase/pull/11831))
- **[ファイル]** クラスター準備状況の確認で、各データベースのローカルファイル使用状況をより速く報告できるようになりました。 ([#11839](https://github.com/nocobase/nocobase/pull/11839))

## [nocobase-v3-beta/2026-12-01.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-01.2)

### 🐛 不具合修正

- **[メール]** メールボックス接続の設定で、スマートフォンではメールプロバイダーをカード表示し、横スクロールせずにすべての項目を確認できるようにしました。 ([#11812](https://github.com/nocobase/nocobase/pull/11812))
- **[アプリテンプレート]** ライフサイクル例の「About this example」ガイドはスマートフォンでは既定で折りたたまれ、最初の画面でページの一覧が見えるようになりました。 ([#11813](https://github.com/nocobase/nocobase/pull/11813))

## [nocobase-v3-beta/2026-12-01.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-01.1)

### 🚀 改善

- **[通知]** Web Push 通知で、Android のステータスバーにブラウザではなくアプリ独自の小さなアイコンを表示できます。 ([#11785](https://github.com/nocobase/nocobase/pull/11785))
- **[Agent]**
  - ランナーが実行イベントを報告する際のデータベース負荷を軽減します。 ([#11802](https://github.com/nocobase/nocobase/pull/11802))
  - 大規模な環境で、会話の使用量がより速く読み込まれます。 ([#11804](https://github.com/nocobase/nocobase/pull/11804))

### 🐛 不具合修正

- **[CLI]** 開発サーバーは修正済みの Vite を使用し、既定ではローカルのみで接続を受け付け、LAN アクセスは明示的に有効化できます。 ([#11788](https://github.com/nocobase/nocobase/pull/11788))
- **[アプリホスティング]** 管理対象のアプリを階層化されたベースパスにデプロイできます。 ([#11791](https://github.com/nocobase/nocobase/pull/11791))
- **[Agent]**
  - Claude の再開セッションで過去の費用が重複計上されず、会話の利用量には設定された料金とキャッシュ書き込みトークンが反映されます。 ([#11795](https://github.com/nocobase/nocobase/pull/11795))
  - ランナーで会話を再開すると、システムプロンプトのキャッシュを維持しながら最新の作業環境情報を受け取れます。 ([#11798](https://github.com/nocobase/nocobase/pull/11798))
  - Runner リクエストが集中した際のデータベース競合と応答遅延を軽減します。 ([#11801](https://github.com/nocobase/nocobase/pull/11801))
  - エージェントの会話表示と既読処理に必要なデータベースの読み取りを減らし、非表示のタブで会話の定期取得を停止します。 ([#11803](https://github.com/nocobase/nocobase/pull/11803))
- **[データベース]** インデックスを使った列挙値とエージェントセッションの検索、およびスケジューラーの実行状況の照合を高速化します。 ([#11799](https://github.com/nocobase/nocobase/pull/11799))

## [nocobase-v3-beta/2026-11-29.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-29.1)

### 🎉 新機能

- **[CLI]** `nocobase screenshot` を使って、独立した開発環境で複数の画面幅、言語、カラーモードのスクリーンショットを撮影できます。 ([#11767](https://github.com/nocobase/nocobase/pull/11767))
- **[クライアント]** Default テンプレートに日付選択用のカレンダーが追加されました。 ([#11771](https://github.com/nocobase/nocobase/pull/11771))

### 🚀 改善

- **[アプリテンプレート]** Default と Examples テンプレートでは、サイドバーまたはモバイルのナビゲーションドロワーの下部からシステム設定を開けます。 ([#11758](https://github.com/nocobase/nocobase/pull/11758))
- **[Agent]**
  - 個別のタスクの全期間の使用量を確認でき、アクセス権を失ったタスクは匿名の合計にのみ含まれます。 ([#11764](https://github.com/nocobase/nocobase/pull/11764))
  - 使用量ページを開いたときや日付範囲を変更したときに、レポートがより速く表示されます。 ([#11769](https://github.com/nocobase/nocobase/pull/11769))
- **[通知]** アプリを閉じている間も、プッシュ通知でインストール済みアプリのアイコンバッジを更新できます。 ([#11765](https://github.com/nocobase/nocobase/pull/11765))
- **[CLI]** ネイティブ TypeScript と増分型チェックで、NocoBase アプリのビルドと型チェックが高速になります。 ([#11766](https://github.com/nocobase/nocobase/pull/11766))
- **[開発ツール]**
  - 新しいプラグインでは型情報を使う Oxlint が標準となり、アプリのプラグイン用ツールは TypeScript 6 と 7 に対応します。 ([#11770](https://github.com/nocobase/nocobase/pull/11770))
  - 新規アプリとプラグインはネイティブの TypeScript 7 を使い、ビルドと型チェックを高速化します。 ([#11775](https://github.com/nocobase/nocobase/pull/11775))

### 🐛 不具合修正

- **[通知]** ブラウザーのプッシュ通知の購読を修正し、専用プロキシと端末テストのエラー表示に対応し、通知をクリックすると確実に対象ページが開くようにしました。 ([#11763](https://github.com/nocobase/nocobase/pull/11763))

## [nocobase-v3-beta/2026-11-27.3](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.3)

### 🎉 新機能

- **[メッセージブローカー]** メッセージブローカーのアダプターでサブスクリプションごとの既定の試行回数を設定でき、明示した回数が優先されます。 ([#11760](https://github.com/nocobase/nocobase/pull/11760))

## [nocobase-v3-beta/2026-11-27.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.2)

### 🎉 新機能

- **[サーバー]** 監査ファイルを UTC の日付とサイズでローテーションし、最終書き込みから設定された期間以上アーカイブを保持します。 ([#11742](https://github.com/nocobase/nocobase/pull/11742))
- **[アプリホスティング]** マネージド App Host で、アプリと業務データを削除してもバックアップを有効期限まで保持できるようになりました。 ([#11743](https://github.com/nocobase/nocobase/pull/11743))
- **[監査]** アプリケーションの YAML で監査スナップショットとマスキングを設定でき、リクエストとレスポンスの本文は既定で記録しません。 ([#11745](https://github.com/nocobase/nocobase/pull/11745))

### 🚀 改善

- **[アプリテンプレート]** デフォルトアプリにはナレッジと検証のプラグインがプリインストールされ、必要に応じて有効化できます。 ([#11747](https://github.com/nocobase/nocobase/pull/11747))
- **[全般]** 公開パッケージに CHANGELOG.md を含めなくなり、サイズが小さくなりました。 ([#11754](https://github.com/nocobase/nocobase/pull/11754))

### 🐛 不具合修正

- **[Agent]** オフラインのランタイムで OpenCode の起動を待ち、モデル検出に失敗した原因をランタイムの詳細に表示します。 ([#11751](https://github.com/nocobase/nocobase/pull/11751))

## [nocobase-v3-beta/2026-11-27.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-27.1)

### 🎉 新機能

- **[Agent]** スキルが `SKILL.md` のメタデータを返し、アプリケーションは指定したスキルの編集・削除・割り当てを禁止できます。 ([#11675](https://github.com/nocobase/nocobase/pull/11675))
- **[サーバー]** 重要な API 操作を記録し、ログファイルなどの設定済みの送信先に監査イベントを送信できます。 ([#11694](https://github.com/nocobase/nocobase/pull/11694))
- **[メッセージブローカー]** プラグインは設定可能なメッセージミドルウェアを通じてアプリケーション内外でメッセージを発行・消費でき、データベーストランザクション内で発行したメッセージはコミット後にのみ送信され、消費側はデータベース書き込みと同じトランザクションで重複メッセージをスキップできます。 ([#11695](https://github.com/nocobase/nocobase/pull/11695))
- **[クライアント]** サインインが必要なページで、アクセス権の確認を維持したままアプリのヘッダーとサイドバーを非表示にできます。 ([#11720](https://github.com/nocobase/nocobase/pull/11720))
- **[通知]** 阿里雲またはテンセントクラウドから SMS を送信し、ワンタイムコードで電話番号や機密性の高い操作を確認できるようにしました。 ([#11722](https://github.com/nocobase/nocobase/pull/11722))
- **[認証コード]** 型安全なリクエストと React フックで、認証コード、電話番号の登録、追加認証を組み込めるようになりました。 ([#11738](https://github.com/nocobase/nocobase/pull/11738))
- **[Skills]** コミュニティ版アプリを Professional または Enterprise へアップグレードする手順と、旧シナリオテンプレートのアプリを Enterprise へ移行する手順を案内します。 ([#11739](https://github.com/nocobase/nocobase/pull/11739))

### 🚀 改善

- **[クライアント]** システム設定がアバターの左に常時表示され、設定と受信トレイのアイコンにツールチップが付き、認証設定の英語・中国語表記が短くなりました。 ([#11715](https://github.com/nocobase/nocobase/pull/11715))
- **[Agent]** 実行履歴が多い環境で Agent の稼働状況をより速く確認できます。 ([#11717](https://github.com/nocobase/nocobase/pull/11717))
- **[メール]** メール関連ページのタイトルの文字サイズを、ほかの設定ページと同じにしました。 ([#11721](https://github.com/nocobase/nocobase/pull/11721))
- **[データベース]** PostgreSQL と SQLite の繰り返しトランザクションでスキーマ照会を削減します。 ([#11741](https://github.com/nocobase/nocobase/pull/11741))

### 🐛 不具合修正

- **[Agent]**
  - 使用量ページで、停止や失敗の前に報告された分も含め、オンライン会話のトークン使用量と費用をエージェント別に確認できます。 ([#11719](https://github.com/nocobase/nocobase/pull/11719))
  - Runner が処理を取得する際のロック時間を短縮し、割り当ての確定前に接続が切れた場合は処理をキューに残します。 ([#11735](https://github.com/nocobase/nocobase/pull/11735))
- **[権限]** すでに存在しないデフォルトアクセスルールを編集または削除すると、タイムアウトせずにルールが見つからないことを通知します。 ([#11724](https://github.com/nocobase/nocobase/pull/11724))
- **[Agent ランナー]**
  - Runner は dsh の Web 設定に保存された DeepSeek API キーを認識し、dsh のログインが必要と誤って表示しなくなりました。 ([#11726](https://github.com/nocobase/nocobase/pull/11726))
  - OpenCode 2.4 の起動直後にランナーがモデルを検出できない問題を修正しました。 ([#11728](https://github.com/nocobase/nocobase/pull/11728))
- **[データベース]** どのデプロイでもサンプルデータを有効にすると、新規および以前にスキップされたサンプルデータを読み込みます。 ([#11744](https://github.com/nocobase/nocobase/pull/11744))

## [nocobase-v3-beta/2026-11-25.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-25.1)

### 🚀 改善

- **[アプリ作成]** マルチアプリ、子アプリ、マルチポータルの既存の作成エイリアスで、Enterprise アプリの各機能を有効にできます。 ([#11702](https://github.com/nocobase/nocobase/pull/11702))
- **[インターフェース]** ライフサイクル図をコンパクトなプロセス表示デフォルトにし、複数ステージ共通の早期終了ステータスをホバー詳細と実行結果バッジに集約できるようになりました。 ([#11707](https://github.com/nocobase/nocobase/pull/11707))

### 🐛 不具合修正

- **[アプリ基盤]** デプロイ済みのアプリケーションで、開発用依存関係のプラグインがシステム設定の未有効一覧に表示されるようになりました。 ([#11704](https://github.com/nocobase/nocobase/pull/11704))

## [nocobase-v3-beta/2026-11-24.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-24.2)

### 🎉 新機能

- **[アプリホスティング]** マネージド App Host が、各アプリ自身のバックアップコマンドでアプリ（プロセス内と Docker の両方）をバックアップ・復元できるようになり、アプリのイメージ（amd64 と arm64）に必要な PostgreSQL・MySQL・MariaDB のクライアントツールが含まれるようになりました。 ([#11668](https://github.com/nocobase/nocobase/pull/11668))

### 🚀 改善

- **[API キー]** アプリケーションで個人キーとシステムキーの管理を維持したまま、メンバーキーとルールの管理 API を無効にできます。 ([#11696](https://github.com/nocobase/nocobase/pull/11696))

### 🐛 不具合修正

- **[メール]** 既に使っている名前でメールテンプレートを保存すると、サーバーエラーではなく名前が使用中であることが表示されるようになりました。 ([#11682](https://github.com/nocobase/nocobase/pull/11682))
- **[権限]** ユーザーが既に持っている権限セットを割り当てると、サーバーエラーではなく競合として報告されるようになりました。 ([#11683](https://github.com/nocobase/nocobase/pull/11683))
- **[サーバー]** Host がインプロセスで読み込むアプリは、standalone・Docker・CLI と同じくアプリ自身のパッケージ名でマイグレーションを記録するようになり、起動方法をまたいだバージョン検査とバックアップの復元が正しく動作します。 ([#11692](https://github.com/nocobase/nocobase/pull/11692))
- **[Agent ランナー]** サブモジュール内に残った正常な linked worktree メタデータによるチェックアウト拒否を修正し、有効なサブモジュールの `core.worktree` 検証と簡潔な Git エラー出力を追加するとともに、所有する実行一時ディレクトリの権限ずれの自動修復と詳細な診断エラーに対応しました。 ([#11701](https://github.com/nocobase/nocobase/pull/11701))

## [nocobase-v3-beta/2026-11-24.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-24.1)

### 🎉 新機能

- **[バックアップ]** 組み込みのバックアップコマンドで、アプリのデータベースとアップロードファイルのバックアップを作成、確認、検証、復元できます。 ([#11642](https://github.com/nocobase/nocobase/pull/11642))
- **[クライアント]**
  - アプリケーションはプラグインのページを ID で除外し、そのページを開くツールバーのショートカットも自動的に非表示にできます。 ([#11670](https://github.com/nocobase/nocobase/pull/11670))
  - アプリケーションで組み込みの設定、チャット、受信トレイ、メールのページを個別に無効化できます。 ([#11679](https://github.com/nocobase/nocobase/pull/11679))
- **[認証]** サーバー側の認証拡張は、実行中のトランザクションを使って、データベースの変更を認証処理と一緒にコミットまたはロールバックできます。 ([#11681](https://github.com/nocobase/nocobase/pull/11681))
- **[ファイル]** アプリケーションは添付ファイル機能を維持したまま、ファイルストレージ管理 API を無効にできます。 ([#11685](https://github.com/nocobase/nocobase/pull/11685))
- **[Agent]** アプリケーションは Runner のモデルと利用状況レポートを維持したまま、ホスト型モデルサービスを無効にできます。 ([#11686](https://github.com/nocobase/nocobase/pull/11686))
- **[API キー]** 既存のキーを維持したまま、システム API キーの管理エンドポイントを無効にできます。 ([#11687](https://github.com/nocobase/nocobase/pull/11687))

### 🚀 改善

- **[クラスターと分散]** Default と Examples テンプレートから分散プラグインが外れ、既存のアプリは Pro のクラスタ準備状況プラグインに移行できます。 ([#11678](https://github.com/nocobase/nocobase/pull/11678))

### 🐛 不具合修正

- **[Agent]** モデルサービスが無効でもデモデータを利用できるようになり、エージェントと受信トレイの操作項目に全対応言語の翻訳が揃いました。 ([#11690](https://github.com/nocobase/nocobase/pull/11690))

## [nocobase-v3-beta/2026-11-23.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-23.1)

### 🎉 新機能

- **[インターフェース]** UI Library の権限エディターは「メニュー」「業務オブジェクト」「システム設定」の 3 つのタブで設定するようになりました。メニューはサイドバーの表示だけを決め、各業務オブジェクトの操作とデータ範囲は一か所で設定して他の操作は閲覧に従うか狭め、システム設定のページはデータ範囲なしで個別に設定します。 ([#11603](https://github.com/nocobase/nocobase/pull/11603))
- **[メール]**
  - メールアカウントごとに同期するフォルダーを選べるようになりました。外したフォルダーのメールは確認後にローカルから削除され、サーバー上のメールには影響しません。 ([#11605](https://github.com/nocobase/nocobase/pull/11605))
  - 添付ファイルを含む個別のメールを元の .eml ファイルとしてダウンロードできます。 ([#11623](https://github.com/nocobase/nocobase/pull/11623))
- **[プラグインライフサイクル]** ライフサイクル定義で、インスタンスの再開と同じトランザクション内で関連レコードを更新できるようになりました。 ([#11659](https://github.com/nocobase/nocobase/pull/11659))
- **[アプリテンプレート]** デフォルトテンプレートで作成したアプリでは、最初のワークフローを追加する前から、管理者がシステム設定でワークフロー管理を開けます。 ([#11660](https://github.com/nocobase/nocobase/pull/11660))
- **[クライアント]** メンバーは個人設定でアカウントのセキュリティと個人 API キーを管理でき、管理者はシステム設定でユーザー、ロール、ファイルストレージ、スケジュールを管理できます。 ([#11663](https://github.com/nocobase/nocobase/pull/11663))
- **[Agent]** ランタイムで Antigravity CLI を Agent ツールとして利用でき、ツール一覧では Pi の次に表示されます。 ([#11664](https://github.com/nocobase/nocobase/pull/11664))

### 🚀 改善

- **[Agent]**
  - 同じモデルを別のプロバイダーが提供している場合、新しいエージェント名の末尾に半角括弧でプロバイダー名を付けます（例：「OpenCode · Qwen3.8 Flash (example-provider)」）。 ([#11632](https://github.com/nocobase/nocobase/pull/11632))
  - Skill ページから「オンライン Agent はスクリプトを読むだけで実行しない」という表示を削除し、ファイルツリーでは各ファイルのバッジの代わりに scripts フォルダーにアイコンを 1 つ表示します。 ([#11635](https://github.com/nocobase/nocobase/pull/11635))
- **[Skills]** アプリ開発 Skill に、レコード単位の権限と監査履歴を備えたライフサイクルインスタンスの一時停止、再開、リセット、再起動の操作を追加するためのガイドが加わりました。 ([#11641](https://github.com/nocobase/nocobase/pull/11641))
- **[Agent ランナー]** Codex、OpenCode、Pi で GPT-6.2 Sol と Astra が推奨され、標準の使用料金が既定で設定されます。 ([#11645](https://github.com/nocobase/nocobase/pull/11645))
- **[プラグインライフサイクル]** 拡張機能は、指定した履歴以降にインスタンスがその状態を離れたかを確認できます。 ([#11661](https://github.com/nocobase/nocobase/pull/11661))
- **[アプリテンプレート]** フロー定義と実行履歴が空のときの余白を統一し、定義画面にプロジェクトのリポジトリで Agent にフローの管理を依頼する方法を表示します。 ([#11667](https://github.com/nocobase/nocobase/pull/11667))

## [nocobase-v3-beta/2026-11-20.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-20.1)

### 🎉 新機能

- **[Agent]** オンライン Agent のチャットで、どのオンラインモデルでもモデルの横から思考レベル（デフォルト、オフ、または最小から超高まで）を選べます。モデルがそのレベルに対応していない場合は会話に通知が表示されます。 ([#11555](https://github.com/nocobase/nocobase/pull/11555))
- **[Agent ランナー]** ランナーは、デプロイキーと確認済みのホスト鍵フィンガープリントを使って、SSH でリポジトリのチェックアウト、プッシュ、ビルドを実行できます。 ([#11614](https://github.com/nocobase/nocobase/pull/11614))
- **[プラグインライフサイクル]** 管理者はライフサイクルインスタンスを一時停止、再開、リセット、再始動し、チケットのサンプルで操作履歴を確認できます。 ([#11628](https://github.com/nocobase/nocobase/pull/11628))

### 🚀 改善

- **[Agent]** OpenCode と Pi のモデルをプロバイダー付きで表示し、実行が失敗したときにコーディングツールのメッセージを表示します。 ([#11622](https://github.com/nocobase/nocobase/pull/11622))

### 🐛 不具合修正

- **[CLI]** ゲートウェイが同一オリジンにリダイレクトする環境で CLI とランナーのインストールに失敗する問題を修正 ([#11616](https://github.com/nocobase/nocobase/pull/11616))
- **[Agent ランナー]** 読み取り専用の実行では管理対象の SSH 接続で取得でき、プッシュはランナーによって拒否されます。 ([#11627](https://github.com/nocobase/nocobase/pull/11627))

## [nocobase-v3-beta/2026-11-19.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-19.1)

### 🎉 新機能

- **[CLI]** プラグインとその Skills を事前にインストールし、必要に応じてデプロイ対象に追加したり、登録解除やアンインストールを選択したりできます。 ([#11612](https://github.com/nocobase/nocobase/pull/11612))

### 🚀 改善

- **[CLI]** `logs export` から `--issue` フィルターを削除しました。選択した日付の、選択したランナーのログをすべてエクスポートします。 ([#11594](https://github.com/nocobase/nocobase/pull/11594))
- **[データベース]** 適用済みマイグレーションのソース欠落を既定で警告し、最新バッチのロールバック前に欠落または不可逆な対象をすべて表示します。 ([#11595](https://github.com/nocobase/nocobase/pull/11595))
- **[ナレッジベース]**
  - ナレッジ文書内のリンクは新しいタブで開くようになりました（同じページ内の見出しへのリンクを除く）。幅の広い表は列を詰めずに横スクロールします。 ([#11598](https://github.com/nocobase/nocobase/pull/11598))
  - ナレッジベースのファイル項目で、置換・ダウンロード・履歴をヘッダーにまとめ、Markdown を記事と同じ見た目でプレビューし、抽出テキストを行番号付きで表示して引用行を強調し、プレビューを全画面で開けるようにしました。 ([#11601](https://github.com/nocobase/nocobase/pull/11601))
- **[プロジェクト]** プロジェクトのタスクとサブタスクの作成は手動フォームに統一され、操作プラン、要件整理ツール、それらのコマンドが廃止されます。 ([#11604](https://github.com/nocobase/nocobase/pull/11604))
- **[アプリテンプレート]** 同じバージョンの Default または Examples テンプレートから作成したアプリは、直接依存する NocoBase パッケージに同じバージョンを使用します。 ([#11613](https://github.com/nocobase/nocobase/pull/11613))

### 🐛 不具合修正

- **[Agent ランナー]** 非公開パッケージレジストリの認証エラー時に実行中の認証情報で再試行し、アプリ作成とテンプレートのダウンロードに対応します。 ([#11584](https://github.com/nocobase/nocobase/pull/11584))
- **[データベース]** 空の日付・時刻の値はすべてのデータベースで空として読み込まれ、Oracle 互換モードの KingbaseES で不正な値 "Z" として失敗しなくなります。 ([#11597](https://github.com/nocobase/nocobase/pull/11597))
- **[CLI]** 開発環境の実行時設定をデプロイ用アーカイブに含めず、パッケージ化に失敗した場合は以前のアーカイブを保持します。 ([#11600](https://github.com/nocobase/nocobase/pull/11600))
- **[サーバー]** 埋め込みアプリの画面と API ドキュメントに正しいアプリ名とバージョンを表示します。 ([#11608](https://github.com/nocobase/nocobase/pull/11608))
- **[Agent]** Codex が最新の使用状況を報告すると、実行環境に表示される使用枠から廃止された枠が消えます ([#11609](https://github.com/nocobase/nocobase/pull/11609))

## [nocobase-v3-beta/2026-11-17.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-17.2)

### 🎉 新機能

- **[Agent]**
  - 収集状況とサーバー設定の日付範囲に対応し、機密情報を除去した実行環境ログをエクスポートしてローカルで時系列に統合できます。 ([#11563](https://github.com/nocobase/nocobase/pull/11563))
  - 履歴を保持したまま、待機中の Runner 会話の実行環境を選択できます。 ([#11577](https://github.com/nocobase/nocobase/pull/11577))

### 🚀 改善

- **[インターフェース]** 分類タグと統一したメニューでワークフローのバージョンを表示し、UI Library のバージョン選択コンポーネントを再利用できます。 ([#11569](https://github.com/nocobase/nocobase/pull/11569))
- **[アプリホスティング]** プレビュー配布物のチェックサム検証と展開のタイムアウトを設定できるようになりました。 ([#11578](https://github.com/nocobase/nocobase/pull/11578))
- **[Skills]** アップグレード Skill は既定で `latest` リリースにアップグレードするようになり、beta から作成したアプリケーションも正式版リリース後に引き続き更新できます。 ([#11589](https://github.com/nocobase/nocobase/pull/11589))

## [nocobase-v3-beta/2026-11-17.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-17.1)

### 🚀 改善

- **[アプリホスティング]** 管理対象の Host は内部ポートを自動割り当てし、再起動後に接続を復元でき、固定ポートの競合は明確なエラーになります。 ([#11576](https://github.com/nocobase/nocobase/pull/11576))

### 🐛 不具合修正

- **[Agent]** 低速な接続で会話を開く際に、会話一覧が重複して読み込まれる問題を修正しました。 ([#11571](https://github.com/nocobase/nocobase/pull/11571))
- **[認証]** ログイン後に元のページへ戻り、クエリとフラグメントを保持します。 ([#11573](https://github.com/nocobase/nocobase/pull/11573))

## [nocobase-v3-beta/2026-11-16.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-16.1)

### 🎉 新機能

- **[プラグインライフサイクル]** Lifecycle は独立したバージョンをサポートし、下書きを含むレコード作成時に全パラメーターを固定して、設定と状態ごとの期限を保護します。 ([#11507](https://github.com/nocobase/nocobase/pull/11507))
- **[CLI]** 子アプリの作成とデプロイコマンド拡張をサポートし、リクエストごとに独立した App Host へルーティングします。 ([#11557](https://github.com/nocobase/nocobase/pull/11557))
- **[ファイル]** 同じストレージバケットを共有するファイルリポジトリごとに、アップロード先ディレクトリを設定できるようになりました。 ([#11565](https://github.com/nocobase/nocobase/pull/11565))

### 🚀 改善

- **[権限]** アプリの設定、保護された環境へのデプロイ、ナレッジ編集を開始ユーザーの権限でエージェントに許可できます。 ([#11554](https://github.com/nocobase/nocobase/pull/11554))

### 🐛 不具合修正

- **[API キー]** 既定で最大 100 文字の名前の API キーを作成・ローテーションでき、名前の検証失敗はクライアントエラーとして返します。 ([#11558](https://github.com/nocobase/nocobase/pull/11558))
- **[サーバー]** サーバーで環境プロキシを使用している場合でも、子アプリケーションのページと WebSocket 接続にアクセスできるようにしました。 ([#11564](https://github.com/nocobase/nocobase/pull/11564))
- **[メール]** メール接続の失敗をプロトコルと原因別に表示し、認証情報を含まない診断ログを記録します。 ([#11566](https://github.com/nocobase/nocobase/pull/11566))

## [nocobase-v3-beta/2026-11-13.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-13.2)

### 🎉 新機能

- **[CLI]** CLI で宣言された操作キーを安全に再利用し、大容量ファイルをストリーミング送信して、既存の更新と保護されたインストール動作を維持した独立の公開インストーラーを提供します。 ([#11535](https://github.com/nocobase/nocobase/pull/11535))
- **[Agent]** 設定済みのサービス認証情報を使い、DeepSeek モデルのネイティブエージェントでウェブ検索を利用できるようになりました。 ([#11551](https://github.com/nocobase/nocobase/pull/11551))

### 🚀 改善

- **[リリース管理]** 環境内のアプリが増えても一覧の応答性を保ち、検索文字列をそのまま照合します。 ([#11553](https://github.com/nocobase/nocobase/pull/11553))

### 🐛 不具合修正

- **[リリース管理]** 停滞したリリースのダウンロードをタイムアウトし、キャンセル可能にして後続のデプロイを継続します。 ([#11547](https://github.com/nocobase/nocobase/pull/11547))

## [nocobase-v3-beta/2026-11-13.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-13.1)

### 🎉 新機能

- **[Agent]** アプリケーションは Agents から独立して CLI を配布でき、既存の Agents 環境のダウンロードと更新プロトコルも維持されます。 ([#11539](https://github.com/nocobase/nocobase/pull/11539))

### 🚀 改善

- **[Agent]** 実行環境の一覧で、各コーディングツールの横に同時実行数の上限と現在の実行数を表示します。 ([#11530](https://github.com/nocobase/nocobase/pull/11530))
- **[アプリテンプレート]** 新しいアプリケーションのテストファイルを並列で実行し、`pnpm test` が数倍速く完了するようにします。 ([#11543](https://github.com/nocobase/nocobase/pull/11543))

### 🐛 不具合修正

- **[認証]** 認証依存関係を更新し、ログインの安全性を高めながらパスワード再設定を引き続き利用できるようにします。 ([#11526](https://github.com/nocobase/nocobase/pull/11526))
- **[メール]**
  - メールボックスの照合中や同期の合間にも新しい IMAP メールをすばやく取り込み、大きなメールボックスの同期を安全に再開します。 ([#11529](https://github.com/nocobase/nocobase/pull/11529))
  - メールプラグインは、IMAP 同期に必要な imapflow 2.2.9 以降を必須とするようになりました。 ([#11550](https://github.com/nocobase/nocobase/pull/11550))
- **[Agent]** 会話中の Runner がアップロードしたファイルを返信に表示し、会話とともに保持します。 ([#11532](https://github.com/nocobase/nocobase/pull/11532))
- **[リリース管理]** アプリホストがメモリ不足で拒否したデプロイを再試行すると展開済みのリリースを再利用し、各アプリには分かりやすい状態が 1 つだけ表示され、容量に関するメッセージも読みやすくなりました。 ([#11544](https://github.com/nocobase/nocobase/pull/11544))

## [nocobase-v3-beta/2026-11-12.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-12.1)

### 🎉 新機能

- **[サーバー]** Plugins can provide application-local ID generation without replacing the application's ID provider, while keeping synchronous generation and previously resolved service references. ([#11489](https://github.com/nocobase/nocobase/pull/11489))
- **[アプリ作成]** Create multi-app projects with a root Main application, independently deployed children, and synchronized development, migration and deployment Skills. ([#11497](https://github.com/nocobase/nocobase/pull/11497))

### 🚀 改善

- **[ユーザー]** Invitation emails are now written in one language chosen when inviting, with a localized subject and expiry time, and the sign-up page opens in that language. ([#11482](https://github.com/nocobase/nocobase/pull/11482))
- **[Skills]** Table row actions in new and template pages now sit in one consistent "⋮" menu at the end of the row, with no actions column header and no pinned column. ([#11484](https://github.com/nocobase/nocobase/pull/11484))
- **[Agent]** The runtime list shows each coding tool's quota usage and when an exhausted quota resets, and its version column shows only Latest or Upgradable. ([#11494](https://github.com/nocobase/nocobase/pull/11494))
- **[プロジェクト]**
  - Refresh task reminders faster for people responsible for a small part of a large project backlog. ([#11502](https://github.com/nocobase/nocobase/pull/11502))
  - Reduce project task grouping work while preserving visible parent context and dependency counts. ([#11503](https://github.com/nocobase/nocobase/pull/11503))
- **[ナレッジベース]** Load knowledge-space directories with fewer queries while preserving document visibility and archived counts. ([#11506](https://github.com/nocobase/nocobase/pull/11506))
- **[アプリテンプレート]** Move the Main-only multi-app template and scenario Skills to Pro, delivering child applications through deployment archives. ([#11511](https://github.com/nocobase/nocobase/pull/11511))

### 🐛 不具合修正

- **[デモモード]** Fix a blank application when Demo Mode is registered in an application whose System settings nest categories and modules under the same path. ([#11455](https://github.com/nocobase/nocobase/pull/11455))
- **[メール]** Speed up IMAP synchronization and attachment downloads, and tolerate mailbox changes during verification. ([#11490](https://github.com/nocobase/nocobase/pull/11490))
- **[Agent]** Clarified runtime quota settings and empty states, kept thresholds visible to viewers, and displayed quota windows in readable units ([#11493](https://github.com/nocobase/nocobase/pull/11493))
- **[ユーザー]** After registering with automatic sign-in turned off, the register page now shows that the request was submitted instead of an empty form. ([#11495](https://github.com/nocobase/nocobase/pull/11495))
- **[CLI]** Build applications without compiling unrelated example applications, with a larger default compiler heap. ([#11508](https://github.com/nocobase/nocobase/pull/11508))
- **[アプリ作成]** Add scoped NocoBase registry selection while preserving the legacy --registry option with migration guidance. ([#11512](https://github.com/nocobase/nocobase/pull/11512))
