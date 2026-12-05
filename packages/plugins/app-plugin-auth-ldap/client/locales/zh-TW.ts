import type { AuthLdapResource } from './en-US.js';

const zhTW: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description: '由 LDAP 伺服器驗證的目錄使用者名稱和密碼',
  },
  login: {
    label: '網域帳號',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: '未啟用目錄帳號登入。',
    LDAP_UNAVAILABLE: '無法連線目錄服務。請稍後再試或聯絡管理員。',
    LDAP_USER_NOT_PROVISIONED:
      '你的目錄帳號沒有此應用程式的存取權限，請聯絡管理員。',
    LDAP_ACCOUNT_CONFLICT: '已有使用相同電子郵件的帳號，請聯絡管理員進行連結。',
    LDAP_SIGN_IN_REFUSED: '此次登入遭拒，請聯絡管理員。',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      '唯讀。修改設定中的 ldap 區段或 LDAP_* 環境變數後重新啟動應用程式。',
    enabled: '已啟用',
    disabled: '未啟用',
    issues: '需要修正的設定',
    loadError: '無法載入 LDAP 設定。',
    retry: '重試',
    yes: '是',
    no: '否',
    none: '無',
    loading: '載入中',
    connection: {
      title: '連線',
      servers: '伺服器',
      encryption: '加密',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: '無（密碼以明文傳輸）',
      certificate: '伺服器憑證',
      verified: '已驗證',
      verifiedWithCa: '依設定的 CA 驗證',
      notVerified: '不驗證',
      serviceAccount: '服務帳號',
      anonymous: '匿名',
      passwordSet: '已設定密碼',
      passwordMissing: '未設定密碼',
      timeouts: '逾時',
      timeoutValue: '連線 {{connect}} 毫秒，操作 {{operation}} 毫秒',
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
      updateOnSignIn: '登入時更新姓名和電子郵件',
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
      mappings: '群組對應',
    },
    test: {
      title: '測試連線',
      description:
        '使用上方設定連線並登入服務帳號。輸入使用者名稱可同時尋找該使用者。不會傳送密碼，也不會有人登入。',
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
    },
  },
};

export default zhTW;
