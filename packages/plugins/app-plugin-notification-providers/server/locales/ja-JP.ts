import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  providers: {
    email: 'メール',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Feishu グループボット',
    dingtalkWebhook: 'DingTalk グループボット',
    wecomWebhook: 'WeCom グループボット',
    sms: 'SMS',
  },
  summary: {
    mailer: 'メール送信サービス',
    server: 'サーバー',
    encryption: '暗号化',
    username: 'ユーザー名',
    password: 'パスワード',
    sender: '差出人',
    apiKey: 'API キー',
    webhook: 'Webhook',
    signingSecret: '署名シークレット',
    signatureVerificationSecret: '署名シークレット',
    service: 'サービス',
    signName: '署名',
    templates: 'テンプレート',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'エンドポイント',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'リージョン',
  },
  fields: {
    provider: '送信方式',
    defaultMailer: '既定の送信サービスにする',
    replyTo: '返信先アドレス',
    host: 'SMTP ホスト',
    port: 'ポート',
    secure: 'TLS を使用',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: '通知テンプレート ID',
  },
  usedBy: {
    passwordReset: 'パスワードのリセット',
    emailVerification: 'メールアドレスの確認',
    invitations: 'ユーザー招待',
  },
  issues: {
    emailOrigin:
      'メールにこのアプリへのリンクを含めるには、app.publicOrigin または APP_PUBLIC_ORIGIN を設定してください。',
    dingtalkSecret:
      '署名シークレットが未設定です。署名検証が有効な DingTalk ボットは、有効な署名のないリクエストをすべて拒否します。secret にボットの署名シークレットを設定するか、キーワードや IP 許可リストで保護してください。',
    smsNoPhoneDirectory:
      'ユーザーの電話番号の取得元がありません。認証済み番号を管理する検証プラグインを有効にしてください。それまではメッセージで指定した番号にしか送れず、テストもできません。',
    smsNoNotificationTemplate:
      'notification という名前のテンプレートがありません。title と body の変数を使うテンプレートを templates に追加すると、ユーザーへの通知とテストができます。',
  },
};

export default jaJP;
