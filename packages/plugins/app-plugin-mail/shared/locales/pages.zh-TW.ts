import type { MailPagesResource } from './pages.en-US.js';

const pagesZhTW: MailPagesResource = {
  navigation: {
    mail: '郵件',
    mailTeam: '團隊郵件',
    mailAccounts: '信箱帳號',
    mailAccountsDescription: '連線你的信箱，管理簽名、模板和標籤。',
    mailSettings: '信箱接入',
    mailSettingsDescription: '郵件提供者、各帳號狀態、同步日誌和傳送日誌。',
  },
  access: {
    section: '郵件',
    team: {
      title: '團隊郵件',
      description: '成員已同步的郵件，唯讀。',
      actions: {
        view: '檢視',
        process: '處理（標記已讀、加上星號、封存）',
      },
    },
    settings: {
      title: '信箱接入',
      description:
        '成員可連線的郵件提供者，以及每個帳號的連線、同步和傳送狀態。此處不會顯示任何郵件內容。',
      refresh: '重新整理',
      retry: '重試',
      close: '關閉',
      copy: '複製',
      copied: '已複製',
      copyItem: '複製{{item}}',
      callbackUrl: 'OAuth 回呼網址',
      copyCallbackUrl: '複製 OAuth 回呼網址',
      howToChange: '如何修改',
      set: '已設定',
      notSet: '未設定',
      on: '已開啟',
      off: '已關閉',
      clearSearch: '清除搜尋',
      clearFilters: '清除篩選',
      noMatches: '沒有符合的項目',
      tabs: {
        providers: '提供者',
        accounts: '帳號',
        syncRuns: '同步日誌',
        submissions: '傳送日誌',
        runtime: '執行設定',
      },
      sources: {
        environment: '環境變數',
        config: 'config.yml',
        default: '預設值',
        code: '程式碼',
        unknown: '未知',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      alerts: {
        reauthorization_one:
          '{{count}} 個帳號需要重新授權，成員重新連線前不會同步或傳送',
        reauthorization_other:
          '{{count}} 個帳號需要重新授權，成員重新連線前不會同步或傳送',
        syncFailures_one: '近 24 小時同步失敗 {{count}} 次',
        syncFailures_other: '近 24 小時同步失敗 {{count}} 次',
        sendFailures_one: '近 24 小時傳送失敗 {{count}} 封',
        sendFailures_other: '近 24 小時傳送失敗 {{count}} 封',
        separator: '；',
        join: '{{items}}。',
        showAccounts: '檢視帳號',
        showSyncFailures: '檢視同步失敗',
        showSendFailures: '檢視傳送失敗',
      },
      notes: {
        certificateCheckOff:
          '已關閉 TLS 憑證驗證（rejectUnauthorized: false）。僅在內網自簽憑證時使用，否則連線可能遭中間人攔截。',
        reauthorization_one: '{{count}} 個帳號需要成員重新授權。',
        reauthorization_other: '{{count}} 個帳號需要成員重新授權。',
        disabledWithAccounts_one:
          '已停用，{{count}} 個已連線帳號暫停同步和傳送。',
        disabledWithAccounts_other:
          '已停用，{{count}} 個已連線帳號暫停同步和傳送。',
        secretMissing: '未設定 {{secret}}，成員無法連線。',
        noPushTopic: '未設定 pushTopicName，依同步間隔檢查新郵件。',
      },
      providers: {
        attention: '需注意',
        disabled: '已停用',
        accountCount_one: '{{count}} 個帳號',
        accountCount_other: '{{count}} 個帳號',
        reauthorization: '{{count}} 個需要重新授權',
        allHealthy: '全部正常',
        view: '檢視',
        viewNamed: '檢視 {{name}}',
        howTo: '如何新增或修改提供者',
        howToAdd: '如何新增提供者',
        emptyTitle: '尚無可用的郵件提供者',
        emptyDescription:
          '成員需要先有提供者，才能在 個人設定 › 信箱帳號 中連線信箱。提供者在 config.yml 的 mail.providers 下新增，重新啟動應用程式後生效。',
      },
      provider: {
        title: '提供者設定',
        description: '唯讀。如需修改，請編輯 config.yml 後重新啟動應用程式。',
        name: '執行個體名稱',
        type: '類型',
        status: '狀態',
        enabled: '已啟用',
        source: '來源',
        accounts: '已連線帳號',
        settings: '設定項',
        capabilities: '功能',
        sentCopyServer: '由郵件伺服器保存',
        sentCopyClient: '由應用程式保存至 {{folder}}',
        noPushTopic: '未設定，依同步間隔檢查新郵件',
        quotaPerUser: '每位使用者每分鐘 {{count}} 單位',
        quotaPerProject: '每個專案每分鐘 {{count}} 單位',
        defaultQuota: 'Gmail 預設值',
        noSettings: '此提供者沒有可顯示的設定項。',
        fields: {
          imap: 'IMAP 伺服器',
          smtp: 'SMTP 伺服器',
          certificateCheck: '憑證驗證',
          sentCopy: '寄件備份',
          clientId: 'Client ID',
          clientSecret: 'Client Secret',
          pushTopic: '推播主題',
          quota: '配額',
          tenant: '租用戶',
          password: '密碼',
          apiKey: 'API 金鑰',
          secret: '密鑰',
        },
      },
      guide: {
        title: '如何新增或修改提供者',
        description:
          '提供者和執行設定只在 config.yml 中維護，重新啟動應用程式後生效。',
        configYml: 'config.yml',
        environment: '環境變數',
        prompt: '交給開發 Agent 的提示詞',
        'imap-smtp': {
          step1: '查詢郵件服務的 IMAP、SMTP 伺服器位址、連接埠和加密方式。',
          step2:
            '依下方範例在 config.yml 的 mail.providers 下新增執行個體，重新啟動應用程式。',
          step3:
            '成員在 個人設定 › 信箱帳號 中以自己的信箱位址和密碼連線，這裡不保存共用密鑰。',
          prompt:
            '在這個 NocoBase 3 應用程式中接入 IMAP / SMTP 郵件提供者：\n- 在 config.yml 的 mail.providers 下新增執行個體，type: imap-smtp\n- 依我們郵件服務的實際情況填寫 imap、smtp 的 host、port、secure，保持憑證驗證開啟\n- 如果 SMTP 伺服器不保存寄件備份，設定 sentCopyMode: client 和 sentFolder\n修改後檢查設定能通過啟動驗證。',
        },
        gmail: {
          step1:
            '在 Google Cloud Console 啟用 Gmail API，建立「網頁應用程式」類型的 OAuth 用戶端。',
          step2: '將下方 OAuth 回呼網址登記為「已授權的重新導向 URI」。',
          step3:
            '將 Client ID 和 Client Secret 寫入環境變數，config.yml 只參照變數名稱，重新啟動應用程式。',
          prompt:
            '在這個 NocoBase 3 應用程式中接入 Gmail 作為郵件提供者：\n- 在 config.yml 的 mail.providers 下新增執行個體 gmail，type: gmail\n- clientId、clientSecret 以環境變數 GMAIL_CLIENT_ID、GMAIL_CLIENT_SECRET 參照，不要把密鑰寫入儲存庫\n- 告訴我需要在 Google Cloud Console 登記的 OAuth 回呼網址：{{callbackUrl}}\n- 如果要即時推播，說明 pushTopicName 和 mail.pushWebhookUrl 該如何設定\n修改後檢查設定能通過啟動驗證，並列出需要設定的環境變數。',
        },
        microsoft: {
          step1: '在 Microsoft Entra 系統管理中心註冊應用程式，新增 Web 平台。',
          step2: '將下方 OAuth 回呼網址登記為重新導向 URI，再建立用戶端密碼。',
          step3:
            '將應用程式（用戶端）識別碼和密碼寫入環境變數，config.yml 只參照變數名稱，重新啟動應用程式。',
          prompt:
            '在這個 NocoBase 3 應用程式中接入 Microsoft 365 作為郵件提供者：\n- 在 config.yml 的 mail.providers 下新增執行個體 microsoft，type: microsoft\n- clientId、clientSecret 以環境變數 MICROSOFT_CLIENT_ID、MICROSOFT_CLIENT_SECRET 參照，不要把密鑰寫入儲存庫\n- tenant 設為 common、organizations 或我們的目錄（租用戶）識別碼\n- 告訴我需要在 Microsoft Entra 登記的 OAuth 回呼網址：{{callbackUrl}}\n修改後檢查設定能通過啟動驗證，並列出需要設定的環境變數。',
        },
        runtime: {
          step1:
            '執行設定直接寫在 config.yml 的 mail 下，或以下方 MAIL_* 環境變數設定；環境變數優先於 config.yml。',
          step2: '推播密鑰只放在環境變數中。',
          step3: '重新啟動應用程式後生效。',
          prompt:
            '調整這個 NocoBase 3 應用程式的郵件執行設定：\n- 修改 config.yml 中 mail 下的設定，或對應的 MAIL_* 環境變數\n- MAIL_PUSH_WEBHOOK_SECRET 等密鑰只放在環境變數中\n修改後檢查設定能通過啟動驗證，並列出修改了什麼。',
        },
        custom: {
          step1: '{{title}} 由本應用程式的外掛註冊，設定項請參閱該外掛的文件。',
          step2:
            '在 config.yml 的 mail.providers 下新增執行個體，type: {{type}}，重新啟動應用程式。',
          step3: '',
          prompt:
            '在這個 NocoBase 3 應用程式中接入類型為 {{type}}（{{title}}）的郵件提供者：\n- 在 config.yml 的 mail.providers 下新增執行個體，type: {{type}}\n- 依註冊它的外掛要求填寫設定項，密鑰放在環境變數中\n修改後檢查設定能通過啟動驗證。',
        },
      },
      accounts: {
        filter: {
          all: '全部',
        },
        statuses: {
          active: '正常',
          reauthorizationRequired: '需要重新授權',
          connecting: '連線中',
          suspended: '已停用',
          revoked: '授權已撤銷',
          removing: '正在移除',
          removalFailed: '移除失敗',
        },
        provider: '提供者',
        allProviders: '所有提供者',
        search: '成員或位址',
        lastSynced: '最近同步',
        status: '狀態',
        showRuns: '同步日誌',
        showRunsOf: '{{address}} 的同步日誌',
        noMatches: '沒有符合篩選條件的帳號。',
        empty: '尚無成員連線帳號。',
        note: '管理員無法授權或移除成員的帳號。成員需在 個人設定 › 信箱帳號 中自行重新連線。',
      },
      logs: {
        accountFilter: '帳號：{{address}}',
        removeAccountFilter: '移除帳號篩選',
        asOf: '截至 {{time}}，翻頁不變',
        empty: '這段期間沒有記錄。',
        keep: '返回',
        retrySyncTitle: '重試這次同步？',
        retrySyncDescription: '將為該成員的帳號重新開始一次同步。',
        retrySyncDone: '已重新開始同步。',
        cancelSyncTitle: '取消這次同步？',
        cancelSyncDescription:
          '同步會停止。已匯入的郵件會保留，下次自動同步從這裡繼續。',
        cancelSync: '取消同步',
        cancelSyncDone: '已取消同步。',
        retrySendTitle: '重新傳送這封郵件？',
        retrySendDescription: '將從該成員的帳號再次把郵件交給提供者傳送。',
        retryUnknownDescription:
          '無法確認提供者是否已接受第一次傳送，收件者可能會收到兩封。',
        retrySend: '重新傳送',
        retrySendDone: '郵件已重新排入傳送佇列。',
        cancelSendTitle: '取消這次傳送？',
        cancelSendDescription: '郵件不會再傳送。成員仍可在傳送記錄中看到它。',
        cancelSend: '取消傳送',
        cancelSendDone: '已取消傳送。',
      },
      runtime: {
        groups: {
          sync: '同步與日誌',
          oauth: 'OAuth 與回呼',
          push: '即時推播與工作佇列',
        },
        automaticSyncInterval: '自動同步間隔',
        automaticSyncIntervalEffect: '沒有推播通知的帳號檢查新郵件的頻率。',
        syncBatchSize: '每批同步郵件數',
        syncBatchSizeEffect:
          '批次越大，首次同步完成越快，但也更容易觸發提供者的速率限制。',
        logRetention: '日誌保留',
        logRetentionEffect: '超過此期限的已結束同步記錄和傳送記錄會自動刪除。',
        oauthCallbackUrl: 'OAuth 回呼網址',
        oauthCallbackUrlEffect:
          '請在 Google 或 Microsoft 開發人員主控台中登記。',
        oauthReturnUrl: '授權後返回頁面',
        oauthReturnUrlEffect: '連線 OAuth 帳號後返回的頁面。',
        pushWebhook: '推播 Webhook',
        pushWebhookEffect:
          '未設定時，Gmail 和 Microsoft 365 也依同步間隔檢查新郵件。',
        pushSecret: '推播密鑰',
        pushSecretEffect: '驗證推播請求的共用密鑰，不顯示內容。',
        jobs: '背景工作',
        jobsEffect: '多執行個體部署需要共用佇列。',
        credentialVault: '憑證儲存',
        credentialVaultEffect: '已連線帳號的 OAuth 權杖和密碼的保存位置。',
        minutes: '{{count}} 分鐘',
        days: '{{count}} 天',
        keepForever: '永久保留',
        notConfigured: '未設定',
        jobsDefault: '跟隨 jobs.default',
        vaultBuiltin: '內建，保存在應用程式資料庫中',
        vaultApplication: '由應用程式註冊',
        readOnly:
          '唯讀：這些設定來自 config.yml 和 MAIL_* 環境變數，重新啟動後生效。',
      },
    },
  },
};

export default pagesZhTW;
