import type { ConfigClientResource } from './en-US.js';

const zhTW: ConfigClientResource = {
  access: {
    settings: { appearance: '介面與外觀' },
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
    invalid: '請檢查這些值：{{settings}}',
    conflict: '其他人先修改了設定。你的變更已保留，再次儲存即可套用。',
    save: '儲存',
  },
  draft: { discard: '捨棄' },
  save: { saving: '儲存中…', failed: '無法儲存變更。' },
  sections: { client: { title: '介面與外觀' } },
  clientPanel: {
    preview: {
      label: '即時預覽',
      unsaved: '包含未儲存的變更',
      settings: '系統設定',
      inHeader: '設定',
    },
    basics: { title: '基本資訊' },
    brand: {
      title: '品牌識別',
      logo: 'Logo',
      appTitle: '應用程式名稱',
      favicon: '瀏覽器分頁圖示',
      imagePlaceholder: '/logo.svg 或 https://…',
      watermark: '顯示品牌浮水印',
      logos: {
        light: '淺色 Logo',
        dark: '深色 Logo',
        mark: '淺色收合圖示',
        markDark: '深色收合圖示',
      },
    },
    appearance: {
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
        none: { title: '隱藏', description: '只能透過網址開啟' },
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
