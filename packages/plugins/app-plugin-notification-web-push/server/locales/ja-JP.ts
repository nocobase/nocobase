import type { WebPushServerResource } from './en-US.js';

const jaJP: WebPushServerResource = {
  testNotification: 'テスト通知',
  'issues.unconfigured':
    'VAPID 秘密鍵が設定されていないため、プッシュは送信されません。「実行設定 › ブラウザープッシュ」で生成するか、WEB_PUSH_PRIVATE_KEY を設定して再起動してください。',
  'summary.privateKey': 'VAPID 秘密鍵',
  'summary.contact': '連絡先',
  'summary.proxy': 'プロキシ',
  'settings.title': 'ブラウザープッシュ',
  'settings.privateKeyEffect':
    '固定の P-256 鍵です。変更すると、すべてのブラウザーでプッシュを再度オンにする必要があります。',
  'settings.contactEffect':
    'プッシュサービスが連絡に使う mailto: アドレスまたは https:// URL です。',
  'issues.placeholderContact':
    'プッシュの連絡先がまだ example.com のままです。「実行設定 › ブラウザープッシュ」で、確認している mailto: アドレスまたは https:// URL を設定してください。',
};

export default jaJP;
