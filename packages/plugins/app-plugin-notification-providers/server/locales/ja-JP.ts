import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  providers: {
    email: 'メール',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Feishu グループボット',
    dingtalkWebhook: 'DingTalk グループボット',
    sms: 'SMS',
  },
  summary: {
    mailer: 'メーラー',
    server: 'サーバー',
    encryption: '暗号化',
    username: 'ユーザー名',
    password: 'パスワード',
    sender: '差出人',
    apiKey: 'API キー',
    webhook: 'Webhook',
    signingSecret: '署名シークレット',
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
    replyTo: '返信先アドレス',
    mailerEffect:
      '送信に使うメーラー（設定 › メール）。空欄の場合は既定のメーラーを使います。',
    host: 'SMTP ホスト',
    port: 'ポート',
    secure: 'TLS を使用',
    secureEffect:
      'ポート 465 ではオンに、587 ではオフのままにします（STARTTLS で暗号化されます）。',
    signingSecretEffect:
      'ロボットで署名を有効にしている場合の署名シークレットです。',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: '通知テンプレート ID',
    notificationTemplateEffect:
      'title と body の変数を持つ承認済みテンプレート。通知とテスト送信に使います。',
  },
  issues: {
    emailOrigin:
      'メールにこのアプリへのリンクを含めるには、app.publicOrigin または APP_PUBLIC_ORIGIN を設定してください。',
    dingtalkSecret:
      '署名シークレットが未設定です。署名を有効にした DingTalk ロボットは secret のないメッセージをすべて拒否します。secret にロボットの署名シークレットを設定するか、キーワードや IP 許可リストで保護してください。',
    smsNoPhoneDirectory:
      'ユーザーの電話番号の取得元がありません。認証済み番号を管理する検証プラグインを有効にしてください。それまではメッセージで指定した番号にしか送れず、テストもできません。',
    smsNoNotificationTemplate:
      'notification という名前のテンプレートがありません。title と body の変数を使うテンプレートを templates に追加すると、ユーザーへの通知とテストができます。',
  },
};

export default jaJP;
