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
    '推播聯絡方式仍為 example.com。請在{{link}}中設為你會查看的 mailto: 地址或 https:// 網址。',
};

export default zhTW;
