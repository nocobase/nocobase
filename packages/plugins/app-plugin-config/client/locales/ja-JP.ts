import type { ConfigClientResource } from './en-US.js';

const jaJP: ConfigClientResource = {
  access: {
    section: 'システム',
    settings: { application: 'アプリケーション設定' },
    actions: { read: '表示', update: '変更' },
  },
  common: { close: '閉じる', loading: '読み込み中' },
  workspace: {
    toolbar: '設定の検索と絞り込み',
    entryDiscard:
      'このフォームに入力した内容はまだ保存されておらず、失われます。',
    summary:
      '実行時の設定を管理し、各値の出どころを確認して、インスタンスを同期させます。',
    help: '値の優先順位',
    toggle: 'セクション一覧の表示を切り替え',
    title: 'セクション',
    description: '設定を表示するセクションを選択します。',
    categories: 'カテゴリ',
    collapseAll: 'すべて折りたたむ',
    expandAll: 'すべて展開',
    status: '状態で絞り込み',
    clearSearch: '検索をクリア',
    results:
      '一致するセクション：{{count}}。左側で選ぶとその位置へ移動し、絞り込みはそのまま残ります。',
    copy: 'コマンドをコピー',
    copied: 'コマンドをコピーしました',
    copyFailed: 'コマンドをコピーできませんでした',
    inherited: '未設定 · {{value}} を使用',
    notSet: '未設定',
    changesOpen: '変更一覧を表示',
    changesTitle: '未保存の変更',
    jump: '設定へ移動',
    undo: 'この変更を取り消す',
    leaveTitle: '未保存の変更を破棄しますか？',
    leaveDescription: 'まだ保存していない設定の変更は失われます。',
    stay: '編集を続ける',
    discard: '破棄して移動',
    entriesNote:
      'エントリはそれぞれのダイアログで検証・保存され、保存バーとは別に扱われます。',
    sync: '同期',
    heartbeat: 'ハートビート',
    nodesTitle: 'インスタンス',
    nodesDescription:
      '各インスタンスが実行しているストアのリビジョン、再起動待ちの設定、ファイル層と環境変数層のフィンガープリント。',
    readWrite: 'オンラインで変更可能',
    readOnly: '読み取り専用',
    pendingBadge: '再起動待ち',
    unsavedBadge: '未保存の変更：{{count}}',
    hitsBadge: '一致：{{count}}',
  },
  nav: {
    title: 'アプリケーション設定',
    description: '実行時設定、各値の取得元、インスタンス同期',
  },
  page: {
    title: 'アプリケーション設定',
    precedence:
      '値は次の順で適用されます：環境変数 > オンライン変更（store）> 設定ファイル（config.yml）> 組み込みのデフォルト。シークレットは表示されません。',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed:
      '更新できませんでした。表示中の設定は以前に読み込んだものです。',
    refresh: '更新',
    loadFailed: '設定を読み込めませんでした。',
    retry: '再試行',
    tabs: { items: '設定', nodes: 'インスタンス同期' },
    single: '単一',
    pending: {
      title_one: '{{count}} 件の設定が保存され、再起動後に反映されます',
      title_other: '{{count}} 件の設定が保存され、再起動後に反映されます',
      all: '（すべてのインスタンスの再起動が必要な設定を含む）',
      paths: '待機中：{{paths}}',
      showOnly: 'これらのみ表示',
      restart: '再起動して反映',
    },
    noStore: {
      title: '読み取り専用：実行時設定ストアが無効です',
      description:
        'ここで設定を変更し、インスタンス間で同期させるには、config.yml で config.store.type: database を設定するか、APP_CONFIG_STORE=database を設定してください。',
    },
    readOnly: {
      title: '設定を表示できますが、変更はできません',
      description:
        '設定の変更とインスタンスの再起動には「アプリケーション設定 · 変更」権限が必要です。',
    },
    storeErrors: '一部の保存済みの値を使用できませんでした：{{paths}}',
  },
  filters: {
    search: '名前、パス、説明、環境変数で検索…',
    clear: 'クリア',
    all: 'すべて',
    editable: '変更可能',
    customized: 'カスタマイズ済み',
    pendingRestart: '再起動待ち',
    lockedByEnv: '環境変数',
    empty: 'フィルターに一致する設定はありません。',
    reset: 'フィルターをリセット',
  },
  item: {
    source: {
      store: 'オンライン変更',
      deployment: '{{name}}',
      defaults: 'デフォルト',
      runtime: 'ランタイム',
      env: '環境変数',
    },
    pendingRestart: '再起動待ち',
    needsRestart: '再起動が必要',
    needsRestartAll: '全インスタンスの再起動が必要',
    encrypted: '暗号化済み',
    unsaved: '未保存',
    on: 'オン',
    off: 'オフ',
    empty: '（空）',
    secretPlaceholder: '暗号化して保存済み · 空欄で維持、入力で置き換え',
    arrayPlaceholder: 'JSON 配列（例：["a", "b"]）',
    invalidArray: 'JSON 配列を入力してください。',
    undo: '元に戻す',
    reset: 'デフォルトに戻す',
    clearSecret: 'クリア',
    willReset: '{{value}} に戻ります',
    builtIn: '組み込みのデフォルト',
    running: '実行中',
    afterRestart: '再起動後',
    shadowed:
      '保存された値 {{value}} は {{variable}} によって上書きされています',
    defaultValue: 'デフォルト：{{value}}（{{source}}）',
    shadowedRunning: '現在の実行値：{{value}}（{{variable}} から）',
    stale: {
      title: 'この変更は保存できなくなりました：',
      missing: 'この設定は一覧にありません。',
      action: 'この設定はこの変更を受け付けなくなりました。',
      secret: 'この設定の機密属性が変わりました。',
      type: 'この設定の型が変わりました。',
      permission: '設定を変更する権限がなくなりました。',
      undo: '無効な変更を取り消す',
    },
    secretNote: '暗号化して保存され、表示されません',
    details: '取得元と CLI',
    hideDetails: '非表示',
    readonly: {
      bootstrap: '起動時に読み込み',
      shadowedByEnv: '環境変数で設定',
      shadowedByEnvNamed: '{{variable}} で設定',
      locked: 'デプロイでロック済み',
      noPermission: '表示のみ',
      storeDisabled: 'ストアが無効',
      notWritable: 'オンラインで変更不可',
      variantKey: 'バリアントを選択',
      unknownPath: 'オンラインで変更不可',
      default: '読み取り専用',
    },
    provenance: {
      path: 'パス',
      apply: '反映タイミング',
      base: 'ストアを除いた値',
      variable: '環境変数',
      none: 'なし',
      cli: '同等の CLI コマンド',
      applyValues: {
        live: 'live（即時反映）',
        restart: 'restart（このインスタンスの再起動後）',
        'restart-all': 'restart-all（すべてのインスタンスの再起動後）',
      },
    },
  },
  draft: {
    count_one: '{{count}} 件の未保存の変更',
    count_other: '{{count}} 件の未保存の変更',
    note: '変更はドライランで確認してからまとめて保存されます。',
    stale:
      '次の設定は以前と同じ形では提供されなくなりました。変更を取り消してください：{{paths}}',
    discard: '破棄',
    discardStale: '無効な変更を取り消す',
    review: '確認して保存（{{count}}）',
    checking: '確認中…',
  },
  save: {
    title: '変更の確認',
    description:
      'ストアのリビジョン #{{revision}} に基づき、{{count}} 件の変更を保存します。',
    effect: {
      now: 'すべて即時反映されます。再起動は不要です。',
      restart: '一部の変更はインスタンスの再起動後に反映されます。',
      restartAll:
        '一部の変更はすべてのインスタンスの再起動後にのみ反映されます。',
      shadowed:
        '一部の変更は環境変数で上書きされるため、実行中の値は変わりません。',
    },
    verdict: {
      now: '即時',
      restart: '再起動後',
      restartAll: '全インスタンスの再起動後',
      shadowed: '環境変数で上書き',
    },
    set: '変更',
    unset: 'リセット',
    secretChanged: '新しいシークレット',
    audit:
      '監査ログにはパス、リビジョン、保存者が記録され、シークレットの値は記録されません。',
    stale:
      'チェック後に変更内容またはストアのリビジョンが変わりました。保存する前にもう一度チェックしてください。',
    blocked:
      '一部の変更はこのままでは保存できません。戻って無効な変更を先に取り消してください。',
    recheck: '再チェック',
    back: '編集に戻る',
    confirm: '保存',
    saving: '保存中…',
    savedNow:
      'リビジョン #{{revision}} を保存しました。変更は反映されています。',
    savedRestart:
      'リビジョン #{{revision}} を保存しました。一部の変更は再起動後に反映されます。',
    savedShadowed:
      'リビジョン #{{revision}} を保存しました。環境変数により実行中の値は維持されます。',
    unchanged: '変更はありません。',
    conflict:
      '他のユーザーが先に設定を保存しました（現在のリビジョン #{{revision}}）。更新して変更内容を確認してください。未保存の変更は保持されます。',
    conflictRefresh: '更新',
    invalid: '変更が拒否されました：',
    failed: '変更を保存できませんでした。',
  },
  restart: {
    title: 'インスタンスを再起動して待機中の設定を反映',
    description:
      'デプロイ環境にアプリケーションインスタンスの再起動を要求します。',
    remote: '再起動後の値は他のインスタンスだけが把握しています。',
    allWarning:
      'この再起動にはすべてのインスタンスの再起動が必要な設定が含まれるため、すべてのインスタンスが再起動されます。',
    nothing: '再起動待ちの設定はありません。',
    scope: '対象インスタンス',
    scopes: {
      auto: '自動（推奨）',
      autoDescription:
        '設定が必要とする場合は全インスタンスを同時に、それ以外は 1 台ずつ再起動します。',
      rolling: '1 台ずつ（ローリング）',
      rollingDescription:
        'アプリケーションを利用可能な状態に保つため、インスタンスを順番に再起動します。',
      all: 'すべて同時',
      allDescription:
        'すべてのインスタンスで共通である必要がある設定のため、全インスタンスを同時に再起動します。',
    },
    cancel: 'キャンセル',
    confirm: '再起動',
    restarting: '要求中…',
    requested: '再起動を要求しました（{{scope}}）。',
    unavailable: 'このデプロイではここからインスタンスを再起動できません。',
    unavailableHint:
      'プロセスマネージャーなどを使って、各アプリケーションインスタンスを手動で再起動してください。',
    notNeeded: '再起動待ちの設定はありません。',
    failed: '再起動を要求できませんでした。',
  },
  nodes: {
    online: 'オンラインのインスタンス',
    applied: '最新のストアを適用済み',
    pending: '再起動待ち',
    notifier: '通知方式',
    shared: '共有',
    local: 'このプロセスのみ',
    unknown: '不明',
    restart: '再起動待ちのインスタンスを再起動',
    unavailableTitle: 'このモードではインスタンス同期の状態はありません',
    unavailable:
      'インスタンスの状態を表示するには、APP_CONFIG_STORE=database のようにインスタンスを追跡する設定ストアが必要です。ここでの各設定は、このインスタンスの config.yml と環境変数から解決されています。',
    loadFailed: 'インスタンスの状態を読み込めませんでした。',
    warnings: {
      localNotifier: '変更はインスタンスにすぐには通知されません',
      diverged: 'インスタンスごとにデプロイ設定が異なります',
      deploymentDiverged:
        '一部のインスタンスが異なる config.yml またはデプロイレイヤーを読み込んでいます。各インスタンスのデプロイに使われているファイルを確認してください。',
      envDiverged:
        '一部のインスタンスで環境変数が異なります。各インスタンスの環境を確認してください。',
    },
    columns: {
      node: 'インスタンス',
      state: '同期状態',
      revision: 'ストアのリビジョン',
      pending: '再起動待ち',
      layers: 'デプロイ / 環境',
      times: '最終同期 / ハートビート',
    },
    state: {
      synced: '同期済み',
      lagging: '遅延',
      pending: '再起動待ち',
      error_one: '読み込みエラー',
      error_other: '読み込みエラー（{{count}}）',
      offline: 'オフライン',
    },
    none: 'なし',
  },
  categories: {
    app: 'アプリと外観',
    business: '業務と連携',
    security: 'アカウントとセキュリティ',
    runtime: 'API とクラスター',
    extensions: '拡張プラグイン',
    bootstrap: '起動基盤',
  },
  sections: {
    client: {
      title: 'インターフェースと外観',
      description:
        'ブランド名、ロゴ、カラースキーム、テーマ、ナビゲーションのレイアウト',
    },
    app: {
      title: 'アプリケーション',
      description: '公開オリジン、ベースパス、アプリケーション識別子',
    },
    i18n: { title: '言語', description: '新しい訪問者の既定の表示言語' },
    spa: {
      title: 'シングルページアプリ',
      description: 'ブラウザーアプリの配信元',
    },
    mail: {
      title: 'メールボックス',
      description: '個人・チームのメールボックスのプロバイダーとメール同期',
    },
    drive: {
      title: 'ファイルストレージ',
      description: 'ストレージディスクとアップロードの既定ディスク',
    },
    mailers: {
      title: 'システムメール送信',
      description: 'パスワードリセットや招待などのシステムメールの送信元',
    },
    notification: {
      title: '通知チャネル',
      description: '通知を送るメール、SMS、Webhook のチャネル',
    },
    agents: {
      title: 'AI エージェント',
      description: 'エージェントの実行、会話、ランナー',
    },
    push: {
      title: 'ブラウザープッシュ',
      description: 'ブラウザープッシュ通知の連絡先と鍵',
    },
    auth: {
      title: '認証',
      description: 'サインイン方法、サインアップ、パスワードリセット',
    },
    session: {
      title: 'セッション',
      description: 'セッションストア、有効期間、Cookie',
    },
    users: { title: 'ユーザー', description: '最初の管理者とユーザーの既定値' },
    authorization: {
      title: '権限',
      description: 'ロールとアクセス制御の既定値',
    },
    sso: {
      title: 'シングルサインオン',
      description: '接続されたアプリのための ID プロバイダー',
    },
    platform: {
      title: 'プラットフォームサインオン',
      description: 'メインアプリケーション経由のサインイン',
    },
    api: {
      title: 'API とレート制限',
      description: '/api のボディサイズ、タイムアウト、リクエスト制限',
    },
    logging: {
      title: 'ログ',
      description: 'ログレベル、ファイル、コンソール出力',
    },
    audit: { title: '監査ログ', description: '記録するイベント' },
    jobs: {
      title: 'バックグラウンドジョブ',
      description: 'ジョブバックエンドと既定のバックエンド',
    },
    caching: {
      title: 'キャッシュ',
      description: 'キャッシュプロバイダーと既定のプロバイダー',
    },
    concurrency: {
      title: 'ロック',
      description: 'ロックバックエンド。既定はオンラインで切り替え可能',
    },
    queue: {
      title: 'キュー',
      description: 'キューバックエンドと既定のバックエンド',
    },
    messageBroker: {
      title: 'メッセージブローカー',
      description: 'インスタンス間でメッセージを交換するバックエンド',
    },
    scheduler: {
      title: 'スケジューラー',
      description: 'スケジュールタスクとそのジョブバックエンド',
    },
    realtime: {
      title: 'リアルタイム',
      description: 'ブラウザーとのリアルタイム接続',
    },
    backup: {
      title: 'バックアップ',
      description: 'バックアップのストレージ、接続、ツール',
    },
    database: {
      title: 'データベース',
      description: 'データベース接続。起動時に読み込まれます',
    },
    server: { title: 'サーバー', description: 'ホスト、ポート、起動時の出力' },
    secrets: {
      title: 'シークレットキー',
      description: '暗号化された値のマスターキー',
    },
    config: {
      title: '設定ストア',
      description: 'オンライン変更の保存先とインスタンスの同期方法',
    },
    snowflake: {
      title: 'ID 生成',
      description: 'Snowflake のワーカーとエポック',
    },
  },
  entryGroups: {
    mailProviders: 'メールプロバイダー',
    notificationChannels: 'チャネル',
    driveDisks: 'ディスク',
    sessionStores: 'セッションストア',
    concurrencyBackends: 'ロックバックエンド',
    jobsBackends: 'ジョブバックエンド',
    queueBackends: 'キューバックエンド',
    messageBrokerBackends: 'ブローカーバックエンド',
    cachingProviders: 'キャッシュプロバイダー',
    databaseConnections: '接続',
  },
  variants: { email: 'メール', sms: 'SMS', fs: 'ローカルディスク' },
  sectionNav: {
    label: '設定セクション',
    all: 'すべてのセクション',
    sections: 'セクション: {{count}}',
    select: 'セクション',
    unsaved: '未保存の変更があります',
    status: {
      editable: '変更できる設定があります',
      pending: '再起動待ち',
      readOnly: '読み取り専用',
    },
  },
  clientPanel: {
    shorthand:
      'config.yml で {{path}} が単一の値として設定されています。下の一覧で確認でき、変更は config.yml で行ってください。',
    preview: {
      label: 'ライブプレビュー',
      unsaved: '未保存の変更を含みます',
      settings: 'システム設定',
      inHeader: '設定',
    },
    brand: {
      title: 'ブランド',
      appTitle: 'アプリケーション名',
      favicon: 'ブラウザタブのアイコン',
      imagePlaceholder: '/logo.svg または https://…',
      watermark: 'ブランドの透かしを表示',
      watermarkDescription:
        '各ページ上部の背景に薄く表示されるブランドの図形。未設定の場合、独自のロゴがなければ表示します。',
      logos: {
        light: 'ロゴ（ライトモード）',
        dark: 'ロゴ（ダークモード）',
        mark: 'ロゴマーク（ライトモード）',
        markDark: 'ロゴマーク（ダークモード）',
      },
    },
    appearance: {
      title: '配色とテーマ',
      scheme: '配色',
      schemes: {
        system: {
          title: 'システムに合わせる',
          description: 'デバイスの設定に合わせてライトまたはダーク',
        },
        light: {
          title: 'ライト',
          description: '明るくコントラストの高い画面',
        },
        dark: {
          title: 'ダーク',
          description: 'まぶしさを抑えた暗い画面',
        },
      },
      theme: 'テーマ',
      themes: {
        default: {
          title: 'デフォルト',
          description: '標準の余白',
        },
        compact: {
          title: 'コンパクト',
          description: '余白を詰めて一画面により多く表示',
        },
      },
    },
    layout: {
      title: 'ナビゲーションとレイアウト',
      sidebar: 'サイドバーのスタイル',
      sidebars: {
        sidebar: {
          title: '端に沿う',
          description: 'ページの横に並ぶ標準のサイドバー',
        },
        floating: {
          title: 'フローティング',
          description: '角丸のフローティングカード',
        },
        inset: {
          title: 'インセット',
          description: 'ページがサイドバーの横に浮き上がったカード',
        },
      },
      entry: 'システム設定の入口',
      entries: {
        sidebar: {
          title: 'サイドバーの左下',
          description: 'サイドバーのナビゲーションの下',
        },
        header: {
          title: 'ヘッダーのアバターの横',
          description: 'ヘッダーのアバターの横に設定ボタンを表示',
        },
        none: {
          title: '非表示',
          description: 'アドレスからのみ開く',
        },
      },
      footer: 'サイドバーのフッター',
      footerDescription:
        'サイドバー下部のタイトル、サブタイトル、リンク。タイトルが空なら既定のフッターを使います。',
      footerTitle: 'タイトル',
      footerSubtitle: 'サブタイトル',
      footerHref: 'リンク',
    },
    more: 'その他の設定',
  },
  panel: {
    open: '{{section}} を開く',
    editable: 'オンラインで変更可能',
    readOnly: '読み取り専用',
    empty: 'このセクションに設定はありません。',
  },
  entries: {
    count: 'エントリー: {{count}}',
    add: '追加',
    readOnly: '読み取り専用',
    readOnlyFile: '読み取り専用 · config.yml',
    empty: 'エントリーはありません。',
    emptyWritable: 'エントリーはまだありません。追加すると使えます。',
    noReferences:
      '{{group}}はまだありません。先に該当するセクションで追加してから、ここで選択してください。',
    currentDefault: '現在の既定',
    protected: '組み込み・保護',
    removing: '再起動後に削除',
    removingNote:
      'このエントリーはストアから削除され、インスタンスの再起動後に消えます。',
    view: '表示',
    edit: '編集',
    remove: '削除',
    restore: '既定に戻す',
    unknownVariant: '不明な種類',
    missing: 'このエントリーは一覧にありません。',
    locks: {
      unknownVariant: {
        title: 'この種類はここでは編集できません',
        description:
          'このエントリーの種類はプラグインまたは config.yml が提供しているため、ここでは表示のみできます。',
      },
      protected: {
        title: '組み込み・保護',
        description:
          'アプリケーションがこのエントリーに依存しているため、オンラインで変更・削除できません。',
      },
      notWritable: {
        title: 'config.yml で管理',
        description:
          'これらのエントリーはデプロイの設定です。config.yml または環境変数で変更して再起動してください。',
      },
      bootstrap: {
        title: '起動時に読み込み',
        description:
          'アプリケーションは設定ストアより前にこれらを読み込みます。config.yml または環境変数で変更して再起動してください。',
      },
      locked: {
        title: 'デプロイによりロック',
        description:
          'デプロイがこのグループをロックしているため、オンラインで変更できません。',
      },
      noPermission: {
        title: '表示のみ',
        description:
          'エントリーの変更には「アプリケーション設定 · 変更」権限が必要です。',
      },
      storeDisabled: {
        title: '設定ストアがオフです',
        description:
          'config.store.type: database でストアを有効にすると、エントリーをオンラインで変更できます。',
      },
    },
    conflict:
      'ほかの人が先に設定を保存しました。ダイアログを閉じ、更新してからもう一度お試しください。',
    removeTitle: '{{name}} を削除',
    restoreTitle: '{{name}} を既定に戻す',
    removeNote:
      'エントリーはストアから削除され、インスタンスの再起動後に消えます。',
    restoreNote:
      'オンラインでの変更を取り除きます。再起動後、エントリーは {{source}} の値に戻ります。',
    addTitle: '{{group}} に追加',
    editTitle: '{{name}} を編集',
    writesTo:
      'ドライランで確認してから {{path}} に 1 つのエントリーとして保存します。',
    sealed: {
      title: 'シークレットキーが設定されていません',
      description:
        'この種類はシークレットを保存するため、config.yml の secrets.keys（または SECRETS_KEYS）が必要です。新しいシークレットを含まない種類や設定は保存できます。',
    },
    variant: '種類',
    replaceNote: '種類を変更するとエントリー全体が置き換わります。',
    advanced: '詳細オプション（{{count}}）',
    dryRunNote:
      'ドライランで確認してから、ストアのリビジョン #{{revision}} に保存します。',
    save: '確認して保存',
    name: '名前',
    nameHint:
      '英字、数字、-、_ で、英字から始めます。後から名前は変更できません。',
    nameErrors: {
      required: '名前を入力してください。',
      pattern: '英字、数字、-、_ を使い、英字から始めてください。',
      reserved: 'この名前は予約されています。',
      exists: '同じ名前のエントリーがすでにあります。',
    },
    errors: {
      required: '必須です。',
      number: '数値を入力してください。',
      json: '有効な JSON を入力してください。',
      sealed: 'シークレットキーを設定するまで保存できません。',
    },
    secretKeep: '暗号化して保存済み · 空欄で保持',
    shadowed:
      '現在は {{variable}} の値が使われています。保存するとここに表示された値が保持されます。',
    mapPlaceholder: 'JSON オブジェクト（例: {"name": {...}}）',
  },
  catalog: {
    mailersDefault: {
      title: '既定の送信元',
      description: '送信元の指定がないシステムメールで使われます。',
    },
    driveDefault: {
      title: '既定のディスク',
      description: '新しくアップロードしたファイルを保存するディスクです。',
    },
    publicOrigin: {
      title: '公開オリジン',
      description:
        'ユーザーがアプリケーションにアクセスするアドレス。OAuth コールバック、招待、共有リンクに使用されます。',
    },
    defaultLocale: {
      title: 'デフォルト言語',
      description: 'ブラウザーに保存された設定がない場合に使用する言語。',
    },
    appTitle: {
      title: 'アプリケーション名',
      description: 'ブラウザーのタブとサインインページに表示されます。',
    },
    defaultColorScheme: {
      title: 'デフォルトのカラースキーム',
      description: 'ユーザーが選択する前に使用されるカラースキーム。',
    },
    defaultTheme: {
      title: 'デフォルトのテーマ',
      description: 'ユーザーが選択する前に使用されるテーマプリセット。',
    },
    appLogoLight: {
      title: 'ロゴ（ライトモード）',
      description:
        '展開時のサイドバーに表示するライトモード用ロゴ。ルート相対パス（/assets/...）、HTTP(S) URL、またはインライン画像を指定します。',
    },
    appLogoDark: {
      title: 'ロゴ（ダークモード）',
      description:
        'ダークモード用のフルロゴ。未設定時はライトモード用ロゴにフォールバックします。',
    },
    appLogoMark: {
      title: 'ロゴマーク（ライトモード）',
      description:
        '折りたたみ時のサイドバー、サインインページ、共有リンクで使用する正方形マーク。',
    },
    appLogoMarkDark: {
      title: 'ロゴマーク（ダークモード）',
      description:
        'ダークモード用の正方形マーク。未設定時はライトマーク、ダークロゴ、ライトロゴの順にフォールバックします。',
    },
    appFavicon: {
      title: 'ブラウザーのタブアイコン',
      description:
        'タブアイコン用のルート相対パス（/assets/...）、HTTP(S) URL、またはインライン画像。',
    },
    appWatermark: {
      title: '背景透かし',
      description:
        'コンテンツ背面の NocoBase 幾何学透かしを表示します。カスタムロゴ設定時はデフォルトでオフになります。',
    },
    systemSettingsEntry: {
      title: 'システム設定の入口',
      description:
        'システム設定を開く場所：サイドバー、ヘッダー、または表示しない。',
    },
    personalSettingsOpenMode: {
      title: '個人設定の開き方',
      description:
        'アカウントメニューから個人設定をページまたはダイアログで開きます。',
    },
    sidebarFooterTitle: {
      title: 'サイドバーフッターのタイトル',
      description:
        'NocoBase のスローガンに代えてサイドバー下部に表示するカスタムタイトル。',
    },
    sidebarFooterSubtitle: {
      title: 'サイドバーフッターのサブタイトル',
      description:
        'カスタムタイトルの下に表示する補足テキスト。タイトルの設定が必要です。',
    },
    sidebarFooterHref: {
      title: 'サイドバーフッターのリンク',
      description:
        'カスタムタイトルから開く HTTP(S) URL。タイトルの設定が必要です。',
    },
    settingsMenuStyle: {
      title: '設定メニューのスタイル',
      description: '設定メニューでのカテゴリのグループ化方法。',
    },
    sidebarVariant: {
      title: 'サイドバーのスタイル',
      description: '端に固定、フローティングカード、またはインセット。',
    },
    apiBodyLimit: {
      title: 'API ボディサイズ上限',
      description: '/api ルートが受け付ける最大のリクエストボディ。',
    },
    apiTimeout: {
      title: 'API タイムアウト',
      description:
        'ストリーミングでないリクエストが 503 を返すまでの最大時間。',
    },
    apiRateLimitMax: {
      title: 'クライアントごとのレート制限',
      description:
        '1 つのクライアントアドレスから各ウィンドウで許可されるリクエスト数。',
    },
    loggingLevel: {
      title: 'ログレベル',
      description: 'ログに書き込む最低レベル。変更は再起動なしで反映されます。',
    },
    loggingPretty: {
      title: '読みやすいコンソールログ',
      description: 'JSON の代わりに人が読みやすいターミナル出力にします。',
    },
    auditEnabled: {
      title: '監査ログ',
      description: '監査イベントを記録するかどうか。',
    },
    emailAndPassword: {
      title: 'メールアドレスとパスワードでのサインイン',
      description:
        'メンバーがユーザー名またはメールアドレスとパスワードでサインインできるようにします。',
    },
    passwordReset: {
      title: 'セルフサービスのパスワードリセット',
      description: '公開オリジンとメール送信元が必要です。',
    },
    concurrencyDefault: {
      title: '同時実行バックエンド',
      description: 'アプリケーションがデフォルトで使用するロックバックエンド。',
    },
    jobsDefault: {
      title: 'ジョブバックエンド',
      description:
        'スケジュールジョブとバックグラウンドジョブの実行先。複数インスタンスでは redis が必要です。',
    },
    queueDefault: {
      title: 'キューバックエンド',
      description: 'バックグラウンド処理がデフォルトで使用するキュー。',
    },
    configPollInterval: {
      title: '設定のポーリング間隔（ms）',
      description: '通知が届かない場合に各インスタンスがストアを確認する頻度。',
    },
    serverPort: {
      title: 'サーバーポート',
      description: 'HTTP サーバーが待ち受けるポート。',
    },
    databaseDialect: {
      title: 'メインデータベースの種類',
      description: 'メイン接続のデータベースの種類。',
    },
  },
};

export default jaJP;
