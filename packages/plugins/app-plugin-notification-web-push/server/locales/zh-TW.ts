import type { WebPushServerResource } from './en-US.js';

const zhTW: WebPushServerResource = {
  testNotification: '測試通知',
  'issues.unconfigured':
    '尚未設定 VAPID 私鑰，不會傳送任何推播。請將 WEB_PUSH_PRIVATE_KEY（push.privateKey）設為固定的金鑰後重新啟動。',
  'issues.keyStore':
    '金鑰儲存尚未就緒，無法儲存或讀取瀏覽器訂閱。請設定 SECRETS_KEYS（secrets.keys）後重新啟動。',
  'summary.privateKey': 'VAPID 私鑰',
  'summary.keyStore': '訂閱加密',
  'summary.contact': '聯絡方式',
  'summary.proxy': '代理',
  'issues.placeholderContact':
    '推播聯絡方式仍為 example.com。請將 WEB_PUSH_CONTACT（push.contact）設為你會查看的 mailto: 地址或 https:// 網址。',
};

export default zhTW;
