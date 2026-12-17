import type { NotificationServerResource } from './en-US.js';

const jaJP: NotificationServerResource = {
  errors: {
    invalidTemplate: 'テンプレートの形式または変数が正しくありません。',
    templateChanged: 'テンプレートが変更されました。再読み込みしてください。',
    logNotFound: '通知ログが見つかりません。',
    kindNotFound: '通知テンプレートが見つかりません。',
    channelNotFound: '「{{name}}」という有効な通知チャネルはありません。',
    channelTestUnsupported:
      '「{{name}}」チャネルはテストメッセージを送信できません。',
    channelNoRecipient:
      '「{{name}}」チャネルにはあなたの宛先やデバイスがありません。',
    deliveryNotFound: '配信記録が見つかりません。',
    deliveryNotRetryable:
      'この配信は再試行できません。再試行できるのは、チャネルが変更されていない失敗した配信だけです。',
    retryReasonRequired: '再試行の理由を入力してください。',
    preferenceUnknown: 'この通知にはそのチャネルがありません。',
    preferenceRequired:
      'この通知は常にこのチャネルで送信され、オフにできません。',
    channelUnavailable:
      '「{{name}}」チャネルは無効か、起動できませんでした。設定とサーバーログを確認してください。',
    deliveryChannelUnavailable:
      'この配信のチャネルは無効か起動できないため、今は再試行できません。',
    rateLimited:
      'リクエストが多すぎます。{{retryAfterSeconds}} 秒後にもう一度お試しください。',
    settingsReadOnly: 'このアプリケーションの設定はここでは変更できません。',
    settingInvalid: '「{{field}}」の値が正しくありません。',
    settingRequired: '「{{field}}」を入力してください。',
    channelNameTaken: '「{{name}}」という名前のチャネルは既にあります。',
    channelNotDeletable:
      '「{{name}}」チャネルは config.yml またはアプリケーションのコードで定義されているため、無効にすることしかできません。',
    settingsChanged:
      '開いた後に設定が変更されました。最新の値を読み込んだので、確認してからもう一度保存してください。',
    settingsStoreDisabled:
      'このアプリケーションでは、ここでの設定の保存が無効になっています。',
    settingsSecretsUnavailable:
      'アプリケーションがまだシークレットを保存できないため、この値はここでは保存できません。config.yml または環境変数で設定してください。',
    settingsLocked:
      'この値は config.yml または環境変数で設定されているため、ここでは変更できません。',
    settingsRejected: '設定を保存できませんでした。',
  },
  audit: {
    updateKindTemplate: '通知テンプレートの文面を更新',
  },
  test: {
    title: 'テスト通知',
    body: 'これは「設定 › 通知」から「{{channel}}」チャネルに送信したテストです。',
  },
  authorization: {
    section: 'メッセージ',
    title: '通知',
    read: '表示',
    manage: '管理',
    configure: '設定',
  },
  channelIssues: {
    unknownType:
      'このチャネルタイプを提供するプラグインがインストールされていません。提供するプラグインをインストールするか、タイプを修正してください。',
    startFailed:
      'チャネルは現在の設定で起動できませんでした。設定とサーバーログを確認してください。',
    restartToStart:
      '保存しました。アプリケーションの再起動後にチャネルが動き始めます。',
    restartToApply: '保存した変更はアプリケーションの再起動後に反映されます。',
    restartToRemove:
      '削除しました。アプリケーションの再起動後にチャネルがなくなります。',
  },
  settings: {
    runtime: {
      groups: {
        delivery: '配信',
        rateLimits: 'レート制限',
      },
      maxAttempts: '配信ごとの試行回数',
      maxAttemptsEffect:
        '初回を含みます。1 の場合、失敗した配信は再試行されません。',
      attemptsUnit: '回',
      retryInterval: '試行の間隔',
      retryIntervalEffect: '失敗した配信を再試行するまで待つ時間です。',
      secondsUnit: '秒',
      jobs: 'ジョブキュー',
      jobsEffect:
        '配信を実行するバックグラウンドジョブの設定です。空欄の場合は既定の設定を使います。',
      rateLimitsEffect:
        '1 人がそれぞれの操作を行える頻度です。超えると待つよう求められます。',
      rateLimits: {
        channelTest: 'チャネルのテスト',
        deliveryRetry: '配信の再試行',
        kindPreview: 'テンプレートのプレビュー',
        preferencesUpdate: '設定の変更',
      },
    },
  },
};

export default jaJP;
