import type { WebPushServerResource } from './en-US.js';

const zhTW: WebPushServerResource = {
  testNotification: '測試通知',
  'issues.runtimeLink': '執行設定 › 瀏覽器推播',
  'issues.unconfigured':
    '尚未設定 VAPID 私鑰，不會傳送任何推播。請在{{link}}中產生；也可以設定 WEB_PUSH_PRIVATE_KEY 後重新啟動。',
  'summary.privateKey': 'VAPID 私鑰',
  'summary.contact': '聯絡方式',
  'summary.proxy': '代理',
  'settings.title': '瀏覽器推播',
  'issues.placeholderContact':
    '推播聯絡方式仍為 example.com。請在{{link}}中設為您會查看的 mailto: 位址或 https:// 網址。',
  'errors.expired.summary': '該瀏覽器的推播訂閱已失效',
  'errors.expired.action':
    '請讓接收者在該瀏覽器中開啟本應用程式，並重新開啟瀏覽器通知。',
  'errors.deviceOff.summary': '該裝置已暫停或移除瀏覽器通知',
  'errors.deviceOff.action': '請讓接收者在自己的通知設定中重新開啟瀏覽器通知。',
  'errors.keyChanged.summary': '該瀏覽器的訂閱早於推播金鑰的變更',
  'errors.keyChanged.action':
    '請讓接收者在該瀏覽器中開啟一次本應用程式，訂閱會自動更新。',
  'errors.notConfigured.summary': '瀏覽器推播未設定 VAPID 私密金鑰',
  'errors.notConfigured.action':
    '請在執行設定中產生 VAPID 私密金鑰，然後讓接收者開啟瀏覽器通知。',
  'errors.authRejected.summary': '推播服務拒絕了 VAPID 金鑰或聯絡方式',
  'errors.authRejected.action':
    '請檢查 VAPID 私密金鑰，並將聯絡方式設為你會查看的 mailto: 地址或 https:// 網址。',
  'errors.rateLimited.summary': '推播服務限制了傳送頻率',
  'errors.rateLimited.action': '請稍後重試，並減少傳送到同一裝置的通知。',
  'errors.contentInvalid.summary': '推播服務不接受該內容或連結',
  'errors.contentInvalid.action':
    '請縮短通知內容，並確認連結指向本應用程式的頁面。',
  'errors.unreachable.summary': '無法連線到推播服務',
  'errors.unreachable.action':
    '請確認伺服器能透過 HTTPS 存取瀏覽器的推播服務。如果需要代理，請設定 WEB_PUSH_PROXY_URL。',
  'errors.rejected.summary': '推播服務沒有接受該通知',
  'errors.rejected.action':
    '請稍後重試。如果持續失敗，請讓接收者關閉瀏覽器通知後重新開啟。',
};

export default zhTW;
