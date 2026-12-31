import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  nav: {
    plugins: '外掛',
    pluginsDescription:
      '這個應用程式用了哪些外掛、各是什麼版本，以及如何啟用其他外掛。',
    edition: '版本與支援',
    editionDescription:
      '檢視目前版本與商業版的進階功能，也可以聯絡我們取得更多支援。',
  },
  editionSupport: {
    title: '版本與支援',
    description: '檢視目前版本與商業版的進階功能，也可以聯絡我們取得更多支援。',
    current: {
      title: '社群版',
      description:
        '免費開源，可用於正式環境，程式碼與資料都儲存在自己的伺服器上，支援純內網。',
    },
    upgrade: {
      title: '升級至商業版',
      description:
        '一次買斷，永久授權，不限席次與應用數。直接在目前應用上升級，保留現有的程式碼與資料。',
      portal: '前往 Customer Portal 升級',
      pricing: '檢視版本與價格',
    },
    professional: {
      title: '專業版',
      description: '適合需要視覺化簽核、企業帳號整合與官方支援的團隊。',
      includes: '包含社群版全部功能，另增',
      features: {
        approvals: '簽核專業版：線上設計器、投票、加簽轉交與委託交接',
        lifecycle: '業務流轉條件分支與父子流程協同',
        sso: 'LDAP / Active Directory，飛書、釘釘、企業微信整合',
        databases: '更多資料庫：達夢、人大金倉、OceanBase',
        studio: 'Studio 多角色流程、部署審批與企業登入',
        support: '一次部署服務，私有工單支援（12 小時內首次回應）',
      },
    },
    enterprise: {
      title: '企業版',
      description: '適合多團隊協作、關鍵業務系統與面向多客戶的交付。',
      includes: '包含專業版全部功能，另增',
      features: {
        orgChart: '彙報關係與組織架構圖，支援 Excel 匯入與變更記錄',
        audit: '資料庫層級稽核日誌、變更對比與保留週期管理',
        architecture: '多入口網站、多應用工作台與多租戶架構',
        cluster: '叢集高可用擴充（就緒檢查、Redis 與 RabbitMQ）',
        studio: 'Studio 品質計畫、發版自動回歸與跨環境發布',
        priority: '3 天部署、培訓與導入，優先支援（4 小時內首次回應）',
      },
    },
    contact: {
      title: '不確定該選哪個版本？',
      description:
        '把要建置的系統、使用人數和預計上線時間告訴我們。社群版的使用問題，可以到論壇提問。',
      sales: '聯絡我們',
      forum: '社群論壇',
    },
  },
  access: {
    section: '系統',
    settings: { plugins: '外掛' },
    actions: { read: '檢視' },
  },
  page: {
    title: '外掛',
    description:
      '這個應用程式用了哪些外掛。啟用或停用外掛會改動應用程式的程式碼，重新啟動後才生效，所以這裡不放開關，只提供要執行的命令。',
    deployed: '若要啟用外掛，請在原始專案中註冊外掛，再重新部署應用程式。',
    attention_one: '{{count}} 個外掛需要注意，已排在最前面。',
    attention_other: '{{count}} 個外掛需要注意，已排在最前面。',
    search: '搜尋名稱或套件名稱',
    refresh: '重新整理',
    empty: '沒有符合條件的外掛',
    loadFailed: '無法載入外掛',
    noPlugins: '沒有外掛',
    noPluginsHint: '註冊到本應用的外掛會顯示在這裡。',
  },
  filters: {
    label: '顯示',
    all: '全部',
    enabled: '已啟用',
    disabled: '未啟用',
    attention: '需要注意',
    reset: '重設',
  },
  source: {
    label: '來源',
    all: '全部來源',
    official: '官方',
    custom: '自訂',
    'third-party': '第三方',
  },
  columns: {
    plugin: '外掛',
    version: '版本',
    status: '狀態',
    actions: '操作',
  },
  status: {
    enabled: '已啟用',
    skillsOnly: '已啟用 · 只含 Skill',
    enabledAttention: '已啟用 · 需要注意',
    disabled: '未啟用',
    preinstalled: '未啟用 · 已預先安裝',
    disabledAttention: '未啟用 · 需要注意',
    unknown: '無法確認 · 需重新建置',
    loading: '載入中',
    refreshing: '正在重新整理',
  },
  edition: {
    pro: '專業版',
    enterprise: '企業版',
  },
  policy: {
    deprecated: '已棄用',
  },
  reasons: {
    partialData:
      '只啟用了一部分：它的資料與介面沒有註冊，所提供的內容都載入不出來。執行修復命令即可修復。',
    partialPages:
      '只啟用了一部分：它的頁面沒有註冊，不會顯示。執行修復命令即可修復。',
    partialCli:
      '只啟用了一部分：缺少它的 pnpm nocobase 命令。執行修復命令即可修復。',
    devDependency:
      '已啟用，但部署應用程式時不會帶上，線上應用程式會缺少它。執行修復命令即可修復。',
    notDeclared:
      '已啟用，但應用程式的 package.json 沒有宣告它。執行修復命令即可重新宣告。',
    missingRequires_one: '「{{title}}」需要 {{names}}，但尚未啟用。',
    missingRequires_other: '「{{title}}」需要 {{names}}，但尚未啟用。',
    other: '在這個應用程式裡沒有裝配完整。再執行一次啟用命令即可修復。',
    requiresFirst_one: '需要先啟用：{{names}}（啟用命令已包含）',
    requiresFirst_other: '需要先啟用：{{names}}（啟用命令已包含）',
    unknown:
      '這個應用程式建置時還沒有記錄命令列註冊了哪些外掛，這裡無法確認它是否已啟用。重新執行 pnpm build 並重新部署後即可看到。',
  },
  actions: {
    commands: '命令',
    commandsFor: '{{title}} 的命令',
    enable: '啟用方法',
    enableFor: '啟用 {{title}} 的方法',
    close: '關閉',
    done: '完成',
  },
  commands: {
    title: '{{title}} 的命令',
    description:
      '在應用程式的程式碼目錄中逐一執行命令，然後重新啟動應用程式；線上應用程式需要重新建置並部署。',
    fixTitle: '修復',
    fix: '在所有應註冊的地方重新註冊它，修復需要注意的問題。',
    updateTitle: '更新',
    update: '更新到最新版本。',
    disableTitle: '停用',
    unregister: '停用它，並保留為開發相依套件；資料會保留。',
    blockedByDependents_one:
      '無法單獨停用：{{names}} 相依於它。請依下列順序停用：{{order}}。',
    blockedByDependents_other:
      '無法單獨停用：{{names}} 相依於它。請依下列順序停用：{{order}}。',
    blockedByCode_one:
      '暫時無法停用：應用程式本身的程式碼在 {{files}} 中匯入了它。請先移除這個匯入。',
    blockedByCode_other:
      '暫時無法停用：應用程式本身的程式碼在 {{files}} 中匯入了它。請先移除這些匯入。',
    restoreDependency:
      '應用程式的 package.json 中缺少它的宣告。停用前請先執行修復命令，或將 {{packageName}} 加回 dependencies。',
    optionalDependents_one:
      '{{names}} 選用了它。停用後仍能使用，只是會失去需要它的功能。',
    optionalDependents_other:
      '{{names}} 選用了它。停用後仍能使用，只是會失去需要它的功能。',
  },
  enable: {
    title: '啟用 {{title}}',
    description: '在應用程式的程式碼目錄中執行：',
    requires_one: '{{title}} 需要 {{names}}，目前也尚未啟用；命令會先啟用。',
    requires_other: '{{title}} 需要 {{names}}，目前也尚未啟用；命令會先啟用。',
    optional_one:
      '{{names}} 為選用：{{title}} 沒有它也能使用，啟用後可提供更多功能。命令不會啟用它。',
    optional_other:
      '{{names}} 為選用：{{title}} 沒有它也能使用，啟用後可提供更多功能。命令不會啟用它。',
    development:
      '本機開發：執行後重新啟動 pnpm dev，重新整理這個頁面就能看到它已啟用。',
    live: '線上應用程式：提交變更，執行 pnpm build --tar，然後用安裝程式升級。',
    data: '首次啟動時會建立它的資料表。之後用 plugin unregister 停用，資料會保留。',
  },
  dialog: {
    copy: '複製',
    copied: '已複製',
    copyLine: '複製 {{line}}',
    copiedLine: '已複製 {{line}}',
    copyFailed: '複製失敗，請選取命令後手動複製。',
    close: '知道了',
  },
  listFeedback: {
    clear: '清除篩選',
    loading: '正在載入外掛',
    refreshFailed: '重新整理失敗，顯示的是先前載入的外掛',
    retry: '重試',
    retrying: '正在重試…',
    signIn: '登入',
    forbidden: '您沒有檢視外掛的權限',
    unauthenticated: '登入已過期，請重新登入',
  },
  pendingFeedback: {
    longWait: '花費的時間比平常久，可以繼續等待。',
    working: '處理中…',
  },
};

export default zhTW;
