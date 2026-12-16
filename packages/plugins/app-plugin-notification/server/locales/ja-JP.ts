import type { NotificationServerResource } from './en-US.js';

const jaJP: NotificationServerResource = {
  errors: {
    invalidTemplate: 'テンプレートの形式または変数が正しくありません。',
    templateChanged: 'テンプレートが変更されました。再読み込みしてください。',
    logNotFound: '通知ログが見つかりません。',
    kindNotFound: '通知の種類が見つかりません。',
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
      '「{{name}}」チャネルは無効か、起動できませんでした。config.yml の設定とサーバーログを確認してください。',
    deliveryChannelUnavailable:
      'この配信のチャネルは無効か起動できないため、今は再試行できません。',
    rateLimited:
      'リクエストが多すぎます。{{retryAfterSeconds}} 秒後にもう一度お試しください。',
  },
  audit: {
    updateKindTemplate: '通知の種類の文面を更新',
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
  },
  channelIssues: {
    unknownType:
      'このチャネル種類を提供するプラグインがインストールされていません。提供するプラグインをインストールするか、config.yml の種類を修正してください。',
    startFailed:
      'このチャネルは現在の設定では起動できません。config.yml の設定とサーバーログを確認してください。',
  },
};

export default jaJP;
