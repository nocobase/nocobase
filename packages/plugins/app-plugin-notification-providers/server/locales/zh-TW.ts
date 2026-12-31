import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  providers: {
    email: '郵件',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: '飛書群組機器人',
    dingtalkWebhook: '釘釘群組機器人',
    wecomWebhook: '企業微信群組機器人',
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
    signatureVerificationSecret: '簽名校驗金鑰',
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
    provider: '寄件方式',
    defaultMailer: '設為預設寄件服務',
    replyTo: '回覆位址',
    host: 'SMTP 伺服器',
    port: '連接埠',
    secure: '使用 TLS',
    aliyun: '阿里雲簡訊',
    tencent: '騰訊雲簡訊',
    notificationTemplate: '通知範本 ID',
  },
  usedBy: {
    passwordReset: '密碼重設',
    emailVerification: '信箱驗證',
    invitations: '使用者邀請',
  },
  issues: {
    emailOrigin:
      '請設定 app.publicOrigin 或 APP_PUBLIC_ORIGIN，以便在郵件中附上指向此應用程式的連結。',
    dingtalkSecret:
      '未設定加簽金鑰。釘釘機器人開啟「加簽」後，會拒絕沒有有效簽章的請求：請將 secret 設為機器人的加簽金鑰，或改用關鍵字、IP 白名單保護機器人。',
    smsNoPhoneDirectory:
      '沒有可用的使用者手機號碼來源：需要啟用驗證外掛，由它提供使用者已驗證的手機號碼。在此之前只能發往訊息裡寫明的號碼，不能測試。',
    smsNoNotificationTemplate:
      '沒有名為 notification 的範本。請在 templates 中新增一個使用 title 和 body 變數的範本，才能給使用者發通知並測試此管道。',
  },
  errors: {
    channelsLink: '通知管道',
    sms: {
      signatureInvalid: {
        summary: '簡訊簽名不存在或未通過審核',
        action:
          '請在簡訊供應商主控台確認簽名已通過審核，並在管道中填寫與主控台完全一致的簽名。',
      },
      templateInvalid: {
        summary: '簡訊範本不存在或未通過審核',
        action:
          '請在簡訊供應商主控台確認範本已通過審核且屬於目前帳號，然後更正管道中的範本 ID。',
      },
      paramsInvalid: {
        summary: '簡訊範本變數缺少或不符合要求',
        action:
          '請核對簡訊供應商主控台中的範本變數與管道的範本參數是否一致，並檢查各變數允許的長度和內容。',
      },
      invalidPhone: {
        summary: '簡訊供應商不接受該手機號碼',
        action:
          '請檢查手機號碼和國家/地區代碼。如果無誤，請向簡訊供應商確認該號碼是否遭封鎖。',
      },
      authFailed: {
        summary: '簡訊供應商拒絕了存取金鑰',
        action:
          '請檢查管道中的存取金鑰及其 Secret，並確認該金鑰已啟用且有傳送簡訊的權限。',
      },
      regionNotAllowed: {
        summary: '不允許向該國家或地區傳送簡訊',
        action:
          '請在簡訊供應商主控台開通該國家或地區，並使用已獲准用於該地區的簽名和範本。',
      },
      endpointInvalid: {
        summary: '簡訊介面位址有誤',
        action: '請更正管道的介面位址，或刪除該項以使用供應商的預設位址。',
      },
      insufficientBalance: {
        summary: '簡訊帳號餘額不足或套裝方案已用完',
        action: '請在供應商主控台儲值或購買簡訊方案，然後重試傳送。',
      },
      rateLimited: {
        summary: '簡訊供應商限制了傳送頻率',
        action:
          '請稍後重試。如果經常出現，請在簡訊供應商主控台調高傳送頻率限制。',
      },
      providerUnavailable: {
        summary: '無法連線到簡訊供應商或對方沒有回應',
        action:
          '請確認伺服器能存取簡訊供應商的介面。簡訊可能已經送出，再次傳送前請先查看供應商的傳送記錄。',
      },
      aborted: {
        summary: '簡訊請求在供應商回應前已中止',
        action: '簡訊可能已經送出，再次傳送前請先查看簡訊供應商的傳送記錄。',
      },
      rejected: {
        summary: '簡訊供應商拒絕了該簡訊',
        action: '請在簡訊供應商的傳送記錄中尋找該手機號碼，查看具體原因。',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: '群組機器人簽章驗證失敗',
        action: '請重新將機器人的簽章金鑰複製到管道中，並確認伺服器時間準確。',
      },
      keywordMissing: {
        summary: '訊息中不包含群組機器人設定的關鍵字',
        action:
          '請在機器人的安全設定中新增每則訊息都會包含的關鍵字，或改用其他安全設定。',
      },
      ipNotAllowed: {
        summary: '伺服器 IP 不在群組機器人的允許清單中',
        action: '請在機器人的安全設定中，將伺服器的對外 IP 加入允許清單。',
      },
      securityCheck: {
        summary: '訊息未通過群組機器人的安全設定檢查',
        action: '請檢查機器人安全設定中的簽章金鑰、關鍵字和 IP 允許清單。',
      },
      webhookInvalid: {
        summary: 'Webhook 位址無效或群組機器人已無法使用',
        action:
          '請確認機器人仍在群組內且已啟用，然後重新將 Webhook 位址複製到管道中。',
      },
      refused: {
        summary: '群組機器人拒絕了請求',
        action: '請檢查管道中的 Webhook 位址和簽章金鑰。',
      },
      messageInvalid: {
        summary: '群組機器人不接受該訊息的格式或內容',
        action: '請縮短訊息並檢查格式，然後重新傳送。',
      },
      rateLimited: {
        summary: '向群組機器人傳送訊息過於頻繁',
        action: '請等待一分鐘後重試，並減少傳送到該群組的訊息。',
      },
      rejected: {
        summary: '群組機器人服務沒有接受該訊息',
        action:
          '請在平台文件中查詢該錯誤碼，並檢查機器人設定。如果是服務故障，請稍後重試。',
      },
      unreachable: {
        summary: '無法連線到群組機器人服務或對方未及時回應',
        action:
          '請檢查伺服器的網路、DNS、代理和防火牆，並確認能透過 HTTPS 存取 Webhook 位址。',
      },
    },
    email: {
      authFailed: {
        summary: '郵件伺服器拒絕了使用者名稱或密碼',
        action:
          '請檢查寄件服務的使用者名稱和密碼。部分信箱需要使用應用程式密碼，或先在信箱設定中開啟 SMTP。',
      },
      connectionFailed: {
        summary: '無法連線到郵件伺服器',
        action:
          '請檢查 SMTP 主機、連接埠和 TLS 設定（465 連接埠使用 TLS，587 連接埠通常不使用），並確認防火牆允許該連線。',
      },
      timeout: {
        summary: '郵件伺服器未及時回應',
        action:
          '請檢查 SMTP 主機、連接埠和 TLS 設定。常見原因是連接埠遭封鎖或 TLS 設定有誤。',
      },
      tlsFailed: {
        summary: '與郵件伺服器建立安全連線失敗',
        action:
          '請確認 TLS 設定與連接埠相符，且郵件伺服器的憑證對該 SMTP 主機有效。',
      },
      hostNotFound: {
        summary: '找不到郵件伺服器的主機名稱',
        action: '請檢查 SMTP 主機的拼寫和伺服器的 DNS 設定。',
      },
      addressRefused: {
        summary: '郵件伺服器拒絕了寄件者或收件者地址',
        action: '請確認收件者存在，且寄件地址屬於登入帳號或已驗證的網域。',
      },
      contentRefused: {
        summary: '郵件服務拒絕了郵件內容',
        action:
          '請檢查郵件的大小、連結和附件，以及郵件服務是否將其判定為垃圾郵件。',
      },
      resendKeyInvalid: {
        summary: 'Resend 拒絕了 API 金鑰',
        action:
          '請在 Resend 中建立具有傳送權限的 API 金鑰，並填寫到寄件服務設定中。',
      },
      resendDomain: {
        summary: 'Resend 拒絕了寄件地址或郵件',
        action:
          '請在 Resend 中驗證寄件網域，並使用該網域下的寄件地址。驗證網域前，Resend 只能傳送到你自己的信箱。',
      },
      quotaExceeded: {
        summary: 'Resend 傳送額度已用完',
        action: '請等待額度重設，或在 Resend 中升級方案。',
      },
      rateLimited: {
        summary: '同時傳送的郵件過多',
        action:
          '請稍後重試。如果經常出現，請提高郵件服務的傳送上限，或分批傳送大量郵件。',
      },
      resendUnreachable: {
        summary: '無法連線到 Resend',
        action:
          '請確認伺服器能透過目前的網路、代理和防火牆存取 https://api.resend.com。',
      },
      unavailable: {
        summary: '郵件服務無法使用或拒絕了該郵件',
        action: '請查看郵件服務的運作狀態，稍後重試。',
      },
    },
  },
};

export default zhTW;
