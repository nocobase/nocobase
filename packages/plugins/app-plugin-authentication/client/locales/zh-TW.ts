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
    FAILED_TO_UNLINK_LAST_ACCOUNT: '你無法解除連結唯一的登入方式。',
    INVALID_CSRF_ORIGIN: '此請求來自另一個站點，但被拒絕。重新載入頁面並重試。',
    SESSION_NOT_FRESH: '為了帳號安全，請登出後重新登入，再試一次。',
    ACCOUNT_NOT_FOUND: '找不到這個帳號，請重新整理頁面後再試。',
    APP_ACCESS_DENIED: '你的帳號沒有存取此應用程式的權限。',
  },
  settings: {
    title: '身分驗證',
    navigationDescription: '設定使用者如何登入、註冊、找回密碼以及保持登入。',
    description:
      '誰能用什麼方式登入、能否自行註冊、密碼如何找回、登入狀態保持多久。註冊、密碼與工作階段的設定可在本頁直接修改，儲存後新的登入與請求立即依新設定生效；登入方式在程式碼中新增，這裡列出目前狀態。',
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
      method: '方式',
      config: '設定',
      status: '狀態',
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
      methods: '登入方式',
      registration: '註冊',
      password: '密碼與找回',
      session: '登入狀態與安全',
    },
    issues: {
      title_one: '有 {{count}} 個項目需要留意',
      title_other: '有 {{count}} 個項目需要留意',
      passwordResetUnavailable:
        '密碼找回已關閉：忘記密碼的使用者必須請管理員重設。',
      publicOriginMissing:
        '未設定 app.publicOrigin：無法產生電子郵件中的連結和第三方登入的回呼網址。',
      registrationFeedback:
        '使用已有帳號的電子郵件註冊時，使用者得不到任何提示。請開啟註冊後自動登入、電子郵件驗證或已有使用者通知。',
      view: '查看',
    },
    status: {
      enabled: '已開啟',
      incomplete: '待補全',
      notConfigured: '未設定',
    },
    methods: {
      details: '詳情',
      howToEnable: '如何開啟',
      addProvider: '新增提供者',
      missingSettings: '{{provider}} 缺少 {{settings}}',
      migration: '資料庫遷移',
      noteRedeploy:
        '開啟某種登入方式需要修改程式碼或設定並重新部署；需要新資料表的方式（兩步驟驗證、通行金鑰）還要執行資料庫遷移。',
      noteUsers:
        '停用使用者、重設密碼或撤銷登入狀態，可在使用者頁面中該使用者所在列的操作選單進行。',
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
    signInPage: {
      title: '登入頁面顯示的內容',
      password: '電子郵件或使用者名稱和密碼',
      signUp: '沒有帳號？註冊',
      forgotPassword: '忘記密碼',
      providers: '使用 {{names}} 登入',
      noProviders: '第三方登入按鈕',
      noButton: '已設定，登入頁面上沒有按鈕',
      notRendered: '已啟用，但登入頁面沒有顯示',
      hidden: '不顯示',
    },
    registration: {
      title: '自行註冊',
      selfSignUp: '使用者可以自行註冊',
      selfSignUpHint:
        '登入頁顯示「沒有帳號？註冊」。關閉後隱藏入口，伺服器也會拒絕註冊請求；之後可以再開啟。',
      allowed: '允許',
      notAllowed: '不允許',
      autoSignIn: '註冊後立即登入',
      requireEmailVerification: '電子郵件驗證',
      requireEmailVerificationHint: '新帳號須先確認電子郵件地址才能登入。',
      required: '必須',
      notRequired: '不需要',
      invite: '邀請',
      inviteAction: '在使用者中邀請',
      inviteDescription:
        '關閉自行註冊後，新成員透過在使用者頁面發送的邀請連結加入。',
      autoSignInHint:
        '註冊成功後直接進入應用程式。若關閉此項又不驗證信箱，已註冊的信箱再次註冊時使用者不會收到任何提示。',
      requireEmailVerificationNoSender:
        '新帳號須先確認電子郵件地址才能登入。需要驗證郵件的寄送方式，應用程式目前還沒有。',
      inviteLabel: '邀請連結',
      inviteValue: '在「使用者」中寄出',
    },
    password: {
      title: '密碼規則',
      username: '使用者名稱',
      usernameValue: '{{min}}–{{max}} 個字母、數字、底線或點，不分大小寫',
      minLength: '最短長度',
      minLengthHint: '註冊、變更或重設密碼時，短於此長度的密碼會被拒絕。',
      maxLength: '最長長度',
      maxLengthHint: '長於此長度的密碼會被拒絕。',
      characters: '個字元',
      usernameHint: '由程式碼中的 username() 設定。',
    },
    reset: {
      title: '忘記密碼（透過電子郵件找回）',
      off: '關閉',
      custom:
        '應用程式使用自己的 sendResetPassword 回呼發送重設郵件，優先於下面的檢查。',
      enabled: '透過電子郵件找回密碼',
      senderMailer: '使用郵件器 {{name}}',
      senderInline: '使用 auth.email（{{provider}}）',
      sender_legacyChannel: '使用舊版通知管道',
      sender_custom: '應用程式自己的回呼',
      sender_none: '未設定郵件寄送',
      publicOrigin: '應用程式的公開網址',
      publicOriginMissing: '未設定，無法產生重設連結',
      availableNote:
        '登入頁面會顯示「忘記密碼」，使用者透過郵件中的連結重設密碼。',
      unavailableNote:
        '只有開啟此項、有可用的寄信服務並設定了公開位址，登入頁才會顯示「忘記密碼」。在此之前，忘記密碼的使用者只能請管理員在「使用者」中重設。',
      customLabel: '找回密碼郵件',
      mailer: '找回密碼用的寄信服務',
      mailerHint:
        '目前使用：{{sender}}。找回密碼郵件依信箱與 IP 位址限制寄送頻率。',
      mailerMissing: '尚無可用的寄信服務，請先為應用程式新增寄信服務。',
      mailerDeployment: '依部署設定選擇',
      mailerDeploymentNamed: '依部署設定選擇（{{name}}）',
      mailerDefault: '{{name}}（預設）',
      publicOriginHint:
        '找回密碼郵件中的連結依它產生。請在部署設定中設定 app.publicOrigin。',
    },
    session: {
      title: '登入狀態',
      expiresIn: '保持登入時間',
      expiresInHint: '一次登入保持多久；使用期間會自動延長。',
      updateAge: '工作階段重新整理間隔',
      updateAgeValue: '每 {{duration}} 最多一次',
      storage: '儲存位置',
      storageHint:
        '存到資料庫時，重新啟動後工作階段仍然有效，管理員也能在「使用者」中撤銷某人的工作階段。',
      storage_database: '資料庫',
      storage_cache: '僅快取',
      cookieCache: 'Cookie 快取',
      cookieCacheHint:
        '開啟時，已登出的裝置在其快取的登入狀態過期前仍保持登入。',
      cookie: 'Cookie',
      httpsOnly: '僅限 HTTPS',
      httpAndHttps: 'HTTP 和 HTTPS',
      updateAgeHint:
        '使用中的工作階段最多每隔這麼久延長一次，不能長於登入有效期。',
      cookieHint: '由部署設定：修改 Cookie 屬性會讓所有人重新登入。',
    },
    security: {
      title: '金鑰與 Cookie',
      signingKeys: '簽署金鑰',
      signingKeysHint:
        '在應用程式的金鑰設定中管理，不會在此顯示。刪除舊版本會讓所有人重新登入。',
      keys_authSecret: '單一 auth.secret，沒有版本',
      keys_authSecrets_one:
        '設定於 auth.secrets · 目前 v{{version}}，保留 {{count}} 個舊版本',
      keys_authSecrets_other:
        '設定於 auth.secrets · 目前 v{{version}}，保留 {{count}} 個舊版本',
      keys_secretsKeys_one:
        '由 secrets.keys 衍生 · 目前 v{{version}}，保留 {{count}} 個舊版本',
      keys_secretsKeys_other:
        '由 secrets.keys 衍生 · 目前 v{{version}}，保留 {{count}} 個舊版本',
      oauthTokens: '第三方權杖',
      encrypted: '加密儲存',
      notEncrypted: '未加密儲存',
      rateLimit: '登入頻率限制',
      rateLimitHint: '限制同一位址發出登入等身分驗證請求的頻率。',
      rateLimitEnabled: '限制請求頻率',
      rateLimitWindow: '時間窗口',
      rateLimitWindowHint: '在這段時間內累計請求次數。',
      rateLimitMax: '每個窗口的請求次數',
      rateLimitMaxHint: '超過後，同一位址的請求會被拒絕，直到窗口結束。',
      requests: '次',
      oauthTokensHint: '由部署設定：修改後已儲存的權杖將無法讀取。',
    },
    blocked: {
      title: '無法登入的帳號',
      disabled: '已停用的使用者',
      disabledDescription:
        '登入時會提示帳號已停用；他們已登入的裝置會被登出，即時連線會被關閉。',
      service: '服務帳號',
      serviceDescription:
        '系統 API 金鑰背後的身分；它們只透過金鑰呼叫 API，無法使用密碼或單一登入登入。',
      cannotSignIn: '無法登入',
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
      discardDescription: '你的變更尚未儲存，繼續操作將會遺失。',
      keepEditing: '繼續編輯',
      readOnlyFrom: '此處無法修改 · 來源',
      unit: '單位',
      units: {
        seconds: '秒',
        minutes: '分鐘',
        hours: '小時',
        days: '天',
      },
      viewOnly:
        '你可以檢視這些設定，但無法修改：需要「身分驗證」的「設定」權限。',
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
          '應用程式尚無法寄送驗證郵件。請先在程式碼中設定驗證郵件的寄送方式（emailVerification.sendVerificationEmail），再開啟此項。',
        invalid: '這個值未被接受。',
        conflict:
          '其他人先修改了這些設定。已載入最新的值並保留你的輸入，請確認後再儲存。',
        readOnly: '這些設定無法在此儲存。',
        locked: '你修改的某項設定已被部署設定鎖定，無法在此修改。',
        forbidden: '你沒有修改這些設定的權限。',
        failed: '設定儲存失敗，請再試一次。',
      },
    },
  },
  guide: {
    handOver: '交給代理',
    promptHint: '已根據此應用程式的設定填入；如有需要，複製前可以修改。',
    publicOriginMissing:
      '未設定 app.publicOrigin，因此提示詞使用你目前瀏覽的網址（{{origin}}）。請確認它是公開網址。',
    notes: '注意事項',
    after: '部署後',
    twoFactor: {
      title: '開啟兩步驟驗證',
      description:
        '開啟後，使用者在帳號與安全中設定驗證器應用程式，輸入密碼後再輸入 6 位數驗證碼。這需要修改程式碼、進行資料庫遷移並重新部署：把下面的提示詞交給你的開發代理（在應用程式的程式庫中使用 Claude Code、Codex 等）。本頁不會儲存任何內容。',
      note1: '不會強制任何人使用：每個人在帳號與安全中自行設定。',
      after:
        '在登入方式中，該列顯示為已開啟，帳號與安全中會出現兩步驟驗證區塊。',
    },
    passkey: {
      title: '開啟通行金鑰',
      description:
        '開啟後，使用者可以在帳號與安全中新增通行金鑰（指紋、臉部或安全金鑰），登入頁面會提供「使用通行金鑰登入」。這需要修改程式碼、進行資料庫遷移並重新部署：把下面的提示詞交給你的開發代理（在應用程式的程式庫中使用 Claude Code、Codex 等）。本頁不會儲存任何內容。',
      note1:
        '通行金鑰只能在 HTTPS 下使用（localhost 除外），否則瀏覽器會拒絕。',
      note2: '部署後更換網域，會使已新增的所有通行金鑰失效。',
      after:
        '在登入方式中，該列顯示為已開啟，登入頁面提供「使用通行金鑰登入」，帳號與安全中會出現通行金鑰區塊。',
    },
  },
  prompt: {
    title: '提示詞',
    copy: '複製提示詞',
    label: '給開發代理的提示詞',
    followSignIn:
      '請遵循 nocobase-app-plugin-authentication Skill 中的「Adding sign-in methods」參考文件：',
    followPlugin:
      '請遵循 nocobase-app-plugin-authentication Skill 中的「Enabling an official Better Auth plugin」參考文件：',
    discoveryUnknown:
      '（{{name}} 發布的 OIDC discovery 網址，以 /.well-known/openid-configuration 結尾）',
    sso: {
      intro:
        '在這個 NocoBase 應用程式中開啟 {{name}} 單一登入（Better Auth genericOAuth，OIDC）。',
      add: '在 server/config/auth.ts 中，將 better-auth/plugins 的 genericOAuth 加入 plugins，保留已有的外掛，providerId 為 {{id}}，discoveryUrl 為 {{discovery}}。從環境變數 {{prefix}}_CLIENT_ID 和 {{prefix}}_CLIENT_SECRET 讀取 clientId 和 clientSecret，絕不要寫進程式碼。瀏覽器端不需要用戶端外掛：登入和帳號連結都透過 signIn.social 和 linkSocial 進行。',
    },
    application: '應用程式是 {{appName}}，存取網址為 {{origin}}。',
    oauth: {
      intro:
        '在這個 NocoBase 應用程式中開啟 {{name}} 登入。{{name}} 不是 Better Auth 內建的社群提供者，因此請使用通用 OAuth 外掛（genericOAuth，OAuth 2.0 或 OIDC）連接，而不是只接受內建 id 的 socialProviders。',
      add: '在 server/config/auth.ts 中，將 better-auth/plugins 的 genericOAuth 加入 plugins，保留已有的外掛，providerId 為 {{id}}。如果 {{name}} 發布了 OIDC discovery，就設定它的 discoveryUrl，不要設定 accountSubject：Better Auth 會從 sub 宣告取得帳號 id。否則，請根據 {{name}} 的文件設定 authorizationUrl、tokenUrl 和 userInfoUrl：Better Auth 會從使用者資訊的 id 欄位讀取帳號 id；只有當 {{name}} 以不同的名稱提供穩定的帳號 id（例如 user_id）時，才加入讀取該欄位的 accountSubject，例如 ({ profile }) => String(profile.user_id)。mapProfileToUser 只用於電子郵件、名稱和頭像等個人資料。從環境變數 {{prefix}}_CLIENT_ID 和 {{prefix}}_CLIENT_SECRET 讀取 clientId 和 clientSecret，絕不要寫進程式碼。瀏覽器端不需要用戶端外掛：登入和帳號連結都透過 signIn.social 和 linkSocial 進行。',
    },
    social: {
      intro:
        '在這個 NocoBase 應用程式中開啟 {{name}} 登入（Better Auth socialProviders.{{id}}）。',
      add: '在 server/config/auth.ts 中，將 {{id}} 加入 socialProviders。從環境變數 {{prefix}}_CLIENT_ID 和 {{prefix}}_CLIENT_SECRET 讀取 clientId 和 clientSecret，絕不要寫進程式碼。',
    },
    firstSignIn: {
      create:
        '首次登入：自動建立帳號，角色與自行註冊相同（disableSignUp: false）。',
      existing:
        '首次登入：僅限已有帳號（disableSignUp: true）。先在使用者頁面邀請使用者，他們在帳號與安全中連結 {{name}} 後才能使用它登入。',
    },
    matching:
      '依提供者的身分（issuer + subject）比對帳號，絕不要依電子郵件合併到已有使用者：設定 account.accountLinking.disableImplicitLinking: true。',
    callback:
      '回呼網址是 {{callback}}。請確認 app.publicOrigin 為 {{origin}}。',
    checkProvider:
      '確認登入頁面顯示「使用 {{name}} 登入」（同時在 authentication({ signInButtons }) 中指定提供者名稱），並確認帳號與安全可以連結和解除連結 {{name}}。',
    testsProvider:
      '新增登入流程測試，並執行 lint, typecheck, test and build。不需要資料庫遷移。',
    configIntro: '可作為起點的設定：',
    config: {
      noImplicitLinking: '不要依電子郵件將登入自動關聯到既有使用者',
      chooseOne: '兩種寫法擇一。',
      discovery:
        'A. 提供者發布了 OIDC discovery：Better Auth 從 sub 宣告讀取帳號 ID，不要設定 accountSubject。',
      plainOauth:
        'B. 一般 OAuth 2.0：Better Auth 從使用者資訊的 id 欄位讀取帳號 ID。',
      accountSubject:
        '僅當提供者的穩定帳號 ID 使用了其他欄位名稱（如 user_id）時：',
      profileOnly: '僅用於個人資料欄位，帳號 ID 不從這裡取得。',
      noClientPlugin:
        '瀏覽器端不需要用戶端外掛：登入與綁定透過 signIn.social 和 linkSocial 進行。',
    },
    doneProvider:
      '完成後，告訴我你修改了哪些檔案，以及部署時必須設定哪些環境變數。',
    twoFactor: {
      intro:
        '在這個 NocoBase 應用程式中開啟兩步驟驗證（Better Auth 官方外掛 twoFactor）。',
      add: '在 server/config/auth.ts 中，將 better-auth/plugins 的 twoFactor({ issuer: {{appName}} }) 加入 plugins；並在 client/config/auth.ts 中加入 better-auth/client/plugins 的 twoFactorClient()，保留已有的外掛。',
      migration:
        '在 database/main/migrations/ 中新增遷移，遵循已安裝 better-auth 版本的 twoFactor 結構（Skill 中有 1.7.21 的版本）：建立 twoFactor 資料表，並在 user 中新增 twoFactorEnabled，同時寫好 down。不要執行 better-auth 自己的 migrate 或結構產生。',
      account:
        '在帳號與安全中新增兩步驟驗證區塊（擴充該頁面，或用 authentication({ accountSecurityComponentLoader }) 取代）：使用者用密碼開啟，用驗證器應用程式掃描驗證碼並驗證，保存備用碼，也可以再次關閉。對所有人都保持選用。',
      signIn:
        '在登入頁面，當登入回應 twoFactorRedirect 時，要求輸入驗證碼並用 twoFactor.verifyTotp 完成；備用碼則用 twoFactor.verifyBackupCode。',
      tests:
        '確認帳號與安全顯示兩步驟驗證區塊。新增遷移測試和登入流程測試，並執行 lint, typecheck, test and build。',
    },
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
        '確認帳號與安全顯示通行金鑰區塊，且登入頁面顯示通行金鑰按鈕。新增遷移測試，並執行 lint, typecheck, test and build。',
    },
    doneMethod: '完成後，告訴我你修改了哪些檔案，以及部署時需要注意什麼。',
  },
  sso: {
    breadcrumb: '開啟單一登入或社群登入',
    title: '開啟單一登入（OIDC）',
    socialTitle: '開啟社群登入',
    description:
      '先在身分提供者那裡建立應用程式，再把下面的提示詞交給你的開發代理（在應用程式的程式庫中使用 Claude Code、Codex 等）。用戶端密鑰保存在部署環境的環境變數中，不會在這裡輸入。本頁不會儲存任何內容。',
    provider: '身分提供者',
    presets: { feishu: '飛書', dingtalk: '釘釘', wecom: '企業微信' },
    other: '其他',
    id: '識別碼',
    idLocked:
      'Better Auth 為 {{name}} 定義的 id，socialProviders 需要它。其他提供者請選擇「其他」。',
    idHint: '是回呼網址的一部分。部署後不要修改，否則已連結的帳號將無法使用。',
    createApp: '1. 在 {{name}} 中建立應用程式',
    copy: '複製',
    copied: '已複製',
    callbackHint:
      '把這個回呼網址填入 {{name}} 開發者主控台的重新導向網址，並記下用戶端 ID 和用戶端密鑰。',
    publicOriginMissing:
      '未設定 app.publicOrigin，因此回呼網址使用你目前瀏覽的網址。請確認它是公開網址。',
    firstSignIn: '2. 首次登入',
    create: '自動建立帳號',
    createHint: '首次使用 {{name}} 登入時會建立新使用者，角色與自行註冊相同。',
    existing: '僅限已有帳號',
    existingHint:
      '先在使用者頁面邀請使用者；他們在帳號與安全中連結 {{name}} 後才能使用它登入。',
    handOver: '3. 交給代理',
    promptHint: '會隨上面的選擇更新；如有需要，複製前可以修改。',
    deploy: '4. 部署',
    deployDescription:
      '在部署環境中設定 {{prefix}}_CLIENT_ID 和 {{prefix}}_CLIENT_SECRET 並重新部署。在登入方式中，該列顯示為已開啟，登入頁面會顯示「使用 {{name}} 登入」。',
    back: '返回',
  },
  account: {
    title: '帳號與安全',
    navigationDescription: '你的登入資訊、密碼和裝置。',
    description:
      '你的登入資訊、密碼和已登入的裝置。在這裡所做的修改只影響你自己。',
    cancel: '取消',
    save: '儲存',
    failed: '出了點問題，請重試。',
    loadFailed: '無法載入你的登入帳號。',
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
      none: '你透過已連結的帳號登入，沒有密碼。',
      mismatch: '兩次輸入的新密碼不一致。',
      changed: '密碼已修改',
      current: '目前密碼',
      new: '新密碼',
      confirm: '確認新密碼',
      revokeOthers: '登出其他裝置',
      revokeOthersCount_one: '登出其他裝置（{{count}}）',
      revokeOthersCount_other: '登出其他裝置（{{count}}）',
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
      loadFailed: '無法載入你的裝置。',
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
      unlinkDescription: '在重新連結之前，你將無法再使用 {{name}} 登入。',
      loadFailed: '無法載入你已連結的帳號。',
      lastMethod: '你無法解除連結唯一的登入方式。',
    },
  },
};

export default zhTW;
