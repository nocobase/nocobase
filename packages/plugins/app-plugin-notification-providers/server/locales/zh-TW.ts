import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  providers: {
    email: '郵件',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: '飛書群組機器人',
    dingtalkWebhook: '釘釘群組機器人',
    sms: '簡訊',
  },
  summary: {
    mailer: '寄件服務',
    server: '伺服器',
    encryption: '加密方式',
    username: '使用者名稱',
    password: '密碼',
    sender: '寄件人',
    apiKey: 'API 金鑰',
    webhook: 'Webhook 位址',
    signingSecret: '加簽金鑰',
    service: '服務商',
    signName: '簡訊簽名',
    templates: '範本',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: '存取位址',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: '地域',
  },
  fields: {
    replyTo: '回覆地址',
    mailerEffect:
      '傳送時使用的郵件服務（系統設定 › 郵件）。留空則使用預設郵件服務。',
    host: 'SMTP 伺服器',
    port: '連接埠',
    secure: '使用 TLS',
    secureEffect:
      '連接埠 465 時開啟；587 連接埠保持關閉，會透過 STARTTLS 升級加密。',
    signingSecretEffect: '機器人開啟簽章驗證時填寫它的簽章密鑰。',
    aliyun: '阿里雲簡訊',
    tencent: '騰訊雲簡訊',
    notificationTemplate: '通知範本 ID',
    notificationTemplateEffect:
      '已審核通過、帶有 title 與 body 變數的簡訊範本，用於傳送通知與測試。',
  },
  issues: {
    emailOrigin:
      '請設定 app.publicOrigin 或 APP_PUBLIC_ORIGIN，以便在郵件中附上指向此應用程式的連結。',
    dingtalkSecret:
      '未設定加簽金鑰。釘釘機器人開啟「加簽」後，沒有 secret 的訊息都會被拒絕：請將 secret 設為機器人的加簽金鑰，或改用關鍵字、IP 白名單保護機器人。',
    smsNoPhoneDirectory:
      '沒有可用的使用者手機號碼來源：需要啟用驗證外掛，由它提供使用者已驗證的手機號碼。在此之前只能發往訊息裡寫明的號碼，不能測試。',
    smsNoNotificationTemplate:
      '沒有名為 notification 的範本。請在 templates 中新增一個使用 title 和 body 變數的範本，才能給使用者發通知並測試此管道。',
  },
};

export default zhTW;
