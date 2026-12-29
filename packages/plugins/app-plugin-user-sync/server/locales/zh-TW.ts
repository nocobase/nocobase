import type { UserSyncServerResource } from './en-US.js';

const zhTW: UserSyncServerResource = {
  permission: {
    title: '使用者同步',
    manage: '管理使用者同步',
    manageDescription: '可以新增和關聯帳號、調整所有部門。',
  },
  errors: {
    sourceNotFound: '此同步來源已不存在。',
    nameTaken: '已有同名的來源。',
    authenticatorTaken: '此驗證器已被其他來源使用。',
    sourceChanged: '設定已被他人修改，請重新開啟後再試。',
    writing: '「{{name}}」正在寫入，請在完成後再試。',
    identityLocked: '已寫入過資料，不能更換連線方式、驗證器和外部 ID 設定。',
    secretRequired: '伺服器位址已變更，請重新輸入密碼。',
    readOnly: '此應用程式無法儲存設定。',
    inDeployment: '此來源由部署設定定義，只能在部署設定中刪除。',
    testLimit: '測試連線過於頻繁，請一分鐘後再試。',
    testUnsupported: '此來源類型不支援測試連線。',
    typeUnknown: '此來源類型的外掛未啟用。',
    modeUnsupported: '此來源類型不支援此連線方式。',
    authenticatorRequired: '請選擇驗證器。',
    authenticatorMissing: '此驗證器已不存在。',
    nothingToSync: '請至少開啟「同步使用者」或「同步部門」。',
    createAccountsRequired:
      '兩個關聯開關都關閉時，必須開啟「為新使用者建立帳號」。',
    departmentsUnavailable: '部門外掛未啟用，無法同步部門。',
    parentMissing: '上級部門已刪除，請重新選擇。',
    parentOwn: '上級部門不能是此來源同步的部門或其下級。',
    parentRequired: '建立部門前，請先選擇上級部門。',
    departmentNameInvalid: '請輸入部門名稱，最多 100 個字元，不能包含「/」。',
    fieldRequired: '請填寫{{label}}。',
    fieldInvalid: '{{label}}無效。',
    fieldUnknown: '此來源類型沒有設定項目「{{field}}」。',
  },
  connection: {
    CONFIG_INVALID: '來源設定不完整或無法使用，請檢查設定。',
    UNREACHABLE: '無法連線至來源，請檢查位址和網路。',
    ACCESS_DENIED: '帳號或金鑰錯誤，或沒有讀取權限。',
    INCOMPLETE: '沒有讀取完整，請稍後重試或縮小同步範圍。',
    INVALID_DATA: '來源傳回的資料不符合要求，請聯絡來源外掛的提供者。',
    UNKNOWN: '連線失敗，請查看服務記錄。',
  },
};

export default zhTW;
