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
  'errors.expired.summary': 'このブラウザーのプッシュ購読は期限切れです',
  'errors.expired.action':
    '受信者に、そのブラウザーでこのアプリケーションを開き、ブラウザー通知をもう一度オンにするよう依頼してください。',
  'errors.deviceOff.summary':
    'このデバイスのブラウザー通知は一時停止または削除されています',
  'errors.deviceOff.action':
    '受信者に、自分の通知設定でブラウザー通知をもう一度オンにするよう依頼してください。',
  'errors.keyChanged.summary':
    'このブラウザーの購読はプッシュ鍵の変更前のものです',
  'errors.keyChanged.action':
    '受信者に、そのブラウザーでこのアプリケーションを一度開くよう依頼してください。購読が更新されます。',
  'errors.notConfigured.summary':
    'ブラウザープッシュの VAPID 秘密鍵が設定されていません',
  'errors.notConfigured.action':
    '実行設定で VAPID 秘密鍵を生成し、受信者にブラウザー通知をオンにするよう依頼してください。',
  'errors.authRejected.summary':
    'プッシュサービスが VAPID 鍵または連絡先を拒否しました',
  'errors.authRejected.action':
    'VAPID 秘密鍵を確認し、連絡先には確認できる mailto: アドレスまたは https:// の URL を設定してください。',
  'errors.rateLimited.summary': 'プッシュサービスが送信頻度を制限しました',
  'errors.rateLimited.action':
    'しばらく待ってから再試行し、同じデバイスへの通知を減らしてください。',
  'errors.contentInvalid.summary':
    'プッシュサービスが内容またはリンクを受け付けませんでした',
  'errors.contentInvalid.action':
    '通知を短くし、リンクがこのアプリケーションのページを開くことを確認してください。',
  'errors.unreachable.summary': 'プッシュサービスに接続できませんでした',
  'errors.unreachable.action':
    'サーバーからブラウザーのプッシュサービスに HTTPS で接続できることを確認してください。プロキシが必要な場合は WEB_PUSH_PROXY_URL を設定してください。',
  'errors.rejected.summary': 'プッシュサービスが通知を受け付けませんでした',
  'errors.rejected.action':
    '後で再試行してください。失敗が続く場合は、受信者にブラウザー通知を一度オフにしてからオンにするよう依頼してください。',
};

export default jaJP;
