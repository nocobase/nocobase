import type { AuthLdapResource } from './en-US.js';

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
    humanOnly: '此測試會綁定目錄服務帳號，只有真人才能執行。',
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
  diagnostics: {
    CONNECTION_REFUSED: '伺服器拒絕了連線。',
    HOST_NOT_FOUND: '無法解析主機名稱。',
    HOST_UNREACHABLE: '無法連到該主機。',
    CONNECTION_CLOSED: '伺服器關閉了連線。',
    TIMEOUT: '伺服器未在時限內回應。',
    TLS_FAILED: 'TLS 交握失敗：伺服器憑證不受信任或與主機名稱不符。',
    STARTTLS_FAILED:
      'StartTLS 失敗：伺服器拒絕了要求，或其憑證不受信任或與主機名稱不符。',
    SERVICE_BIND_REFUSED: '目錄拒絕了服務帳號（bindDn / bindPassword）。',
    BIND_FAILED: '綁定失敗，LDAP 結果為 {{result}}。',
    SEARCH_BASE_MISSING: '使用者搜尋起點不存在。',
    SEARCH_FAILED: '搜尋失敗，LDAP 結果為 {{result}}。',
    GROUPS_FAILED: '讀取使用者所屬群組失敗，LDAP 結果為 {{result}}。',
    CA_UNREADABLE: '無法讀取 CA 憑證檔案。',
    INSECURE_TRANSPORT:
      '伺服器 {{index}} 未加密，且 allowInsecureTransport 未開啟。',
    NO_SERVER: '未設定可用的伺服器 URL。',
    DEADLINE_EXCEEDED: '目錄未在時限內完成回應。',
    LDAP_RESULT: '伺服器回傳 LDAP 結果 {{result}}。',
    UNKNOWN: '無法使用該目錄。',
    USER_NOT_FOUND: '沒有使用者符合該篩選器。',
    USER_AMBIGUOUS: '有多位使用者符合該篩選器；請將其改為只符合一個項目。',
    USER_DISABLED: '該使用者在目錄中已被停用。',
    USER_NO_IDENTIFIER: '該使用者沒有可用的 {{attribute}} 識別碼。',
    USER_REFUSED: '該使用者無法登入。',
    NOT_REACHED: '未執行。',
    RESOLVED: '已解析。',
    PARTLY_RESOLVED: '已解析；未解析：{{hosts}}。',
    CONNECTED: '已連線到 {{url}}。',
    CONNECTED_STARTTLS: '已連線到 {{url}} 並啟動 TLS。',
    SERVICE_BOUND: '服務帳號已登入。',
    ANONYMOUS_BOUND: '已匿名綁定。',
    NO_SEARCH_BASE: '未設定使用者搜尋起點：使用者透過 DN 範本直接綁定。',
    SEARCH_BASE_READABLE: '可以讀取使用者搜尋起點。',
    USER_FOUND: '找到 {{dn}}。',
    GROUPS_NOT_READ: '未讀取群組。',
    GROUPS_COUNTED: '{{count}} 個群組。',
    GROUPS_INCOMPLETE:
      '無法完整讀取使用者所屬的群組：目錄只傳回了部分清單，或參照了其他伺服器。',
    GROUPS_USERNAME_MISSING:
      '群組搜尋篩選條件需要使用者的 {{attribute}} 屬性，但目錄沒有傳回該屬性。',
    DN_TEMPLATE_NOT_TESTED:
      '使用者直接依 DN 範本繫結；輸入使用者名稱以讀取其對應的項目。',
    DN_TEMPLATE_UNREADABLE:
      '項目 {{dn}} 不存在，或沒有該使用者的密碼無法讀取，因此未測試使用者查找和群組。',
    GROUPS_MAPPING_AMBIGUOUS:
      '依名稱的對應 {{group}} 符合該使用者的多個群組，因此該使用者的登入會被拒絕。請改用完整 DN 對應這些群組。',
    STRONGER_AUTH_REQUIRED:
      '目錄拒絕在此連線上進行簡單繫結（strongerAuthRequired）：請使用 ldaps:// 或 startTls；要求 LDAP 簽署的網域控制站會拒絕未加密 LDAP 上的簡單繫結。',
    CLIENT_CERT_UNREADABLE:
      '無法讀取用戶端憑證或其私密金鑰（tls.cert、tls.key）。',
    CLIENT_CERT_REQUIRED:
      '伺服器在 TLS 交握期間關閉了連線：它可能要求用戶端憑證，而目前沒有設定（tls.cert、tls.key）。',
    CLIENT_CERT_REJECTED:
      '伺服器拒絕了出示的用戶端憑證：它不接受該憑證（不是它信任的 CA 簽發、已過期或已撤銷）。',
    CLIENT_CERT_MAYBE_REJECTED:
      '出示用戶端憑證後，每台伺服器都關閉了連線且未說明原因：可能是它不接受該憑證（不是它信任的 CA 簽發、已過期或已撤銷），也可能是網路中斷了連線。',
  },
};

export default zhTW;
