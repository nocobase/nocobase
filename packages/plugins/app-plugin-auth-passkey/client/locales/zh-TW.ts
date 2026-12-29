import type { PasskeyLocaleResource } from './en-US.js';

const zhTW: PasskeyLocaleResource = {
  title: '通行金鑰（Passkey）',
  signIn: '使用通行金鑰登入',
  description:
    '使用指紋、臉部或安全金鑰登入。使用者在「{{link}}」中自行新增通行金鑰。',
  errors: {
    cancelled: '通行金鑰操作已取消或逾時，請再試一次。',
    notSupported:
      '目前的瀏覽器無法在此使用通行金鑰。請使用新版瀏覽器透過 HTTPS 開啟。',
    address:
      '通行金鑰無法在目前的網址使用。請聯絡管理員檢查通行金鑰的網域和應用程式公開網址。',
    alreadyAdded: '這台裝置上已有您帳號的通行金鑰。',
    notFound: '這個通行金鑰未在此註冊。請以其他方式登入後重新新增。',
    verification: '通行金鑰驗證失敗，請再試一次。',
  },
  panel: {
    title: '通行金鑰',
    intro: '使用指紋、臉部或安全金鑰登入，無需輸入密碼。',
    empty: '還沒有通行金鑰。',
    add: '新增通行金鑰',
    addTitle: '新增通行金鑰',
    addDescription: '輸入容易辨認的名稱，然後依照瀏覽器的指示操作。',
    name: '名稱',
    placeholder: '工作電腦',
    added: '已新增通行金鑰',
    rename: '重新命名',
    renameTitle: '重新命名通行金鑰',
    save: '儲存',
    renamed: '已重新命名通行金鑰',
    delete: '刪除',
    deleteTitle: '刪除「{{name}}」？',
    deleteDescription:
      '刪除後無法再用它登入。如果裝置或密碼管理工具中仍保留它，請一併移除。',
    deleted: '已刪除通行金鑰',
    unnamed: '未命名的通行金鑰',
    actions: '「{{name}}」的操作',
    single: '僅限此裝置',
    multi: '可跨裝置同步',
    backedUp: '已備份',
    notBackedUp: '未備份',
    addedAt: '新增於 {{date}}',
    cancel: '取消',
    loadFailed: '無法載入通行金鑰。',
    retry: '重試',
  },
};

export default zhTW;
