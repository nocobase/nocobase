import type { AuditLocaleResource } from './en-US.js';

const zhTW: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: '登入',
      signInWithEmail: '使用電子郵件登入',
      signInWithUsername: '使用使用者名稱登入',
      signUp: '註冊',
      signOut: '登出',
      changePassword: '變更密碼',
      resetPassword: '重設密碼',
      updateProfile: '更新個人資料',
      createApiKey: '建立 API 金鑰',
      revokeApiKey: '撤銷 API 金鑰',
      signInWithProvider: '使用第三方帳號登入',
      requestPasswordReset: '申請重設密碼',
      changeEmail: '變更電子郵件',
      deleteAccount: '刪除帳號',
      revokeSessions: '撤銷工作階段',
      linkAccount: '連結帳號',
      unlinkAccount: '解除帳號連結',
      deviceAuthorization: '授權裝置',
      twoFactor: '兩步驟驗證',
      passkey: '通行金鑰',
      testAuthenticator: '測試驗證器',
    },
  },
  authenticators: {
    types: {
      username: '使用者名稱登入',
      deviceAuthorization: '命令列登入',
      bearer: 'Bearer 權杖',
      twoFactor: '兩步驟驗證',
      social: '社群登入',
      oidc: '單一登入（OIDC）',
    },
    fields: {
      verificationUri: '核准頁面',
      verificationUriHint: '使用者核准登入的頁面，例如 /device。',
      expiresIn: '驗證碼有效期',
      expiresInHint: '驗證碼可以核准的時間，例如 10m。',
      interval: '輪詢間隔',
      intervalHint: '命令列查詢結果的間隔，例如 5s。',
      clientIds: '允許的用戶端',
      clientIdsHint: '可以發起登入的命令列用戶端。留空時為 nocobase-cli。',
      provider: '提供者',
      clientId: '用戶端 ID',
      clientSecret: '用戶端密鑰',
      tenantId: '租用戶 ID',
      tenantIdHint: '僅用於 Microsoft：允許登入的 Entra ID 租用戶。',
      signUp: '未知帳號',
      signUpHint:
        '使用尚未關聯的外部帳號登入時，自動建立使用者，或僅允許現有使用者登入。',
      label: '登入頁名稱',
      labelHint: '登入按鈕上的文字。留空時使用驗證器名稱。',
      socialLabelHint: '登入按鈕上的文字。留空時使用提供者名稱，如 GitHub。',
      discoveryUrl: '探索網址',
      discoveryUrlHint:
        '提供者的 OpenID Connect 設定網址，其他網址會自動取得。',
      authorizationUrl: '授權網址',
      authorizationUrlHint:
        '僅用於沒有探索網址的提供者，需要同時填寫權杖網址。',
      tokenUrl: '權杖網址',
      userInfoUrl: '使用者資訊網址',
      scopes: '授權範圍',
      scopesHint:
        '應用程式向提供者申請的範圍。留空時為 openid、profile 和 email。',
      pkce: 'PKCE',
      pkceHint: '防止登入授權碼被他人使用。僅在提供者不支援時關閉。',
      issuer: '驗證器中顯示的名稱',
      issuerHint:
        '使用者在 Google Authenticator、1Password 等應用程式中看到的名稱。留空時為 NocoBase。',
      trustDeviceDays: '信任裝置時長（天）',
      trustDeviceDaysHint:
        '0 到 365。在此期間，受信任的裝置登入時不再要求驗證碼；0 表示每次登入都驗證。',
    },
    signUp: {
      create: '建立使用者',
      existing: '僅允許現有使用者登入',
    },
    hints: {
      callbackUrl: '回呼網址',
      savedNotInUse: '已儲存，但未生效：{{message}}',
      shadowed: '環境變數固定了目前的值：{{paths}}。移除該變數後才能在此修改。',
    },
    usedBy: {
      notificationChannel: '通知管道：{{name}}',
      userSync: '使用者同步：{{name}}',
    },
    test: {
      connected: '連線正常。',
      failed: '連線失敗。',
      unreachable: '無法連線到提供者。請檢查網址和網路。',
      discoveryInvalid:
        '該網址沒有傳回有效的 OpenID Connect 設定。請檢查探索網址。',
      credentialsRejected: '提供者拒絕了用戶端 ID 或用戶端密鑰。',
      tokenEndpointFailed: '提供者的權杖網址沒有正常回應。請檢查權杖網址。',
    },
    problems: {
      duration: '{{label}}必須是時間長度，例如 30s、10m 或 1h。',
      trustDeviceDays: '{{label}}必須是 0 到 365 之間的整數。',
    },
    errors: {
      readOnly: '此應用程式無法在執行時修改設定。',
      notFound: '沒有名為 {{name}} 的驗證器。',
      nameTaken: '名稱 {{name}} 已被使用，請換一個。',
      typeUnknown: '此應用程式沒有外掛提供驗證器類型 {{type}}。',
      singletonExists: '此類型只允許一個驗證器，{{name}} 已經存在。',
      notRestorable: '{{name}} 是在此處新增的，沒有可以還原的部署定義。',
      notDeletable: '{{name}} 由部署設定定義，不能刪除。可以將其停用。',
      inUse: '{{name}} 正在使用中：{{labels}}。請先在那裡換用其他驗證器。',
      identityChange:
        '此修改可能導致 {{total}} 個已連結帳號無法登入。請確認後繼續。',
      identityChangeUsedBy:
        '此修改可能導致使用此驗證器的同步來源無法同步：{{names}}。請確認後繼續。',
      identityChangeLinkedAndUsedBy:
        '此修改可能導致 {{total}} 個已連結帳號無法登入，使用此驗證器的同步來源無法同步：{{names}}。請確認後繼續。',
      lastSignInMethod: '這是最後一種可用的登入方式，請先啟用其他登入方式。',
      secretRequired:
        '位址指向另一台伺服器，請重新填寫密鑰。如果密鑰由部署設定，請在部署設定中修改位址。',
      testLimited: '連線測試過於頻繁，請一分鐘後再試。',
      testUnsupported: '類型為 {{type}} 的驗證器不支援連線測試。',
      invalid: '{{name}} 無法使用這些設定：{{message}}',
    },
  },
};

export default zhTW;
