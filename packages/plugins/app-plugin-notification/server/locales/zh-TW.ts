import type { NotificationServerResource } from './en-US.js';

const zhTW: NotificationServerResource = {
  errors: {
    invalidTemplate: '範本格式錯誤或包含未知變數。',
    templateChanged: '範本已變更，請重新載入。',
    logNotFound: '找不到通知日誌。',
    kindNotFound: '找不到通知類型。',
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
      '「{{name}}」管道已停用或無法啟動。請檢查 config.yml 中的設定和伺服器日誌。',
    deliveryChannelUnavailable:
      '這筆投遞的管道已停用或無法啟動，暫時無法重試。',
    rateLimited: '請求過於頻繁，請在 {{retryAfterSeconds}} 秒後重試。',
  },
  audit: {
    updateKindTemplate: '修改通知類型文案',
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
  },
  channelIssues: {
    unknownType:
      '沒有已安裝的外掛提供此管道類型。請安裝提供它的外掛，或在 config.yml 中更正類型。',
    startFailed:
      '管道無法依目前設定啟動。請檢查它在 config.yml 中的設定與伺服器日誌。',
  },
};

export default zhTW;
