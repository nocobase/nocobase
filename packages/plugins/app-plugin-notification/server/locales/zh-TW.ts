import type { NotificationServerResource } from './en-US.js';

const zhTW: NotificationServerResource = {
  errors: {
    invalidTemplate: '範本格式錯誤或包含未知變數。',
    templateChanged: '範本已變更，請重新載入。',
    logNotFound: '找不到通知日誌。',
    kindNotFound: '找不到通知範本。',
    channelNotFound: '沒有名為「{{name}}」的已啟用通知管道。',
    channelTestUnsupported: '「{{name}}」管道無法傳送測試訊息。',
    channelNoRecipient: '「{{name}}」管道沒有你的收件地址或裝置。',
    deliveryNotFound: '找不到投遞記錄。',
    deliveryNotRetryable:
      '這筆投遞無法重試：只有失敗且管道未變動的投遞可以重試。',
    retryReasonRequired: '請填寫重試原因。',
    preferenceUnknown: '這種通知沒有這個管道。',
    preferenceRequired: '這種通知一律透過這個管道傳送，無法關閉。',
    channelUnavailable:
      '「{{name}}」管道已停用或無法啟動。請檢查它的設定和伺服器日誌。',
    deliveryChannelUnavailable:
      '這筆投遞的管道已停用或無法啟動，暫時無法重試。',
    rateLimited: '請求過於頻繁，請在 {{retryAfterSeconds}} 秒後重試。',
    settingsReadOnly: '此應用的設定不能在這裡修改。',
    settingInvalid: '「{{field}}」的值無效。',
    settingRequired: '請填寫「{{field}}」。',
    channelNameTaken: '已有名為「{{name}}」的管道。',
    channelNotDeletable:
      '「{{name}}」管道來自 config.yml 或應用程式程式碼，只能停用，不能刪除。',
    settingsChanged: '開啟後設定已被修改。已載入最新的值，請確認後重新儲存。',
    settingsStoreDisabled: '此應用已關閉在頁面上儲存設定。',
    settingsSecretsUnavailable:
      '應用暫時無法儲存密鑰類設定，這個值不能在這裡儲存。請在 config.yml 或環境變數中設定。',
    settingsLocked: '這個值由 config.yml 或環境變數設定，不能在這裡修改。',
    settingsRejected: '設定未能儲存。',
  },
  audit: {
    updateKindTemplate: '修改通知範本文案',
  },
  test: {
    title: '測試通知',
    body: '這是從「設定 › 通知」為「{{channel}}」管道傳送的測試。',
  },
  authorization: {
    section: '訊息',
    title: '通知',
    read: '檢視',
    manage: '管理',
    configure: '設定',
  },
  channelIssues: {
    unknownType:
      '沒有已安裝的外掛提供此管道類型。請安裝提供它的外掛，或更正類型。',
    startFailed: '管道無法依目前設定啟動。請檢查它的設定和伺服器日誌。',
    restartToStart: '已儲存。應用重新啟動後管道開始運作。',
    restartToApply: '已儲存的修改在應用重新啟動後生效。',
    restartToRemove: '已刪除。應用重新啟動後管道才會移除。',
  },
  settings: {
    runtime: {
      groups: {
        delivery: '投遞',
        rateLimits: '頻率限制',
      },
      maxAttempts: '每筆投遞的嘗試次數',
      maxAttemptsEffect: '包含第一次。1 表示失敗後不自動重試。',
      attemptsUnit: '次',
      retryInterval: '重試間隔',
      retryIntervalEffect: '失敗的投遞等待多久後再次嘗試。',
      secondsUnit: '秒',
      jobs: '工作佇列',
      jobsEffect: '執行投遞的背景工作設定。留空使用預設設定。',
      rateLimitsEffect: '每個人執行以下操作的頻率上限，超過後需要稍後再試。',
      rateLimits: {
        channelTest: '管道測試',
        deliveryRetry: '投遞重試',
        kindPreview: '範本預覽',
        preferencesUpdate: '偏好修改',
      },
    },
  },
};

export default zhTW;
