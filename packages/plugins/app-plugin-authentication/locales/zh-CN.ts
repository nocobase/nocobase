import type { AuditLocaleResource } from './en-US.js';

const zhCN: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: '登录',
      signInWithEmail: '使用邮箱登录',
      signInWithUsername: '使用用户名登录',
      signUp: '注册',
      signOut: '退出登录',
      changePassword: '修改密码',
      resetPassword: '重置密码',
      updateProfile: '更新个人资料',
      createApiKey: '创建 API 密钥',
      revokeApiKey: '撤销 API 密钥',
      signInWithProvider: '使用第三方账号登录',
      requestPasswordReset: '申请重置密码',
      changeEmail: '修改邮箱',
      deleteAccount: '删除账号',
      revokeSessions: '撤销会话',
      linkAccount: '关联账号',
      unlinkAccount: '解除账号关联',
      deviceAuthorization: '授权设备',
      twoFactor: '两步验证',
      passkey: '通行密钥',
      testAuthenticator: '测试认证器',
    },
  },
  authenticators: {
    types: {
      username: '用户名登录',
      deviceAuthorization: '命令行登录',
      bearer: 'Bearer 令牌',
      twoFactor: '两步验证',
      social: '社交登录',
      oidc: '单点登录（OIDC）',
    },
    fields: {
      verificationUri: '批准页面',
      verificationUriHint: '用户批准登录的页面，例如 /device。',
      expiresIn: '验证码有效期',
      expiresInHint: '验证码可以批准的时长，例如 10m。',
      interval: '轮询间隔',
      intervalHint: '命令行查询结果的间隔，例如 5s。',
      clientIds: '允许的客户端',
      clientIdsHint: '可以发起登录的命令行客户端。留空时为 nocobase-cli。',
      provider: '提供方',
      clientId: '客户端 ID',
      clientSecret: '客户端密钥',
      tenantId: '租户 ID',
      tenantIdHint: '仅用于 Microsoft：允许登录的 Entra ID 租户。',
      signUp: '未知账号',
      signUpHint:
        '使用尚未关联的外部账号登录时，自动创建用户，或仅允许已有用户登录。',
      label: '登录页名称',
      labelHint: '登录按钮上的文字。留空时使用认证器名称。',
      socialLabelHint: '登录按钮上的文字。留空时使用提供方名称，如 GitHub。',
      discoveryUrl: '发现地址',
      discoveryUrlHint:
        '提供方的 OpenID Connect 配置地址，其他地址会自动获取。',
      authorizationUrl: '授权地址',
      authorizationUrlHint:
        '仅用于没有发现地址的提供方，需要同时填写令牌地址。',
      tokenUrl: '令牌地址',
      userInfoUrl: '用户信息地址',
      scopes: '授权范围',
      scopesHint: '应用向提供方申请的范围。留空时为 openid、profile 和 email。',
      pkce: 'PKCE',
      pkceHint: '防止登录授权码被他人使用。仅在提供方不支持时关闭。',
      issuer: '验证器中显示的名称',
      issuerHint:
        '用户在 Google Authenticator、1Password 等 App 里看到的名称。留空时为 NocoBase。',
      trustDeviceDays: '信任设备时长（天）',
      trustDeviceDaysHint:
        '0 到 365。在此期间，受信任的设备登录时不再要求验证码；0 表示每次登录都验证。',
    },
    signUp: {
      create: '创建用户',
      existing: '仅允许已有用户登录',
    },
    hints: {
      callbackUrl: '回调地址',
      savedNotInUse: '已保存，但未生效：{{message}}',
      shadowed: '环境变量固定了当前值：{{paths}}。移除该变量后才能在此修改。',
    },
    usedBy: {
      notificationChannel: '通知渠道：{{name}}',
      userSync: '用户同步：{{name}}',
    },
    test: {
      connected: '连接正常。',
      failed: '连接失败。',
      unreachable: '无法连接到提供方。请检查地址和网络。',
      discoveryInvalid:
        '该地址没有返回有效的 OpenID Connect 配置。请检查发现地址。',
      credentialsRejected: '提供方拒绝了客户端 ID 或客户端密钥。',
      tokenEndpointFailed: '提供方的令牌地址没有正常响应。请检查令牌地址。',
    },
    problems: {
      duration: '{{label}}必须是时长，例如 30s、10m 或 1h。',
      trustDeviceDays: '{{label}}必须是 0 到 365 之间的整数。',
    },
    errors: {
      readOnly: '此应用无法在运行时修改配置。',
      notFound: '没有名为 {{name}} 的认证器。',
      nameTaken: '名称 {{name}} 已被使用，请换一个。',
      typeUnknown: '此应用没有插件提供认证器类型 {{type}}。',
      singletonExists: '此类型只允许一个认证器，{{name}} 已经存在。',
      notRestorable: '{{name}} 是在此处添加的，没有可以恢复的部署定义。',
      notDeletable: '{{name}} 由部署配置定义，不能删除。可以将其停用。',
      inUse: '{{name}} 正在使用中：{{labels}}。请先在那里换用其他认证器。',
      identityChange:
        '此修改可能导致 {{total}} 个已关联账号无法登录。请确认后继续。',
      identityChangeUsedBy:
        '此修改可能导致使用该认证器的同步来源无法同步：{{names}}。请确认后继续。',
      identityChangeLinkedAndUsedBy:
        '此修改可能导致 {{total}} 个已关联账号无法登录，使用该认证器的同步来源无法同步：{{names}}。请确认后继续。',
      lastSignInMethod: '这是最后一种可用的登录方式，请先启用其他登录方式。',
      secretRequired:
        '地址指向了另一台服务器，请重新填写密钥。如果密钥由部署设置，请在部署配置中修改地址。',
      testLimited: '连接测试过于频繁，请一分钟后再试。',
      testUnsupported: '类型为 {{type}} 的认证器不支持连接测试。',
      invalid: '{{name}} 无法使用这些设置：{{message}}',
    },
  },
};

export default zhCN;
