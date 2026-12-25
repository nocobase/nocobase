import auditLabels from '../../locales/zh-TW.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: '出了點問題。請再試一次。',
    network: '無法到達伺服器。檢查您的連線並重試。',
    rateLimited: '嘗試次數過多。請稍等片刻，然後重試。',
    INVALID_EMAIL_OR_PASSWORD: '電子郵件或密碼不正確。',
    INVALID_USERNAME_OR_PASSWORD: '使用者名稱或密碼不正確。',
    INVALID_PASSWORD: '密碼錯誤。',
    INVALID_EMAIL: '輸入有效的電子郵件地址。',
    INVALID_USERNAME: '使用者名稱只能包含字母、數字、下劃線和點。',
    USERNAME_TOO_SHORT: '該使用者名太短。',
    USERNAME_TOO_LONG: '該使用者名太長。',
    USERNAME_IS_ALREADY_TAKEN: '該使用者名已被佔用。',
    USER_ALREADY_EXISTS: '使用此電子郵件的帳戶已存在。',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      '使用此電子郵件的帳戶已存在。使用另一封電子郵件。',
    PASSWORD_TOO_SHORT: '該密碼太短。',
    RESET_PASSWORD_DISABLED: '自助密碼重設未啟用。請聯絡管理員重設您的密碼。',
    PASSWORD_TOO_LONG: '該密碼太長。',
    EMAIL_NOT_VERIFIED: '登入前驗證您的電子郵件地址。',
    INVALID_TOKEN: '此連結無效或已過期。',
    TOKEN_EXPIRED: '此連結已過期。',
    ACCOUNT_DISABLED: '該帳號已被停用。請聯絡您的管理員。',
    SERVICE_ACCOUNT_NO_LOGIN: '服務帳號無法登入；它只能通過 API 鍵起作用。',
    invalidOriginWithAddress:
      '此來源不受信任。將config.yml中的app.publicOrigin設定為{{origin}}，重新啟動應用程式，然後再試一次。',
    INVALID_ORIGIN:
      '此來源不受信任。檢查config.yml中的app.publicOrigin，重新啟動應用程式，然後再試一次。',
    FAILED_TO_UNLINK_LAST_ACCOUNT: '您無法解除連結唯一的登入方式。',
    INVALID_CSRF_ORIGIN: '此請求來自另一個站點，但被拒絕。重新載入頁面並重試。',
    SESSION_NOT_FRESH: '為了帳號安全，請登出後重新登入，再試一次。',
    ACCOUNT_NOT_FOUND: '找不到這個帳號，請重新整理頁面後再試。',
    APP_ACCESS_DENIED: '您的帳號沒有此應用程式的存取權限。',
    SESSION_EXPIRED: '登入已過期，請重新登入後再試一次。',
    SOCIAL_ACCOUNT_ALREADY_LINKED: '這個外部帳號已連結到其他使用者。',
    LINKED_ACCOUNT_ALREADY_EXISTS: '您已經連結過這個帳號。',
    CREDENTIAL_ACCOUNT_NOT_FOUND: '您的帳號尚未設定密碼。',
    INVALID_CODE: '驗證碼不正確。請確認手機時間正確，並輸入目前顯示的驗證碼。',
    INVALID_BACKUP_CODE: '備用碼不正確或已使用過。',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      '驗證碼錯誤次數過多，請重新輸入密碼登入。',
    ACCOUNT_TEMPORARILY_LOCKED:
      '驗證碼錯誤次數過多，帳號已暫時鎖定，請 15 分鐘後再試。',
    INVALID_TWO_FACTOR_COOKIE: '等待時間過長，請重新輸入密碼登入。',
    TWO_FACTOR_NOT_ENABLED: '此帳號沒有啟用兩步驟驗證。',
    TOTP_ALREADY_ENABLED: '兩步驟驗證已經啟用，請重新整理頁面。',
  },
  settings: {
    title: '身分驗證',
    navigationDescription: '設定使用者如何登入、註冊、找回密碼以及保持登入。',
    description: '設定使用者如何登入、註冊、找回密碼以及保持登入。',
    loadFailed: '無法載入身分驗證設定。',
    retry: '重試',
    yes: '是',
    no: '否',
    source: {
      env: '環境變數',
      file: 'config.yml',
      code: '程式碼',
      default: '預設值',
      store: '本頁設定',
    },
    columns: {
      source: '來源',
    },
    duration: {
      days_one: '{{count}} 天',
      days_other: '{{count}} 天',
      hours_one: '{{count}} 小時',
      hours_other: '{{count}} 小時',
      minutes_one: '{{count}} 分鐘',
      minutes_other: '{{count}} 分鐘',
      seconds_one: '{{count}} 秒',
      seconds_other: '{{count}} 秒',
    },
    tabs: {
      authenticators: '驗證器',
      session: '登入狀態與安全',
    },
    status: {
      enabled: '已開啟',
      incomplete: '待補全',
      disabled: '已關閉',
      error: '未生效',
      notConfigured: '未設定',
    },
    methods: {
      missingSettings: '{{provider}} 缺少 {{settings}}',
      migration: '資料庫遷移',
      password: {
        title: '密碼',
        descriptionEmail: '電子郵件和密碼',
        description: '電子郵件或使用者名稱和密碼',
      },
      device: {
        title: '命令列登入',
        description: '在瀏覽器中核准命令列工具的登入（/device）',
      },
      apiKey: {
        title: 'API 金鑰',
        description: '程式不經過登入頁面直接呼叫 API',
      },
      sso: {
        title: '單一登入（OIDC）',
        description: '飛書、釘釘、企業微信、Okta、Microsoft Entra ID 等',
      },
      social: {
        title: '社群帳號',
        description: 'Google、GitHub、Microsoft 等',
      },
      twoFactor: {
        title: '兩步驟驗證',
        description: '輸入密碼後再輸入一次性驗證碼',
      },
      passkey: {
        title: '通行金鑰',
        description: '使用指紋、臉部或安全金鑰登入',
      },
    },
    registration: {
      title: '自行註冊',
      selfSignUp: '使用者可以自行註冊',
      allowed: '允許',
      notAllowed: '不允許',
      autoSignIn: '註冊後立即登入',
      requireEmailVerification: '電子郵件驗證',
      required: '必須',
      notRequired: '不需要',
      invite: '邀請',
      inviteAction: '在使用者中邀請',
      inviteLabel: '邀請連結',
      inviteValue: '在「使用者」中寄出',
      inviteEmail: '邀請郵件',
    },
    password: {
      username: '使用者名稱',
      usernameValue: '{{min}}–{{max}} 個字母、數字、底線或點，不分大小寫',
      minLength: '最短長度',
      maxLength: '最長長度',
      characters: '個字元',
    },
    reset: {
      enabled: '透過電子郵件找回密碼',
      senderMailer: '使用郵件器 {{name}}',
      senderInline: '使用 auth.email（{{provider}}）',
      sender_legacyChannel: '使用舊版通知管道',
      sender_custom: '應用程式自己的回呼',
      sender_none: '未設定郵件寄送',
      publicOrigin: '應用程式的公開網址',
      publicOriginMissing: '未設定，無法產生重設連結',
      customLabel: '找回密碼郵件',
      mailer: '寄件服務',
      mailerDefault: '預設寄件服務（{{name}}）',
      mailerDefaultNone: '預設寄件服務',
      addMailChannel: '前往「通知」新增郵件管道',
    },
    session: {
      title: '登入狀態',
      expiresIn: '保持登入時間',
      updateAge: '工作階段重新整理間隔',
      updateAgeValue: '每 {{duration}} 最多一次',
      storage: '儲存位置',
      storage_database: '資料庫',
      storage_cache: '僅快取',
      cookieCache: 'Cookie 快取',
      cookie: 'Cookie',
      httpsOnly: '僅限 HTTPS',
      httpAndHttps: 'HTTP 和 HTTPS',
    },
    security: {
      title: '金鑰與 Cookie',
      signingKeys: '簽署金鑰',
      keys_authSecret: '單一 auth.secret，沒有版本',
      keys_authSecrets_one:
        '設定於 auth.secrets，目前 v{{version}}，保留 {{count}} 個舊版本',
      keys_authSecrets_other:
        '設定於 auth.secrets，目前 v{{version}}，保留 {{count}} 個舊版本',
      keys_secretsKeys_one:
        '由 secrets.keys 衍生，目前 v{{version}}，保留 {{count}} 個舊版本',
      keys_secretsKeys_other:
        '由 secrets.keys 衍生，目前 v{{version}}，保留 {{count}} 個舊版本',
      oauthTokens: '第三方權杖',
      encrypted: '加密儲存',
      notEncrypted: '未加密儲存',
      rateLimit: '登入頻率限制',
      rateLimitEnabled: '限制請求頻率',
      rateLimitWindow: '時間窗口',
      rateLimitMax: '每個窗口的請求次數',
      requests: '次',
    },
    blocked: {
      title: '無法登入的帳號',
      disabled: '已停用的使用者',
      service: '服務帳號',
      none: '暫無',
      count_one: '{{count}} 個',
      count_other: '{{count}} 個',
    },
    off: '已關閉',
    form: {
      unsaved: '有未儲存的變更',
      discard: '捨棄變更',
      save: '儲存',
      saved: '設定已儲存',
      savedNow: '新的登入與請求已依新設定生效。',
      shadowed: '尚未生效：環境變數 {{name}} 仍在設定它。',
      overridden: '尚未生效：部署設定仍在設定它。',
      discardTitle: '捨棄未儲存的變更？',
      discardDescription: '您的變更尚未儲存，繼續操作將會遺失。',
      keepEditing: '繼續編輯',
      readOnlyFrom: '此處無法修改，來源',
      unit: '單位',
      units: {
        seconds: '秒',
        minutes: '分鐘',
        hours: '小時',
        days: '天',
      },
      viewOnly:
        '您可以檢視這些設定，但無法修改：需要「身分驗證」的「設定」權限。',
      storeDisabled:
        '應用程式未啟用設定儲存，這些設定無法在此儲存。請在 config.yml 中修改並重新啟動。',
      noStore:
        '應用程式執行時無法修改這些設定。請在 config.yml 中修改並重新啟動。',
      errors: {
        range: '請輸入 {{min}} 到 {{max}} 之間的整數。',
        durationRange: '請輸入 {{min}} 到 {{max}} 之間的時長。',
        minAboveMax: '最短長度不能大於最長長度。',
        updateAgeAboveExpiry: '不能長於登入有效期。',
        noVerificationSender:
          '還沒有能寄送驗證郵件的寄件服務，請先新增郵件管道。',
        noResetSender: '還沒有能寄送找回密碼郵件的寄件服務，請先新增郵件管道。',
        invalid: '這個值未被接受。',
        conflict:
          '其他人先修改了這些設定。已載入最新的值並保留您的輸入，請確認後再儲存。',
        readOnly: '這些設定無法在此儲存。',
        locked: '您修改的某項設定已被部署設定鎖定，無法在此修改。',
        forbidden: '您沒有修改這些設定的權限。',
        failed: '設定儲存失敗，請再試一次。',
        partial: '只儲存了部分變更。',
      },
    },
  },
  guide: {
    handOver: '交給 Agent',
    promptHint: '已根據此應用程式的設定填入；如有需要，複製前可以修改。',
    publicOriginMissing:
      '未設定 app.publicOrigin，因此提示詞使用您目前瀏覽的網址（{{origin}}）。請確認它是公開網址。',
    notes: '注意事項',
    after: '部署後',
    passkey: {
      title: '開啟通行金鑰',
      description:
        '開啟後，使用者可以在帳號與安全中新增通行金鑰（指紋、臉部或安全金鑰），登入頁面會提供「使用通行金鑰登入」。這需要修改程式碼、進行資料庫遷移並重新部署：把下面的提示詞交給您的開發 Agent（在應用程式的儲存庫中使用 Claude Code、Codex 等）。本頁不會儲存任何內容。',
      note1:
        '通行金鑰只能在 HTTPS 下使用（localhost 除外），否則瀏覽器會拒絕。',
      note2: '部署後更換網域，會使已新增的所有通行金鑰失效。',
      after:
        '登入頁面提供「使用通行金鑰登入」，帳號與安全中會出現通行金鑰區塊。',
    },
  },
  prompt: {
    title: '提示詞',
    copy: '複製提示詞',
    label: '給開發 Agent 的提示詞',
    followSignIn:
      '請遵循 nocobase-app-plugin-authentication Skill 中的「Adding sign-in methods」參考文件：',
    followPlugin:
      '請遵循 nocobase-app-plugin-authentication Skill 中的「Enabling an official Better Auth plugin」參考文件：',
    discoveryUnknown:
      '（{{name}} 發布的 OIDC discovery 網址，以 /.well-known/openid-configuration 結尾）',
    sso: {
      intro:
        '在這個 NocoBase 應用程式中開啟 {{name}} 單一登入（auth.authenticators，type: oidc）。',
      add: '在 server/config/auth.ts 的 authenticators 中加入 {{id}}，type 為 oidc，discoveryUrl 為 {{discovery}}，保留已有的項目。',
    },
    application: '應用程式是 {{appName}}，存取網址為 {{origin}}。',
    oauth: {
      intro:
        '在這個 NocoBase 應用程式中開啟 {{name}} 登入。type: social 不支援 {{name}}，請在 auth.authenticators 中使用 type: oidc 連接，它也支援填寫 OAuth 2.0 提供者的各個端點。',
      add: '在 server/config/auth.ts 的 authenticators 中加入 {{id}}，type 為 oidc，保留已有的項目。如果 {{name}} 發布了 OIDC discovery，就設定它的 discoveryUrl；否則請根據 {{name}} 的文件設定 authorizationUrl、tokenUrl 和 userInfoUrl，此時使用者資訊必須以 sub 或 id 傳回帳號 id，並傳回電子郵件。如果 {{name}} 的介面不是這樣，請依照 Skill 的 authenticators 參考文件中「Provide a type from the application」一節為它註冊驗證器類型。',
    },
    social: {
      intro:
        '在這個 NocoBase 應用程式中開啟 {{name}} 登入（auth.authenticators，type: social）。',
      add: '在 server/config/auth.ts 的 authenticators 中加入 {{id}}，type 為 social，provider 為 {{id}}，保留已有的項目。',
    },
    custom: {
      intro:
        '在這個 NocoBase 應用程式中開啟 {{name}} 單一登入。{{name}} 的登入介面不符合 OIDC 標準，無法使用 type: oidc 連接：請為它註冊一個驗證器類型，再於 auth.authenticators 中設定。',
      add: '依照 Skill 的 authenticators 參考文件中「Provide a type from the application」一節，在 server/providers/{{id}}-sign-in.ts 中透過 authenticatorTypesToken 註冊類型 {{type}}，並將這個 provider 加入 server/providers/index.ts。接著在 server/config/auth.ts 的 authenticators 中加入使用此類型的 {{id}}，保留已有的項目。',
      feishu:
        '用戶端 ID 是飛書應用程式的 App ID，用戶端密鑰是 App Secret；帳號以 union_id 識別。需要電子郵件時，請在飛書應用程式中開通權限 contact:user.email:readonly，並在 scopes 中申請。',
      dingtalk:
        '用戶端 ID 和用戶端密鑰使用釘釘應用程式的，該應用程式需要權限 Contact.User.Read；帳號以 unionId 識別。如果只允許自己組織的人登入，請在 scopes 中申請 openid 和 corpid，並拒絕 corpId 不同的 token。',
      wecom:
        '用戶端 ID 是企業 ID（CorpID），用戶端密鑰是應用程式的 Secret，agentId 是應用程式的 AgentId；帳號以 userid 識別。在企業微信管理後台，將 {{origin}} 的網域設為應用程式網頁授權登入的回呼網域，並將伺服器的對外 IP 加入可信 IP。',
    },
    credentials:
      '在 env 中從環境變數 {{prefix}}_CLIENT_ID 和 {{prefix}}_CLIENT_SECRET 對應 clientId 和 clientSecret，絕不要寫進程式碼。',
    firstSignIn: {
      create: '首次登入：自動建立帳號，角色與自行註冊相同（signUp: create）。',
      existing:
        '首次登入：僅限已有帳號（signUp: existing）。先在使用者頁面邀請使用者，他們在帳號與安全中連結 {{name}} 後才能使用它登入。',
    },
    matching:
      '驗證器依提供者的身分比對帳號，不會依電子郵件合併到已有使用者，因此不必修改 account.accountLinking。',
    callback:
      '回呼網址是 {{callback}}。請確認 app.publicOrigin 為 {{origin}}。',
    checkProvider:
      '確認登入頁面顯示「使用 {{name}} 登入」，並確認帳號與安全可以連結和解除連結 {{name}}。兩處都會自動列出驗證器，因此不必修改 client/plugins.ts；只有登入頁面尚未呼叫 useAuthenticatorSignInButtons() 時才需要加入。',
    testsProvider:
      '新增登入流程測試，並執行 lint、typecheck、test、build。不需要資料庫遷移。',
    configIntro: '可作為起點的設定：',
    config: {
      merge: '合併到現有的 defineAuthConfig()，保留已有的項目',
      discovery: 'A. 提供者發布了 OIDC discovery。',
      endpoints:
        'B. 一般 OAuth 2.0：改用這個項目。使用者資訊必須傳回 sub 或 id，以及 email。',
      placeholderEmail:
        'Better Auth 要求有電子郵件；以 .invalid 結尾的地址不會收到郵件。',
      authCode: '釘釘以 authCode 傳回授權碼，Better Auth 讀取的是 code。',
      corpToken:
        '不要傳回企業的 access token：Better Auth 會把它當成這個人自己的 token 儲存。',
    },
    doneProvider:
      '完成後，告訴我你修改了哪些檔案，以及部署時必須設定哪些環境變數。',
    passkey: {
      intro:
        '在這個 NocoBase 應用程式中開啟通行金鑰（Better Auth 官方外掛 passkey，來自 @better-auth/passkey 套件）。',
      add: "安裝與 better-auth 相同版本的 @better-auth/passkey。在 server/config/auth.ts 中，將 @better-auth/passkey 的 passkey 加入 plugins，rpName 為 {{appName}}，rpID（主機名稱）和 origin 從 app.publicOrigin 讀取，不要寫死；公開網址是 {{origin}}，因此請把 app.publicOrigin 設為它。傳入 schema: { passkey: { fields: { credentialID: 'credentialId' } } }，因為 snake_case 的欄位名稱無法還原 credentialID。在 client/config/auth.ts 中加入 @better-auth/passkey/client 的 passkeyClient，保留已有的外掛。",
      migration:
        '在 database/main/migrations/ 中新增遷移，遵循已安裝版本的 passkey 結構（Skill 中有 1.7.21 的版本），將 credentialID 存為 credentialId：建立 passkey 資料表，同時寫好 down。不要執行 better-auth 自己的 migrate 或結構產生。',
      account:
        '在帳號與安全中新增通行金鑰區塊（擴充該頁面，或用 authentication({ accountSecurityComponentLoader }) 取代），讓使用者新增、重新命名和刪除自己的通行金鑰。',
      signIn: '在登入頁面新增「使用通行金鑰登入」（signIn.passkey）。',
      tests:
        '確認帳號與安全顯示通行金鑰區塊，且登入頁面顯示通行金鑰按鈕。新增遷移測試，並執行 lint、typecheck、test、build。',
    },
    doneMethod: '完成後，告訴我你修改了哪些檔案，以及部署時需要注意什麼。',
  },
  sso: {
    breadcrumb: '開啟單一登入或社群登入',
    title: '開啟單一登入（OIDC）',
    socialTitle: '開啟社群登入',
    description:
      '先在身分提供者端建立應用程式，再把下面的提示詞交給您的開發 Agent（在應用程式的儲存庫中使用 Claude Code、Codex 等）。用戶端密鑰會儲存在部署環境的環境變數中，不會在這裡輸入。本頁不會儲存任何內容。',
    provider: '身分提供者',
    presets: { feishu: '飛書', dingtalk: '釘釘', wecom: '企業微信' },
    other: '其他',
    id: '識別碼',
    idLocked:
      '這是 {{name}} 的 id，會出現在回呼網址中。其他提供者請選擇「其他」。',
    idHint: '是回呼網址的一部分。部署後不要修改，否則已連結的帳號將無法使用。',
    createApp: '1. 在 {{name}} 中建立應用程式',
    copy: '複製',
    copied: '已複製',
    callbackHint:
      '把這個回呼網址填入 {{name}} 開發者主控台的重新導向網址，並記下用戶端 ID 和用戶端密鑰。',
    publicOriginMissing:
      '未設定 app.publicOrigin，因此回呼網址使用您目前瀏覽的網址。請確認它是公開網址。',
    firstSignIn: '2. 首次登入',
    create: '自動建立帳號',
    createHint: '首次使用 {{name}} 登入時會建立新使用者，角色與自行註冊相同。',
    existing: '僅限已有帳號',
    existingHint:
      '先在使用者頁面邀請使用者；他們在帳號與安全中連結 {{name}} 後才能使用它登入。',
    handOver: '3. 交給 Agent',
    promptHint: '會隨上面的選擇更新；如有需要，複製前可以修改。',
    deploy: '4. 部署',
    deployDescription:
      '在部署環境中設定 {{prefix}}_CLIENT_ID 和 {{prefix}}_CLIENT_SECRET 並重新部署。在驗證器中，該列顯示為已開啟，登入頁面會顯示「使用 {{name}} 登入」。',
    back: '返回',
  },
  authenticatorUi: {
    listFailed: '無法載入驗證器。',
    loadFailed: '無法載入頁面的這個部分。',
    copy: '複製{{name}}',
    copied: '已複製',
    copyFailed: '複製失敗，請選取文字手動複製。',
    columns: {
      name: '名稱',
      type: '類型',
      config: '設定於 {{path}}',
    },
    signIn: {
      failed: '登入失敗，請重試。',
      notLinked:
        '這個帳號還沒有綁定使用者。請先用其他方式登入，再到「帳號與安全」中綁定。',
      signUpDisabled: '這個帳號沒有對應的使用者，請聯絡管理員開通。',
      cancelled: '已取消登入。',
    },
    form: {
      addTitle: '新增驗證器',
      addDescription: '儲存後立即生效，無需重新啟動。',
      nameHint: '小寫字母、數字和連字號，以字母開頭。之後不能修改。',
      callbackUrl: '回呼網址',
      callbackHint: '請在身分提供者處登記這個網址。',
      locked: '由部署設定決定，不能在此修改。',
      onePerLine: '每行填寫一項。',
      choose: '請選擇',
      keepSecret: '已儲存，留空則保持不變。',
      test: '測試連線',
      testPassed: '連線正常。',
      testFailed: '無法測試連線，請重試。',
      saved: '已儲存「{{name}}」',
      saveFailed: '無法儲存驗證器，請重試。',
      errors: {
        required: '請填寫此項。',
        name: '最多 32 個小寫字母、數字和連字號，以字母開頭。',
        nameTaken: '這個名稱已被使用。',
      },
      added: '已新增「{{name}}」',
      create: '新增並啟用',
      advanced: '進階設定',
    },
    restore: {
      title: '還原「{{name}}」？',
      description: '在此儲存的設定會被移除，重新使用部署設定。',
      action: '還原部署設定',
      done: '已還原「{{name}}」',
    },
    identityChange: {
      title: '變更帳號的識別方式？',
      description:
        '{{name}} 有 {{total}} 個已綁定帳號。變更後，提供者可能以不同的識別碼識別這些人，他們可能無法再登入。',
      action: '仍要變更',
    },
    actionsFor: '「{{name}}」的操作',
    use: '啟用「{{name}}」',
    turnOn: '啟用',
    turnOff: '停用',
    turnedOn: '已啟用「{{name}}」',
    turnedOff: '已停用「{{name}}」',
    toggleFailed: '無法變更「{{name}}」，請重試。',
    linkedAccounts: '已連結帳號',
    usedByLabel: '引用來源',
    usedBy: '被 {{names}} 使用',
    inCode: '由應用程式碼在 {{path}} 中設定，此處僅供檢視。',
    notOnPage: '已啟用，但你的登入頁面沒有顯示它。',
    openSettings: '開啟設定',
    password: {
      title: '電子郵件與密碼',
      rules: '登入與密碼',
      registration: '註冊與邀請',
      recovery: '找回密碼',
      off: '目前無法使用密碼登入、註冊或找回帳號。密碼、使用者名稱和這些設定都會保留。',
      username: '使用者名稱登入',
      usernameHint: '關閉後只能用電子郵件和密碼登入',
    },
    commandLine: {
      bearer: 'Bearer 權杖存取',
      bearerHint: '命令列工具登入後以此權杖呼叫 API。',
    },
    apiKeys: {
      description:
        '金鑰在「API 金鑰」頁面建立和撤銷。停用期間，現有金鑰會保留，但不被接受。',
      manage: '管理 API 金鑰',
    },
    twoFactor: {
      description:
        '輸入密碼後再輸入一次性驗證碼。不強制任何人使用，使用者在「帳號與安全」中自行設定。',
    },
    activation: {
      title: '啟用「{{name}}」',
      hint: '將這行內容交給你的開發代理程式。應用重新部署後，即可在此新增這個類型。',
    },
    remove: {
      title: '刪除「{{name}}」？',
      description: '刪除後立即無法再用它登入，它的設定也會被刪除。',
      linked:
        '刪除後立即無法再用它登入，它的設定也會被刪除。已連結帳號：{{total}} 個。',
      action: '刪除',
      done: '已刪除「{{name}}」',
      failed: '無法刪除「{{name}}」，請重試。',
    },
  },
  twoFactorSignIn: {
    title: '兩步驟驗證',
    description: '請輸入驗證器應用程式顯示的 6 位數驗證碼。',
    code: '驗證碼',
    backupDescription: '請輸入一個您儲存的備用碼，每個只能使用一次。',
    backupCode: '備用碼',
    trust: '{{duration}}內信任此裝置',
    submit: '驗證',
    useBackup: '使用備用碼',
    useApp: '使用驗證器應用程式',
    back: '返回登入',
  },
  account: {
    title: '帳號與安全',
    navigationDescription: '您的登入資訊、密碼和裝置。',
    description:
      '您的登入資訊、密碼和已登入的裝置。在這裡所做的修改只影響您自己。',
    cancel: '取消',
    save: '儲存',
    failed: '出了點問題，請重試。',
    loadFailed: '無法載入您的登入帳號。',
    profile: {
      title: '個人資料',
      name: '顯示名稱',
      change: '修改顯示名稱',
      changed: '顯示名稱已修改',
    },
    signIn: {
      title: '登入資訊',
      username: '使用者名稱',
      email: '電子郵件',
      contactAdmin: '如需修改使用者名稱或電子郵件，請聯絡管理員。',
    },
    password: {
      title: '密碼',
      changedAt: '上次修改：{{date}}',
      change: '修改密碼',
      none: '您透過已連結的帳號登入，沒有密碼。',
      mismatch: '兩次輸入的新密碼不一致。',
      changed: '密碼已修改',
      current: '目前密碼',
      new: '新密碼',
      confirm: '確認新密碼',
      revokeOthers: '登出其他裝置',
      revokeOthersCount_one: '登出其他裝置（{{count}}）',
      revokeOthersCount_other: '登出其他裝置（{{count}}）',
    },
    twoFactor: {
      title: '兩步驟驗證',
      descriptionOn: '登入時，輸入密碼後還需要輸入驗證器應用程式中的驗證碼。',
      descriptionOff:
        '登入時，輸入密碼後再輸入驗證器應用程式中的驗證碼，即使密碼外洩，他人也無法登入。',
      noPassword: '您的帳號沒有設定密碼，無需啟用兩步驟驗證。',
      setUp: '設定',
      newCodes: '重新產生備用碼',
      turnOff: '關閉',
      setUpTitle: '設定兩步驟驗證',
      setUpDescription:
        '請先在手機上安裝驗證器應用程式，例如 Google Authenticator、Microsoft Authenticator 或 1Password，然後輸入密碼繼續。',
      continue: '繼續',
      scan: '使用驗證器應用程式掃描 QR 碼，再輸入應用程式顯示的驗證碼。',
      qrCode: '用於驗證器應用程式的 QR 碼',
      keyHint: '無法掃描？可以在應用程式中手動輸入金鑰：',
      key: '金鑰',
      code: '6 位數驗證碼',
      verify: '驗證並啟用',
      codesTitle: '儲存備用碼',
      codesDescription:
        '手機不在身邊時，每個備用碼可以登入一次。備用碼只在此時顯示，請妥善保存。',
      copyCodes: '複製備用碼',
      done: '我已儲存',
      newCodesTitle: '重新產生備用碼？',
      newCodesDescription: '目前的備用碼會立即失效。請輸入密碼繼續。',
      createCodes: '重新產生',
      turnOffTitle: '關閉兩步驟驗證？',
      turnOffDescription:
        '之後登入只需要密碼，備用碼也會失效。請輸入密碼繼續。',
      turnedOn: '兩步驟驗證已啟用',
      turnedOff: '兩步驟驗證已關閉',
    },
    devices: {
      title: '已登入的裝置',
      count_one: '{{count}} 個裝置',
      count_other: '{{count}} 個裝置',
      signOutOthers: '登出所有其他裝置',
      signedOutOthers: '已登出所有其他裝置',
      signOutOthersTitle: '登出所有其他裝置？',
      signOutOthersDescription_one:
        '其他 {{count}} 個裝置需要重新登入。此裝置保持登入。',
      signOutOthersDescription_other:
        '其他 {{count}} 個裝置需要重新登入。此裝置保持登入。',
      loadFailed: '無法載入您的裝置。',
      commandLine: '{{client}} · 命令列',
      unknown: '未知裝置',
      noAddress: '位址未知',
      current: '此裝置',
      lastUsed: '上次使用：{{date}}',
      signOut: '登出',
      signedOut: '裝置已登出',
      note: '透過 /device 核准的命令列工具也會顯示在這裡，登出它會撤銷其登入。API 金鑰不會列在這裡。',
    },
    linked: {
      title: '已連結的帳號',
      description: '可用於登入的單一登入和社群帳號',
      linkedAs: '已連結 · {{id}}',
      notLinked: '未連結',
      link: '連結',
      unlink: '解除連結',
      unlinked: '帳號已解除連結',
      unlinkTitle: '解除連結 {{name}}？',
      unlinkDescription: '在重新連結之前，您將無法再使用 {{name}} 登入。',
      loadFailed: '無法載入您已連結的帳號。',
      lastMethod: '您無法解除連結唯一的登入方式。',
    },
  },
};

export default zhTW;
