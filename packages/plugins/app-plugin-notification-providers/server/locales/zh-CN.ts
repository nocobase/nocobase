import type { NotificationProvidersResource } from './en-US.js';

const zhCN: NotificationProvidersResource = {
  providers: {
    email: '邮件',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: '飞书群机器人',
    dingtalkWebhook: '钉钉群机器人',
    wecomWebhook: '企微群机器人',
    sms: '短信',
  },
  summary: {
    mailer: '发件服务',
    server: '服务器',
    encryption: '加密方式',
    username: '用户名',
    password: '密码',
    sender: '发件人',
    apiKey: 'API 密钥',
    webhook: 'Webhook 地址',
    signingSecret: '加签密钥',
    signatureVerificationSecret: '签名校验密钥',
    service: '服务商',
    signName: '短信签名',
    templates: '模板',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: '接入地址',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: '地域',
  },
  fields: {
    provider: '发件方式',
    defaultMailer: '设为默认发件服务',
    replyTo: '回复地址',
    host: 'SMTP 服务器',
    port: '端口',
    secure: '使用 TLS',
    aliyun: '阿里云短信',
    tencent: '腾讯云短信',
    notificationTemplate: '通知模板 ID',
  },
  usedBy: {
    passwordReset: '密码重置',
    emailVerification: '邮箱验证',
    invitations: '用户邀请',
  },
  issues: {
    emailOrigin:
      '请设置 app.publicOrigin 或 APP_PUBLIC_ORIGIN，以便在邮件中附上指向本应用的链接。',
    dingtalkSecret:
      '未设置加签密钥。钉钉机器人开启「加签」后，没有 secret 的消息都会被拒绝：请把 secret 设为机器人的加签密钥，或改用关键词、IP 白名单保护机器人。',
    smsNoPhoneDirectory:
      '没有可用的用户手机号来源：需要启用验证插件，由它提供用户已验证的手机号。在此之前只能发往消息里写明的手机号，不能测试。',
    smsNoNotificationTemplate:
      '没有名为 notification 的模板。请在 templates 中添加一个使用 title 和 body 变量的模板，才能给用户发通知和测试此渠道。',
  },
};

export default zhCN;
