import type { WebPushServerResource } from './en-US.js';

const zhTW: WebPushServerResource = {
  testNotification: '測試通知',
  'issues.unconfigured':
    '尚未設定 VAPID 私鑰，不會傳送任何推播。請在「執行設定 › 瀏覽器推播」中產生，或設定 WEB_PUSH_PRIVATE_KEY，然後重新啟動。',
  'summary.privateKey': 'VAPID 私鑰',
  'summary.contact': '聯絡方式',
  'summary.proxy': '代理',
  'settings.title': '瀏覽器推播',
  'settings.privateKeyEffect':
    '固定的 P-256 私鑰。更換後，所有瀏覽器都需要重新開啟推播。',
  'settings.contactEffect':
    '推播服務可用來聯絡你的 mailto: 地址或 https:// 網址。',
  'issues.placeholderContact':
    '推播聯絡方式仍為 example.com。請在「執行設定 › 瀏覽器推播」中設為你會查看的 mailto: 地址或 https:// 網址。',
};

export default zhTW;
