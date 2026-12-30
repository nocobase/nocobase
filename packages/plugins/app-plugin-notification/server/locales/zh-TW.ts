import type { NotificationServerResource } from './en-US.js';

const zhTW: NotificationServerResource = {
  errors: {
    invalidTemplate: '範本格式錯誤或包含未知變數。',
    templateChanged: '此範本已變更，請重新載入後再儲存。',
    logNotFound: '找不到通知記錄。',
    kindNotFound: '找不到通知範本。',
    channelNotFound: '沒有名為「{{name}}」的已啟用通知管道。',
    channelTestUnsupported: '「{{name}}」管道無法傳送測試訊息。',
    channelNoRecipient: '「{{name}}」管道沒有您的收件位址或裝置。',
    deliveryNotFound: '找不到傳送記錄。',
    deliveryNotRetryable: '無法重試：只有傳送失敗且管道未變更的記錄可以重試。',
    retryReasonRequired: '請填寫重試原因。',
    preferenceUnknown: '這種通知沒有這個管道。',
    preferenceRequired: '這種通知一律透過這個管道傳送，無法關閉。',
    channelUnavailable:
      '「{{name}}」管道已停用或無法啟動。請檢查它的設定和伺服器日誌。',
    deliveryChannelUnavailable:
      '這筆記錄的管道已停用或無法啟動，目前無法重試。',
    rateLimited: '請求過於頻繁，請在 {{retryAfterSeconds}} 秒後重試。',
    settingsReadOnly: '此應用程式的設定不能在這裡修改。',
    settingInvalid: '「{{field}}」的值無效。',
    settingRequired: '請填寫「{{field}}」。',
    channelEntryTaken: '已有名為「{{name}}」的寄件服務，請換一個名稱。',
    channelEntryInUse:
      '「{{entry}}」仍被以下功能使用：{{users}}，無法刪除此管道。請先讓它們改用其他寄件服務。',
    channelNameTaken: '已有名為「{{name}}」的管道。',
    channelNotDeletable:
      '「{{name}}」管道來自 config.yml 或應用程式的程式碼，只能停用，不能刪除。',
    smtpConfigLoadFailed:
      '目前的設定載入失敗，暫時無法修改郵件伺服器。請檢查伺服器記錄，修正設定後再試。',
    settingsChanged: '開啟後設定已被修改。已載入最新的值，請確認後重新儲存。',
    settingsStoreDisabled: '此應用程式已關閉在頁面上儲存設定。',
    settingsSecretsUnavailable:
      '應用程式暫時無法儲存機密設定，這個值不能在這裡儲存。請在 config.yml 或環境變數中設定。',
    settingsLocked: '這個值由 config.yml 或環境變數設定，不能在這裡修改。',
    settingsRejected: '設定未能儲存。',
  },
  audit: {
    previewTemplate: '預覽通知範本',
    updateKindTemplate: '修改通知範本文案',
    resetTemplate: '還原通知範本的內建文案',
  },
  test: {
    title: '測試通知',
    body: '這是從「系統設定 › 通知」為「{{channel}}」管道傳送的測試通知。',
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
    restartToStart: '已儲存。應用程式重新啟動後管道開始運作。',
    restartToApply: '已儲存的修改在應用程式重新啟動後生效。',
    restartToRemove: '已刪除。應用程式重新啟動後管道才會移除。',
  },
  settings: {
    usedByChannel: '通知管道 {{name}}',
    runtime: {
      groups: {
        delivery: '傳送',
        logs: '傳送記錄',
        rateLimits: '頻率限制',
      },
      maxAttempts: '每次傳送的嘗試次數',
      attemptsUnit: '次',
      retryInterval: '重試間隔',
      secondsUnit: '秒',
      jobs: '工作佇列',
      retentionDays: '記錄保留時間',
      retentionDaysHint:
        '系統會自動刪除超過此時間的已完成通知。填 0 表示永久保留。',
      daysUnit: '天',
      pruneBatchSize: '每批刪除的通知數',
      pruneBatchSizeHint: '如果清理拖慢資料庫，請調低此值。',
      rateLimits: {
        channelTest: '管道測試',
        deliveryRetry: '傳送重試',
        kindPreview: '範本預覽',
        preferencesUpdate: '偏好修改',
      },
    },
  },
};

export default zhTW;
