import type { AuthLdapServerResource } from './en-US.js';

const zhTW: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: '登入頁上的名稱',
    labelHint: '留空時顯示驗證器的名稱。',
    directoryType: '目錄類型',
    url: '伺服器',
    userSearch_base: '使用者搜尋起點',
    bindDn: '服務帳號 DN',
    bindPassword: '服務帳號密碼',
    tls_ca: 'CA 憑證',
    attributes_id: '外部 ID 屬性',
    userSearch_filter: '使用者搜尋篩選器',
    attributes_username: '使用者名稱屬性',
    attributes_email: '電子郵件屬性',
    attributes_name: '姓名屬性',
    users_autoCreate: '首次登入時建立使用者',
    users_linkExistingBy: '自動連結現有使用者',
    users_syncName: '登入時更新姓名',
    users_syncEmail: '登入時更新電子郵件',
    users_defaultPermissionSets: '新使用者的權限集',
    baseDn: '起始 DN',
    baseDnHint: '只同步該位置下的內容。',
    userFilter: '使用者篩選條件',
    userFilterHint:
      '用於篩選需要同步的使用者的 LDAP 篩選器。自訂 Active Directory 的篩選條件時，需要自行排除電腦帳號。',
  },
  problems: {
    hiddenSet: '有已儲存的權限集無法在此顯示。請移除它，再重新選擇權限集。',
    url: '{{label}}必須是 ldap:// 或 ldaps:// 位址，只包含主機和選填的連接埠，最多 10 個。',
    ca: '{{label}}必須是 PEM 憑證的內容。',
    filter: '{{label}}必須是一個帶括號的篩選器，並包含使用者名稱預留位置。',
    attribute: '{{label}}必須是目錄中的屬性名稱。',
    baseDn: '{{label}}必須是可分辨名稱，例如 DC=example,DC=com。',
    userFilter:
      '{{label}}必須是一個帶括號的有效 LDAP 篩選器，且不包含使用者名稱預留位置。',
  },
  syncErrors: {
    authenticatorInvalid: '驗證器的設定無法使用，請在「身分驗證」中檢查。',
    connectionInvalid: '連線設定無法使用，請在來源設定中檢查。',
    baseDnMissing: '請在來源設定中填寫起始 DN。',
    userFilterMissing: '請在來源設定中填寫使用者篩選條件。',
    baseDnNotFound: '起始 DN 不存在、位於其他伺服器，或服務帳號無權檢視。',
    userFilterRefused: '目錄不接受該使用者篩選條件。',
    accessDenied: '目錄不允許服務帳號讀取起始 DN，請檢查帳號及其權限。',
    tooManyUsers:
      '符合條件的使用者超過 10,000 個。請拆分為多個來源，分別設定起始 DN 或使用者篩選條件。',
    tooManyUnits:
      '起始 DN 下的組織單位超過 2,500 個。請拆分為多個來源，分別設定起始 DN。',
    serverLimit:
      '伺服器限制了傳回數量，未能讀取全部內容。請為服務帳號提高伺服器的傳回上限。',
    interrupted: '讀取目錄時中斷，內容不完整。請稍後重試。',
    unitWithoutId:
      '有組織單位沒有可用的外部 ID，請檢查外部 ID 屬性和服務帳號的權限。',
  },
  testFailures: {
    SERVICE_BIND_REFUSED: '目錄拒絕了服務帳號，請檢查 DN 和密碼。',
    BIND_FAILED: '目錄無法驗證服務帳號。',
    SEARCH_FAILED: '目錄無法搜尋使用者搜尋起點。',
    LDAP_RESULT: '目錄傳回了錯誤。',
    PERMISSION_SET_MISSING:
      '新使用者的權限集中有已刪除的權限集，沒有帳號的人將無法登入，請重新選擇。',
    RATE_LIMITED: '連線測試過於頻繁，請一分鐘後再試。',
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
