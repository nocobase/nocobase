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
  errors: {
    channelsLink: '通知チャネル',
    sms: {
      signatureInvalid: {
        summary: 'SMS 署名が存在しないか、承認されていません',
        action:
          'SMS プロバイダーのコンソールで署名が承認済みであることを確認し、表示どおりにチャネルへ入力してください。',
      },
      templateInvalid: {
        summary: 'SMS テンプレートが存在しないか、承認されていません',
        action:
          'SMS プロバイダーのコンソールで、テンプレートが承認済みでこのアカウントのものであることを確認し、チャネルのテンプレート ID を修正してください。',
      },
      paramsInvalid: {
        summary: 'SMS テンプレートの変数が不足しているか、受け付けられません',
        action:
          'SMS プロバイダーのコンソールにあるテンプレートの変数とチャネルのテンプレートパラメーターを照合し、各変数で許可される長さと内容を確認してください。',
      },
      invalidPhone: {
        summary: 'SMS プロバイダーがこの電話番号を受け付けません',
        action:
          '電話番号と国番号を確認してください。正しい場合は、番号がブロックされていないか SMS プロバイダーに問い合わせてください。',
      },
      authFailed: {
        summary: 'SMS プロバイダーがアクセスキーを拒否しました',
        action:
          'チャネルのアクセスキーとシークレットを確認し、キーが有効で SMS の送信権限があることを確認してください。',
      },
      regionNotAllowed: {
        summary: 'この国または地域への SMS 送信は許可されていません',
        action:
          'SMS プロバイダーのコンソールでこの国または地域を許可し、承認済みの署名とテンプレートを使用してください。',
      },
      endpointInvalid: {
        summary: 'SMS のエンドポイントが正しくありません',
        action:
          'チャネルのエンドポイントを修正するか、削除してプロバイダーの既定のアドレスを使用してください。',
      },
      insufficientBalance: {
        summary: 'SMS アカウントの残高またはパッケージがありません',
        action:
          'プロバイダーのコンソールでチャージするか SMS パッケージを購入してから、配信を再試行してください。',
      },
      rateLimited: {
        summary: 'SMS プロバイダーが送信頻度を制限しました',
        action:
          'しばらく待ってから再試行してください。頻繁に起こる場合は、SMS プロバイダーのコンソールで頻度の上限を引き上げてください。',
      },
      providerUnavailable: {
        summary: 'SMS プロバイダーに接続できないか、応答がありません',
        action:
          'サーバーから SMS プロバイダーの API に接続できるか確認してください。送信済みの可能性があるため、再送する前にプロバイダーの送信記録を確認してください。',
      },
      aborted: {
        summary: 'プロバイダーが応答する前に SMS リクエストが終了しました',
        action:
          '送信済みの可能性があるため、再送する前に SMS プロバイダーの送信記録を確認してください。',
      },
      rejected: {
        summary: 'SMS プロバイダーがメッセージを拒否しました',
        action:
          'SMS プロバイダーの送信記録でこの電話番号を検索し、理由を確認してください。',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: 'グループボットの署名検証に失敗しました',
        action:
          'ボットの署名シークレットをチャネルにもう一度コピーし、サーバーの時刻が正しいことを確認してください。',
      },
      keywordMissing: {
        summary: 'メッセージにグループボットのキーワードが含まれていません',
        action:
          'ボットのセキュリティ設定で、すべてのメッセージに含まれるキーワードを追加するか、キーワード以外のセキュリティ設定を使用してください。',
      },
      ipNotAllowed: {
        summary:
          'サーバーの IP アドレスがグループボットの許可リストにありません',
        action:
          'ボットのセキュリティ設定で、サーバーの送信元 IP アドレスを許可リストに追加してください。',
      },
      securityCheck: {
        summary:
          'メッセージがグループボットのセキュリティ設定を通過しませんでした',
        action:
          'ボットのセキュリティ設定で、署名シークレット、キーワード、IP 許可リストを確認してください。',
      },
      webhookInvalid: {
        summary: 'Webhook アドレスが無効か、グループボットが利用できません',
        action:
          'ボットがグループに残っていて有効であることを確認し、Webhook アドレスをチャネルにもう一度コピーしてください。',
      },
      refused: {
        summary: 'グループボットがリクエストを拒否しました',
        action:
          'チャネルの Webhook アドレスと署名シークレットを確認してください。',
      },
      messageInvalid: {
        summary:
          'グループボットがメッセージの形式または内容を受け付けませんでした',
        action: 'メッセージを短くし、形式を確認してから再送してください。',
      },
      rateLimited: {
        summary: 'グループボットへの送信頻度が高すぎます',
        action:
          '1 分ほど待ってから再試行し、このグループへの送信を減らしてください。',
      },
      rejected: {
        summary: 'グループボットのサービスがメッセージを受け付けませんでした',
        action:
          'プラットフォームのドキュメントでエラーコードを調べ、ボットの設定を確認してください。サービス障害の場合は、後で再試行してください。',
      },
      unreachable: {
        summary:
          'グループボットのサービスに接続できないか、時間内に応答がありません',
        action:
          'サーバーのネットワーク、DNS、プロキシ、ファイアウォールを確認し、Webhook アドレスに HTTPS で接続できることを確認してください。',
      },
    },
    email: {
      authFailed: {
        summary: 'メールサーバーがユーザー名またはパスワードを拒否しました',
        action:
          '送信元のユーザー名とパスワードを確認してください。アプリパスワードの使用や、メールボックス設定での SMTP の有効化が必要なサービスもあります。',
      },
      connectionFailed: {
        summary: 'メールサーバーに接続できませんでした',
        action:
          'SMTP ホスト、ポート、TLS の設定（ポート 465 は TLS を使用し、587 は通常使用しません）と、ファイアウォールが接続を許可していることを確認してください。',
      },
      timeout: {
        summary: 'メールサーバーが時間内に応答しませんでした',
        action:
          'SMTP ホスト、ポート、TLS の設定を確認してください。ポートの遮断や TLS 設定の誤りがよくある原因です。',
      },
      tlsFailed: {
        summary: 'メールサーバーとの安全な接続に失敗しました',
        action:
          'TLS の設定がポートに合っていることと、メールサーバーの証明書が SMTP ホストに対して有効であることを確認してください。',
      },
      hostNotFound: {
        summary: 'メールサーバーのホスト名が見つかりません',
        action: 'SMTP ホストのつづりとサーバーの DNS 設定を確認してください。',
      },
      addressRefused: {
        summary: 'メールサーバーが送信者または受信者のアドレスを拒否しました',
        action:
          '受信者が存在し、送信者のアドレスがサインインアカウントまたは検証済みドメインのものであることを確認してください。',
      },
      contentRefused: {
        summary: 'メールサービスがメールの内容を拒否しました',
        action:
          'メールのサイズ、リンク、添付ファイルと、迷惑メールと判定されていないかを確認してください。',
      },
      resendKeyInvalid: {
        summary: 'Resend が API キーを拒否しました',
        action:
          'Resend で送信権限のある API キーを作成し、送信元の設定に入力してください。',
      },
      resendDomain: {
        summary: 'Resend が送信者アドレスまたはメールを拒否しました',
        action:
          'Resend で送信者のドメインを検証し、そのドメインのアドレスを使用してください。検証が済むまで、Resend は自分のアドレスにしか送信できません。',
      },
      quotaExceeded: {
        summary: 'Resend の送信枠を使い切りました',
        action:
          '送信枠がリセットされるまで待つか、Resend でプランをアップグレードしてください。',
      },
      rateLimited: {
        summary: '一度に送信するメールが多すぎます',
        action:
          'しばらく待ってから再試行してください。頻繁に起こる場合は、メールサービスの送信上限を引き上げるか、大量の送信を分散してください。',
      },
      resendUnreachable: {
        summary: 'Resend に接続できませんでした',
        action:
          'サーバーのネットワーク、プロキシ、ファイアウォールを通じて https://api.resend.com に接続できることを確認してください。',
      },
      unavailable: {
        summary: 'メールサービスが利用できないか、メールを拒否しました',
        action: 'メールサービスの稼働状況を確認し、後で再試行してください。',
      },
    },
  },
};

export default jaJP;
