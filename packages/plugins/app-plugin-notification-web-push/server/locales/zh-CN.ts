import type { WebPushServerResource } from './en-US.js';

const zhCN: WebPushServerResource = {
  testNotification: '测试通知',
  'issues.unconfigured':
    '尚未设置 VAPID 私钥，不会发送任何推送。请将 WEB_PUSH_PRIVATE_KEY（push.privateKey）设为固定的密钥后重启。',
  'issues.keyStore':
    '密钥存储尚未就绪，无法保存或读取浏览器订阅。请设置 SECRETS_KEYS（secrets.keys）后重启。',
  'summary.privateKey': 'VAPID 私钥',
  'summary.keyStore': '订阅加密',
  'summary.contact': '联系方式',
  'summary.proxy': '代理',
  'issues.placeholderContact':
    '推送联系方式仍为 example.com。请将 WEB_PUSH_CONTACT（push.contact）设为你会查看的 mailto: 地址或 https:// 网址。',
};

export default zhCN;
