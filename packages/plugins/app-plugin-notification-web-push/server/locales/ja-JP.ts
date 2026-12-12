import type { WebPushServerResource } from './en-US.js';

const jaJP: WebPushServerResource = {
  testNotification: 'テスト通知',
  'issues.unconfigured':
    'VAPID 秘密鍵が設定されていないため、プッシュは送信されません。WEB_PUSH_PRIVATE_KEY（push.privateKey）に固定の鍵を設定して再起動してください。',
  'issues.keyStore':
    'シークレットストアが準備できていないため、ブラウザーの購読を保存・読み取りできません。SECRETS_KEYS（secrets.keys）を設定して再起動してください。',
  'summary.privateKey': 'VAPID 秘密鍵',
  'summary.keyStore': '購読の暗号化',
  'summary.contact': '連絡先',
  'summary.proxy': 'プロキシ',
  'issues.placeholderContact':
    'プッシュの連絡先がまだ example.com です。WEB_PUSH_CONTACT（push.contact）を確認できる mailto: アドレスか https:// URL に設定してください。',
};

export default jaJP;
