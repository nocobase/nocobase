import type { NotificationServerResource } from './en-US.js';

const zhCN: NotificationServerResource = {
  errors: {
    invalidTemplate: '模板含有未知变量或格式错误。',
    templateChanged: '模板已更改，请重新加载后保存。',
    logNotFound: '未找到通知日志。',
    kindNotFound: '未找到通知类型。',
    channelNotFound: '没有名为“{{name}}”的已启用通知渠道。',
    channelTestUnsupported: '“{{name}}”渠道不能发送测试消息。',
    channelNoRecipient: '“{{name}}”渠道没有你的收件地址或设备。',
    deliveryNotFound: '未找到投递记录。',
    deliveryNotRetryable:
      '这条投递不能重试：只有失败且渠道未改动的投递可以重试。',
    retryReasonRequired: '请填写重试原因。',
    preferenceUnknown: '这种通知没有这个渠道。',
    preferenceRequired: '这种通知总会通过这个渠道发送，不能关闭。',
    channelUnavailable:
      '“{{name}}”渠道已停用或无法启动。请检查 config.yml 中的配置和服务器日志。',
    deliveryChannelUnavailable:
      '这条投递的渠道已停用或无法启动，暂时不能重试。',
    rateLimited: '请求过于频繁，请在 {{retryAfterSeconds}} 秒后重试。',
  },
  audit: {
    updateKindTemplate: '修改通知类型文案',
  },
  test: {
    title: '测试通知',
    body: '这是从「设置 › 通知」为“{{channel}}”渠道发送的测试。',
  },
  authorization: {
    section: '消息',
    title: '通知',
    read: '查看',
    manage: '管理',
  },
  channelIssues: {
    unknownType:
      '没有已安装的插件提供该渠道类型。请安装提供它的插件，或在 config.yml 中更正类型。',
    startFailed:
      '渠道无法按当前配置启动。请检查它在 config.yml 中的设置和服务端日志。',
  },
};

export default zhCN;
