import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/zh-TW.js';

const zhTW: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description: '由 LDAP 伺服器驗證的目錄使用者名稱和密碼',
  },
  login: {
    label: 'LDAP 登入',
    usernameLabel: '目錄使用者名稱',
    usernamePlaceholder: {
      activeDirectory: '使用者名稱、使用者名稱@網域 或 網域\\使用者名稱',
      openldap: '使用者 ID（uid）',
    },
    password: '密碼',
    showPassword: '顯示密碼',
    hidePassword: '隱藏密碼',
    submit: '登入',
    usernameRequired: '請輸入使用者名稱。',
    passwordRequired: '請輸入密碼。',
  },
  authenticator: {
    connection: '連線',
    attributes: '屬性',
    users: '登入的使用者',
    required: '此項為必填。',
    choose: '請選擇…',
    locked: '由部署設定，無法在此修改。',
    server: '伺服器 {{index}}',
    serversHint:
      '使用 ldaps://，或透過 StartTLS 加密的 ldap://。依序嘗試各伺服器。',
    serverInvalid:
      '請輸入 ldaps:// 或 ldap:// 位址，只包含主機和選填的連接埠。',
    addServer: '新增伺服器',
    removeServer: '移除伺服器 {{index}}',
    bindDnHint: '用於搜尋使用者的帳號。留空時匿名搜尋。',
    keepPassword: '留空則保留已儲存的密碼',
    passwordRequired: '請輸入服務帳號的密碼。',
    caHint: '要信任的憑證的 PEM 內容。留空時使用系統憑證。',
    externalIdHint:
      '用於識別目錄中的每個人。變更後，已綁定的帳號可能無法登入，寫入過資料的同步來源無法再同步。',
    filterHint:
      '{{placeholder}} 代表輸入的使用者名稱。留空時使用目錄類型的預設篩選器。',
    autoCreateHint: '關閉後，只有帳號已綁定，或能依下方設定連結的人可以登入。',
    linkBy: {
      username: '連結使用者名稱相同的現有帳號',
      email: '連結電子郵件相同的現有帳號',
    },
    linkWarning:
      '使用者名稱或電子郵件重新分配給他人後，對方登入時會進入原來的帳號。',
    syncEmailHint: '同時會取代用於找回帳號的電子郵件。',
    setsNone: '無',
    setsSearch: '搜尋權限集',
    setsEmpty: '找不到權限集。',
    setsUnavailable: '需要檢視角色的權限才能修改。',
    setHidden: '已儲存，無法顯示',
    setMissing: '{{name}}（不存在）',
    legacyTitle: '將沿用舊 LDAP 登入的帳號',
    legacyDescription:
      '應用程式已透過名為 {{name}} 的 LDAP 登入。使用相同名稱的驗證器會登入到那裡綁定的帳號。',
    legacyConfirm: '沿用這些帳號',
    legacyRequired: '請確認，或換一個名稱。',
  },
  syncSource: {
    externalIdHint: '用於識別目錄中的每個使用者和部門，寫入資料後不能修改。',
    bindDnHint: '用於讀取需要同步的使用者和組織單位。',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: '未啟用目錄帳號登入。',
    LDAP_UNAVAILABLE: '無法連線目錄服務。請稍後再試或聯絡管理員。',
    LDAP_USER_NOT_PROVISIONED:
      '您的目錄帳號沒有此應用程式的存取權限，請聯絡管理員。',
    LDAP_ACCOUNT_CONFLICT: '已有使用相同電子郵件的帳號，請聯絡管理員進行連結。',
    LDAP_SIGN_IN_REFUSED: '此次登入遭拒，請聯絡管理員。',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      '唯讀。修改設定中的 ldap 區段或 LDAP_* 環境變數，然後重新載入設定或重新啟動應用程式。',
    enabled: '已啟用',
    disabled: '未啟用',
    issues: '需要修正的設定',
    warnings: '檢查設定',
    endpointMissing:
      '已啟用 LDAP 登入，但應用程式未提供該服務：請在 server/config/auth.ts 的 auth.plugins 中加入來自 @nocobase/app-plugin-auth-ldap/server 的 ldap(runtime)。',
    loading: '載入中',
    loadError: '無法載入 LDAP 設定。',
    retry: '重試',
    yes: '是',
    no: '否',
    none: '無',
    connection: {
      title: '連線',
      servers: '伺服器',
      encryption: '加密',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: '無（密碼以明文傳輸）',
      insecureAllowed:
        'allowInsecureTransport 已開啟：密碼可能以未加密方式在網路上傳輸。僅限測試目錄使用。',
      certificate: '伺服器憑證',
      verified: '已驗證',
      verifiedWithCa: '依設定的 CA 驗證',
      notVerified: '不驗證',
      serviceAccount: '服務帳號',
      anonymous: '匿名',
      passwordSet: '已設定密碼',
      passwordMissing: '未設定密碼',
      timeouts: '逾時',
      timeoutValue:
        '連線 {{connect}} 毫秒，操作 {{operation}} 毫秒，整個登入 {{deadline}} 毫秒',
      clientCertificate: '用戶端憑證',
      clientCertificateSet: '已設定（伺服器要求時出示）',
    },
    users: {
      title: '使用者',
      searchBase: '搜尋起點',
      filter: '搜尋篩選條件',
      dnTemplate: '繫結 DN 範本',
      idAttribute: '連結依據',
      attributes: '屬性',
      autoCreate: '首次登入時建立使用者',
      linkExisting: '依下列欄位連結現有使用者',
      syncName: '登入時更新姓名',
      syncEmail: '登入時更新電子郵件',
      defaultPermissionSets: '新使用者的權限集',
    },
    groups: {
      title: '群組與權限集',
      mode: '群組來源',
      modes: {
        memberOf: '群組屬性（{{attribute}}）',
        search: '群組搜尋',
        none: '不讀取',
      },
      nested: '巢狀群組',
      matchByName: '依名稱比對群組',
      mappings: '群組對應',
      missingSet: '（不存在）',
    },
    test: {
      title: '測試連線',
      description:
        '使用上方的設定連線；若已設定服務帳號，會使用該帳號的憑證。輸入使用者名稱可同時查找該使用者，並列出其所屬的群組及這些群組授予的權限集。不會傳送該使用者的密碼，也不會以該使用者的身分登入。',
      username: '使用者名稱（選填）',
      run: '測試',
      running: '正在測試…',
      ok: '目錄可以使用。',
      failed: '測試未通過。',
      error: '無法執行測試。',
      stages: {
        config: '設定',
        dns: '主機名稱',
        connect: '連線',
        tls: 'TLS',
        bind: '服務帳號',
        search: '搜尋',
        groups: '群組',
      },
      status: {
        ok: '通過',
        failed: '失敗',
        skipped: '略過',
      },
      noPermission:
        '測試連線需要 LDAP 目錄的「測試連線」權限，您的角色沒有該權限。',
      groupsTitle: '該使用者所屬的群組及其授予的權限集',
      noSets: '無權限集',
    },
    enabledWithErrors: '已啟用，但有錯誤',
  },
  permissions: {
    directory: 'LDAP 目錄',
    testConnection: '測試連線',
  },
  audit: {
    operations: {
      testConnection: '測試 LDAP 連線',
    },
  },
  issues: {
    BOOLEAN: '必須為 true 或 false。',
    TEXT: '必須為文字。',
    ONE_OF: '必須是下列其中之一：{{values}}。',
    PROVIDER_ID:
      '必須以小寫字母開頭，只能包含小寫字母、數字和連字號（最多 64 個字元）。',
    NUMBER_RANGE: '必須是 {{min}} 到 {{max}} 之間的整數。',
    URL_LIST: '必須是一個 URL 或 URL 清單。',
    URL_INVALID:
      '第 {{index}} 個伺服器不是 ldap:// 或 ldaps:// URL，應由主機和選用的連接埠組成，且不得包含使用者名稱、密碼、路徑、查詢或片段。',
    URL_TOO_MANY: '伺服器超過 {{max}} 個。',
    URL_INSECURE:
      '第 {{index}} 個伺服器是未加密的 ldap:// 且未啟用 startTls，密碼會以明文在網路上傳輸。請使用 ldaps:// 或 startTls，測試目錄也可設定 allowInsecureTransport。',
    STARTTLS_WITH_LDAPS: '僅適用於 ldap:// URL；ldaps:// URL 本身已加密。',
    CERTIFICATE_UNCHECKED:
      '為 false，應用程式與目錄之間的任何人都可以讀取密碼。請改為設定 tls.ca，測試目錄也可設定 allowInsecureTransport。',
    INSECURE_ALLOWED:
      '已開啟：密碼可能以未加密方式傳輸，或傳送到未經驗證的伺服器。僅限測試目錄使用。',
    PLACEHOLDER_UNKNOWN: '使用了預留位置 {{name}}；只能使用 {{allowed}}。',
    PLACEHOLDER_MISSING:
      '必須使用 {{placeholders}}，否則每次登入都會比對到相同的項目。',
    FILTER_SHAPE: '必須是一個帶括號的 LDAP 篩選器。',
    ATTRIBUTE_NAME: '必須是屬性名稱。',
    IDENTIFIER_UNSUPPORTED:
      '必須是 objectGUID 或 entryUUID；其他屬性（包括 DN 以及 objectSid 等二進位屬性）不是支援的識別碼。',
    LINK_ATTRIBUTES: '必須是 username 和 email 組成的清單。',
    PERMISSION_SETS: '必須是權限集 key 的清單。',
    MAPPINGS: '必須是 { group, permissionSets } 的清單。',
    MAPPING_NOT_DN:
      '第 {{index}} 筆依名稱指定群組；請填寫群組的完整 DN，或開啟 groups.matchByName。',
    MAPPING_INVALID_DN: '第 {{index}} 筆不是有效的 DN。',
    MATCH_BY_NAME:
      '已開啟：依名稱對應會比對任何組織單位中的所有同名群組。建議使用完整 DN。',
    REQUIRED: '在啟用 LDAP 時為必填。',
    SEARCH_BASE_REQUIRED: '在啟用 LDAP 時為必填，除非已設定 userDnTemplate。',
    BIND_PASSWORD_REQUIRED: '使用 bindDn 時為必填；請設定 LDAP_BIND_PASSWORD。',
    NESTED_NEEDS_AD: '需要 Active Directory；其他目錄沒有傳遞成員關係規則。',
    CA_UNREADABLE: '既不是 PEM 文字，也不是可讀取的檔案。',
    AUTHORIZATION_MISSING:
      '需要授權外掛才能指派權限集；請註冊該外掛或移除此設定。',
    ENDPOINT_MISSING:
      '為 true，但 auth.plugins 中沒有 ldap(runtime) 外掛。請在 server/config/auth.ts 的 auth.plugins 中加入來自 @nocobase/app-plugin-auth-ldap/server 的 ldap(runtime)。',
    ENDPOINT_DUPLICATE: '為 true，但 auth.plugins 中有多個 ldap(runtime)。',
    PERMISSION_SET_MISSING:
      '引用了不存在的權限集：{{keys}}。在建立這些權限集之前，會取得它們的使用者將無法登入。',
    LABEL: '必須將語言（{{locales}}）對應到非空文字。',
    ENDPOINT_FOREIGN:
      '無法生效：auth.plugins 中有一個不是用本應用程式的 runtime 建立的 ldap(runtime)。請在本應用程式的 server/config/auth.ts 中以 defineAuthConfig({ defaults: (runtime) => … }) 提供的 runtime 建立 ldap(runtime)，不要在多個應用程式之間共用同一個實例。',
    ENDPOINT_NOT_SERVED:
      '為 true，但驗證服務沒有提供唯一一個為本應用程式建立的 ldap(runtime) 端點。請在 server/config/auth.ts 的 auth.plugins 中加入來自 @nocobase/app-plugin-auth-ldap/server 的 ldap(runtime)。',
    PROVIDER_ID_RESERVED:
      '已是另一種登入方式（{{method}}）的帳號 provider id，LDAP 會與它共用帳號連結。請給 LDAP 一個專屬的 id，例如 ldap 或 ldap-corp。',
    CLIENT_CERT_PAIR:
      '需要同時設定 tls.cert 和 tls.key：用戶端憑證要與其私密金鑰一起出示。',
    CLIENT_PASSPHRASE_WITHOUT_KEY: '已設定，但未設定 tls.key。',
    CLIENT_CERT_UNREADABLE: '既不是 PEM 文字，也不是可讀取的憑證檔案。',
    CLIENT_KEY_UNREADABLE:
      '既不是 PEM 文字，也不是可讀取的私密金鑰檔案，或其密碼（tls.passphrase）缺少或不正確。',
    CLIENT_KEY_MISMATCH: '不是 tls.cert 中憑證的私密金鑰。',
  },
  diagnostics: server.diagnostics,
};

export default zhTW;
