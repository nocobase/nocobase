import type { ConfigClientResource } from './en-US.js';

const zhTW: ConfigClientResource = {
  fileUsage: '品牌圖片',
  access: {
    settings: { appearance: '外觀' },
    actions: { read: '檢視', manage: '修改' },
  },
  common: { loading: '載入中' },
  workspace: { leaveTitle: '捨棄未儲存的變更？', stay: '繼續編輯' },
  page: {
    retry: '重試',
    noStore: {
      description:
        '請在 config.yml 或環境變數中修改並重新啟動。若要在應用程式執行時修改，請設定 config.store.type: database。',
    },
  },
  item: {
    reset: '還原預設',
    willReset: '將還原為 {{value}}',
  },
  settings: {
    shorthand:
      'config.yml 將{{setting}}設為 {{value}}。刪除 config.yml 中的這一項後，即可在這裡修改。',
    leaveDescription: '尚未儲存的變更將會遺失。',
    leave: '捨棄並離開',
    loadFailed: '無法載入設定。',
    saved: '已儲存。',
    savedReloading: '已儲存，即將重新整理頁面使設定生效…',
    savedRestart: '已儲存，應用程式重新啟動後生效。',
    pendingRestart: '部分已儲存的變更在應用程式重新啟動後生效。',
    valueRefused: '此值未被接受。',
    invalid: '請檢查這些值：{{settings}}',
    conflict: '其他人先修改了設定。你的變更已保留，再次儲存即可套用。',
    save: '儲存',
  },
  draft: { discard: '捨棄' },
  save: { saving: '儲存中…', failed: '無法儲存變更。' },
  sections: {
    client: {
      title: '外觀',
      description: '設定應用名稱、品牌標識、預設外觀和導覽版面。',
    },
  },
  clientPanel: {
    preview: {
      scheme: '預覽配色',
      sidebar: '預覽側欄',
      expanded: '展開側欄',
      collapsed: '摺疊側欄',
      label: '即時預覽',
      unsaved: '包含未儲存的變更',
      settings: '系統設定',
      inHeader: '設定',
    },
    basics: { title: '基本資訊' },
    brand: {
      hint: '上傳圖片、填寫 HTTPS 位址或使用本機路徑。\n本機檔案 public/logo.svg 對應 /logo.svg。',
      hintNoUploads:
        '填寫 HTTPS 位址或使用本機路徑。上傳圖片需要設定預設檔案儲存磁碟。\n本機檔案 public/logo.svg 對應 /logo.svg。',
      darkPreview: '暗底預覽',
      watermarkBuiltin: '預設：NocoBase 浮水印',
      watermarkNone: '留空：不顯示浮水印',
      watermarkHide: '不顯示浮水印',
      fallbacks: {
        dark: '預設使用淺色 Logo',
        mark: '預設使用淺色 Logo',
        markDark: '預設使用淺色收合圖示',
      },
      image: {
        upload: '上傳',
        invalid: '本機路徑需以 / 開頭（如 /logo.svg），或使用 https:// 連結',
        failed: '圖片載入失敗，請檢查位址',
        type: '請使用 PNG、JPEG、WebP、SVG 或 ICO 圖片',
        size: '圖片不能超過 2 MB',
        uploadFailed: '圖片上傳失敗，請重試',
      },
      title: '品牌識別',
      logo: 'Logo',
      appTitle: '應用程式名稱',
      favicon: '瀏覽器分頁圖示',
      imagePlaceholder: '/logo.svg 或 https://…',
      watermark: '品牌浮水印',
      logos: {
        light: '淺色 Logo',
        dark: '深色 Logo',
        mark: '淺色收合圖示',
        markDark: '深色收合圖示',
      },
    },
    appearance: {
      hint: '個人偏好優先於應用預設設定。',
      preferences: '前往偏好設定',
      title: '色彩模式與主題',
      scheme: '預設色彩模式',
      schemes: {
        system: { title: '跟隨系統' },
        light: { title: '淺色' },
        dark: { title: '深色' },
      },
      theme: '預設主題',
      themes: { default: { title: '寬鬆' }, compact: { title: '緊湊' } },
    },
    layout: {
      openModeHint: '點擊頭像進入個人設定時的顯示方式',
      title: '導覽與版面',
      sidebar: '側欄樣式',
      sidebars: {
        sidebar: { title: '貼邊' },
        floating: { title: '浮動' },
        inset: { title: '內嵌' },
      },
      entry: '系統設定入口',
      entries: {
        sidebar: { title: '側欄左下角' },
        header: { title: '頂欄頭像旁' },
        none: {
          title: '隱藏',
          description: '隱藏入口前，請儲存系統設定位址。',
        },
      },
      openModes: { page: '頁面', dialog: '對話框' },
      footer: '側欄頁尾',
      footerTitle: '標題',
      footerSubtitle: '副標題',
      footerHref: '連結',
    },
  },
  panel: { readOnly: '唯讀' },
  catalog: {
    defaultLocale: { title: '預設語言' },
    personalSettingsOpenMode: { title: '個人設定開啟方式' },
    sidebarFooterTitle: { title: '側邊欄頁尾標題' },
    sidebarFooterSubtitle: { title: '側邊欄頁尾副標題' },
    sidebarFooterHref: { title: '側邊欄頁尾連結' },
  },
};

export default zhTW;
