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
};

export default zhCN;
