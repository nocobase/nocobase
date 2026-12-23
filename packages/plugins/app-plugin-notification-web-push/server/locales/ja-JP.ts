import type { WebPushServerResource } from './en-US.js';

const jaJP: WebPushServerResource = {
  testNotification: 'テスト通知',
  'issues.runtimeLink': '実行設定 › ブラウザープッシュ',
  'issues.unconfigured':
    'VAPID 秘密鍵が設定されていないため、プッシュは送信されません。{{link}}で生成するか、WEB_PUSH_PRIVATE_KEY を設定して再起動してください。',
  'summary.privateKey': 'VAPID 秘密鍵',
  'summary.contact': '連絡先',
  'summary.proxy': 'プロキシ',
  'settings.title': 'ブラウザープッシュ',
  'issues.placeholderContact':
    'プッシュの連絡先がまだ example.com のままです。{{link}}で、受信確認できる mailto: アドレスまたは https:// URL を設定してください。',
};

export default jaJP;
