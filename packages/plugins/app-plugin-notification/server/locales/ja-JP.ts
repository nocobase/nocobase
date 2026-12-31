import type { NotificationServerResource } from './en-US.js';

const jaJP: NotificationServerResource = {
  errors: {
    invalidTemplate:
      '不明な変数があるか、テンプレートの形式が正しくありません。',
    templateChanged:
      'このテンプレートは変更されています。再読み込みしてから保存してください。',
    logNotFound: '通知ログが見つかりません。',
    kindNotFound: '通知テンプレートが見つかりません。',
    channelNotFound: '「{{name}}」という有効な通知チャネルはありません。',
    channelTestUnsupported:
      'チャネル「{{name}}」ではテストメッセージを送信できません。',
    channelNoRecipient:
      'チャネル「{{name}}」で受信できる宛先またはデバイスが登録されていません。',
    deliveryNotFound: '通知の配信記録が見つかりません。',
    deliveryNotRetryable:
      'この配信は再試行できません。再試行できるのは、失敗後にチャネルが変更されていない配信だけです。',
    retryReasonRequired: '再試行の理由を入力してください。',
    preferenceUnknown: 'この通知にはそのチャネルがありません。',
    preferenceRequired:
      'この通知は常にこのチャネルで送信され、オフにできません。',
    channelUnavailable:
      'チャネル「{{name}}」は無効になっているか、起動できませんでした。設定とサーバーログを確認してください。',
    deliveryChannelUnavailable:
      'この配信のチャネルは無効になっているか、起動できなかったため、現在は再試行できません。',
    rateLimited:
      'リクエストが多すぎます。{{retryAfterSeconds}}秒後にもう一度お試しください。',
    settingsReadOnly: 'このアプリケーションの設定はここでは変更できません。',
    settingInvalid: '「{{field}}」の値が正しくありません。',
    settingRequired: '「{{field}}」を入力してください。',
    channelEntryTaken:
      '「{{name}}」という名前の送信元はすでにあります。別の名前を入力してください。',
    channelEntryInUse:
      '「{{entry}}」はまだ使用されているため、チャネルを削除できません（使用元：{{users}}）。先に別の送信元に切り替えてください。',
    channelNameTaken: '「{{name}}」という名前のチャネルはすでにあります。',
    channelNotDeletable:
      'チャネル「{{name}}」は config.yml またはアプリケーションのコードで定義されているため、削除できません。無効にすることはできます。',
    smtpConfigLoadFailed:
      '現在の設定を読み込めなかったため、メールサーバーを変更できません。サーバーログを確認し、設定を修正してからもう一度お試しください。',
    settingsChanged:
      '画面を開いた後に設定が変更されました。最新の値を読み込んだので、確認してからもう一度保存してください。',
    settingsStoreDisabled:
      'このアプリケーションでは、ここで設定を保存できません。',
    settingsSecretsUnavailable:
      'アプリケーションがまだシークレットを保存できないため、この値はここでは保存できません。config.yml または環境変数で設定してください。',
    settingsLocked:
      'この値は config.yml または環境変数で設定されているため、ここでは変更できません。',
    settingsRejected: '設定を保存できませんでした。',
  },
  audit: {
    previewTemplate: '通知テンプレートをプレビュー',
    updateKindTemplate: '通知テンプレートの文面を更新',
    resetTemplate: '通知テンプレートを組み込みの文面に戻す',
  },
  test: {
    title: 'テスト通知',
    body: 'これは「システム設定 › 通知」から「{{channel}}」チャネルに送信したテスト通知です。',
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
      'この種類のチャネルを提供するプラグインがインストールされていません。該当するプラグインをインストールするか、種類を修正してください。',
    startFailed:
      '現在の設定ではチャネルを起動できませんでした。設定とサーバーログを確認してください。',
    restartToStart:
      '保存しました。アプリケーションの再起動後にチャネルが有効になります。',
    restartToApply: '保存した変更はアプリケーションの再起動後に反映されます。',
    restartToRemove:
      '削除しました。アプリケーションの再起動後にチャネルが使われなくなります。',
  },
  settings: {
    usedByChannel: '通知チャネル {{name}}',
    runtime: {
      groups: {
        delivery: '配信',
        logs: '配信ログ',
        rateLimits: 'レート制限',
      },
      maxAttempts: '配信1件あたりの試行回数',
      attemptsUnit: '回',
      retryInterval: '試行の間隔',
      secondsUnit: '秒',
      jobs: 'ジョブキュー',
      retentionDays: '記録の保持期間',
      retentionDaysHint:
        'この期間を過ぎた完了済みの通知は自動的に削除されます。0 を入力すると無期限に保持します。',
      daysUnit: '日',
      pruneBatchSize: '1回に削除する通知の数',
      pruneBatchSizeHint:
        '削除処理でデータベースが遅くなる場合は、値を小さくしてください。',
      rateLimits: {
        channelTest: 'チャネルのテスト',
        deliveryRetry: '配信の再試行',
        kindPreview: 'テンプレートのプレビュー',
        preferencesUpdate: '受信設定の変更',
      },
    },
  },
};

export default jaJP;
