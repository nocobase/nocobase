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
      actions: '操作',
      source: '来源',
      method: '方式',
      config: '配置项',
      status: '状态',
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
      methods: '登录方式',
      registration: '注册',
      password: '密码与找回',
      session: '会话与安全',
    },
    issues: {
      title_one: '{{count}} 项需要处理',
      title_other: '{{count}} 项需要处理',
      passwordResetUnavailable:
        '找回密码未开启：用户忘记密码只能找管理员重置。',
      publicOriginMissing:
        '未设置 app.publicOrigin：邮件里的链接和第三方登录的回调地址无法确定。',
      registrationFeedback:
        '已注册的邮箱再次注册时，用户收不到任何提示。请开启注册后直接登录、验证邮箱或已有用户提醒。',
      view: '查看',
    },
    status: {
      enabled: '已开启',
      incomplete: '待补全',
      notConfigured: '未配置',
    },
    methods: {
      details: '详情',
      howToEnable: '如何开启',
      addProvider: '添加提供方',
      missingSettings: '{{provider}} 缺少 {{settings}}',
      migration: '数据库迁移',
      noteRedeploy:
        '来自配置文件或代码的方式需要在原处修改并重新部署；需要新数据表的方式（两步验证、通行密钥）还要做数据库迁移。',
      noteUsers:
        '停用用户、重置密码、撤销登录会话，在「用户」列表中该用户所在行的操作菜单里进行。',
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
    signInPage: {
      title: '登录页展示内容',
      password: '账号密码',
      signUp: '没有账号？注册',
      forgotPassword: '忘记密码',
      providers: '使用 {{names}} 登录',
      noProviders: '第三方登录按钮',
      noButton: '已配置，登录页没有按钮',
      notRendered: '已启用，但登录页没有显示',
      hidden: '不显示',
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
      title: '密码规则',
      username: '用户名',
      usernameValue: '{{min}}–{{max}} 位字母、数字、下划线或点，不区分大小写',
      minLength: '最短长度',
      maxLength: '最长长度',
      characters: '个字符',
    },
    reset: {
      title: '忘记密码（通过邮件找回）',
      off: '未开启',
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
        '在 auth.secrets 中设置 · 当前 v{{version}}，保留 {{count}} 个旧版本',
      keys_authSecrets_other:
        '在 auth.secrets 中设置 · 当前 v{{version}}，保留 {{count}} 个旧版本',
      keys_secretsKeys_one:
        '由 secrets.keys 派生 · 当前 v{{version}}，保留 {{count}} 个旧版本',
      keys_secretsKeys_other:
        '由 secrets.keys 派生 · 当前 v{{version}}，保留 {{count}} 个旧版本',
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
      readOnlyFrom: '此处不能修改 · 来源',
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
    twoFactor: {
      title: '开启两步验证',
      description:
        '开启后，用户在「账号与安全」里绑定验证器 App；之后登录时，输完密码还要再输入一次 6 位验证码。开启要改代码、加数据库迁移并重新部署：把下面的提示词交给你的开发 Agent（Claude Code、Codex 等，在应用代码仓库里运行）即可。本页不保存任何内容。',
      note1: '开启后不会强制所有人使用：每个用户在「账号与安全」里自己绑定。',
      after:
        '回到「登录方式」看到状态变为「已开启」；「账号与安全」出现「两步验证」区块。',
    },
    passkey: {
      title: '开启通行密钥',
      description:
        '开启后，用户在「账号与安全」里添加通行密钥（指纹、面容或安全密钥）；登录页出现「使用通行密钥登录」。开启要改代码、加数据库迁移并重新部署：把下面的提示词交给你的开发 Agent（Claude Code、Codex 等，在应用代码仓库里运行）即可。本页不保存任何内容。',
      note1:
        '必须通过 HTTPS 访问（本机 localhost 除外），否则浏览器不允许使用通行密钥。',
      note2: '部署后修改域名，已添加的通行密钥都会失效。',
      after:
        '回到「登录方式」看到状态变为「已开启」；登录页出现「使用通行密钥登录」，「账号与安全」出现「通行密钥」区块。',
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
        '请在这个 NocoBase 应用里开启 {{name}} 单点登录（Better Auth genericOAuth，OIDC）。',
      add: '在 server/config/auth.ts 的 plugins 里加 better-auth/plugins 的 genericOAuth，保留已有插件；providerId 为 {{id}}，discovery 地址为 {{discovery}}。clientId、clientSecret 从环境变量 {{prefix}}_CLIENT_ID、{{prefix}}_CLIENT_SECRET 读取，不要写进代码。浏览器端不需要客户端插件，登录和绑定走 signIn.social 和 linkSocial。',
    },
    application: '应用名为 {{appName}}，访问地址为 {{origin}}。',
    oauth: {
      intro:
        '请在这个 NocoBase 应用里开启 {{name}} 登录。{{name}} 不是 Better Auth 内置的社交提供方，请用通用 OAuth 插件（genericOAuth，支持 OAuth 2.0 和 OIDC）接入，不要写进只接受内置标识的 socialProviders。',
      add: '在 server/config/auth.ts 的 plugins 里加上 better-auth/plugins 的 genericOAuth，保留已有插件；providerId 为 {{id}}。如果 {{name}} 提供 OIDC 发现地址，就填 discoveryUrl，不要设置 accountSubject：Better Auth 会从 sub 声明读取账号标识。否则按 {{name}} 的文档填写 authorizationUrl、tokenUrl、userInfoUrl：Better Auth 会从用户信息的 id 字段读取账号标识；只有 {{name}} 把稳定的账号标识放在别的字段（例如 user_id）时，才用 accountSubject 读取该字段，例如 ({ profile }) => String(profile.user_id)。mapProfileToUser 只映射邮箱、姓名、头像等资料。clientId、clientSecret 从环境变量 {{prefix}}_CLIENT_ID、{{prefix}}_CLIENT_SECRET 读取，不要写进代码。浏览器端不需要客户端插件：登录和绑定都走 signIn.social 和 linkSocial。',
    },
    social: {
      intro:
        '请在这个 NocoBase 应用里开启 {{name}} 登录（Better Auth socialProviders.{{id}}）。',
      add: '在 server/config/auth.ts 的 socialProviders 里加 {{id}}，clientId、clientSecret 从环境变量 {{prefix}}_CLIENT_ID、{{prefix}}_CLIENT_SECRET 读取，不要写进代码。',
    },
    firstSignIn: {
      create:
        '首次登录：自动创建账号，角色同自助注册（disableSignUp: false）。',
      existing:
        '首次登录：只允许已有账号（disableSignUp: true）。先在「用户」里邀请，用户在「账号与安全」里绑定 {{name}} 后才能用它登录。',
    },
    matching:
      '账号按提供方返回的 issuer + subject 对应，不按邮箱自动合并到已有用户：设置 account.accountLinking.disableImplicitLinking: true。',
    callback:
      '回调地址是 {{callback}}，确认 app.publicOrigin 设为 {{origin}}。',
    checkProvider:
      '确认登录页出现「使用 {{name}} 登录」（同时把提供方写进 authentication({ signInButtons })），「账号与安全」能绑定、解绑 {{name}}。',
    testsProvider:
      '补上登录流程测试，跑通 lint、typecheck、test、build。不需要数据库迁移。',
    configIntro: '可以从这段配置开始：',
    config: {
      noImplicitLinking: '不要按邮箱把登录自动关联到已有用户',
      chooseOne: '两种写法选其一。',
      discovery:
        'A. 提供方发布了 OIDC discovery：Better Auth 从 sub 声明读取账号 ID，不要设置 accountSubject。',
      plainOauth:
        'B. 普通 OAuth 2.0：Better Auth 从用户信息的 id 字段读取账号 ID。',
      accountSubject:
        '仅当提供方的稳定账号 ID 用了别的字段名（如 user_id）时：',
      profileOnly: '只用于资料字段，账号 ID 不从这里来。',
      noClientPlugin:
        '浏览器端不需要客户端插件：登录和绑定走 signIn.social 和 linkSocial。',
    },
    doneProvider: '完成后告诉我改了哪些文件，以及部署时要设置哪些环境变量。',
    twoFactor: {
      intro:
        '请在这个 NocoBase 应用里开启两步验证（Better Auth 官方插件 twoFactor）。',
      add: '在 server/config/auth.ts 的 plugins 里加 better-auth/plugins 的 twoFactor({ issuer: {{appName}} })，在 client/config/auth.ts 里加 better-auth/client/plugins 的 twoFactorClient()，保留已有插件。',
      migration:
        '按已安装 better-auth 版本的 twoFactor schema（Skill 里有 1.7.21 对应的迁移），在 database/main/migrations/ 加一个迁移：新建 twoFactor 表，user 表加 twoFactorEnabled 字段，写好 down。不要用 better-auth 自带的 migrate 或 schema 生成。',
      account:
        '在「账号与安全」加「两步验证」区块（扩展页面，或用 authentication({ accountSecurityComponentLoader }) 整页替换）：用户输入密码开启，用验证器 App 扫码并校验，保存备用码，也能关闭。不强制所有人使用。',
      signIn:
        '登录页在登录返回 twoFactorRedirect 时要求输入验证码，用 twoFactor.verifyTotp 完成登录，备用码走 twoFactor.verifyBackupCode。',
      tests:
        '确认「账号与安全」出现「两步验证」区块。补上迁移测试和登录流程测试，跑通 lint、typecheck、test、build。',
    },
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
      '这是 Better Auth 为 {{name}} 规定的标识，socialProviders 只接受它。要接入其他提供方，请选「其他」。',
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
      '在部署环境设置 {{prefix}}_CLIENT_ID、{{prefix}}_CLIENT_SECRET 后重新部署。回到「登录方式」看到状态变为「已开启」，登录页出现「使用 {{name}} 登录」。',
    back: '返回',
  },

  authenticatorUi: {
    title: '认证器',
    add: '添加',
    empty: '还没有认证器。',
    listFailed: '无法加载认证器。',
    loadFailed: '无法加载页面的这个部分。',
    edit: '编辑',
    editNamed: '编辑 {{name}}',
    view: '查看',
    viewNamed: '查看 {{name}}',
    close: '关闭',
    copy: '复制{{name}}',
    copied: '已复制',
    copyFailed: '复制失败，请选中文本手动复制。',
    usedBy: '使用方：{{names}}',
    columns: {
      name: '名称',
      type: '类型',
      status: '状态',
      source: '来源',
      accounts: '已绑定账号',
    },
    status: {
      active: '已开启',
      disabled: '已关闭',
      error: '未生效',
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
      editTitle: '编辑 {{name}}',
      viewTitle: '{{name}}',
      addDescription: '保存后立即生效，无需重启。',
      nameHint: '小写字母、数字和连字符，以字母开头。之后不能修改。',
      enabled: '启用',
      callbackUrl: '回调地址',
      callbackHint: '请在身份提供商处登记这个地址。',
      locked: '由部署配置设定，不能在此修改。',
      onePerLine: '每行填写一项。',
      choose: '请选择',
      keepSecret: '已保存，留空则保持不变。',
      test: '测试连接',
      testPassed: '连接正常。',
      testFailed: '无法测试连接，请重试。',
      saved: '已保存 {{name}}',
      saveFailed: '无法保存认证器，请重试。',
      errors: {
        required: '请填写此项。',
        name: '最多 32 个小写字母、数字和连字符，以字母开头。',
        nameTaken: '这个名称已被使用。',
      },
    },
    delete: {
      title: '删除 {{name}}？',
      description: '删除后不能再用它登录。',
      linked: '{{total}} 个已绑定账号将不能再用它登录。',
      action: '删除',
      done: '已删除 {{name}}',
    },
    restore: {
      title: '恢复 {{name}}？',
      description: '在此保存的设置会被移除，重新使用部署配置中的设置。',
      action: '恢复部署配置',
      done: '已恢复 {{name}}',
    },
    identityChange: {
      title: '更改账号的识别方式？',
      description:
        '{{name}} 有 {{total}} 个已绑定账号。更改后，提供商可能以不同的标识识别这些人，他们可能无法再登录。',
      action: '仍然更改',
    },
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
