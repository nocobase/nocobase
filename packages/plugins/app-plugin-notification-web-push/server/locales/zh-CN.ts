import type { WebPushServerResource } from './en-US.js';

const zhCN: WebPushServerResource = {
  testNotification: '测试通知',
  'issues.runtimeLink': '运行配置 › 浏览器推送',
  'issues.unconfigured':
    '尚未设置 VAPID 私钥，不会发送任何推送。请在{{link}}中生成；也可以设置 WEB_PUSH_PRIVATE_KEY 后重启。',
  'summary.privateKey': 'VAPID 私钥',
  'summary.contact': '联系方式',
  'summary.proxy': '代理',
  'settings.title': '浏览器推送',
  'issues.placeholderContact':
    '推送联系方式仍为 example.com。请在{{link}}中设为你会查看的 mailto: 地址或 https:// 网址。',
  'errors.expired.summary': '该浏览器的推送订阅已失效',
  'errors.expired.action':
    '请让接收人在该浏览器中打开本应用，并重新开启浏览器通知。',
  'errors.deviceOff.summary': '该设备已暂停或移除浏览器通知',
  'errors.deviceOff.action': '请让接收人在自己的通知设置中重新开启浏览器通知。',
  'errors.keyChanged.summary': '该浏览器的订阅早于推送密钥的变更',
  'errors.keyChanged.action':
    '请让接收人在该浏览器中打开一次本应用，订阅会自动更新。',
  'errors.notConfigured.summary': '浏览器推送未设置 VAPID 私钥',
  'errors.notConfigured.action':
    '请在运行配置中生成 VAPID 私钥，然后让接收人开启浏览器通知。',
  'errors.authRejected.summary': '推送服务拒绝了 VAPID 密钥或联系方式',
  'errors.authRejected.action':
    '请检查 VAPID 私钥，并将联系方式设为你会查看的 mailto: 地址或 https:// 网址。',
  'errors.rateLimited.summary': '推送服务限制了发送频率',
  'errors.rateLimited.action': '请稍后重试，并减少发往同一设备的通知。',
  'errors.contentInvalid.summary': '推送服务不接受该内容或链接',
  'errors.contentInvalid.action':
    '请缩短通知内容，并确认链接指向本应用的页面。',
  'errors.unreachable.summary': '无法连接推送服务',
  'errors.unreachable.action':
    '请确认服务器能通过 HTTPS 访问浏览器的推送服务。如果需要代理，请设置 WEB_PUSH_PROXY_URL。',
  'errors.rejected.summary': '推送服务没有接受该通知',
  'errors.rejected.action':
    '请稍后重试。如果持续失败，请让接收人关闭浏览器通知后重新开启。',
};

export default zhCN;
