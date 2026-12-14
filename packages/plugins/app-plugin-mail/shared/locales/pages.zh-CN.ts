import type { MailPagesResource } from './pages.en-US.js';

const pagesZhCN: MailPagesResource = {
  navigation: {
    mail: '邮件',
    mailTeam: '团队邮件',
    mailAccounts: '邮箱账号',
    mailAccountsDescription: '连接你的邮箱，管理签名、模板和标签。',
    mailSettings: '邮箱接入',
    mailSettingsDescription: '邮件服务商、各账号状态、同步日志和发送日志。',
  },
  access: {
    section: '邮件',
    team: {
      title: '团队邮件',
      description: '成员已同步的邮件，只读。',
      actions: {
        view: '查看',
        process: '处理（标记已读、星标、归档）',
      },
    },
    settings: {
      title: '邮箱接入',
      description:
        '成员可连接的邮件服务商，以及每个账号的连接、同步和发送状态。此处不显示任何邮件内容。',
      refresh: '刷新',
      retry: '重试',
      close: '关闭',
      copy: '复制',
      copied: '已复制',
      copyItem: '复制{{item}}',
      callbackUrl: 'OAuth 回调地址',
      copyCallbackUrl: '复制 OAuth 回调地址',
      howToChange: '如何修改',
      set: '已设置',
      notSet: '未设置',
      on: '已开启',
      off: '已关闭',
      clearSearch: '清除搜索',
      clearFilters: '清空筛选',
      noMatches: '没有匹配项',
      tabs: {
        providers: '服务商',
        accounts: '账号',
        syncRuns: '同步日志',
        submissions: '发送日志',
        runtime: '运行配置',
      },
      sources: {
        environment: '环境变量',
        config: 'config.yml',
        default: '默认值',
        code: '代码',
        unknown: '未知',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      alerts: {
        reauthorization_one:
          '{{count}} 个账号需要重新授权，成员重新连接前不会同步或发送',
        reauthorization_other:
          '{{count}} 个账号需要重新授权，成员重新连接前不会同步或发送',
        syncFailures_one: '近 24 小时同步失败 {{count}} 次',
        syncFailures_other: '近 24 小时同步失败 {{count}} 次',
        sendFailures_one: '近 24 小时发送失败 {{count}} 封',
        sendFailures_other: '近 24 小时发送失败 {{count}} 封',
        separator: '；',
        join: '{{items}}。',
        showAccounts: '查看账号',
        showSyncFailures: '查看同步失败',
        showSendFailures: '查看发送失败',
      },
      notes: {
        certificateCheckOff:
          '已关闭 TLS 证书校验（rejectUnauthorized: false）。仅在内网自签证书时使用，否则连接可能被中间人截获。',
        reauthorization_one: '{{count}} 个账号需要成员重新授权。',
        reauthorization_other: '{{count}} 个账号需要成员重新授权。',
        disabledWithAccounts_one:
          '已停用，{{count}} 个已连接账号暂停同步和发送。',
        disabledWithAccounts_other:
          '已停用，{{count}} 个已连接账号暂停同步和发送。',
        secretMissing: '未设置 {{secret}}，成员无法连接。',
        noPushTopic: '未设置 pushTopicName，按同步间隔检查新邮件。',
      },
      providers: {
        attention: '需关注',
        disabled: '已停用',
        accountCount_one: '{{count}} 个账号',
        accountCount_other: '{{count}} 个账号',
        reauthorization: '{{count}} 个需要重新授权',
        allHealthy: '全部正常',
        view: '查看',
        viewNamed: '查看 {{name}}',
        howTo: '如何添加或修改服务商',
        howToAdd: '如何添加服务商',
        emptyTitle: '还没有可用的邮件服务商',
        emptyDescription:
          '成员需要先有服务商，才能在 个人设置 › 邮箱账号 中连接邮箱。服务商在 config.yml 的 mail.providers 下添加，重启应用后生效。',
      },
      provider: {
        title: '服务商配置',
        description: '只读。修改请编辑 config.yml 后重启应用。',
        name: '实例标识',
        type: '类型',
        status: '状态',
        enabled: '已启用',
        source: '来源',
        accounts: '已连接账号',
        settings: '配置项',
        capabilities: '能力',
        sentCopyServer: '由邮件服务器保存',
        sentCopyClient: '由应用保存到 {{folder}}',
        noPushTopic: '未设置，按同步间隔检查新邮件',
        quotaPerUser: '每用户每分钟 {{count}} 单位',
        quotaPerProject: '每项目每分钟 {{count}} 单位',
        defaultQuota: 'Gmail 默认值',
        noSettings: '此服务商没有可显示的配置项。',
        fields: {
          imap: 'IMAP 服务器',
          smtp: 'SMTP 服务器',
          certificateCheck: '证书校验',
          sentCopy: '已发送副本',
          clientId: 'Client ID',
          clientSecret: 'Client Secret',
          pushTopic: '推送主题',
          quota: '配额',
          tenant: '租户',
          password: '密码',
          apiKey: 'API 密钥',
          secret: '密钥',
        },
      },
      guide: {
        title: '如何添加或修改服务商',
        description: '服务商和运行配置只在 config.yml 中维护，重启应用后生效。',
        configYml: 'config.yml',
        environment: '环境变量',
        prompt: '交给开发 Agent 的提示词',
        'imap-smtp': {
          step1: '查到邮件服务的 IMAP、SMTP 服务器地址、端口和加密方式。',
          step2:
            '按下方示例在 config.yml 的 mail.providers 下新增实例，重启应用。',
          step3:
            '成员在 个人设置 › 邮箱账号 中用自己的邮箱地址和密码连接，这里不保存共享密钥。',
          prompt:
            '在这个 NocoBase 3 应用中接入 IMAP / SMTP 邮件服务商：\n- 在 config.yml 的 mail.providers 下新增实例，type: imap-smtp\n- 按我们邮件服务的实际情况填写 imap、smtp 的 host、port、secure，保持证书校验开启\n- 如果 SMTP 服务器不保存已发送邮件，设置 sentCopyMode: client 和 sentFolder\n改完后检查配置能通过启动校验。',
        },
        gmail: {
          step1:
            '在 Google Cloud Console 启用 Gmail API，创建「Web 应用」类型的 OAuth 客户端。',
          step2: '把下方 OAuth 回调地址登记为「已获授权的重定向 URI」。',
          step3:
            '把 Client ID 和 Client Secret 写进环境变量，config.yml 只引用变量名，重启应用。',
          prompt:
            '在这个 NocoBase 3 应用中接入 Gmail 作为邮件服务商：\n- 在 config.yml 的 mail.providers 下新增实例 gmail，type: gmail\n- clientId、clientSecret 用环境变量 GMAIL_CLIENT_ID、GMAIL_CLIENT_SECRET 引用，不要把密钥写进仓库\n- 告诉我需要在 Google Cloud Console 登记的 OAuth 回调地址：{{callbackUrl}}\n- 如果要实时推送，说明 pushTopicName 和 mail.pushWebhookUrl 需要怎么配\n改完后检查配置能通过启动校验，并列出需要设置的环境变量。',
        },
        microsoft: {
          step1: '在 Microsoft Entra 管理中心注册应用，添加 Web 平台。',
          step2: '把下方 OAuth 回调地址登记为重定向 URI，再创建客户端密码。',
          step3:
            '把应用程序（客户端）ID 和密码写进环境变量，config.yml 只引用变量名，重启应用。',
          prompt:
            '在这个 NocoBase 3 应用中接入 Microsoft 365 作为邮件服务商：\n- 在 config.yml 的 mail.providers 下新增实例 microsoft，type: microsoft\n- clientId、clientSecret 用环境变量 MICROSOFT_CLIENT_ID、MICROSOFT_CLIENT_SECRET 引用，不要把密钥写进仓库\n- tenant 设为 common、organizations 或我们的目录（租户）ID\n- 告诉我需要在 Microsoft Entra 登记的 OAuth 回调地址：{{callbackUrl}}\n改完后检查配置能通过启动校验，并列出需要设置的环境变量。',
        },
        runtime: {
          step1:
            '运行配置直接写在 config.yml 的 mail 下，或用下方 MAIL_* 环境变量设置；环境变量优先于 config.yml。',
          step2: '推送密钥只放在环境变量里。',
          step3: '重启应用后生效。',
          prompt:
            '调整这个 NocoBase 3 应用的邮件运行配置：\n- 修改 config.yml 中 mail 下的配置，或对应的 MAIL_* 环境变量\n- MAIL_PUSH_WEBHOOK_SECRET 等密钥只放在环境变量里\n改完后检查配置能通过启动校验，并列出改了什么。',
        },
        custom: {
          step1: '{{title}} 由本应用的插件注册，配置项请查看该插件的文档。',
          step2:
            '在 config.yml 的 mail.providers 下新增实例，type: {{type}}，重启应用。',
          step3: '',
          prompt:
            '在这个 NocoBase 3 应用中接入类型为 {{type}}（{{title}}）的邮件服务商：\n- 在 config.yml 的 mail.providers 下新增实例，type: {{type}}\n- 按注册它的插件要求填写配置项，密钥放在环境变量里\n改完后检查配置能通过启动校验。',
        },
      },
      accounts: {
        filter: {
          all: '全部',
        },
        statuses: {
          active: '正常',
          reauthorizationRequired: '需要重新授权',
          connecting: '连接中',
          suspended: '已停用',
          revoked: '授权已撤销',
          removing: '正在移除',
          removalFailed: '移除失败',
        },
        provider: '服务商',
        allProviders: '全部服务商',
        search: '成员或地址',
        lastSynced: '最近同步',
        status: '状态',
        showRuns: '同步日志',
        showRunsOf: '{{address}} 的同步日志',
        noMatches: '没有符合筛选条件的账号。',
        empty: '还没有成员连接账号。',
        note: '管理员无法授权或移除成员的账号。成员需在 个人设置 › 邮箱账号 中自行重新连接。',
      },
      logs: {
        accountFilter: '账号：{{address}}',
        removeAccountFilter: '移除账号筛选',
        asOf: '截至 {{time}}，翻页不变',
        empty: '这段时间没有记录。',
        keep: '返回',
        retrySyncTitle: '重试这次同步？',
        retrySyncDescription: '将为该成员的账号重新开始一次同步。',
        retrySyncDone: '已重新开始同步。',
        cancelSyncTitle: '取消这次同步？',
        cancelSyncDescription:
          '同步会停止。已导入的邮件会保留，下次自动同步从这里继续。',
        cancelSync: '取消同步',
        cancelSyncDone: '已取消同步。',
        retrySendTitle: '重新发送这封邮件？',
        retrySendDescription: '将从该成员的账号再次把邮件交给服务商发送。',
        retryUnknownDescription:
          '无法确认服务商是否已接收第一次发送，收件人可能会收到两封。',
        retrySend: '重新发送',
        retrySendDone: '邮件已重新排队发送。',
        cancelSendTitle: '取消这次发送？',
        cancelSendDescription: '邮件不会再发送。成员仍可在发送记录中看到它。',
        cancelSend: '取消发送',
        cancelSendDone: '已取消发送。',
      },
      runtime: {
        groups: {
          sync: '同步与日志',
          oauth: 'OAuth 与回调',
          push: '实时推送与任务队列',
        },
        automaticSyncInterval: '自动同步间隔',
        automaticSyncIntervalEffect: '没有推送通知的账号检查新邮件的频率。',
        syncBatchSize: '每批同步邮件数',
        syncBatchSizeEffect:
          '批次越大，首次同步完成越快，但也更容易触发服务商的速率限制。',
        logRetention: '日志保留',
        logRetentionEffect:
          '超过此期限的已结束同步记录和发送记录会被自动删除。',
        oauthCallbackUrl: 'OAuth 回调地址',
        oauthCallbackUrlEffect: '请在 Google 或 Microsoft 开发者控制台中登记。',
        oauthReturnUrl: '授权后返回页面',
        oauthReturnUrlEffect: '连接 OAuth 账号后返回的页面。',
        pushWebhook: '推送 Webhook',
        pushWebhookEffect:
          '未配置时，Gmail 和 Microsoft 365 也按同步间隔检查新邮件。',
        pushSecret: '推送密钥',
        pushSecretEffect: '校验推送请求的共享密钥，不显示内容。',
        jobs: '后台任务',
        jobsEffect: '多实例部署需要共享队列。',
        credentialVault: '凭据存储',
        credentialVaultEffect: '已连接账号的 OAuth 令牌和密码的保存位置。',
        minutes: '{{count}} 分钟',
        days: '{{count}} 天',
        keepForever: '永久保留',
        notConfigured: '未配置',
        jobsDefault: '跟随 jobs.default',
        vaultBuiltin: '内置，保存在应用数据库中',
        vaultApplication: '由应用注册',
        readOnly:
          '只读：这些配置来自 config.yml 和 MAIL_* 环境变量，重启后生效。',
      },
    },
  },
};

export default pagesZhCN;
