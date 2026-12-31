import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  'push.deviceCount': '已登記 {{total}} 台 · 已啟用 {{active}} 台',
  'push.active': '已啟用',
  'push.paused': '已暫停',
  'push.pause': '暫停',
  'push.resume': '恢復',
  'push.title': '接收推播的裝置',
  'push.name': '裝置名稱',
  'push.empty': '沒有已訂閱的裝置',
  'push.unavailable':
    '尚未設定推播。請聯絡管理員設定 VAPID 和機密資料加密金鑰。',
  'push.current': '此裝置',
  'push.more': '裝置操作',
  'push.remove': '移除',
  'push.removeTitle': '要移除裝置「{{name}}」嗎？',
  'push.removeHint': '此裝置將停止接收推播通知。您可以從該裝置再次訂閱。',
  'push.cancel': '取消',
  'push.saved': '已儲存裝置設定',
  'push.saving': '正在儲存裝置設定',
  'push.testSent': '推播服務已接受測試通知',
  'push.invalid': '瀏覽器傳回的訂閱資訊無效，請重新訂閱。',
  'push.endpoint': '伺服器暫不支援此瀏覽器使用的推播服務。',
  'push.owned': '此瀏覽器的訂閱屬於另一個帳號。請先從原帳號移除，再重新訂閱。',
  'push.browserFailed':
    '瀏覽器無法建立推播訂閱。請檢查瀏覽器的通知設定和網路連線。',
  'push.expired': '此裝置訂閱已過期或已被移除，請在該裝置上重新訂閱。',
  'push.testPaused': '請先恢復此裝置的推播，再傳送測試通知。',
  'push.testLimited': '兩次測試通知之間請間隔 30 秒。',
  'push.testNetwork':
    '伺服器無法連線至推播服務。請聯絡管理員檢查網路和 Web Push 代理。',
  'push.testGatewayAuth':
    '推播服務拒絕了伺服器的憑證。請聯絡管理員檢查 VAPID 金鑰。',
  'push.testGatewayLimited': '推播服務限制了請求頻率，請稍後再試。',
  'push.testGateway': '推播服務目前無法接受測試通知，請稍後再試。',
  'push.deviceLimit':
    '裝置數量已達上限。請先移除不再使用的裝置，然後再試一次。',
  'push.failed': '無法更新推播通知。請再試一次。',
  'push.loadingFailed': '無法載入裝置。請再試一次。',
  'push.retry': '重試',
  'push.description':
    '在要接收瀏覽器推播的裝置上分別開啟。開啟後，應用程式關閉時也能收到提醒。',
  'push.subscribe': '在這台裝置上開啟推播',
  'push.test': '傳送測試',
  'push.emptyHint': '在上方開啟這台裝置，或在其他裝置上打開本頁開啟。',
  'push.nameHint': '名稱留空時使用瀏覽器和系統名稱',
  'push.subscribed': '這台裝置已開啟推播',
  'push.removed': '裝置已移除',
  'push.subscribedAt': '訂閱於 {{date}}',
  'push.emptyBlocked': '允許通知後即可在這台裝置上開啟推播。',
  'push.recheck': '重新檢測',
  'push.blocked.unconfigured.title': '尚未設定推播',
  'push.blocked.unconfigured.hint':
    '請聯絡管理員在 config.yml 中設定瀏覽器推播管道（VAPID 和機密資料加密金鑰）。',
  'push.blocked.unsupported.title': '此瀏覽器無法接收推播',
  'push.blocked.unsupported.hint':
    '推播需要 HTTPS 和支援 Web Push 的瀏覽器。請透過 HTTPS 在較新的瀏覽器中打開本頁。',
  'push.blocked.ios.title': '請先把應用程式加入主畫面',
  'push.blocked.ios.hint':
    'iPhone / iPad（iOS 16.4 以上）：在 Safari 的分享選單中選擇「加入主畫面」，再從主畫面圖示打開應用程式後開啟推播。',
  'push.blocked.denied.title': '這個瀏覽器已封鎖通知',
  'push.blocked.denied.hint':
    '請在瀏覽器的網站設定中允許通知，然後重新整理頁面。iPhone / iPad 需要先把應用程式加入主畫面，再從主畫面打開。',
  'push.status.unavailable': '無法使用',
  'push.status.unavailableDetail': '管理員尚未設定推播',
  'push.status.denied': '此瀏覽器已封鎖通知',
  'push.status.unsupported': '此瀏覽器無法接收推播',
  'push.status.otherDevices': '不影響其他已開啟推播的裝置',
  'push.status.active': '{{n}} 台裝置已開啟',
  'push.status.none': '還沒有開啟的裝置',
  'push.status.thisDevice': '包括這台裝置',
  'push.status.notThisDevice': '這台裝置未開啟',
  'push.status.notOnThisBrowser': '此瀏覽器收不到',
  'channelType.title': '瀏覽器推播',
  'channelType.testHint':
    '傳一則測試通知到您開啟推播的瀏覽器。請先在個人設定 › 通知中開啟。',
};

export default zhTW;
