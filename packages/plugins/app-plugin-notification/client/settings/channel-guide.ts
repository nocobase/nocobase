/**
 * What the channel guide shows for each channel type: an example of its `config.yml` entry and the settings a
 * development agent has to fill in. YAML values are literal, so credentials are left to the application's environment
 * mapping (`server/config/notification.ts`), which the comments and the agent prompt name.
 */
export interface ChannelGuideEntry {
  readonly yaml: string;
  readonly fields: string;
}

/** Types the guide does not offer: the built-in inbox, and email services covered by `type: email` with `mailers`. */
export const GUIDE_HIDDEN_TYPES: ReadonlySet<string> = new Set([
  'in-app',
  'smtp',
  'resend',
]);

export const CHANNEL_GUIDES: Readonly<Record<string, ChannelGuideEntry>> = {
  email: {
    yaml: `mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 465
    secure: true
    auth:
      user: notify@example.com
      # pass: mapped from SMTP_PASSWORD in server/config
    from: notify@example.com
notification:
  channels:
    system-email:
      type: email
      mailer: system`,
    fields:
      'notification.channels · type: email · mailer; mailers.<name> · provider · host · port · secure · auth.user · auth.pass (secret) · from',
  },
  'feishu-webhook': {
    yaml: `notification:
  channels:
    ops-feishu:
      type: feishu-webhook
      # Map both from the deployment environment in server/config:
      # webhookUrl ← FEISHU_WEBHOOK_URL
      #   https://open.feishu.cn/open-apis/bot/v2/hook/…
      # secret ← FEISHU_WEBHOOK_SECRET (the robot's signing secret)`,
    fields:
      'notification.channels · type: feishu-webhook · webhookUrl (secret, https://open.feishu.cn or open.larksuite.com) · secret (signing secret)',
  },
  'dingtalk-webhook': {
    yaml: `notification:
  channels:
    alert-dingtalk:
      type: dingtalk-webhook
      # Map both from the deployment environment in server/config:
      # webhookUrl ← DINGTALK_WEBHOOK_URL
      #   https://oapi.dingtalk.com/robot/send?access_token=…
      # secret ← DINGTALK_WEBHOOK_SECRET (required when the robot signs)`,
    fields:
      'notification.channels · type: dingtalk-webhook · webhookUrl (secret, https://oapi.dingtalk.com) · secret (signing secret, required when the robot uses signing)',
  },
  'wecom-webhook': {
    yaml: `notification:
  channels:
    team-wecom:
      type: wecom-webhook
      # Map it from the deployment environment in server/config:
      # webhookUrl ← WECOM_WEBHOOK_URL
      #   https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=…`,
    fields:
      'notification.channels · type: wecom-webhook · webhookUrl (secret, https://qyapi.weixin.qq.com)',
  },
  sms: {
    yaml: `notification:
  channels:
    system-sms:
      type: sms
      service: aliyun          # or tencent
      signName: NocoBase
      templates:
        notification:          # notify() and the test use it
          templateId: SMS_000000
          params:              # provider variable: message variable
            title: title
            body: body
        code:
          templateId: SMS_000001
      # Aliyun, mapped from the environment in server/config:
      # aliyun.accessKeyId ← SMS_ALIYUN_ACCESS_KEY_ID
      # aliyun.accessKeySecret ← SMS_ALIYUN_ACCESS_KEY_SECRET
      # Tencent Cloud instead:
      # tencent.sdkAppId: "1400000000"
      # tencent.region: ap-guangzhou
      # tencent.secretId ← SMS_TENCENT_SECRET_ID
      # tencent.secretKey ← SMS_TENCENT_SECRET_KEY`,
    fields:
      'notification.channels · type: sms · service (aliyun or tencent) · signName · templates.<name>.templateId · templates.<name>.params (a notification template takes the title and body variables) · aliyun.accessKeyId and aliyun.accessKeySecret, or tencent.sdkAppId, tencent.region, tencent.secretId and tencent.secretKey (secrets)',
  },
  'web-push': {
    yaml: `notification:
  channels:
    webPush:
      type: web-push
# The VAPID private key comes from WEB_PUSH_PRIVATE_KEY,
# the contact from WEB_PUSH_CONTACT (mailto: or https:),
# and an optional proxy from WEB_PUSH_PROXY_URL.`,
    fields:
      'notification.channels · type: web-push · WEB_PUSH_PRIVATE_KEY (secret) · WEB_PUSH_CONTACT · WEB_PUSH_PROXY_URL (optional)',
  },
};

export const RETRY_GUIDE: ChannelGuideEntry = {
  yaml: `notification:
  retry:
    maxAttempts: 3      # including the first attempt
    intervalMs: 30000`,
  fields: 'notification.retry.maxAttempts · notification.retry.intervalMs',
};

/** The guide of a type no entry describes: its `type`, and its settings from the plugin that provides it. */
export function genericGuide(type: string): ChannelGuideEntry {
  return {
    yaml: `notification:
  channels:
    my-channel:
      type: ${type}
      # Its settings: see the plugin that provides this type.`,
    fields: `notification.channels · type: ${type}`,
  };
}
