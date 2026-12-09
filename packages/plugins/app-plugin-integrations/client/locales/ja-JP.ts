import type { IntegrationsResource } from './en-US.js';

const jaJP: IntegrationsResource = {
  navigation: {
    integrations: '連携',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connections: '接続',
    connectionsDescription:
      '外部プラットフォームへの各接続の認証情報、状態、実行履歴',
    connectionDetail: '接続の詳細',
    connectIntegration: 'プラットフォームを接続',
  },
  page: {
    connectHint: '認証情報を入力すると、このプラットフォームに接続できます。',
    title: '接続',
    description:
      '外部プラットフォームへの各接続：動作状況、直近のエラー、実行内容。',
    loading: '接続を読み込み中…',
    loadFailed: '接続を読み込めませんでした。',
    empty:
      '接続できるプラットフォームがまだありません。Slack や GitHub などのプラットフォームプラグインをアプリケーションに登録すると、ここに表示されます。',
    otherGroup: 'その他',
    purposeSeparator: '・',
    integrationMissing: 'プラットフォームのプラグインが未登録',
  },
  actions: {
    connect: '接続',
    retry: '再試行',
    testConnection: '接続をテスト',
    runs: '実行履歴',
    delete: '接続を解除',
    cancel: 'キャンセル',
    close: '閉じる',
    manage: '管理',
    view: '表示',
    saveConnection: '接続を保存',
  },
  columns: {
    name: '名前',
    account: 'アカウント',
    integration: 'プラットフォーム',
    state: '状態',
    lastError: '直近のエラー',
    checkedAt: '最終確認',
    actions: '操作',
  },
  state: {
    notConnected: '未接続',
    disabled: '無効',
    ok: '接続済み',
    error: 'エラー',
    off: '未確認',
    unchecked: '未確認',
    failures: '{{count}} 回連続で失敗',
    pausedUntil: '{{time}} まで一時停止',
  },
  test: {
    succeeded: '接続は正常です。',
    failed: '接続テストに失敗しました。',
    skipped: '別の実行が進行中です。しばらくしてから再試行してください。',
    capabilitiesMissing: '接続できましたが、一部の機能に権限が不足しています。',
  },
  form: {
    setupSteps: '設定手順',
    integration: 'プラットフォーム',
    enabled: '有効',
    noForm:
      'このプラットフォームのプラグインは設定フォームを提供していないため、有効化のみ変更できます。',
    saved: '接続を保存しました。',
    savedConnected: '保存しました。接続できています。',
    savedTestFailed: '保存しましたが、接続テストに失敗しました。',
    savedCapabilitiesMissing:
      '保存して接続しましたが、一部の機能に権限が不足しています。',
    saveBeforeTest: '未保存の変更があります。保存するとテストできます。',
    saveFailed: '接続を保存できませんでした。',
    forbidden: '接続を変更する権限がありません。',
    invalidSettings: '一部の設定が無効です。',
    secretsNotConfigured:
      'サーバーにシークレットキー（SECRETS_KEYS）が設定されていないため、認証情報を保存できません。',
    secretUnavailable:
      '保存済みの認証情報を現在のキーで開けません。もう一度入力してください。',
  },
  secret: {
    cleared: '削除予定',
    keepPlaceholder: '保存済み。空欄のままにすると維持されます。',
    clear: 'クリア',
    undoClear: '維持',
    required: '必須です。',
    generate: '生成',
    generated:
      '保存する前にコピーしてプラットフォーム側に入力してください。保存後は表示されません。',
  },
  runs: {
    title: '{{name}} の実行履歴',
    description: '最近の同期と取得。30 日間保存されます。',
    loadFailed: '実行履歴を読み込めませんでした。',
    empty: 'まだ実行されていません。',
    total: '全 {{total}} 件',
    pageOf: '{{page}} / {{pageCount}} ページ',
    previousPage: '前のページ',
    nextPage: '次のページ',
    kind: '種類',
    state: '状態',
    startedAt: '開始',
    detail: '結果',
    states: {
      running: '実行中',
      succeeded: '成功',
      failed: '失敗',
      skipped: 'スキップ',
    },
    kinds: {
      test: 'テスト',
      sync: '同期',
      pull: '取得',
      templates: 'テンプレート',
      gateway: '常時接続',
    },
    counts: {
      read: '読み取ったリンク: {{value}} 件',
      lost: '読み取れないリンク: {{value}} 件（追跡を停止）',
      templates: 'テンプレート: {{value}} 件',
    },
    countsSeparator: '、',
  },
  purposes: {
    messaging: 'チャット',
    issues: 'Issue',
    pullRequests: 'PR',
    code: 'コード',
    notifications: '通知',
  },
  capabilities: {
    title: '機能',
    ok: '権限は揃っています',
    missing: '不足している権限：{{permissions}}',
    missingUnnamed: '認証情報に必要な権限がありません。',
    unverified: '確認できません',
    none: 'オンの機能はありません。',
    missingTag: '権限不足',
    separator: '、',
  },
  detail: {
    signedInAs: '{{label}}：{{account}}',
    connection: '接続',
    failures: '連続失敗回数',
    tabFailures_one: '{{count}} 件失敗',
    tabFailures_other: '{{count}} 件失敗',
    pausedUntil: '一時停止の終了',
    runs: '実行履歴',
    notFound: 'この接続は存在しません。切断された可能性があります。',
    unknownIntegration:
      'このプラットフォームのプラグインは有効になっていません。',
  },
  copyField: {
    copy: 'コピー',
    copied: 'コピーしました。',
    open: '開く',
  },
  webhook: {
    title: 'Webhook',
    addressLater: '接続を保存するとアドレスが表示されます。',
    description:
      'プラットフォームがイベントを送るアドレスです。署名が確認できたイベントは保存され、数秒後に処理されます。失敗すると再試行します。',
    loadFailed: 'Webhook の情報を読み込めませんでした。',
    address: 'Webhook の URL',
    lastReceivedAt: '最終受信',
    never: 'まだ受信していません',
    pending: '処理待ち',
    failed: '処理失敗',
    lastError: '直近の失敗理由',
  },
  delete: {
    title: '{{name}} の接続を解除しますか？',
    description:
      '保存された認証情報、実行履歴、Webhook の受信箱が削除され、プラットフォームは未接続に戻ります。元に戻せません。',
    done: '接続を解除しました。',
    failed: '接続を解除できませんでした。',
  },
};

export default jaJP;
