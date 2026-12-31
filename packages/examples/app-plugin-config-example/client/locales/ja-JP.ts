import type { ConfigExampleResource } from './en-US.js';

const jaJP: ConfigExampleResource = {
  navigation: {
    title: '設定サンプル',
    description: 'テンプレート不要のサーバーおよびクライアント設定サンプル',
  },
  access: {
    resourceTitle: 'サンプル設定',
    resourceDescription:
      'ページサイズ、サーバーシークレット、名前付きプロバイダーを管理します。',
    actions: {
      read: 'サンプル設定を参照',
      manage: 'サンプル設定を管理',
    },
  },
  page: {
    title: '設定サンプル',
    subtitle:
      'テンプレート不要のプラグイン設定、即時反映、暗号化保存、名前付きプロバイダー、クライアントフックの例です。',
    loading: '設定を読み込んでいます…',
    loadError: '設定を読み込めませんでした。',
    refresh: '更新',
    storeBadge: 'ストア: {{name}}',
    storeDisabledNotice:
      'ランタイム設定ストアは無効です（{{name}}）。config.yml または環境変数を編集してください。',
    tabs: {
      basic: '基本設定',
      providers: '名前付きプロバイダー',
    },
  },
  server: {
    title: 'サーバー設定',
    revision: 'リビジョン {{rev}}',
    timeoutLabel: 'リクエストタイムアウト（ミリ秒）',
    restartRequired: '再起動が必要',
    enabledLabel: 'サンプル機能を有効にする',
    publicLive: '公開および即時反映',
    pageSizeLabel: '1ページあたりの件数（1 から 100）',
    apiSecretLabel: 'API シークレット',
    serverSecret: 'サーバーシークレット',
    apiSecretRedacted: '[redacted] 新しいシークレットを入力して更新',
    apiSecretPlaceholder: 'API シークレットを入力',
    reset: 'リセット',
    defaultProviderLabel: '既定のプロバイダー',
    defaultProviderNone: 'なし（インメモリ）',
    save: '設定を保存',
    saving: '保存中…',
    sourceBadge: 'ソース: {{source}}',
  },
  client: {
    title: 'クライアント設定',
    customFormatter: 'カスタム書式',
    defaultFormatter: '既定の書式',
    publicSection: 'サーバー公開設定',
    clientSection: 'クライアント設定値',
    queryLabel: 'プレビューのクエリ',
    previewButton: 'プレビュー',
    running: '実行中…',
    minLengthError: '{{count}} 文字以上入力してください。',
    resultSummary:
      'プロバイダー: {{provider}}、一致 {{total}} 件、表示 {{shown}} 件',
  },
  providers: {
    title: '名前付きプロバイダー',
    activeCount: '有効: {{count}}',
    empty: 'プロバイダーはまだ設定されていません。',
    secretBadge: 'シークレット設定済み',
    delete: '削除',
    nameLabel: 'プロバイダー名',
    typeLabel: 'プロバイダーの種類',
    prefixLabel: 'キー接頭辞',
    endpointLabel: 'エンドポイント URL',
    apiKeyLabel: 'API キー（任意）',
    enabledLabel: '有効',
    saveProvider: 'プロバイダーを保存',
  },
  toasts: {
    saved: '設定を保存しました',
    savedDescription: '即座に反映されました（{{mode}}）。',
    secretCleared: 'API シークレットをクリアしました',
    invalidPageSize:
      '1ページあたりの件数は 1 から 100 の整数で指定してください。',
    missingProviderName: '先にプロバイダー名を入力してください。',
    providerSaved: 'プロバイダー「{{name}}」を保存しました',
    providerDeleted: 'プロバイダー「{{name}}」を削除しました',
    saveFailed: '設定の保存に失敗しました。',
    clearFailed: 'シークレットのクリアに失敗しました。',
    providerSaveFailed: 'プロバイダー「{{name}}」の保存に失敗しました。',
    providerDeleteFailed: 'プロバイダー「{{name}}」の削除に失敗しました。',
    previewFailed: 'プレビューの実行に失敗しました。',
  },
};

export default jaJP;
