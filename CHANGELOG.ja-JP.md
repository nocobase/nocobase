# 変更履歴

このファイルには NocoBase 3 の主な変更を、リリースごとに 1 セクションずつ記録します。`nocobase-v3-beta/<日付>.<連番>` はベータ版、`nocobase-v3/<日付>.<連番>` は正式版です。各リリースで公開されたパッケージのバージョンは対応する GitHub Release を、各パッケージ自体の変更はパッケージ内の CHANGELOG.md を参照してください。

## [nocobase-v3-beta/2026-12-17.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-17.2)

### 🎉 新機能

- **[アプリ基盤]** 他のプラグインの CLI トピックにコマンドを、レイアウトに子ページを追加できるようになり、拡張先のプラグインがなくても CLI ヘルプを表示できます。 ([#12212](https://github.com/nocobase/nocobase/pull/12212))

### 🚀 改善

- **[アプリホスティング]** App Host で完全なバックアップからファイルのみを復元し、データベースには触れないようにします。 ([#12193](https://github.com/nocobase/nocobase/pull/12193))
- **[CLI]** システムの tar と利用可能な場合は pigz でアプリのパッケージ作成とインストールを高速化し、展開前に危険な項目を拒否します。 ([#12210](https://github.com/nocobase/nocobase/pull/12210))
- **[組織]**
  - システム設定の組織関連ページを、デフォルトで折りたたまれた「組織」サブメニューにまとめました。 ([#12224](https://github.com/nocobase/nocobase/pull/12224))
  - 新規アプリで組織プラグインを既定でプリインストール・有効化しないようにし、必要に応じて `@nocobase/app-plugin-organization` をインストール・登録する方式にしました。 ([#12226](https://github.com/nocobase/nocobase/pull/12226))

### 🐛 不具合修正

- **[Agent ランナー]** ACP タスクでクォータの枯渇を通知し、Antigravity ではモデルグループ別に使用量を表示して中断時にもトークン数を保持するようにしました。 ([#12196](https://github.com/nocobase/nocobase/pull/12196))
- **[バックアップ]** KingbaseES のバックアップと復元を対象テナントのスキーマに限定し、同じデータベースの他のテナントのデータを保護します。 ([#12218](https://github.com/nocobase/nocobase/pull/12218))
- **[Skills]** `pnpm install` によって `.agents/skills/` 配下に `node_modules` のシンボリックリンクが生成されるのを防ぎ、コーディングエージェント起動時のスキルスキャンによるタイムアウトを解消しました。 ([#12221](https://github.com/nocobase/nocobase/pull/12221))
- **[Agent]** 「自分の会話」で別のエージェントとの会話を始めると、再読み込み後もサイドパネルの新しい会話でそのエージェントが選択されます。 ([#12222](https://github.com/nocobase/nocobase/pull/12222))

## [nocobase-v3-beta/2026-12-17.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-17.1)

### 🎉 新機能

- **[組織]** 部門とメンバーを管理し、部門にロールを割り当て、ユーザーの所属部門に応じてアクセスできるレコードを制御できるようになりました。 ([#12195](https://github.com/nocobase/nocobase/pull/12195))
- **[設定]** サーバープラグインで独自の検証ルールと機密項目を持つプロバイダーを追加し、CLI で利用可能な種類と書き込み先を確認できます。 ([#12201](https://github.com/nocobase/nocobase/pull/12201))
- **[Agent]** アプリは閲覧可能なページのレコードを新しい会話に自動で関連付け、リンクの開き方を設定し、パネルの既定のエージェントまたは指定したチャットエージェント ID で会話を開始できます。 ([#12205](https://github.com/nocobase/nocobase/pull/12205))

### 🚀 改善

- **[アプリテンプレート]** 設定サイドバーをデフォルトでフラット表示にし、AI を初期状態で折りたたまれたサブメニューとしてまとめ、3 択の設定メニュースタイル切替を構成可能なメニュープリミティブ（`item`、`submenu`、`group`、`divider`）に置き換えるとともに、行間をメインナビゲーションと統一しました。 ([#12187](https://github.com/nocobase/nocobase/pull/12187))
- **[通知]** 通知のタイトルと本文のそれぞれにある「変数を挿入」メニューから、グループと名前で変数を選んで挿入できます。 ([#12191](https://github.com/nocobase/nocobase/pull/12191))
- **[Skills]** 非推奨プラグインに対して `nocobase plugin register` と `plugin inspect` で警告を表示し、エージェントが非推奨の承認・タスクセンタープラグインを新規導入しないようにしました。 ([#12192](https://github.com/nocobase/nocobase/pull/12192))
- **[設定]** 共通のアプリケーション設定画面と参照 API を廃止したため、外観とメールボックスはシステム設定で管理し、設定値とノードの状態はローカル CLI で確認してください。 ([#12197](https://github.com/nocobase/nocobase/pull/12197))
- **[CLI]** CLI コマンドに複数の必須権限を指定できるようになり、すべての権限を持つ利用者にのみコマンドが表示され、エージェントが直接呼び出す際にも同じ権限が必要になります。 ([#12204](https://github.com/nocobase/nocobase/pull/12204))
- **[Agent]** チャットパネルは再読み込み後も前の状態に戻り、パネルの会話一覧から全画面の一覧を開けるようになり、未読の会話はタイトルの後ろの点だけで示されます。アプリはチャットのアイコンと言語に合わせたツール名を設定できます。 ([#12206](https://github.com/nocobase/nocobase/pull/12206))

### 🐛 不具合修正

- **[アプリホスティング]** App Host の既定の 404 応答に管理ルートが表示されなくなり、商用データベースドライバーが見つからない場合は CLI に Pro のプライベートレジストリの URL が表示されます。 ([#12198](https://github.com/nocobase/nocobase/pull/12198))
- **[監査]** 監査ログに権限セットの識別子が表示され、アクセスキーと署名キーは既定でマスクされます。 ([#12199](https://github.com/nocobase/nocobase/pull/12199))
- **[データベース]** PostgreSQL でリレーションまたは明示的なインデックスが主キーや一意制約と同じ列を使用すると、マイグレーションに失敗する問題を修正しました。 ([#12200](https://github.com/nocobase/nocobase/pull/12200))
- **[設定]**
  - 幅の広い画面で、「インターフェースと外観」ページの保存バーがフォームに揃い、ライブプレビューの下まで伸びなくなりました。 ([#12202](https://github.com/nocobase/nocobase/pull/12202))
  - プロバイダー設定を別名で保存してもフィールドのロックが適用され、種類の変更で機密扱いになる値について CLI が警告するようになりました。 ([#12208](https://github.com/nocobase/nocobase/pull/12208))
- **[組織]** メンバーページの組織未作成時のボタンを「部署へ」に変更し、開くページの名前と揃えました。 ([#12203](https://github.com/nocobase/nocobase/pull/12203))

## [nocobase-v3-beta/2026-12-16.3](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.3)

### 🎉 新機能

- **[メールボックス]** 「システム設定 › メールボックス」でメールプロバイダーの追加・編集・無効化と、同期やプッシュの設定変更ができるようになりました。config.yml の編集や再起動は不要です。メール関連ページの名称は「メールボックス」に統一されました。 ([#12177](https://github.com/nocobase/nocobase/pull/12177))
- **[通知]** 対応する通知テンプレートをチャネルと言語ごとに編集でき、メールにはテンプレートに記載したリンクだけが含まれます。 ([#12189](https://github.com/nocobase/nocobase/pull/12189))

### 🚀 改善

- **[権限]** 権限エディタの「業務操作」を「システム設定」と同じ 4 列グリッドに揃え、モジュール間の視認性を向上させました。 ([#12176](https://github.com/nocobase/nocobase/pull/12176))
- **[アプリテンプレート]** サイドバーフッターの重複する上下パディングを削除し、アイコンの配置を保ちつつ余白をコンパクトにしました。 ([#12180](https://github.com/nocobase/nocobase/pull/12180))

### 🐛 不具合修正

- **[バックアップ]** スキーマ単位のバックアップと復元に対応していることを確認できない場合、App Host は稼働中のアプリを停止せずに PostgreSQL のデプロイ、バックアップ、復元を拒否します。 ([#12155](https://github.com/nocobase/nocobase/pull/12155))
- **[アプリテンプレート]** ブラウザタブのアイコンを NocoBase 公式サイトと統一し、縦横比を修正します。 ([#12172](https://github.com/nocobase/nocobase/pull/12172))
- **[メールボックス]** メール設定の保存時に、変更がなくても設定が古い場合や保存できない場合は通知し、環境変数で隠れた保存済みの値を正しく置き換え、表示名が既存のものと重複するメールプロバイダーの追加を拒否します。 ([#12188](https://github.com/nocobase/nocobase/pull/12188))

## [nocobase-v3-beta/2026-12-16.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.2)

### 🚀 改善

- **[Agent]** Chat Agent での操作権限チェックを有効化し、「現在のユーザーに従う（業務操作のみ）」権限範囲を追加するとともに、API キーと Agent で人手専用操作をアイコンとツールチップでインライン表示し、Agent 編集をロール権限エディタ共通の 2 タブ子ページに刷新しました。 ([#12163](https://github.com/nocobase/nocobase/pull/12163))

### 🐛 不具合修正

- **[認証コード]** 新しい PostgreSQL データベースに認証コードプラグインをインストールするとアプリが起動できない問題を修正しました。 ([#12168](https://github.com/nocobase/nocobase/pull/12168))

## [nocobase-v3-beta/2026-12-16.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-16.1)

### 🎉 新機能

- **[バックアップ]** 外部データベースとリモートストレージをそのままにして、アプリのローカルファイルだけをバックアップ、復元できるようになりました。 ([#12130](https://github.com/nocobase/nocobase/pull/12130))
- **[Agent]**
  - チャットの入力欄で推論の強さと Coding Agent の実行環境を選べるようになり、既存の会話は次のメッセージで別の実行環境に切り替えられます。狭い画面ではこれらのオプションが「会話オプション」ボタンにまとまります。 ([#12145](https://github.com/nocobase/nocobase/pull/12145))
  - Agents プラグインを使用するアプリケーションのアカウントメニューに「エージェントで使用」が追加され、独自ブランドのアプリ CLI・標準スキル・権限管理付きオンボーディングを提供します。 ([#12153](https://github.com/nocobase/nocobase/pull/12153))
- **[設定]** システム設定でアプリケーション名、ロゴ、テーマ、レイアウト、既定の言語を変更でき、その権限をロールに付与できます。 ([#12166](https://github.com/nocobase/nocobase/pull/12166))

### 🚀 改善

- **[アプリホスティング]** 大きなアプリのリリースを展開する時間を短縮し、ピーク時のメモリ使用量を削減しました。 ([#12143](https://github.com/nocobase/nocobase/pull/12143))
- **[アプリテンプレート]** ホーム画面とシステム設定画面でサイドバーフッターの表示を統一し、CE/Pro/EE エディションバッジとバージョンを表示するようにしました。 ([#12157](https://github.com/nocobase/nocobase/pull/12157))
- **[設定]** ロールと権限に「アプリケーション設定」を表示しなくなりました。ログイン済みのユーザーは、アドレスを知っていればこの読み取り専用ページを開けます。 ([#12165](https://github.com/nocobase/nocobase/pull/12165))

### 🐛 不具合修正

- **[Agent]** Agent パネルのコンテキストチップは利用可能な幅をすべて使ってから省略表示し、送信済みメッセージの下の長いコンテキストも先頭が切れなくなりました。 ([#12115](https://github.com/nocobase/nocobase/pull/12115))
- **[権限]** 1 つのトランザクションで多数のユーザーを作成する際に、デフォルトの権限を割り当てるためのメモリ使用量を削減しました。 ([#12137](https://github.com/nocobase/nocobase/pull/12137))
- **[CLI]** ローカルの Default アプリのデプロイパッケージに、ワークスペース内の最新のサーバー側の変更とローカルでリンクしたプラグインが含まれるようになりました。 ([#12146](https://github.com/nocobase/nocobase/pull/12146))
- **[Agent ランナー]** Codex の起動がプロンプト送信前に停止した場合は自動で一度再試行し、起動に失敗すると応答のなかった手順を表示します。 ([#12152](https://github.com/nocobase/nocobase/pull/12152))
- **[認証]** 認証設定ページの「有効にする方法」をクリックしても、シングルサインオン、ソーシャルログイン、2 要素認証、パスキーのガイドが開かない問題を修正しました。 ([#12164](https://github.com/nocobase/nocobase/pull/12164))

## [nocobase-v3-beta/2026-12-15.2](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-15.2)

### 🎉 新機能

- **[バックアップ]** PostgreSQL のホスト型テナントは、同じデータベース内の他のテナントを停止せずに自分のスキーマをバックアップおよび復元できます。 ([#12140](https://github.com/nocobase/nocobase/pull/12140))

### 🚀 改善

- **[クライアント]** WebSocket 接続が遅い、または遮断されていても、サインイン済みのユーザーはすぐにアプリケーションに入れるようになり、全画面の「接続できません」ページは再試行操作付きの操作を妨げないネットワーク通知に置き換わりました。 ([#12132](https://github.com/nocobase/nocobase/pull/12132))
- **[設定]** 実行時の設定変更は既定でデータベースに保存されるようになり、「アプリケーション設定」ページはメニューに表示されない読み取り専用の画面になりました。 ([#12134](https://github.com/nocobase/nocobase/pull/12134))
- **[Agent]** チャットのサイドパネルでは、全画面の会話と同じく入力欄のツールバーに Agent の選択が表示され、新しい会話でも既存の会話でも検索や見出しのない同じ一覧から Agent を選べます。Chat Agent / Coding Agent の切り替えはなくなり、会話一覧にはすべての会話が表示され、新しい会話ではどの Agent も選べます。 ([#12136](https://github.com/nocobase/nocobase/pull/12136))

### 🐛 不具合修正

- **[Agent]** Chat Agent のターンがステップ上限に達すると、一時停止として表示され「続ける」ボタンが表示されます。また、Agent の仮想シェルで /dev/null に書き込むコマンドが失敗しなくなりました。 ([#12116](https://github.com/nocobase/nocobase/pull/12116))
- **[CLI]**
  - CLI が追加の権限条件に応じてコマンドを絞り込み、入力エラーのある項目を表示するようになりました。 ([#12117](https://github.com/nocobase/nocobase/pull/12117))
  - 本番ビルドでプラグインが TypeScript 6 を使ってスクリプトをチェックする際に、組み込み型が見つからないと誤って報告される問題を修正しました。 ([#12118](https://github.com/nocobase/nocobase/pull/12118))
- **[ユーザー]** ユーザーの作成・編集や招待の承諾で、ユーザー名が規則に合わない場合はサーバーエラーではなくユーザー名欄の下に理由を表示し、保存結果が不明な場合は「再試行」を表示します。 ([#12131](https://github.com/nocobase/nocobase/pull/12131))
- **[権限]** ロールの編集時に、高リスクの権限の説明が確認ダイアログに表示され、確認後も選択した権限の横で確認できます。 ([#12135](https://github.com/nocobase/nocobase/pull/12135))

## [nocobase-v3-beta/2026-12-15.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-15.1)

### 🚀 改善

- **[設定]** アプリケーション設定に、アイコン表示へ折りたためるセクションサイドバーを導入しました。セクションを選んでも検索と絞り込みが保たれ、保存前に未保存の変更を一覧で確認でき、未保存のまま離れる前に確認します。 ([#12122](https://github.com/nocobase/nocobase/pull/12122))

### 🐛 不具合修正

- **[通知]** `{{document.title}}` のようにドットを含む変数を持つ通知種別で、既定の文面を再び保存できるようになりました。 ([#12099](https://github.com/nocobase/nocobase/pull/12099))
- **[CLI]** `nocobase dev` はバックエンドの初回起動に失敗した場合やポートが競合した場合に別のアプリへリクエストを転送せずに停止し、再読み込み時のコードの誤りを修正すると元の URL で利用を再開できます。 ([#12121](https://github.com/nocobase/nocobase/pull/12121))

## [nocobase-v3-beta/2026-12-14.1](https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-12-14.1)

### 🎉 新機能

- **[認証]**
  - LDAP または Microsoft Active Directory のアカウントでサインインできるようになり、初回サインイン時にユーザーを作成し、ディレクトリのグループを権限セットに対応付けられます。 ([#11914](https://github.com/nocobase/nocobase/pull/11914))
  - サインイン方法を追加するプラグインは、サポートされた認証 API を通じて、自身のデータベーストランザクション内でユーザーとアカウントの作成・連携・ロックを行えるようになり、認証フックもそのまま適用されます。 ([#12052](https://github.com/nocobase/nocobase/pull/12052))
  - 認証設定ページの「サインインページに表示される内容」で、LDAP などのサインイン方法を設定された名前で表示し、有効なのにアプリのサインインページに表示されていない方法を示すようになりました。 ([#12054](https://github.com/nocobase/nocobase/pull/12054))
  - LDAP サインインで、Google Workspace のセキュア LDAP など、クライアント証明書を求めるディレクトリにクライアント証明書を提示できるようになりました。 ([#12057](https://github.com/nocobase/nocobase/pull/12057))
- **[ユーザー]**
  - ユーザー管理で、ユーザーの招待と未承諾の招待の管理、パスワードのリセット、ユーザーの削除ができるようになり、一覧にユーザー名と作成日を表示して並べ替え・更新・スマートフォン向けカード表示に対応し、操作が拒否された理由を具体的に表示します。 ([#12009](https://github.com/nocobase/nocobase/pull/12009))
  - サーバープラグインは、トランザクションのコミット後にアカウントの無効化、有効化、削除イベントを購読できます。 ([#12015](https://github.com/nocobase/nocobase/pull/12015))
- **[Agent]**
  - 使用量ページで Chat Agent の会話を Coding Agent の実行とあわせて集計するようになりました。モデルサービスや会話を削除しても履歴は残ります。すべてのモデルにキャッシュ価格・通貨・メモを設定でき、他の人の変更を上書きすることもありません。 ([#12012](https://github.com/nocobase/nocobase/pull/12012))
  - 業務ページから独自のスコープで Agent パネルを開き、専用の説明と例文を表示できます。再度開くと空の会話や進行中の会話を再利用し、履歴に無題の会話が増えなくなります。 ([#12090](https://github.com/nocobase/nocobase/pull/12090))
- **[アプリテンプレート]**
  - `config.yml` でシステム設定の入口の位置（サイドバー、ヘッダー、非表示）を設定し、独自のロゴ、アイコン、サイドバーのフッターでブランドを設定できます。設定メニューでは検索ボックスと折りたたみ可能なカテゴリで設定をすばやく見つけられます。 ([#12013](https://github.com/nocobase/nocobase/pull/12013))
  - 設定メニューのカテゴリ表示（折りたたみ、グループ、サブメニュー）とサイドバーの配置（標準、フローティング、インセット）を選べるようになり、設定の検索欄が常に表示されます。 ([#12043](https://github.com/nocobase/nocobase/pull/12043))
- **[設定]**
  - プラグインから独自のランタイム設定ストアバックエンドを登録して `config.store.type` で選択できるようになり、組み込みの `file` 設定ストアを廃止しました。 ([#12019](https://github.com/nocobase/nocobase/pull/12019))
  - 「システム設定 › アプリケーション設定」ページを追加しました。すべての実行時設定とその出所を確認し、事前チェックのうえでオンライン変更やデフォルトへの復元、インスタンスの再起動、各インスタンスの同期状態の確認ができます。 ([#12071](https://github.com/nocobase/nocobase/pull/12071))
  - 管理者は設定 API または CLI から名前付きのメール送信設定、通知チャネル、メールプロバイダーを追加、置換、リセットでき、認証情報はランタイム設定ストアで暗号化されます。 ([#12082](https://github.com/nocobase/nocobase/pull/12082))
  - 管理者は設定 API で名前付き設定グループを確認し、ローカルファイルシステム、S3、Alibaba Cloud OSS のディスクを管理できます。 ([#12091](https://github.com/nocobase/nocobase/pull/12091))
  - アプリケーション設定が設定セクションごとに整理され、セクションをまたいで検索できるようになり、管理者はメールプロバイダー、システムメール送信元、通知チャネル、ストレージディスクを画面上で追加・編集・置換・削除できます。 ([#12092](https://github.com/nocobase/nocobase/pull/12092))
  - アプリケーション設定に、インターフェースと外観（ライブプレビュー付き）、メールボックス（OAuth リダイレクト URL 付き）、ファイルストレージ（既定ディスクの設定と接続テスト）、通知チャネルの専用パネルを追加し、メール・ファイルストレージ・通知の設定ページから直接開けるようにしました。 ([#12101](https://github.com/nocobase/nocobase/pull/12101))
- **[CLI]** 設定コマンドは書き込み先を自動で選択し、上位の設定による上書きを報告し、検証付きの JSON 一括更新に対応します。 ([#12031](https://github.com/nocobase/nocobase/pull/12031))
- **[通知]** 新しいアプリではブラウザープッシュが既定で有効になり、/main などのサブパスでも動作します。長いメッセージは失敗せずに短縮され、1 人あたりのデバイスは 20 台までとなり、サインアウト時にはブラウザーの登録が解除されます。 ([#12051](https://github.com/nocobase/nocobase/pull/12051))
- **[アプリホスティング]** Host の管理側で非アクティブなバージョンと継続的なメモリ不足を検出し、正常なアプリを停止せずに復旧できます。 ([#12072](https://github.com/nocobase/nocobase/pull/12072))
- **[権限]**
  - 複数の権限のいずれかでページを開けるようになり、API キーとエージェントはページ権限を使用できなくなりました。 ([#12077](https://github.com/nocobase/nocobase/pull/12077))
  - ロールエディターは権限の下書きとメンバーを分け、プラグインが宣言したページ、業務操作、システム設定を一覧し、自動で行った連動変更を元に戻せるようになりました。 ([#12085](https://github.com/nocobase/nocobase/pull/12085))
  - `nocobase authorization check` で、アプリの起動前にページ権限と操作権限の設定ミスを検出できます。 ([#12110](https://github.com/nocobase/nocobase/pull/12110))

### 🚀 改善

- **[Agent]**
  - Agent サイドパネルと「マイ会話」で同じ会話が二重に表示されなくなり、「サイドパネルで開く」でパネルが開いたままになり、パネル幅を調整できるようになりました。「マイ会話」は全幅で検索・フィルター・行操作に対応し、個人設定 › Agent に実行環境の優先設定を追加し、使用量と実行環境の表示を改善しました。 ([#12008](https://github.com/nocobase/nocobase/pull/12008))
  - エージェントの業務、ポータル、システムの操作権限を個別に設定でき、個人用画面には本人のデータだけが表示されます。 ([#12086](https://github.com/nocobase/nocobase/pull/12086))
- **[アプリテンプレート]**
  - 個人設定の環境設定で言語を検索して選べるようになり、カラーモードとテーマをプレビューで選べます。カラーモードとテーマはアカウントに保存され、他のブラウザやタブにも反映されます。 ([#12010](https://github.com/nocobase/nocobase/pull/12010))
  - ホームページの機能カードから各機能のページを直接開けるようになり、閲覧者が使える機能だけを表示します。 ([#12017](https://github.com/nocobase/nocobase/pull/12017))
- **[通知]**
  - 受信トレイをコンテンツ領域いっぱいの 2 カラムのワークスペースに刷新し、保留中・未読・すべてのタブと 1 つの種類フィルターを備えました。ヘッダーのポップオーバーでは読み込み失敗時に再試行でき、「すべて既読にする」の失敗を通知します。 ([#12014](https://github.com/nocobase/nocobase/pull/12014))
  - 個人の通知設定に受信方法が表示されるようになり、各スイッチが個別に保存され、使われないチャネル列は表示されず、スマートフォンにも対応し、このブラウザーでプッシュを受信できない場合は理由が明示されます。 ([#12026](https://github.com/nocobase/nocobase/pull/12026))
  - システム設定 › 通知では、チャネルを読み取り専用で問題点と config.yml の設定ガイドとともに表示し、通知種類をメッセージ種別ごとの列にして文面のライブプレビューを加え、送信記録をページ番号で切り替えられるようにしました。 ([#12028](https://github.com/nocobase/nocobase/pull/12028))
- **[認証]** 認証設定でサインインプロバイダーを追加でき、プラグイン内部のプロバイダーは表示されず、ガイドのパンくずは「認証」を経由します。アカウントとセキュリティでは連携解除と他のデバイスからのサインアウトの前に確認し、読み込み中や失敗を正しく表示します。プラグインの文言は全言語に翻訳されました。 ([#12016](https://github.com/nocobase/nocobase/pull/12016))
- **[メール]**
  - メールの選択リストをアプリの他の画面と同じセレクトに統一し、メール画面のフィルターを 1 行にまとめました。 ([#12018](https://github.com/nocobase/nocobase/pull/12018))
  - メールボックス接続ページは、プロバイダーと実行時設定を読み取り専用で表示し、要確認の問題と変更方法を示すようになりました。アカウントはすべての状態で絞り込んでページ送りでき、ログの期間はページ移動で変わらず、メンバーの処理を再試行・キャンセルする前に確認します。 ([#12089](https://github.com/nocobase/nocobase/pull/12089))
  - 個人設定 › メールアカウントはメールを利用できるメンバーにだけ表示され、保存していない署名・テンプレート・ラベルは失う前に確認し、アカウントの接続や署名・テンプレート・リンクの検索と編集がデスクトップでもスマートフォンでも使いやすくなりました。 ([#12097](https://github.com/nocobase/nocobase/pull/12097))
  - メールワークスペースに一括操作、ホバー時のクイック操作、フィルターポップオーバー、サイドバーの件数表示、ページ送りを追加しました。チームメールには既読・フォルダー・スター付きのフィルター、操作の確認、狭い画面でのカード表示、添付ファイルのダウンロードと前後の移動ができる詳細ドロワーを追加しました。署名とテンプレートの画像はインライン添付として送信され、Gmail などのメールアプリで表示されるようになりました。 ([#12098](https://github.com/nocobase/nocobase/pull/12098))
- **[設定]**
  - 1 つのコマンドで設定の書き込み先とリビジョンを確認し、セクション別に設定を検索して、変更に失敗した場合は修正方法を確認できます。 ([#12030](https://github.com/nocobase/nocobase/pull/12030))
  - 管理者はアプリケーション設定ページからクライアントのレイアウト、ロゴのバリエーション、サイドバーフッターの設定をオンラインで即時編集でき、多言語ラベルとサーバー定義のカラースキーム・テーマ選択肢をドロップダウンから利用できるようになりました。 ([#12084](https://github.com/nocobase/nocobase/pull/12084))
- **[認証コード]** 新規アプリケーションには認証コードプラグインがプリインストールされなくなりました。認証コードや追加認証が必要な場合は、必要に応じてインストールしてください。 ([#12033](https://github.com/nocobase/nocobase/pull/12033))
- **[データベースエクスプローラー]** 「データベース」設定ページで、テーブルのコメント、フィールドの説明・既定値・属性、インデックス、制約、ビューの SQL を表示し、必要時に読み込む物理構造ビューと更新ボタンを追加しました。サイドバーや Agent パネルを開いてもフィールド表が崩れず、データベースのエラーも「接続できない」と一括りにせず正確に表示します。 ([#12034](https://github.com/nocobase/nocobase/pull/12034))
- **[サーバー]**
  - スタンドアロンサーバーのプロキシは、元のホスト名で HTTPS 証明書を検証したまま、プラグインが確認したアドレスへ接続できます。 ([#12038](https://github.com/nocobase/nocobase/pull/12038))
  - 管理者は未設定の実行時設定を直接変更し、プラグインに必要な設定セクションの不足を CLI で確認できます。 ([#12075](https://github.com/nocobase/nocobase/pull/12075))
- **[クライアント]**
  - オーバーレイが現在のアドレスに履歴エントリを追加でき、戻る操作で閉じても、ページの未保存の変更の破棄確認は表示されません。 ([#12039](https://github.com/nocobase/nocobase/pull/12039))
  - プラグイン開発者はアプリケーション設定フォームをまとめて登録し、クライアントの終了時に自動で登録を解除できます。 ([#12114](https://github.com/nocobase/nocobase/pull/12114))
- **[Skills]** アプリケーション、ローカルプラグイン、ポータルの lint で、独自に実装したレコード一覧、ステータスバッジ、フォームを検出できるようになりました。 ([#12042](https://github.com/nocobase/nocobase/pull/12042))
- **[API キー]**
  - 個人用およびシステム用の API キーにユーザー一覧の読み取り権限を明示的に付与でき、アカウントの変更は引き続きログインしたユーザーに限られます。 ([#12053](https://github.com/nocobase/nocobase/pull/12053))
  - API キーの権限エディターがロールエディターと揃いました。ページアクセスと人のみの操作は一覧から外れて折りたたみの注記に表示され、システムキーにも「読み取りのみ」と「クリア」のクイック設定が加わります。 ([#12088](https://github.com/nocobase/nocobase/pull/12088))
- **[ファイル]** 設定ページで、保存前にストレージドライバーと同じルールでファイルストレージのディスク設定を検証できるようになりました。 ([#12058](https://github.com/nocobase/nocobase/pull/12058))
- **[ユーザー]** 管理者はユーザー管理ページへのアクセスと各ロールが閲覧・管理できるアカウントの範囲を個別に設定し、API キーにユーザー一覧の読み取り権限を明示的に付与できます。 ([#12078](https://github.com/nocobase/nocobase/pull/12078))
- **[権限]**
  - 管理者はデータルールで個別のレコードを選択でき、既定のアクセス範囲がロールの範囲より広い場合に警告が表示され、ルールの管理にはログインが必要になります。 ([#12081](https://github.com/nocobase/nocobase/pull/12081))
  - 管理者は設定ページの閲覧権限と API の操作権限を個別に付与でき、エージェントによるナレッジベースの変更は提案に限定されます。 ([#12083](https://github.com/nocobase/nocobase/pull/12083))
  - ロールと API キーの権限エディターをシンプルにしました。件数表示をなくし、折りたためるグループを統一し、「表示」を他の操作と並べ、システム設定は「ページに入る」スイッチと整列した操作グリッドで狭い画面にも対応します。 ([#12096](https://github.com/nocobase/nocobase/pull/12096))
  - 新しいロールは他のロール操作と同じダイアログで作成し、ロールのメンバーは権限と並ぶタブにシンプルな表（スマートフォンではカード）でメールアドレスとともに表示します。 ([#12103](https://github.com/nocobase/nocobase/pull/12103))
  - 権限チェックは、メンバーや API キーができることをロールエディターと同じタブで表示し、データ範囲のレコードの出どころを説明し、空で開くページや開けるページのない操作を示すようになりました。さらに、無効になった権限やページを一覧する「構成の健全性」タブを追加しました。 ([#12105](https://github.com/nocobase/nocobase/pull/12105))

### 🐛 不具合修正

- **[アプリ基盤]** プラグイン設定ページでは各コマンドに個別のコピーボタンを設け、更新や修復のコマンドをコピーしてもプラグインが無効化されなくなり、まだ無効化できない理由も表示します。 ([#12007](https://github.com/nocobase/nocobase/pull/12007))
- **[認証]**
  - 認証設定ページの「サインインページに表示される内容」に、プラットフォームのシングルサインオンなど、他のプラグインがサインインページに追加したサインイン方法が表示されるようになりました。 ([#12023](https://github.com/nocobase/nocobase/pull/12023))
  - LDAP サインインはグループ DN を厳密に比較し、適用できない設定の再読み込みや他のサインイン方法と重複する provider id を拒否し、接続テストではあいまいなグループのマッピングと単純バインドを拒否するディレクトリを報告します。 ([#12055](https://github.com/nocobase/nocobase/pull/12055))
- **[アプリテンプレート]**
  - システム設定メニューはすべてのカテゴリを既定で開き、設定ページを移動しても折りたたみや展開の状態を保持します。 ([#12025](https://github.com/nocobase/nocobase/pull/12025))
  - 設定メニューの submenu スタイルで、長いカテゴリ名が次の項目に折り返さず、1 行で省略表示されるようになりました。 ([#12045](https://github.com/nocobase/nocobase/pull/12045))
  - 新規アプリケーションのシステム設定に空のワークフロー管理ページが表示されなくなり、設定モジュールのタイトル下に説明が表示され、一覧のカスタム空状態に余分な余白が出なくなりました。 ([#12063](https://github.com/nocobase/nocobase/pull/12063))
- **[Agent]**
  - オンライン Agent は現在のページで選択されたスキルを保持し、1 ターンのステップ上限に達すると理由を表示します。 ([#12029](https://github.com/nocobase/nocobase/pull/12029))
  - AI 設定ページを修正しました。操作は権限に応じて表示され、チームの既定 Agent を再び設定でき、モデルサービスと実行環境の設定で入力が失われず、スキルの下書きも消えなくなり、モデルサービス・実行環境・スキルの一覧で検索、絞り込み、ページ送りができます。 ([#12035](https://github.com/nocobase/nocobase/pull/12035))
- **[通知]**
  - タブやウィンドウを切り替えても受信トレイのバッジが未読数を再取得しなくなり、新しいメッセージが届くとすぐに更新されます。 ([#12046](https://github.com/nocobase/nocobase/pull/12046))
  - 任意の名前の通知チャネルで Webhook トークンや SMS・メールの認証情報が表示されなくなり、5 通以上のメールを同時に送信してもメールが失われず、SMTP 接続も再利用されるようになりました。また、Feishu、DingTalk、SMS の送信で Markdown、レート制限、プロバイダーエラーをより確実に扱えるようになりました。 ([#12049](https://github.com/nocobase/nocobase/pull/12049))
  - 配信ログで受信者のメールアドレスと電話番号をマスクし、プロバイダーのエラー原文を保存・表示しなくなり、機密性の高い通知操作をユーザーごとにレート制限します。ワーカーがリースを失った場合やすべてのチャネルが無効な場合でも、配信が二重送信されたり待機したままになったりしなくなりました。 ([#12050](https://github.com/nocobase/nocobase/pull/12050))
- **[ファイル]**
  - ファイルストレージはアップロード先以外のファイルを返さなくなり、保存されたファイルは表示されずに常にダウンロードされ、アップロードには各ディスクのファイルサイズ上限が適用されます。新しいアプリケーションでは空の S3 ディスクの警告が出なくなり、既定のディスクの設定に誤りがあっても起動します。 ([#12048](https://github.com/nocobase/nocobase/pull/12048))
  - ファイルストレージ設定ページの表が画面幅に収まり、更新に失敗しても読み込み済みのデータを保持し、一覧から 1 台またはすべてのディスクを確認でき、OSS のカスタムドメイン、コピーできる完全な設定例、確認で残ったファイルを表示し、各表示言語の文言を修正しました。 ([#12061](https://github.com/nocobase/nocobase/pull/12061))
- **[監査]** 監査ログは設定変更をマスクし、ポータルのルートでロールを記録し、ステータスコードや国コードなどの業務フィールドを残しつつより多くの認証情報を隠し、書き込みの失敗と破棄されたイベントを記録するようになりました。 ([#12056](https://github.com/nocobase/nocobase/pull/12056))
- **[CLI]** ソースワークスペースでアプリケーションのディレクトリ外からプラグインを削除でき、ファイルストレージ画面の型チェックでサーバー側の型が読み込まれなくなりました。 ([#12070](https://github.com/nocobase/nocobase/pull/12070))
- **[Agent ランナー]** プロバイダーが HTTP 429 を返した場合でも、Runner が利用上限への到達をクォータ切れとして報告するようになりました。 ([#12076](https://github.com/nocobase/nocobase/pull/12076))
- **[設定]**
  - 管理者は自動サインインとモデルのトークン上限をスイッチと数値欄で編集し、再起動が必要な変更を確認できるようになりました。 ([#12079](https://github.com/nocobase/nocobase/pull/12079))
  - 環境変数が一部のフィールドを設定している config.yml の送信者も、オンラインで種類を切り替えられます。設定ページでは送信者のエラーを該当フィールドに表示し、既定の送信者を選択リストで表示し、参照先のグループが空のときは追加方法を案内します。 ([#12100](https://github.com/nocobase/nocobase/pull/12100))
- **[メール]** メールページへのアクセス権がなくても個人設定で自分のメールアカウントを接続でき、管理者は送信権限とチームメールの処理権限を個別に付与できます。 ([#12080](https://github.com/nocobase/nocobase/pull/12080))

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
