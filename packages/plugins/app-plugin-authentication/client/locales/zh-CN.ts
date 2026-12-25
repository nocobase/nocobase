import auditLabels from '../../locales/zh-CN.js';
import type { AuthenticationResource } from './en-US.js';

const zhCN: AuthenticationResource = {
  ...auditLabels,
  errors: {
    generic: '出了点问题，请重试。',
    network: '无法连接服务器，请检查网络后重试。',
    rateLimited: '尝试次数过多，请稍后再试。',
    INVALID_EMAIL_OR_PASSWORD: '邮箱或密码不正确。',
    INVALID_USERNAME_OR_PASSWORD: '用户名或密码不正确。',
    INVALID_PASSWORD: '密码不正确。',
    INVALID_EMAIL: '请输入有效的邮箱地址。',
    INVALID_USERNAME: '用户名只能包含字母、数字、下划线和点。',
    USERNAME_TOO_SHORT: '用户名太短。',
    USERNAME_TOO_LONG: '用户名太长。',
    USERNAME_IS_ALREADY_TAKEN: '这个用户名已被占用。',
    USER_ALREADY_EXISTS: '这个邮箱已经注册过账号。',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      '这个邮箱已经注册过账号，请换一个邮箱。',
    PASSWORD_TOO_SHORT: '密码太短。',
    RESET_PASSWORD_DISABLED: '未开启自助找回，请联系管理员重置密码。',
    PASSWORD_TOO_LONG: '密码太长。',
    EMAIL_NOT_VERIFIED: '请先验证邮箱再登录。',
    INVALID_TOKEN: '链接无效或已过期。',
    TOKEN_EXPIRED: '链接已过期。',
    ACCOUNT_DISABLED: '该账号已停用，请联系管理员。',
    SERVICE_ACCOUNT_NO_LOGIN: '服务账号不能登录，只能通过 API 密钥操作。',
    invalidOriginWithAddress:
      '当前访问地址未受信任。请将 config.yml 中的 app.publicOrigin 改为 {{origin}}，重启应用后重试。',
    INVALID_ORIGIN:
      '当前访问地址未受信任。请检查 config.yml 中的 app.publicOrigin，重启应用后重试。',
    FAILED_TO_UNLINK_LAST_ACCOUNT: '只剩一种登录方式时不能解绑。',
    INVALID_CSRF_ORIGIN: '请求来自其他站点，已被拒绝。请刷新页面后重试。',
    SESSION_NOT_FRESH: '为了账号安全，请退出后重新登录，再试一次。',
    ACCOUNT_NOT_FOUND: '找不到这个账号，请刷新页面后重试。',
    APP_ACCESS_DENIED: '你的账号没有访问这个应用的权限。',
    SESSION_EXPIRED: '登录已过期，请重新登录后再试。',
    SOCIAL_ACCOUNT_ALREADY_LINKED: '这个外部账号已关联到其他用户。',
    LINKED_ACCOUNT_ALREADY_EXISTS: '你已经关联过这个账号。',
    CREDENTIAL_ACCOUNT_NOT_FOUND: '你的账号还没有设置密码。',
    INVALID_CODE: '验证码不正确。请确认手机时间准确，并输入当前显示的验证码。',
    INVALID_BACKUP_CODE: '备用码不正确或已使用过。',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      '验证码错误次数过多，请重新输入密码登录。',
    ACCOUNT_TEMPORARILY_LOCKED:
      '验证码错误次数过多，账号已暂时锁定，请 15 分钟后再试。',
    INVALID_TWO_FACTOR_COOKIE: '等待时间过长，请重新输入密码登录。',
    TWO_FACTOR_NOT_ENABLED: '此账号没有开启两步验证。',
    TOTP_ALREADY_ENABLED: '两步验证已经开启，请刷新页面。',
  },
  settings: {
    title: '身份认证',
    navigationDescription: '登录方式、自助注册、找回密码和登录状态。',
    description: '登录方式、自助注册、找回密码和登录状态。',
    loadFailed: '无法加载身份认证设置。',
    retry: '重试',
    yes: '是',
    no: '否',
    source: {
      env: '环境变量',
      file: 'config.yml',
      code: '代码',
      default: '默认值',
      store: '本页设置',
    },
    columns: {
      source: '来源',
    },
    duration: {
      days_one: '{{count}} 天',
      days_other: '{{count}} 天',
      hours_one: '{{count}} 小时',
      hours_other: '{{count}} 小时',
      minutes_one: '{{count}} 分钟',
      minutes_other: '{{count}} 分钟',
      seconds_one: '{{count}} 秒',
      seconds_other: '{{count}} 秒',
    },
    tabs: {
      authenticators: '认证器',
      session: '会话与安全',
    },
    status: {
      enabled: '已开启',
      incomplete: '待补全',
      disabled: '已关闭',
      error: '未生效',
      notConfigured: '未配置',
    },
    methods: {
      missingSettings: '{{provider}} 缺少 {{settings}}',
      migration: '数据库迁移',
      password: {
        title: '账号密码',
        descriptionEmail: '邮箱 + 密码',
        description: '邮箱或用户名 + 密码',
      },
      device: {
        title: '命令行登录',
        description: '在浏览器里批准命令行工具的登录请求（/device）',
      },
      apiKey: {
        title: 'API 密钥',
        description: '程序调用接口，不经过登录页',
      },
      sso: {
        title: '企业 SSO（OIDC）',
        description: '飞书、钉钉、企业微信、Okta、Microsoft Entra ID 等',
      },
      social: {
        title: '社交账号',
        description: 'Google、GitHub、Microsoft 等',
      },
      twoFactor: {
        title: '两步验证',
        description: '登录时再输入一次验证码',
      },
      passkey: {
        title: '通行密钥',
        description: '用指纹、面容或安全密钥登录',
      },
    },
    registration: {
      title: '自助注册',
      selfSignUp: '允许自己注册',
      allowed: '允许',
      notAllowed: '不允许',
      autoSignIn: '注册后直接登录',
      requireEmailVerification: '验证邮箱',
      required: '要求',
      notRequired: '不要求',
      invite: '邀请加入',
      inviteAction: '去「用户」邀请',
      inviteLabel: '邀请链接',
      inviteValue: '在「用户」里发出',
      inviteEmail: '邀请邮件',
    },
    password: {
      username: '用户名',
      usernameValue: '{{min}}–{{max}} 位字母、数字、下划线或点，不区分大小写',
      minLength: '最短长度',
      maxLength: '最长长度',
      characters: '个字符',
    },
    reset: {
      enabled: '通过邮件找回密码',
      senderMailer: '使用发件服务 {{name}}',
      senderInline: '使用 auth.email（{{provider}}）',
      sender_legacyChannel: '使用旧版通知渠道',
      sender_custom: '应用自己的回调',
      sender_none: '没有发件服务',
      publicOrigin: '应用公开地址',
      publicOriginMissing: '未设置，重置链接无法生成',
      customLabel: '找回密码邮件',
      mailer: '发件服务',
      mailerDefault: '默认发件服务（{{name}}）',
      mailerDefaultNone: '默认发件服务',
      addMailChannel: '去「通知」添加邮件渠道',
    },
    session: {
      title: '登录状态',
      expiresIn: '保持登录',
      updateAge: '会话刷新间隔',
      updateAgeValue: '每 {{duration}}最多一次',
      storage: '保存位置',
      storage_database: '数据库',
      storage_cache: '仅缓存',
      cookieCache: 'Cookie 缓存',
      cookie: 'Cookie',
      httpsOnly: '仅 HTTPS',
      httpAndHttps: 'HTTP 和 HTTPS',
    },
    security: {
      title: '密钥与 Cookie',
      signingKeys: '签名密钥',
      keys_authSecret: '单个 auth.secret，没有版本',
      keys_authSecrets_one:
        '在 auth.secrets 中设置，当前 v{{version}}，保留 {{count}} 个旧版本',
      keys_authSecrets_other:
        '在 auth.secrets 中设置，当前 v{{version}}，保留 {{count}} 个旧版本',
      keys_secretsKeys_one:
        '由 secrets.keys 派生，当前 v{{version}}，保留 {{count}} 个旧版本',
      keys_secretsKeys_other:
        '由 secrets.keys 派生，当前 v{{version}}，保留 {{count}} 个旧版本',
      oauthTokens: '第三方令牌',
      encrypted: '加密保存',
      notEncrypted: '未加密保存',
      rateLimit: '登录频率限制',
      rateLimitEnabled: '限制请求频率',
      rateLimitWindow: '时间窗口',
      rateLimitMax: '每个窗口的请求次数',
      requests: '次',
    },
    blocked: {
      title: '这些账号不能登录',
      disabled: '已停用的用户',
      service: '服务账号',
      none: '暂无',
      count_one: '{{count}} 个',
      count_other: '{{count}} 个',
    },
    off: '已关闭',
    form: {
      unsaved: '有未保存的更改',
      discard: '放弃更改',
      save: '保存',
      saved: '设置已保存',
      savedNow: '新的登录和请求已按新设置生效。',
      shadowed: '暂未生效：环境变量 {{name}} 仍在设置它。',
      overridden: '暂未生效：部署配置仍在设置它。',
      discardTitle: '放弃未保存的更改？',
      discardDescription: '你的更改还没有保存，继续操作会丢失这些更改。',
      keepEditing: '继续编辑',
      readOnlyFrom: '此处不能修改，来源',
      unit: '单位',
      units: {
        seconds: '秒',
        minutes: '分钟',
        hours: '小时',
        days: '天',
      },
      viewOnly:
        '你可以查看这些设置，但不能修改：需要「身份认证」的「配置」权限。',
      storeDisabled:
        '应用没有开启配置存储，这些设置不能在这里保存。请在 config.yml 中修改并重启。',
      noStore: '应用运行时不能修改这些设置。请在 config.yml 中修改并重启。',
      errors: {
        range: '请输入 {{min}} 到 {{max}} 之间的整数。',
        durationRange: '请输入 {{min}} 到 {{max}} 之间的时长。',
        minAboveMax: '最短长度不能大于最长长度。',
        updateAgeAboveExpiry: '不能长于登录有效期。',
        noVerificationSender:
          '还没有能发送验证邮件的发件服务，请先添加邮件渠道。',
        noResetSender: '还没有能发送找回密码邮件的发件服务，请先添加邮件渠道。',
        invalid: '这个值没有被接受。',
        conflict:
          '别人先修改了这些设置。已加载最新的值并保留了你的输入，请核对后再保存。',
        readOnly: '这些设置不能在这里保存。',
        locked: '你修改的某项设置被部署配置锁定，不能在这里修改。',
        forbidden: '你没有修改这些设置的权限。',
        failed: '设置保存失败，请重试。',
        partial: '只保存了一部分更改。',
      },
    },
  },
  guide: {
    handOver: '交给 Agent',
    promptHint: '提示词已按本应用当前的配置填好；需要时可以先改再复制。',
    publicOriginMissing:
      '没有设置 app.publicOrigin，提示词按当前访问地址（{{origin}}）填写，请确认是正式访问域名。',
    notes: '注意',
    after: '部署后',
    passkey: {
      title: '开启通行密钥',
      description:
        '开启后，用户在「账号与安全」里添加通行密钥（指纹、面容或安全密钥）；登录页出现「使用通行密钥登录」。开启要改代码、加数据库迁移并重新部署：把下面的提示词交给你的开发 Agent（Claude Code、Codex 等，在应用代码仓库里运行）即可。本页不保存任何内容。',
      note1:
        '必须通过 HTTPS 访问（本机 localhost 除外），否则浏览器不允许使用通行密钥。',
      note2: '部署后修改域名，已添加的通行密钥都会失效。',
      after:
        '登录页出现「使用通行密钥登录」，「账号与安全」出现「通行密钥」区块。',
    },
  },
  prompt: {
    title: '提示词',
    copy: '复制提示词',
    label: '交给开发 Agent 的提示词',
    followSignIn:
      '按 nocobase-app-plugin-authentication Skill 的「Adding sign-in methods」做：',
    followPlugin:
      '按 nocobase-app-plugin-authentication Skill 的「Enabling an official Better Auth plugin」做：',
    discoveryUnknown:
      '（{{name}} 提供的 OIDC discovery 地址，以 /.well-known/openid-configuration 结尾）',
    sso: {
      intro:
        '请在这个 NocoBase 应用里开启 {{name}} 单点登录（auth.authenticators，type: oidc）。',
      add: '在 server/config/auth.ts 的 authenticators 里加 {{id}}，type 为 oidc，discoveryUrl 为 {{discovery}}，保留已有的条目。',
    },
    application: '应用名为 {{appName}}，访问地址为 {{origin}}。',
    oauth: {
      intro:
        '请在这个 NocoBase 应用里开启 {{name}} 登录。type: social 不支持 {{name}}，请在 auth.authenticators 里用 type: oidc 接入，它也支持填写 OAuth 2.0 提供方的各个端点。',
      add: '在 server/config/auth.ts 的 authenticators 里加 {{id}}，type 为 oidc，保留已有的条目。如果 {{name}} 提供 OIDC 发现地址，就填 discoveryUrl；否则按 {{name}} 的文档填写 authorizationUrl、tokenUrl、userInfoUrl，这时用户信息必须用 sub 或 id 返回账号标识，并返回邮箱。如果 {{name}} 的接口不是这样，就按 Skill 的 authenticators 参考文档中「Provide a type from the application」一节为它注册认证器类型。',
    },
    social: {
      intro:
        '请在这个 NocoBase 应用里开启 {{name}} 登录（auth.authenticators，type: social）。',
      add: '在 server/config/auth.ts 的 authenticators 里加 {{id}}，type 为 social，provider 为 {{id}}，保留已有的条目。',
    },
    custom: {
      intro:
        '请在这个 NocoBase 应用里开启 {{name}} 单点登录。{{name}} 的登录接口不符合 OIDC 标准，不能用 type: oidc 接入：请为它注册一个认证器类型，再在 auth.authenticators 里配置。',
      add: '按 Skill 的 authenticators 参考文档中「Provide a type from the application」一节，在 server/providers/{{id}}-sign-in.ts 里通过 authenticatorTypesToken 注册类型 {{type}}，并把这个 provider 加到 server/providers/index.ts。然后在 server/config/auth.ts 的 authenticators 里加 {{id}}，使用这个类型，保留已有的条目。',
      feishu:
        'Client ID 是飞书应用的 App ID，Client Secret 是 App Secret；账号按 union_id 识别。需要邮箱时，在飞书应用里开通权限 contact:user.email:readonly，并在 scopes 里申请它。',
      dingtalk:
        'Client ID 和 Client Secret 用钉钉应用的，应用要开通权限 Contact.User.Read；账号按 unionId 识别。如果只允许本组织的人登录，在 scopes 里申请 openid 和 corpid，并拒绝 corpId 不是本组织的 token。',
      wecom:
        'Client ID 是企业 ID（CorpID），Client Secret 是应用的 Secret，agentId 是应用的 AgentId；账号按 userid 识别。在企业微信管理后台，把 {{origin}} 的域名设为应用网页授权登录的回调域，并把服务器的出口 IP 加入企业可信 IP。',
    },
    credentials:
      'clientId、clientSecret 在 env 里从环境变量 {{prefix}}_CLIENT_ID、{{prefix}}_CLIENT_SECRET 映射，不要写进代码。',
    firstSignIn: {
      create: '首次登录：自动创建账号，角色同自助注册（signUp: create）。',
      existing:
        '首次登录：只允许已有账号（signUp: existing）。先在「用户」里邀请，用户在「账号与安全」里绑定 {{name}} 后才能用它登录。',
    },
    matching:
      '认证器按提供方的身份对应账号，不会按邮箱合并到已有用户，所以不用改 account.accountLinking。',
    callback:
      '回调地址是 {{callback}}，确认 app.publicOrigin 设为 {{origin}}。',
    checkProvider:
      '确认登录页出现「使用 {{name}} 登录」，「账号与安全」能绑定、解绑 {{name}}。两处都会自动列出认证器，不用改 client/plugins.ts；只有登录页还没有调用 useAuthenticatorSignInButtons() 时才需要加上。',
    testsProvider:
      '补上登录流程测试，跑通 lint、typecheck、test、build。不需要数据库迁移。',
    configIntro: '可以从这段配置开始：',
    config: {
      merge: '合并到已有的 defineAuthConfig()，保留已有的条目',
      discovery: 'A. 提供方发布了 OIDC discovery。',
      endpoints:
        'B. 普通 OAuth 2.0：改用这个条目。用户信息必须返回 sub 或 id，以及 email。',
      placeholderEmail:
        'Better Auth 要求有邮箱；以 .invalid 结尾的地址不会收到邮件。',
      authCode: '钉钉用 authCode 返回授权码，Better Auth 读取的是 code。',
      corpToken:
        '不要返回企业的 access token：Better Auth 会把它当成这个人自己的 token 保存。',
    },
    doneProvider: '完成后告诉我改了哪些文件，以及部署时要设置哪些环境变量。',
    passkey: {
      intro:
        '请在这个 NocoBase 应用里开启通行密钥（Better Auth 官方插件 passkey，在 @better-auth/passkey 包里）。',
      add: "按 better-auth 的同一版本安装 @better-auth/passkey。在 server/config/auth.ts 的 plugins 里加 @better-auth/passkey 的 passkey，rpName 为 {{appName}}，rpID（主机名）和 origin 从 app.publicOrigin 读取、不要写死；正式地址是 {{origin}}，同时把它设为 app.publicOrigin。传入 schema: { passkey: { fields: { credentialID: 'credentialId' } } }，因为蛇形列名无法还原 credentialID。在 client/config/auth.ts 里加 @better-auth/passkey/client 的 passkeyClient，保留已有插件。",
      migration:
        '按已安装版本的 passkey schema（Skill 里有 1.7.21 对应的迁移），在 database/main/migrations/ 加一个迁移，credentialID 存为 credentialId：新建 passkey 表，写好 down。不要用 better-auth 自带的 migrate 或 schema 生成。',
      account:
        '在「账号与安全」加「通行密钥」区块（扩展页面，或用 authentication({ accountSecurityComponentLoader }) 整页替换），能添加、重命名、删除通行密钥。',
      signIn: '登录页加「使用通行密钥登录」（signIn.passkey）。',
      tests:
        '确认「账号与安全」出现「通行密钥」区块、登录页出现通行密钥按钮。补上迁移测试，跑通 lint、typecheck、test、build。',
    },
    doneMethod: '完成后告诉我改了哪些文件，以及部署时要注意什么。',
  },
  sso: {
    breadcrumb: '开启单点登录或社交账号登录',
    title: '开启单点登录（OIDC）',
    socialTitle: '开启社交账号登录',
    description:
      '先在身份提供方创建应用，再把下面的提示词交给你的开发 Agent（Claude Code、Codex 等，在应用代码仓库里运行）。Client Secret 只放在部署环境变量里，不在本页输入。本页不保存任何内容。',
    provider: '身份提供方',
    presets: { feishu: '飞书', dingtalk: '钉钉', wecom: '企业微信' },
    other: '其他',
    id: '标识',
    idLocked:
      '这是 {{name}} 的标识，出现在回调地址里。要接入其他提供方，请选「其他」。',
    idHint: '出现在回调地址里，部署后不要再改，否则已绑定的账号会失效。',
    createApp: '1. 在 {{name}} 创建应用',
    copy: '复制',
    copied: '已复制',
    callbackHint:
      '把回调地址填到 {{name}} 开发者后台的重定向 URL，记下 Client ID 和 Client Secret。',
    publicOriginMissing:
      '没有设置 app.publicOrigin，回调地址按当前访问地址生成，请确认是正式访问域名。',
    firstSignIn: '2. 首次登录',
    create: '自动创建账号',
    createHint: '第一次用 {{name}} 登录时创建新用户，角色同自助注册。',
    existing: '只允许已有账号',
    existingHint:
      '先在「用户」里邀请，用户在「账号与安全」里绑定 {{name}} 后才能用它登录。',
    handOver: '3. 交给 Agent',
    promptHint: '随上面的选择自动更新；需要时可以先改再复制。',
    deploy: '4. 部署',
    deployDescription:
      '在部署环境设置 {{prefix}}_CLIENT_ID、{{prefix}}_CLIENT_SECRET 后重新部署。回到「认证器」看到它已开启，登录页出现「使用 {{name}} 登录」。',
    back: '返回',
  },

  authenticatorUi: {
    listFailed: '无法加载认证器。',
    loadFailed: '无法加载页面的这个部分。',
    copy: '复制{{name}}',
    copied: '已复制',
    copyFailed: '复制失败，请选中文本手动复制。',
    columns: {
      name: '名称',
      type: '类型',
      config: '配置于 {{path}}',
    },
    signIn: {
      failed: '登录失败，请重试。',
      notLinked:
        '这个账号还没有绑定用户。请先用其他方式登录，再到「账号与安全」中绑定。',
      signUpDisabled: '这个账号没有对应的用户，请联系管理员开通。',
      cancelled: '已取消登录。',
    },
    form: {
      addTitle: '添加认证器',
      addDescription: '保存后立即生效，无需重启。',
      nameHint: '小写字母、数字和连字符，以字母开头。之后不能修改。',
      callbackUrl: '回调地址',
      callbackHint: '请在身份提供商处登记这个地址。',
      locked: '由部署配置设定，不能在此修改。',
      onePerLine: '每行填写一项。',
      choose: '请选择',
      keepSecret: '已保存，留空则保持不变。',
      test: '测试连接',
      testPassed: '连接正常。',
      testFailed: '无法测试连接，请重试。',
      saved: '已保存「{{name}}」',
      saveFailed: '无法保存认证器，请重试。',
      errors: {
        required: '请填写此项。',
        name: '最多 32 个小写字母、数字和连字符，以字母开头。',
        nameTaken: '这个名称已被使用。',
      },
      added: '已添加「{{name}}」',
      create: '添加并启用',
      advanced: '高级设置',
    },
    restore: {
      title: '恢复「{{name}}」？',
      description: '在此保存的设置会被移除，重新使用部署配置中的设置。',
      action: '恢复部署配置',
      done: '已恢复「{{name}}」',
    },
    identityChange: {
      title: '更改账号的识别方式？',
      description:
        '{{name}} 有 {{total}} 个已绑定账号。更改后，提供商可能以不同的标识识别这些人，他们可能无法再登录。',
      action: '仍然更改',
    },
    actionsFor: '「{{name}}」的操作',
    use: '启用「{{name}}」',
    turnOn: '启用',
    turnOff: '停用',
    turnedOn: '已启用「{{name}}」',
    turnedOff: '已停用「{{name}}」',
    toggleFailed: '无法更改「{{name}}」，请重试。',
    linkedAccounts: '已绑定账号',
    usedByLabel: '引用来源',
    usedBy: '被 {{names}} 使用',
    inCode: '由应用代码在 {{path}} 中配置，此处仅供查看。',
    notOnPage: '已启用，但你的登录页没有显示它。',
    openSettings: '打开设置',
    password: {
      title: '邮箱与密码',
      rules: '登录与密码',
      registration: '注册与邀请',
      recovery: '找回密码',
      off: '目前无法使用密码登录、注册或找回账号。密码、用户名和这些设置都会保留。',
      username: '用户名登录',
      usernameHint: '关闭后只能用邮箱和密码登录',
    },
    commandLine: {
      bearer: 'Bearer 令牌访问',
      bearerHint: '命令行工具登录后凭此令牌调用接口。',
    },
    apiKeys: {
      description:
        '密钥在「API 密钥」页面创建和吊销。停用期间，已有密钥会保留，但不被接受。',
      manage: '管理 API 密钥',
    },
    twoFactor: {
      description:
        '输完密码后再输入一次性验证码。不强制所有人使用，用户在「账号与安全」里自行绑定。',
    },
    activation: {
      title: '激活「{{name}}」',
      hint: '把这行内容交给你的开发智能体。应用重新部署后，即可在此添加这个类型。',
    },
    remove: {
      title: '删除「{{name}}」？',
      description: '删除后立即无法再用它登录，它的设置也会被删除。',
      linked:
        '删除后立即无法再用它登录，它的设置也会被删除。已绑定账号：{{total}} 个。',
      action: '删除',
      done: '已删除「{{name}}」',
      failed: '无法删除「{{name}}」，请重试。',
    },
  },
  twoFactorSignIn: {
    title: '两步验证',
    description: '请输入验证器 App 里显示的 6 位验证码。',
    code: '验证码',
    backupDescription: '请输入一个你保存的备用码，每个只能使用一次。',
    backupCode: '备用码',
    trust: '{{duration}}内信任此设备',
    submit: '验证',
    useBackup: '使用备用码',
    useApp: '使用验证器 App',
    back: '返回登录',
  },
  account: {
    title: '账号与安全',
    navigationDescription: '你的登录信息、密码和登录过的设备。',
    description: '查看个人登录信息、修改密码并管理已登录的设备。',
    cancel: '取消',
    save: '保存',
    failed: '出了点问题，请重试。',
    loadFailed: '无法加载你的登录账号。',
    profile: {
      title: '个人资料',
      name: '显示名称',
      change: '修改显示名称',
      changed: '显示名称已修改',
    },
    signIn: {
      title: '登录信息',
      username: '用户名',
      email: '邮箱',
      contactAdmin: '修改用户名或邮箱请联系管理员。',
    },
    password: {
      title: '密码',
      changedAt: '上次修改：{{date}}',
      change: '修改密码',
      none: '你通过绑定的账号登录，没有设置密码。',
      mismatch: '两次输入的新密码不一致。',
      changed: '密码已修改',
      current: '当前密码',
      new: '新密码',
      confirm: '确认新密码',
      revokeOthers: '同时退出其他设备',
      revokeOthersCount_one: '同时退出其他设备（{{count}} 个）',
      revokeOthersCount_other: '同时退出其他设备（{{count}} 个）',
    },
    twoFactor: {
      title: '两步验证',
      descriptionOn: '登录时，输完密码后还需要输入验证器 App 里的验证码。',
      descriptionOff:
        '登录时，输完密码后再输入验证器 App 里的验证码，即使密码泄露，别人也无法登录。',
      noPassword: '你的账号没有设置密码，无需开启两步验证。',
      setUp: '开启',
      newCodes: '重新生成备用码',
      turnOff: '关闭',
      setUpTitle: '开启两步验证',
      setUpDescription:
        '请先在手机上安装验证器 App，例如 Google Authenticator、Microsoft Authenticator 或 1Password，然后输入密码继续。',
      continue: '继续',
      scan: '用验证器 App 扫描二维码，再输入 App 里显示的验证码。',
      qrCode: '用于验证器 App 的二维码',
      keyHint: '无法扫码？可以在 App 里手动输入密钥：',
      key: '密钥',
      code: '6 位验证码',
      verify: '验证并开启',
      codesTitle: '保存备用码',
      codesDescription:
        '手机不在身边时，每个备用码可以登录一次。备用码只在此时显示，请妥善保存。',
      copyCodes: '复制备用码',
      done: '我已保存',
      newCodesTitle: '重新生成备用码？',
      newCodesDescription: '现有的备用码会立即失效。请输入密码继续。',
      createCodes: '重新生成',
      turnOffTitle: '关闭两步验证？',
      turnOffDescription:
        '之后登录只需要密码，备用码也会失效。请输入密码继续。',
      turnedOn: '两步验证已开启',
      turnedOff: '两步验证已关闭',
    },
    devices: {
      title: '登录过的设备',
      count_one: '{{count}} 个',
      count_other: '{{count}} 个',
      signOutOthers: '退出其他所有设备',
      signedOutOthers: '已退出其他所有设备',
      signOutOthersTitle: '退出其他所有设备？',
      signOutOthersDescription_one:
        '其他 {{count}} 台设备需要重新登录，当前设备保持登录。',
      signOutOthersDescription_other:
        '其他 {{count}} 台设备需要重新登录，当前设备保持登录。',
      loadFailed: '无法加载登录过的设备。',
      commandLine: '{{client}} · 命令行',
      unknown: '未知设备',
      noAddress: '地址未知',
      current: '当前设备',
      lastUsed: '最近使用 {{date}}',
      signOut: '退出',
      signedOut: '设备已退出',
      note: '通过 /device 授权登录的命令行工具也会显示在此处，退出后需重新登录。API 密钥不在此列。',
    },
    linked: {
      title: '第三方账号',
      description: '可以用来登录的企业 SSO 和社交账号',
      linkedAs: '已绑定 · {{id}}',
      notLinked: '未绑定',
      link: '绑定',
      unlink: '解绑',
      unlinked: '已解绑',
      unlinkTitle: '解绑 {{name}}？',
      unlinkDescription: '解绑后不能再用 {{name}} 登录，除非重新绑定。',
      loadFailed: '无法加载绑定的账号。',
      lastMethod: '只剩一种登录方式时不能解绑。',
    },
  },
};

export default zhCN;
