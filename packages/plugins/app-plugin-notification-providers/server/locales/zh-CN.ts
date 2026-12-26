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
      '未设置加签密钥。钉钉机器人开启「加签」后，会拒绝没有有效签名的请求：请把 secret 设为机器人的加签密钥，或改用关键词、IP 白名单保护机器人。',
    smsNoPhoneDirectory:
      '没有可用的用户手机号来源：需要启用验证插件，由它提供用户已验证的手机号。在此之前只能发往消息里写明的手机号，不能测试。',
    smsNoNotificationTemplate:
      '没有名为 notification 的模板。请在 templates 中添加一个使用 title 和 body 变量的模板，才能给用户发通知和测试此渠道。',
  },
  errors: {
    channelsLink: '通知渠道',
    sms: {
      signatureInvalid: {
        summary: '短信签名不存在或未通过审核',
        action:
          '请在短信服务商控制台确认签名已通过审核，并在渠道中填写与控制台完全一致的签名。',
      },
      templateInvalid: {
        summary: '短信模板不存在或未通过审核',
        action:
          '请在短信服务商控制台确认模板已通过审核且属于当前账号，然后更正渠道中的模板 ID。',
      },
      paramsInvalid: {
        summary: '短信模板变量缺失或不符合要求',
        action:
          '请核对短信服务商控制台中的模板变量与渠道的模板参数是否一致，并检查各变量允许的长度和内容。',
      },
      invalidPhone: {
        summary: '短信服务商不接受该手机号',
        action:
          '请检查手机号和国家/地区代码。如果无误，请向短信服务商确认该号码是否被屏蔽。',
      },
      authFailed: {
        summary: '短信服务商拒绝了访问密钥',
        action:
          '请检查渠道中的访问密钥及其 Secret，并确认该密钥已启用且有发送短信的权限。',
      },
      regionNotAllowed: {
        summary: '不允许向该国家或地区发送短信',
        action:
          '请在短信服务商控制台开通该国家或地区，并使用已获准用于该地区的签名和模板。',
      },
      endpointInvalid: {
        summary: '短信接口地址有误',
        action: '请更正渠道的接口地址，或删除该项以使用服务商的默认地址。',
      },
      insufficientBalance: {
        summary: '短信账号余额不足或套餐包已用完',
        action: '请在服务商控制台充值或购买短信套餐包，然后重试投递。',
      },
      rateLimited: {
        summary: '短信服务商限制了发送频率',
        action:
          '请稍后重试。如果经常出现，请在短信服务商控制台调高发送频率限制。',
      },
      providerUnavailable: {
        summary: '无法连接短信服务商或对方没有响应',
        action:
          '请确认服务器能访问短信服务商的接口。短信可能已经发出，再次发送前请先查看服务商的发送记录。',
      },
      aborted: {
        summary: '短信请求在服务商响应前已中止',
        action: '短信可能已经发出，再次发送前请先查看短信服务商的发送记录。',
      },
      rejected: {
        summary: '短信服务商拒绝了该短信',
        action: '请在短信服务商的发送记录中查找该手机号，查看具体原因。',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: '群机器人签名校验失败',
        action: '请重新将机器人的签名密钥复制到渠道中，并确认服务器时间准确。',
      },
      keywordMissing: {
        summary: '消息中不包含群机器人设置的关键词',
        action:
          '请在机器人的安全设置中添加每条消息都会包含的关键词，或改用其他安全设置。',
      },
      ipNotAllowed: {
        summary: '服务器 IP 不在群机器人的白名单中',
        action: '请在机器人的安全设置中，将服务器的出口 IP 加入白名单。',
      },
      securityCheck: {
        summary: '消息未通过群机器人的安全设置校验',
        action: '请检查机器人安全设置中的签名密钥、关键词和 IP 白名单。',
      },
      webhookInvalid: {
        summary: 'Webhook 地址无效或群机器人已不可用',
        action:
          '请确认机器人仍在群内且已启用，然后重新将 Webhook 地址复制到渠道中。',
      },
      refused: {
        summary: '群机器人拒绝了请求',
        action: '请检查渠道中的 Webhook 地址和签名密钥。',
      },
      messageInvalid: {
        summary: '群机器人不接受该消息的格式或内容',
        action: '请缩短消息并检查格式，然后重新发送。',
      },
      rateLimited: {
        summary: '向群机器人发送消息过于频繁',
        action: '请等待一分钟后重试，并减少发往该群的消息。',
      },
      rejected: {
        summary: '群机器人服务没有接受该消息',
        action:
          '请在平台文档中查询该错误码，并检查机器人设置。如果是服务故障，请稍后重试。',
      },
      unreachable: {
        summary: '无法连接群机器人服务或对方未及时响应',
        action:
          '请检查服务器的网络、DNS、代理和防火墙，并确认能通过 HTTPS 访问 Webhook 地址。',
      },
    },
    email: {
      authFailed: {
        summary: '邮件服务器拒绝了用户名或密码',
        action:
          '请检查发件服务的用户名和密码。部分邮箱需要使用授权码，或先在邮箱设置中开启 SMTP。',
      },
      connectionFailed: {
        summary: '无法连接邮件服务器',
        action:
          '请检查 SMTP 主机、端口和 TLS 设置（465 端口使用 TLS，587 端口通常不使用），并确认防火墙允许该连接。',
      },
      timeout: {
        summary: '邮件服务器未及时响应',
        action:
          '请检查 SMTP 主机、端口和 TLS 设置。常见原因是端口被拦截或 TLS 设置有误。',
      },
      tlsFailed: {
        summary: '与邮件服务器建立安全连接失败',
        action:
          '请确认 TLS 设置与端口匹配，且邮件服务器的证书对该 SMTP 主机有效。',
      },
      hostNotFound: {
        summary: '找不到邮件服务器的主机名',
        action: '请检查 SMTP 主机的拼写和服务器的 DNS 设置。',
      },
      addressRefused: {
        summary: '邮件服务器拒绝了发件人或收件人地址',
        action: '请确认收件人存在，且发件地址属于登录账号或已验证的域名。',
      },
      contentRefused: {
        summary: '邮件服务拒绝了邮件内容',
        action:
          '请检查邮件的大小、链接和附件，以及邮件服务是否将其判定为垃圾邮件。',
      },
      resendKeyInvalid: {
        summary: 'Resend 拒绝了 API 密钥',
        action:
          '请在 Resend 中创建具有发送权限的 API 密钥，并填写到发件服务设置中。',
      },
      resendDomain: {
        summary: 'Resend 拒绝了发件地址或邮件',
        action:
          '请在 Resend 中验证发件域名，并使用该域名下的发件地址。验证域名前，Resend 只能发送到你自己的邮箱。',
      },
      quotaExceeded: {
        summary: 'Resend 发送额度已用完',
        action: '请等待额度重置，或在 Resend 中升级套餐。',
      },
      rateLimited: {
        summary: '同时发送的邮件过多',
        action:
          '请稍后重试。如果经常出现，请提高邮件服务的发送上限，或分批发送大量邮件。',
      },
      resendUnreachable: {
        summary: '无法连接 Resend',
        action:
          '请确认服务器能通过当前网络、代理和防火墙访问 https://api.resend.com。',
      },
      unavailable: {
        summary: '邮件服务不可用或拒绝了该邮件',
        action: '请查看邮件服务的运行状态，稍后重试。',
      },
    },
  },
};

export default zhCN;
