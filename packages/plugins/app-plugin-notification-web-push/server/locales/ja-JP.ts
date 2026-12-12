import type { WebPushServerResource } from './en-US.js';

const jaJP: WebPushServerResource = {
  testNotification: 'テスト通知',
  'issues.unconfigured':
    'VAPID 秘密鍵が設定されていないため、プッシュは送信されません。WEB_PUSH_PRIVATE_KEY（push.privateKey）に固定の鍵を設定して再起動してください。',
  'issues.placeholderContact':
    'プッシュの連絡先がまだ example.com です。WEB_PUSH_CONTACT（push.contact）を確認できる mailto: アドレスか https:// URL に設定してください。',
};

export default jaJP;
