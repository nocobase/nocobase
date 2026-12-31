import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  'push.deviceCount': '登録済み{{total}}台 · 有効{{active}}台',
  'push.active': '有効',
  'push.paused': '一時停止中',
  'push.pause': '一時停止',
  'push.resume': '再開',
  'push.title': 'プッシュ通知を受け取るデバイス',
  'push.name': 'デバイス名',
  'push.empty': '登録されているデバイスはありません',
  'push.unavailable':
    'プッシュが設定されていません。管理者に VAPID とシークレット暗号化キーの設定を依頼してください。',
  'push.current': 'このデバイス',
  'push.more': 'デバイスの操作',
  'push.remove': '削除',
  'push.removeTitle': 'デバイス「{{name}}」を削除しますか？',
  'push.removeHint':
    'このデバイスにはプッシュ通知が届かなくなります。同じデバイスで、もう一度プッシュをオンにできます。',
  'push.cancel': 'キャンセル',
  'push.saved': 'デバイス設定を保存しました',
  'push.saving': 'デバイス設定を保存中',
  'push.testSent': 'プッシュサービスがテスト通知を受け付けました',
  'push.invalid':
    'ブラウザーから無効な登録情報が返されました。もう一度プッシュをオンにしてください。',
  'push.endpoint':
    'このブラウザーが利用するプッシュサービスには対応していません。',
  'push.owned':
    'このブラウザーのプッシュは別のアカウントで登録されています。そのアカウントで削除してから、もう一度オンにしてください。',
  'push.browserFailed':
    'ブラウザーでプッシュ通知を登録できませんでした。通知設定とネットワーク接続を確認してください。',
  'push.expired':
    'このデバイスの登録は期限切れか、削除されています。そのデバイスで、もう一度プッシュをオンにしてください。',
  'push.testPaused':
    'このデバイスのプッシュ通知を再開してから、テスト通知を送信してください。',
  'push.testLimited': 'テスト通知を再送するには、30秒お待ちください。',
  'push.testNetwork':
    'サーバーからプッシュサービスに接続できません。管理者にネットワークと Web Push プロキシの確認を依頼してください。',
  'push.testGatewayAuth':
    'プッシュサービスがサーバーの認証情報を拒否しました。管理者に VAPID キーの確認を依頼してください。',
  'push.testGatewayLimited':
    'プッシュサービスがリクエスト数を制限しています。しばらくしてからもう一度お試しください。',
  'push.testGateway':
    'プッシュサービスがテスト通知を受け付けられませんでした。しばらくしてからもう一度お試しください。',
  'push.deviceLimit':
    '登録できるデバイスの上限に達しました。使わなくなったデバイスを削除してから、もう一度お試しください。',
  'push.failed': 'プッシュ通知を更新できませんでした。もう一度お試しください。',
  'push.loadingFailed':
    'デバイスを読み込めませんでした。もう一度お試しください。',
  'push.retry': '再試行',
  'push.description':
    'プッシュを受け取りたいデバイスごとにオンにします。オンにすると、アプリを閉じていても通知が届きます。',
  'push.subscribe': 'このデバイスでプッシュをオンにする',
  'push.test': 'テスト送信',
  'push.emptyHint':
    '上でこのデバイスをオンにするか、ほかのデバイスでこのページを開いてオンにしてください。',
  'push.nameHint': '名前を空欄にするとブラウザーとシステムの名前を使います',
  'push.subscribed': 'このデバイスでプッシュをオンにしました',
  'push.removed': 'デバイスを削除しました',
  'push.subscribedAt': '{{date}}に登録',
  'push.emptyBlocked':
    '通知を許可すると、このデバイスでプッシュをオンにできます。',
  'push.recheck': '再確認',
  'push.blocked.unconfigured.title': 'プッシュが設定されていません',
  'push.blocked.unconfigured.hint':
    '管理者に config.yml でブラウザープッシュのチャネル（VAPID とシークレット暗号化キー）を設定するよう依頼してください。',
  'push.blocked.unsupported.title': 'このブラウザーはプッシュを受信できません',
  'push.blocked.unsupported.hint':
    'プッシュには HTTPS と Web Push 対応ブラウザーが必要です。最新のブラウザーで HTTPS 経由でこのページを開いてください。',
  'push.blocked.ios.title': '先にアプリをホーム画面に追加してください',
  'push.blocked.ios.hint':
    'iPhone / iPad（iOS 16.4 以降）では、Safari の共有メニューで「ホーム画面に追加」を選び、ホーム画面のアイコンからアプリを開いてプッシュをオンにしてください。',
  'push.blocked.denied.title': 'このブラウザーは通知をブロックしています',
  'push.blocked.denied.hint':
    'ブラウザーのサイト設定で通知を許可してから、ページを再読み込みしてください。iPhone / iPad では先にアプリをホーム画面に追加し、そこから開いてください。',
  'push.status.unavailable': '利用不可',
  'push.status.unavailableDetail': '管理者がプッシュを設定していません',
  'push.status.denied': 'このブラウザーは通知をブロック中',
  'push.status.unsupported': 'このブラウザーはプッシュ非対応',
  'push.status.otherDevices':
    'プッシュをオンにしたほかのデバイスには影響しません',
  'push.status.active': '{{n}}台のデバイスでオン',
  'push.status.none': 'オンのデバイスはまだありません',
  'push.status.thisDevice': 'このデバイスを含む',
  'push.status.notThisDevice': 'このデバイスはオフ',
  'push.status.notOnThisBrowser': 'このブラウザーでは受信不可',
  'channelType.title': 'ブラウザープッシュ',
  'channelType.testHint':
    'プッシュをオンにしたブラウザーにテスト通知を送ります。先に個人設定 › 通知でオンにしてください。',
};

export default jaJP;
