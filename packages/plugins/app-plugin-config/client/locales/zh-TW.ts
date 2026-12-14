import type { ConfigClientResource } from './en-US.js';

const zhTW: ConfigClientResource = {
  access: {
    section: '系統',
    settings: { application: '應用程式設定' },
    actions: { read: '檢視', update: '修改' },
  },
  common: { close: '關閉', loading: '載入中' },
  nav: {
    title: '應用程式設定',
    description: '執行階段設定、各項值的來源以及節點同步',
  },
  page: {
    title: '應用程式設定',
    precedence:
      '取值優先順序：環境變數 > 線上修改（store）> 設定檔（config.yml）> 內建預設。機密值一律不會顯示。',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed: '重新整理失敗，目前顯示的是先前載入的設定。',
    refresh: '重新整理',
    loadFailed: '無法載入設定。',
    retry: '重試',
    tabs: { items: '設定項目', nodes: '節點同步' },
    single: '單一實例',
    pending: {
      title_one: '{{count}} 項設定已儲存，重新啟動後生效',
      title_other: '{{count}} 項設定已儲存，重新啟動後生效',
      all: '（包含需要重新啟動所有實例的設定）',
      paths: '待重新啟動：{{paths}}',
      showOnly: '只顯示這些',
      restart: '重新啟動以套用',
    },
    noStore: {
      title: '唯讀：執行階段設定儲存區未啟用',
      description:
        '若要在此修改設定並讓各實例保持一致，請在 config.yml 中設定 config.store.type: database，或設定 APP_CONFIG_STORE=database。',
    },
    readOnly: {
      title: '您可以檢視設定，但無法修改',
      description: '修改設定與重新啟動實例需要「應用程式設定 · 修改」權限。',
    },
    storeErrors: '部分已儲存的值無法使用：{{paths}}',
  },
  filters: {
    search: '依名稱、路徑、說明或環境變數搜尋…',
    clear: '清除',
    all: '全部',
    editable: '可修改',
    customized: '已自訂',
    pendingRestart: '待重新啟動',
    lockedByEnv: '環境變數',
    empty: '沒有符合篩選條件的設定。',
    reset: '重設篩選',
  },
  item: {
    source: {
      store: '線上修改',
      deployment: '{{name}}',
      defaults: '預設',
      runtime: '執行階段',
      env: '環境變數',
    },
    pendingRestart: '待重新啟動',
    needsRestart: '需重新啟動',
    needsRestartAll: '需重新啟動所有實例',
    encrypted: '已加密',
    unsaved: '未儲存',
    on: '開',
    off: '關',
    empty: '（空）',
    secretPlaceholder: '已加密儲存 · 留空則保留，輸入則取代',
    arrayPlaceholder: 'JSON 陣列，例如 ["a", "b"]',
    invalidArray: '請輸入 JSON 陣列。',
    undo: '復原',
    reset: '還原預設',
    clearSecret: '清除',
    willReset: '將還原為 {{value}}',
    builtIn: '內建預設',
    running: '目前執行',
    afterRestart: '重新啟動後',
    shadowed: '已儲存的值 {{value}} 被 {{variable}} 覆寫',
    defaultValue: '預設值：{{value}}（{{source}}）',
    shadowedRunning: '目前執行值：{{value}}（來自 {{variable}}）',
    stale: {
      title: '此變更已無法儲存：',
      missing: '該設定項已不在清單中。',
      action: '該設定項已不再允許此變更。',
      secret: '該設定項的機密屬性已變更。',
      type: '該設定項的類型已變更。',
      permission: '你已無法修改設定。',
      undo: '撤銷失效草稿',
    },
    secretNote: '已加密儲存，一律不顯示',
    details: '來源與 CLI',
    hideDetails: '收合',
    readonly: {
      bootstrap: '啟動時載入',
      shadowedByEnv: '由環境變數設定',
      shadowedByEnvNamed: '由 {{variable}} 設定',
      locked: '已被部署鎖定',
      noPermission: '僅可檢視',
      storeDisabled: '儲存區未啟用',
      notWritable: '無法線上修改',
      variantKey: '用於選擇變體',
      unknownPath: '無法線上修改',
      default: '唯讀',
    },
    provenance: {
      path: '路徑',
      apply: '生效方式',
      base: '不含儲存區時的值',
      variable: '環境變數',
      none: '無',
      cli: '對應的 CLI 指令',
      applyValues: {
        live: 'live（立即生效）',
        restart: 'restart（此實例重新啟動後生效）',
        'restart-all': 'restart-all（所有實例重新啟動後生效）',
      },
    },
  },
  draft: {
    count_one: '{{count}} 項未儲存的變更',
    count_other: '{{count}} 項未儲存的變更',
    note: '變更會先經過預檢，再一併儲存。',
    stale: '以下設定已不再依原樣提供，請復原對它們的修改：{{paths}}',
    discard: '捨棄',
    discardStale: '撤銷失效草稿',
    review: '預檢並儲存（{{count}}）',
    checking: '預檢中…',
  },
  save: {
    title: '確認變更',
    description: '以儲存區版本 #{{revision}} 為基準；將儲存 {{count}} 項變更。',
    effect: {
      now: '所有變更立即生效，無需重新啟動。',
      restart: '部分變更於實例重新啟動後生效。',
      restartAll: '部分變更需所有實例重新啟動後才會生效。',
      shadowed: '部分變更被環境變數覆寫，執行中的值維持不變。',
    },
    verdict: {
      now: '立即生效',
      restart: '重新啟動後生效',
      restartAll: '所有實例重新啟動後生效',
      shadowed: '被環境變數覆寫',
    },
    set: '修改',
    unset: '還原預設',
    secretChanged: '新的機密值',
    audit: '稽核日誌會記錄變更的路徑、版本與儲存者，但不會記錄機密值。',
    stale: '預檢後修改內容或儲存版本已變更，請重新預檢後再儲存。',
    blocked: '部分變更已無法照原樣儲存，請返回並先撤銷失效草稿。',
    recheck: '重新預檢',
    back: '返回編輯',
    confirm: '儲存',
    saving: '儲存中…',
    savedNow: '已儲存版本 #{{revision}}，變更已生效。',
    savedRestart: '已儲存版本 #{{revision}}，部分變更將於重新啟動後生效。',
    savedShadowed: '已儲存版本 #{{revision}}，環境變數使執行中的值維持不變。',
    unchanged: '沒有任何變更。',
    conflict:
      '其他人已先儲存了設定（目前版本 #{{revision}}）。請重新整理以查看其變更；您未儲存的變更會保留。',
    conflictRefresh: '重新整理',
    invalid: '變更遭到拒絕：',
    failed: '無法儲存變更。',
  },
  restart: {
    title: '重新啟動實例以套用待生效的設定',
    description: '要求部署環境重新啟動應用程式實例。',
    remote: '重新啟動後的值只有其他實例知道。',
    allWarning:
      '本次重新啟動包含需要重新啟動所有實例的設定，所有實例都會重新啟動。',
    nothing: '沒有待重新啟動的設定。',
    scope: '重新啟動範圍',
    scopes: {
      auto: '自動（建議）',
      autoDescription: '有設定需要時同時重新啟動所有實例，否則逐一重新啟動。',
      rolling: '逐一重新啟動（滾動）',
      rollingDescription: '依序重新啟動各實例，維持應用程式可用。',
      all: '全部同時重新啟動',
      allDescription: '同時重新啟動所有實例，適用於所有實例必須一致的設定。',
    },
    cancel: '取消',
    confirm: '重新啟動',
    restarting: '請求中…',
    requested: '已要求重新啟動（{{scope}}）。',
    unavailable: '此部署無法從這裡重新啟動實例。',
    unavailableHint: '請手動重新啟動每個應用程式實例，例如透過程序管理工具。',
    notNeeded: '沒有待重新啟動的設定。',
    failed: '無法要求重新啟動。',
  },
  nodes: {
    online: '線上實例',
    applied: '已套用最新儲存區',
    pending: '待重新啟動',
    notifier: '通知方式',
    shared: '共用',
    local: '僅限此程序',
    unknown: '未知',
    restart: '重新啟動待重新啟動的實例',
    unavailableTitle: '此模式下沒有節點同步狀態',
    unavailable:
      '實例狀態需要能追蹤實例的設定儲存區，例如 APP_CONFIG_STORE=database。此處每項設定皆依此實例的 config.yml 與環境變數解析。',
    loadFailed: '無法載入實例狀態。',
    warnings: {
      localNotifier: '實例不會立即收到變更通知',
      diverged: '各實例的部署設定不一致',
      deploymentDiverged:
        '部分實例讀取了不同的 config.yml 或部署層。請檢查各實例部署時使用的檔案。',
      envDiverged: '部分實例的環境變數不同。請檢查各實例的環境。',
    },
    columns: {
      node: '實例',
      state: '同步狀態',
      revision: '儲存區版本',
      pending: '待重新啟動',
      layers: '部署 / 環境',
      times: '最近同步 / 心跳',
    },
    state: {
      synced: '已同步',
      lagging: '落後',
      pending: '待重新啟動',
      error_one: '載入錯誤',
      error_other: '載入錯誤（{{count}}）',
      offline: '離線',
    },
    none: '無',
  },
  categories: {
    app: '應用與外觀',
    business: '業務與整合',
    security: '帳號與安全',
    runtime: '介面與叢集',
    extensions: '擴充外掛',
    bootstrap: '啟動基礎架構',
  },
  sections: {
    client: {
      title: '介面與外觀',
      description: '品牌標題、Logo、色彩模式、主題與導覽版面',
    },
    app: { title: '應用基礎', description: '公開存取來源、基礎路徑與應用識別' },
    i18n: { title: '國際化', description: '新訪客的預設介面語言' },
    spa: { title: '前端應用', description: '瀏覽器端應用的提供位置' },
    mail: { title: '郵箱', description: '個人/團隊郵箱服務商與郵件同步' },
    drive: { title: '檔案儲存', description: '儲存磁碟與上傳預設磁碟' },
    mailers: {
      title: '系統寄信',
      description: '用於密碼重設、邀請等系統郵件的寄件方',
    },
    notification: {
      title: '通知管道',
      description: '傳送通知所用的郵件、簡訊與 Webhook 管道',
    },
    agents: { title: 'AI 智慧體', description: '智慧體執行、對話與執行器' },
    push: {
      title: '瀏覽器推播',
      description: '瀏覽器推播通知的聯絡方式與金鑰',
    },
    auth: { title: '身分驗證', description: '登入方式、註冊與密碼重設' },
    session: {
      title: '工作階段',
      description: '工作階段儲存、有效期與 Cookie',
    },
    users: { title: '使用者', description: '首位管理員與使用者預設設定' },
    authorization: { title: '權限', description: '角色與存取控制預設設定' },
    sso: { title: '單一登入', description: '為接入應用提供身分驗證' },
    platform: { title: '平台登入', description: '透過主應用登入' },
    api: {
      title: 'API 與限流',
      description: '/api 的請求主體大小、逾時與限流',
    },
    logging: { title: '日誌', description: '日誌等級、檔案與主控台輸出' },
    audit: { title: '稽核日誌', description: '記錄哪些事件' },
    jobs: { title: '背景任務', description: '任務後端與預設後端' },
    caching: { title: '快取', description: '快取提供者與預設提供者' },
    concurrency: {
      title: '分散式鎖',
      description: '鎖後端；預設後端可線上切換',
    },
    queue: { title: '非同步佇列', description: '佇列後端與預設後端' },
    messageBroker: {
      title: '訊息代理',
      description: '實例之間交換訊息的代理後端',
    },
    scheduler: { title: '排程任務', description: '排程任務及其任務後端' },
    realtime: { title: '即時通訊', description: '與瀏覽器的即時連線' },
    backup: { title: '備份', description: '備份儲存、連線與工具' },
    database: { title: '資料庫', description: '資料庫連線，啟動時載入' },
    server: { title: '伺服器', description: '主機、連接埠與啟動輸出' },
    secrets: { title: '金鑰', description: '加密資料所用的主金鑰' },
    config: {
      title: '設定儲存',
      description: '線上修改的儲存位置與實例同步方式',
    },
    snowflake: {
      title: 'ID 產生',
      description: 'Snowflake 工作節點與起始時間',
    },
  },
  entryGroups: {
    mailProviders: '郵箱服務商',
    notificationChannels: '通知管道',
    driveDisks: '儲存磁碟',
    sessionStores: '工作階段儲存後端',
    concurrencyBackends: '鎖後端',
    jobsBackends: '任務後端',
    queueBackends: '佇列後端',
    messageBrokerBackends: '訊息代理後端',
    cachingProviders: '快取提供者',
    databaseConnections: '資料庫連線',
  },
  variants: { email: '郵件', sms: '簡訊', fs: '本機磁碟' },
  sectionNav: {
    label: '設定區段',
    all: '全部設定區段',
    sections: '設定區段：{{count}}',
    select: '設定區段',
    unsaved: '有未儲存的修改',
    status: {
      editable: '含可修改的設定',
      pending: '等待重新啟動',
      readOnly: '唯讀',
    },
  },
  clientPanel: {
    shorthand:
      'config.yml 以單一值設定了 {{path}}，可在下方查看，請在 config.yml 中修改。',
    preview: {
      label: '即時預覽',
      unsaved: '包含未儲存的變更',
      settings: '系統設定',
      inHeader: '設定',
    },
    brand: {
      title: '品牌識別',
      appTitle: '應用程式名稱',
      favicon: '瀏覽器分頁圖示',
      imagePlaceholder: '/logo.svg 或 https://…',
      watermark: '顯示品牌浮水印',
      watermarkDescription:
        '每個頁面頂部背景中淡淡的品牌圖形。未設定時，應用程式沒有自訂 Logo 就顯示。',
      logos: {
        light: '淺色 Logo',
        dark: '深色 Logo',
        mark: '淺色收合圖示',
        markDark: '深色收合圖示',
      },
    },
    appearance: {
      title: '色彩模式與主題',
      scheme: '色彩模式',
      schemes: {
        system: {
          title: '跟隨系統',
          description: '依裝置設定切換淺色或深色',
        },
        light: {
          title: '淺色',
          description: '明亮、對比度高',
        },
        dark: {
          title: '深色',
          description: '低亮度、減少眩光',
        },
      },
      theme: '主題',
      themes: {
        default: {
          title: '預設',
          description: '標準間距',
        },
        compact: {
          title: '緊湊',
          description: '間距更緊湊，一頁顯示更多',
        },
      },
    },
    layout: {
      title: '導覽與版面',
      sidebar: '側欄樣式',
      sidebars: {
        sidebar: {
          title: '貼邊',
          description: '經典的貼邊側欄',
        },
        floating: {
          title: '浮動',
          description: '帶圓角的浮動卡片',
        },
        inset: {
          title: '內嵌',
          description: '頁面以卡片形式嵌在側欄旁',
        },
      },
      entry: '系統設定入口',
      entries: {
        sidebar: {
          title: '側欄左下角',
          description: '位於側欄導覽下方',
        },
        header: {
          title: '頂欄頭像旁',
          description: '在頂欄頭像旁顯示設定按鈕',
        },
        none: {
          title: '隱藏',
          description: '只能透過網址開啟',
        },
      },
      footer: '側欄頁尾',
      footerDescription:
        '側欄底部的標題、副標題和連結；標題留空則使用預設頁尾。',
      footerTitle: '標題',
      footerSubtitle: '副標題',
      footerHref: '連結',
    },
    more: '更多設定',
  },
  panel: {
    open: '進入 {{section}} 面板',
    editable: '可線上修改',
    readOnly: '唯讀',
    empty: '此設定區段沒有設定項。',
  },
  entries: {
    count: '項目：{{count}}',
    add: '新增',
    readOnly: '唯讀',
    readOnlyFile: '唯讀 · config.yml',
    empty: '尚無項目。',
    emptyWritable: '尚無項目，新增後即可使用。',
    noReferences: '還沒有{{group}}，請先到對應設定區段新增，再回到這裡選擇。',
    currentDefault: '目前預設',
    protected: '內建受保護',
    removing: '待刪除（重新啟動後生效）',
    removingNote: '此項目已從儲存中刪除，實例重新啟動後消失。',
    view: '檢視',
    edit: '編輯',
    remove: '刪除',
    restore: '恢復預設',
    unknownVariant: '未知類型',
    missing: '此項目已不在清單中。',
    locks: {
      unknownVariant: {
        title: '此類型無法在此編輯',
        description: '此項目的類型由外掛或 config.yml 提供，這裡只能檢視。',
      },
      protected: {
        title: '內建受保護',
        description: '應用依賴此項目，無法線上修改或刪除。',
      },
      notWritable: {
        title: '由 config.yml 管理',
        description:
          '這些項目屬於部署層設定，請在 config.yml 或環境變數中修改並重新啟動。',
      },
      bootstrap: {
        title: '啟動時載入',
        description:
          '應用在讀取設定儲存前就會讀取這些設定，請在 config.yml 或環境變數中修改並重新啟動。',
      },
      locked: {
        title: '已被部署鎖定',
        description: '部署鎖定了此分組，無法線上修改。',
      },
      noPermission: {
        title: '僅可檢視',
        description: '修改項目需要「應用設定 · 修改」權限。',
      },
      storeDisabled: {
        title: '設定儲存未開啟',
        description:
          '設定 config.store.type: database 開啟儲存後，即可線上修改項目。',
      },
    },
    conflict: '其他人已先儲存了設定。請關閉對話框，重新整理後再試。',
    removeTitle: '刪除 {{name}}',
    restoreTitle: '將 {{name}} 恢復預設',
    removeNote: '此項目將從儲存中刪除，實例重新啟動後消失。',
    restoreNote: '將移除線上修改，重新啟動後此項目重新使用 {{source}} 中的值。',
    addTitle: '新增{{group}}',
    editTitle: '編輯 {{name}}',
    writesTo: '經 dryRun 檢查後整項寫入 {{path}}。',
    sealed: {
      title: '尚未設定金鑰（secrets.keys）',
      description:
        '此類型會儲存金鑰，需要先在 config.yml 中設定 secrets.keys（或 SECRETS_KEYS）。不含新金鑰的類型與設定仍可儲存。',
    },
    variant: '類型',
    replaceNote: '切換類型會取代整個項目。',
    advanced: '進階選項（{{count}}）',
    dryRunNote: '先 dryRun 檢查，再寫入儲存修訂版本 #{{revision}}。',
    save: '檢查並儲存',
    name: '實例名稱',
    nameHint: '字母、數字、- 和 _，以字母開頭。建立後不可重新命名。',
    nameErrors: {
      required: '請輸入實例名稱。',
      pattern: '只能使用字母、數字、- 和 _，並以字母開頭。',
      reserved: '此名稱為保留名稱。',
      exists: '已存在同名項目。',
    },
    errors: {
      required: '必填。',
      number: '請輸入數字。',
      json: '請輸入有效的 JSON。',
      sealed: '設定金鑰前無法儲存。',
    },
    secretKeep: '已加密儲存 · 留空保留',
    shadowed: '目前生效的是 {{variable}} 的值，儲存時保留此處顯示的值。',
    mapPlaceholder: 'JSON 物件，如 {"name": {...}}',
  },
  catalog: {
    mailersDefault: {
      title: '預設寄件方',
      description: '系統郵件未指定寄件方時使用。',
    },
    driveDefault: {
      title: '預設磁碟',
      description: '新上傳的檔案儲存到此磁碟。',
    },
    publicOrigin: {
      title: '公開網址',
      description:
        '使用者存取應用程式的網址，用於 OAuth 回呼、邀請與分享連結。',
    },
    defaultLocale: {
      title: '預設語言',
      description: '瀏覽器沒有已儲存的偏好時所使用的語言。',
    },
    appTitle: {
      title: '應用程式名稱',
      description: '顯示在瀏覽器分頁與登入頁面上。',
    },
    defaultColorScheme: {
      title: '預設配色方案',
      description: '使用者尚未自行選擇前使用的配色方案。',
    },
    defaultTheme: {
      title: '預設主題',
      description: '使用者尚未自行選擇前使用的主題預設集。',
    },
    appLogoLight: {
      title: 'Logo（淺色模式）',
      description:
        '展開側邊欄於淺色模式顯示的完整 Logo：支援根路徑（/assets/...）、HTTP(S) 網址或內嵌圖片。',
    },
    appLogoDark: {
      title: 'Logo（深色模式）',
      description:
        '展開側邊欄於深色模式顯示的完整 Logo；未設定時回退至淺色 Logo。',
    },
    appLogoMark: {
      title: '圖示標誌（淺色模式）',
      description: '收合側邊欄、登入頁與分享連結所使用的方形標誌。',
    },
    appLogoMarkDark: {
      title: '圖示標誌（深色模式）',
      description:
        '深色模式下的方形標誌；未設定時依序回退至淺色標誌、深色 Logo 或淺色 Logo。',
    },
    appFavicon: {
      title: '瀏覽器分頁圖示',
      description:
        '瀏覽器分頁圖示，支援根路徑（/assets/...）、HTTP(S) 網址或內嵌圖片。',
    },
    appWatermark: {
      title: '背景浮水印',
      description:
        '在內容後方顯示 NocoBase 幾何浮水印；設定自訂 Logo 後預設關閉。',
    },
    systemSettingsEntry: {
      title: '系統設定入口',
      description: '從哪裡開啟系統設定：側邊欄、頂端列或不顯示。',
    },
    personalSettingsOpenMode: {
      title: '個人設定開啟方式',
      description: '從帳號選單以頁面或對話框開啟個人設定。',
    },
    sidebarFooterTitle: {
      title: '側邊欄頁尾標題',
      description: '顯示於側邊欄底部的自訂標題，用來取代預設標語。',
    },
    sidebarFooterSubtitle: {
      title: '側邊欄頁尾副標題',
      description: '顯示於自訂側邊欄頁尾標題下方的副文字；須同時設定標題。',
    },
    sidebarFooterHref: {
      title: '側邊欄頁尾連結',
      description:
        '點擊自訂側邊欄頁尾標題時開啟的 HTTP(S) 網址；須同時設定標題。',
    },
    settingsMenuStyle: {
      title: '設定選單樣式',
      description: '設定選單如何將分類分組。',
    },
    sidebarVariant: {
      title: '側邊欄樣式',
      description: '貼齊邊緣、浮動卡片或內嵌。',
    },
    apiBodyLimit: {
      title: 'API 請求主體上限',
      description: '/api 路由可接受的最大請求主體。',
    },
    apiTimeout: {
      title: 'API 逾時',
      description: '非串流請求在回應 503 之前可執行的最長時間。',
    },
    apiRateLimitMax: {
      title: '單一用戶端速率限制',
      description: '每個時間窗口內允許單一用戶端位址發出的請求數。',
    },
    loggingLevel: {
      title: '日誌等級',
      description: '寫入日誌的最低等級；變更後無需重新啟動即可生效。',
    },
    loggingPretty: {
      title: '易讀的主控台日誌',
      description: '以易於閱讀的終端機格式輸出，而非 JSON。',
    },
    auditEnabled: {
      title: '稽核日誌',
      description: '是否記錄稽核事件。',
    },
    emailAndPassword: {
      title: '電子郵件與密碼登入',
      description: '允許成員使用使用者名稱或電子郵件加上密碼登入。',
    },
    passwordReset: {
      title: '自助重設密碼',
      description: '需要設定公開網址與郵件寄件者。',
    },
    concurrencyDefault: {
      title: '並行後端',
      description: '應用程式預設使用的鎖定後端。',
    },
    jobsDefault: {
      title: '工作後端',
      description: '排程與背景工作的執行位置；多個實例時需要 redis。',
    },
    queueDefault: {
      title: '佇列後端',
      description: '背景工作預設使用的佇列。',
    },
    configPollInterval: {
      title: '設定輪詢間隔（毫秒）',
      description: '通知未送達時，各實例檢查儲存區的頻率。',
    },
    serverPort: {
      title: '伺服器連接埠',
      description: 'HTTP 伺服器監聽的連接埠。',
    },
    databaseDialect: {
      title: '主資料庫類型',
      description: '主要連線的資料庫類型。',
    },
  },
};

export default zhTW;
