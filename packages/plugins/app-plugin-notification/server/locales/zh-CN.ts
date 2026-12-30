import type { NotificationServerResource } from './en-US.js';

const zhCN: NotificationServerResource = {
  errors: {
    invalidTemplate: '模板含有未知变量或格式错误。',
    templateChanged: '模板已更改，请重新加载后保存。',
    logNotFound: '未找到通知日志。',
    kindNotFound: '未找到通知模板。',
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
      '“{{name}}”渠道已停用或无法启动。请检查它的配置和服务器日志。',
    deliveryChannelUnavailable:
      '这条投递的渠道已停用或无法启动，暂时不能重试。',
    rateLimited: '请求过于频繁，请在 {{retryAfterSeconds}} 秒后重试。',
    settingsReadOnly: '此应用的配置不能在这里修改。',
    settingInvalid: '“{{field}}”的值无效。',
    settingRequired: '请填写“{{field}}”。',
    channelEntryTaken: '已有名为“{{name}}”的发件服务，请换一个名称。',
    channelEntryInUse:
      '“{{entry}}”仍被以下功能使用：{{users}}，不能删除该渠道。请先让它们改用其他发件服务。',
    channelNameTaken: '已有名为“{{name}}”的渠道。',
    channelNotDeletable:
      '“{{name}}”渠道来自 config.yml 或应用代码，只能停用，不能删除。',
    smtpConfigLoadFailed:
      '当前配置加载失败，暂时不能修改邮件服务器。请检查服务器日志，修复配置后再试。',
    settingsChanged: '打开后配置已被修改。已加载最新的值，请确认后重新保存。',
    settingsStoreDisabled: '此应用已关闭在页面上保存配置。',
    settingsSecretsUnavailable:
      '应用暂时无法保存密钥类配置，这个值不能在这里保存。请在 config.yml 或环境变量中设置。',
    settingsLocked: '这个值由 config.yml 或环境变量设置，不能在这里修改。',
    settingsRejected: '配置未能保存。',
  },
  audit: {
    previewTemplate: '预览通知模板',
    updateKindTemplate: '修改通知模板文案',
    resetTemplate: '恢复通知模板的内置文案',
  },
  test: {
    title: '测试通知',
    body: '这是从「系统设置 › 通知」为“{{channel}}”渠道发送的测试。',
  },
  authorization: {
    section: '消息',
    title: '通知',
    read: '查看',
    manage: '管理',
    configure: '配置',
  },
  channelIssues: {
    unknownType:
      '没有已安装的插件提供该渠道类型。请安装提供它的插件，或更正类型。',
    startFailed: '渠道无法按当前配置启动。请检查它的配置和服务端日志。',
    restartToStart: '已保存。应用重启后渠道开始工作。',
    restartToApply: '已保存的修改在应用重启后生效。',
    restartToRemove: '已删除。应用重启后渠道才会移除。',
  },
  settings: {
    usedByChannel: '通知渠道 {{name}}',
    runtime: {
      groups: {
        delivery: '投递',
        logs: '发送记录',
        rateLimits: '频率限制',
      },
      maxAttempts: '每条投递的尝试次数',
      attemptsUnit: '次',
      retryInterval: '重试间隔',
      secondsUnit: '秒',
      jobs: '任务队列',
      retentionDays: '记录保留时间',
      retentionDaysHint:
        '系统会自动删除超过此时间的已完成通知。填 0 表示永久保留。',
      daysUnit: '天',
      pruneBatchSize: '每批删除的通知数',
      pruneBatchSizeHint: '如果清理拖慢数据库，请调低此值。',
      rateLimits: {
        channelTest: '渠道测试',
        deliveryRetry: '投递重试',
        kindPreview: '模板预览',
        preferencesUpdate: '偏好修改',
      },
    },
  },
};

export default zhCN;
