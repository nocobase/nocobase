import type { ConfigClientResource } from './en-US.js';

const zhCN: ConfigClientResource = {
  access: {
    settings: { appearance: '界面与外观' },
    actions: { read: '查看', manage: '修改' },
  },
  common: { close: '关闭', loading: '加载中' },
  workspace: {
    toolbar: '搜索与筛选设置项',
    entryDiscard: '此表单中填写的内容尚未保存，关闭后将会丢失。',
    summary: '查看正在使用的配置、每个值的来源，以及各实例是否同步。',
    help: '取值优先级说明',
    toggle: '显示或隐藏配置段列表',
    title: '配置段',
    description: '选择一个配置段以查看其设置。',
    categories: '配置分类',
    collapseAll: '全部收起',
    expandAll: '全部展开',
    status: '按状态筛选',
    clearSearch: '清除搜索',
    results:
      '共 {{count}} 个配置段有匹配项。点击左侧配置段可定位到对应卡片，筛选条件保持不变。',
    copy: '复制命令',
    copied: '命令已复制',
    copyFailed: '无法复制命令',
    inherited: '未设置 · 使用 {{value}}',
    notSet: '未设置',
    leaveTitle: '放弃未保存的改动？',
    stay: '继续编辑',
    entriesNote: '命名条目在弹窗中单独校验并保存，不影响底部的批量草稿。',
    sync: '同步',
    heartbeat: '心跳',
    nodesTitle: '实例同步明细',
    nodesDescription:
      '各实例运行的存储版本、待重启的设置，以及部署文件层与环境变量层的指纹。',
    readWrite: '可在线修改',
    readOnly: '只读',
    pendingBadge: '待重启',
    unsavedBadge: '未保存改动：{{count}}',
    hitsBadge: '匹配：{{count}}',
  },
  nav: {
    title: '应用配置',
  },
  page: {
    title: '应用配置',
    precedence:
      '取值优先级：环境变量 > 在线修改（store）> 配置文件（config.yml）> 内置默认。密钥类值始终不显示。',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed: '刷新失败，当前显示的是之前加载的配置。',
    refresh: '刷新',
    loadFailed: '无法加载配置。',
    retry: '重试',
    tabs: { items: '设置项', nodes: '节点同步' },
    single: '单实例',
    pending: {
      title_one: '{{count}} 项设置已保存，重启后生效',
      title_other: '{{count}} 项设置已保存，重启后生效',
      all: '（包括需要重启所有实例的设置）',
      paths: '待重启：{{paths}}',
      showOnly: '仅显示这些',
    },
    noStore: {
      title: '只读：运行时配置存储未开启',
      description:
        '请在 config.yml 或环境变量中修改并重启。如需在应用运行时修改，请设置 config.store.type: database。',
    },
    readOnly: {
      title: '你可以查看配置，但不能修改',
      description: '请使用 nocobase config set，或编辑 config.yml 后重启。',
    },
    storeErrors: '部分已存储的值无法使用：{{paths}}',
  },
  filters: {
    search: '按名称、路径、描述或环境变量搜索…',
    clear: '清除',
    all: '全部',
    editable: '可修改',
    customized: '已自定义',
    pendingRestart: '待重启',
    lockedByEnv: '环境变量',
    empty: '没有符合筛选条件的设置。',
    reset: '重置筛选',
  },
  item: {
    source: {
      store: '在线修改',
      deployment: '{{name}}',
      defaults: '默认',
      runtime: '运行时',
      env: '环境变量',
    },
    pendingRestart: '待重启',
    needsRestart: '需重启',
    needsRestartAll: '需重启所有实例',
    encrypted: '已加密',
    unsaved: '未保存',
    on: '开',
    off: '关',
    empty: '（空）',
    secretPlaceholder: '已加密存储 · 留空则保持不变，输入则替换',
    arrayPlaceholder: 'JSON 数组，例如 ["a", "b"]',
    invalidArray: '请输入 JSON 数组。',
    undo: '撤销',
    reset: '恢复默认',
    clearSecret: '清除',
    willReset: '将恢复为 {{value}}',
    builtIn: '内置默认',
    running: '当前运行',
    afterRestart: '重启后',
    shadowed: '已存储的值 {{value}} 被 {{variable}} 覆盖',
    defaultValue: '默认值：{{value}}（{{source}}）',
    shadowedRunning: '当前运行值：{{value}}（来自 {{variable}}）',
    stale: {
      title: '该修改已无法保存：',
      missing: '该配置项已不在列表中。',
      action: '该配置项已不再允许此修改。',
      secret: '该配置项的密文属性已变化。',
      type: '该配置项的类型已变化。',
      permission: '你已无法修改配置。',
      undo: '撤销失效草稿',
    },
    secretNote: '已加密存储，始终不显示',
    details: '来源与 CLI',
    hideDetails: '收起',
    readonly: {
      bootstrap: '启动时加载',
      shadowedByEnv: '由环境变量设置',
      shadowedByEnvNamed: '由 {{variable}} 设置',
      locked: '已被部署锁定',
      noPermission: '仅可查看',
      storeDisabled: '存储未开启',
      notWritable: '不可在线修改',
      variantKey: '用于选择变体',
      unknownPath: '不可在线修改',
      default: '只读',
    },
    provenance: {
      path: '路径',
      apply: '生效方式',
      base: '不含存储时的值',
      variable: '环境变量',
      none: '无',
      cli: '等效 CLI 命令',
      applyValues: {
        live: 'live（立即生效）',
        restart: 'restart（本实例重启后生效）',
        'restart-all': 'restart-all（所有实例重启后生效）',
      },
    },
  },
  settings: {
    shorthand: '{{path}} 在 config.yml 中以单个值设置，请在那里修改。',
    leaveDescription: '尚未保存的改动将会丢失。',
    leave: '放弃并离开',
    loadFailed: '无法加载设置。',
    savedNow: '已保存，刷新页面后生效。',
    reloadPage: '刷新页面',
    pendingRestart: '部分已保存的改动在应用重启后生效。',
    invalid: '请检查这些值：{{settings}}',
    conflict: '其他人先修改了配置。你的改动已保留，再次保存即可应用。',
    save: '保存',
  },
  draft: {
    discard: '放弃',
    checking: '预检中…',
  },
  save: {
    saving: '保存中…',
    invalid: '修改被拒绝：',
    failed: '无法保存修改。',
  },
  restart: {
    remote: '重启后的值只有其他实例知道。',
    cancel: '取消',
  },
  nodes: {
    online: '在线实例',
    applied: '已应用最新存储',
    pending: '待重启',
    notifier: '通知方式',
    shared: '共享',
    local: '仅当前进程',
    unknown: '未知',
    unavailableTitle: '当前模式下无节点同步状态',
    unavailable:
      '实例状态需要能跟踪实例的配置存储，例如 APP_CONFIG_STORE=database。此处每项设置均根据本实例的 config.yml 和环境变量解析。',
    loadFailed: '无法加载实例状态。',
    warnings: {
      localNotifier: '实例不会立即收到修改通知',
      diverged: '各实例的部署设置不一致',
      deploymentDiverged:
        '部分实例读取了不同的 config.yml 或部署层。请检查各实例部署时使用的文件。',
      envDiverged: '部分实例的环境变量不同。请检查各实例的环境。',
    },
    columns: {
      node: '实例',
      state: '同步状态',
      revision: '存储版本',
      pending: '待重启',
      layers: '部署 / 环境',
      times: '最近同步 / 心跳',
    },
    state: {
      synced: '已同步',
      lagging: '落后',
      pending: '待重启',
      error_one: '加载错误',
      error_other: '加载错误（{{count}}）',
      offline: '离线',
    },
    none: '无',
  },
  categories: {
    app: '应用与外观',
    business: '业务与集成',
    security: '账号与安全',
    runtime: '接口与集群',
    extensions: '扩展插件',
    bootstrap: '启动基础架构',
  },
  sections: {
    client: {
      title: '界面与外观',
      description: '品牌标题、Logo、色彩模式、主题与导航布局',
    },
    app: { title: '应用基础', description: '公开访问源、基础路径与应用标识' },
    i18n: { title: '国际化', description: '新访问者的默认界面语言' },
    spa: { title: '前端应用', description: '浏览器端应用的提供位置' },
    mail: { title: '邮箱', description: '个人/团队邮箱服务商与邮件同步' },
    drive: { title: '文件存储', description: '存储磁盘与上传默认磁盘' },
    mailers: {
      title: '系统发信',
      description: '用于密码重置、邀请等系统邮件的发信方',
    },
    notification: {
      title: '通知渠道',
      description: '发送通知所用的邮件、短信与 Webhook 渠道',
    },
    agents: { title: 'AI 智能体', description: '智能体运行、会话与执行器' },
    push: {
      title: '浏览器推送',
      description: '浏览器推送通知的联系方式与密钥',
    },
    auth: { title: '身份认证', description: '登录方式、注册与密码重置' },
    session: { title: '会话管理', description: '会话存储、有效期与 Cookie' },
    users: { title: '用户', description: '首位管理员与用户默认设置' },
    authorization: { title: '权限', description: '角色与访问控制默认设置' },
    sso: { title: '单点登录', description: '为接入应用提供身份认证' },
    platform: { title: '平台登录', description: '通过主应用登录' },
    api: { title: 'API 与限流', description: '/api 的请求体大小、超时与限流' },
    logging: { title: '日志', description: '日志级别、文件与控制台输出' },
    audit: { title: '审计日志', description: '记录哪些事件' },
    jobs: { title: '后台任务', description: '任务后端与默认后端' },
    caching: { title: '缓存', description: '缓存提供方与默认提供方' },
    concurrency: {
      title: '分布式锁',
      description: '锁后端；默认后端可在线切换',
    },
    queue: { title: '异步队列', description: '队列后端与默认后端' },
    messageBroker: {
      title: '消息代理',
      description: '实例之间交换消息的代理后端',
    },
    scheduler: { title: '定时任务', description: '定时任务及其任务后端' },
    realtime: { title: '实时通信', description: '与浏览器的实时连接' },
    backup: { title: '备份', description: '备份存储、连接与工具' },
    database: { title: '数据库', description: '数据库连接，启动时加载' },
    server: { title: '服务器', description: '主机、端口与启动输出' },
    secrets: { title: '密钥', description: '加密数据所用的主密钥' },
    config: {
      title: '配置存储',
      description: '在线修改的存储位置与实例同步方式',
    },
    snowflake: {
      title: 'ID 生成',
      description: 'Snowflake 工作节点与起始时间',
    },
  },
  entryGroups: {
    mailProviders: '邮箱服务商',
    notificationChannels: '通知渠道',
    driveDisks: '存储磁盘',
    sessionStores: '会话存储后端',
    concurrencyBackends: '锁后端',
    jobsBackends: '任务后端',
    queueBackends: '队列后端',
    messageBrokerBackends: '消息代理后端',
    cachingProviders: '缓存提供方',
    databaseConnections: '数据库连接',
  },
  variants: { email: '邮件', sms: '短信', fs: '本地磁盘' },
  sectionNav: {
    label: '配置段',
    all: '全部配置段',
    sections: '配置段：{{count}}',
    select: '配置段',
    unsaved: '有未保存的修改',
    status: {
      editable: '含可修改的配置',
      pending: '等待重启',
      readOnly: '只读',
    },
  },
  clientPanel: {
    shorthand:
      'config.yml 以单个值设置了 {{path}}，可在下方查看，请在 config.yml 中修改。',
    preview: {
      label: '实时预览',
      unsaved: '包含未保存的修改',
      settings: '系统设置',
      inHeader: '设置',
    },
    basics: { title: '基本信息' },
    brand: {
      title: '品牌标识',
      appTitle: '应用名称',
      favicon: '浏览器标签图标',
      imagePlaceholder: '/logo.svg 或 https://…',
      watermark: '显示品牌水印',
      watermarkDescription:
        '每个页面顶部背景中淡淡的品牌图形。未设置时，应用没有自定义 Logo 就显示。',
      logos: {
        light: '浅色 Logo',
        dark: '深色 Logo',
        mark: '浅色折叠图标',
        markDark: '深色折叠图标',
      },
    },
    appearance: {
      title: '色彩模式与主题',
      scheme: '色彩模式',
      schemes: {
        system: {
          title: '跟随系统',
          description: '按设备设置切换浅色或深色',
        },
        light: {
          title: '浅色',
          description: '明亮、对比度高',
        },
        dark: {
          title: '深色',
          description: '低亮度、减少眩光',
        },
      },
      theme: '主题',
      themes: {
        default: {
          title: '宽松',
          description: '标准间距',
        },
        compact: {
          title: '紧凑',
          description: '间距更紧凑，一屏显示更多',
        },
      },
    },
    layout: {
      title: '导航与布局',
      sidebar: '侧栏样式',
      sidebars: {
        sidebar: {
          title: '贴边',
          description: '经典的贴边侧栏',
        },
        floating: {
          title: '浮动',
          description: '带圆角的浮动卡片',
        },
        inset: {
          title: '内嵌',
          description: '页面以卡片形式嵌在侧栏旁',
        },
      },
      entry: '系统设置入口',
      entries: {
        sidebar: {
          title: '侧栏左下角',
          description: '位于侧栏导航下方',
        },
        header: {
          title: '顶栏头像旁',
          description: '在顶栏头像旁显示设置按钮',
        },
        none: {
          title: '隐藏',
          description: '只能通过地址打开',
        },
      },
      menuStyles: {
        collapsible: '可折叠分组',
        grouped: '固定分组',
        submenu: '子菜单',
      },
      openModes: { page: '页面', dialog: '对话框' },
      footer: '侧栏页脚',
      footerDescription:
        '侧栏底部的标题、副标题和链接；标题留空则使用默认页脚。',
      footerTitle: '标题',
      footerSubtitle: '副标题',
      footerHref: '链接',
    },
    more: '更多设置',
  },
  panel: {
    open: '进入 {{section}} 面板',
    editable: '可在线修改',
    readOnly: '只读',
    empty: '此配置段没有配置项。',
  },
  entries: {
    count: '条目：{{count}}',
    add: '添加',
    readOnly: '只读',
    readOnlyFile: '只读 · config.yml',
    empty: '暂无条目。',
    emptyWritable: '暂无条目，添加后即可使用。',
    noReferences: '还没有{{group}}，请先到对应配置段添加，再回到这里选择。',
    currentDefault: '当前默认',
    protected: '内置受保护',
    removing: '待删除（重启生效）',
    removingNote: '该条目已从存储中删除，实例重启后消失。',
    view: '查看',
    edit: '编辑',
    remove: '删除',
    restore: '恢复默认',
    unknownVariant: '未知类型',
    missing: '该条目已不在列表中。',
    locks: {
      unknownVariant: {
        title: '此类型不可在此编辑',
        description: '该条目的类型由插件或 config.yml 提供，这里只能查看。',
      },
      protected: {
        title: '内置受保护',
        description: '应用依赖此条目，不能在线修改或删除。',
      },
      notWritable: {
        title: '由 config.yml 管理',
        description:
          '这些条目属于部署层配置，请在 config.yml 或环境变量中修改并重启。',
      },
      bootstrap: {
        title: '启动时加载',
        description:
          '应用在读取配置存储前就会读取这些配置，请在 config.yml 或环境变量中修改并重启。',
      },
      locked: {
        title: '已被部署锁定',
        description: '部署锁定了此分组，不能在线修改。',
      },
      noPermission: {
        title: '仅可查看',
        description: '请使用 nocobase config set，或编辑 config.yml 后重启。',
      },
      storeDisabled: {
        title: '配置存储未开启',
        description:
          '请在 config.yml 或环境变量中修改并重启。如需在应用运行时修改，请设置 config.store.type: database。',
      },
    },
    conflict: '其他人已先保存了配置。请关闭弹窗，刷新后重试。',
    removeTitle: '删除 {{name}}',
    restoreTitle: '将 {{name}} 恢复默认',
    removeNote: '该条目将从存储中删除，实例重启后消失。',
    restoreNote: '将移除在线修改，重启后该条目重新使用 {{source}} 中的值。',
    addTitle: '添加{{group}}',
    editTitle: '编辑 {{name}}',
    writesTo: '经 dryRun 校验后整项写入 {{path}}。',
    sealed: {
      title: '尚未配置密钥（secrets.keys）',
      description:
        '此类型会保存密钥，需要先在 config.yml 中配置 secrets.keys（或 SECRETS_KEYS）。不含新密钥的类型与配置仍可保存。',
    },
    variant: '类型',
    replaceNote: '切换类型会替换整个条目。',
    advanced: '高级选项（{{count}}）',
    dryRunNote: '先 dryRun 校验，再写入存储修订版本 #{{revision}}。',
    save: '校验并保存',
    name: '实例名',
    nameHint: '字母、数字、- 和 _，以字母开头。创建后不可重命名。',
    nameErrors: {
      required: '请输入实例名。',
      pattern: '只能使用字母、数字、- 和 _，并以字母开头。',
      reserved: '此名称为保留名称。',
      exists: '已存在同名条目。',
    },
    errors: {
      required: '必填。',
      number: '请输入数字。',
      json: '请输入有效的 JSON。',
      sealed: '配置密钥前无法保存。',
    },
    secretKeep: '已加密保存 · 留空保留',
    shadowed: '当前生效的是 {{variable}} 的值，保存时保留此处显示的值。',
    mapPlaceholder: 'JSON 对象，如 {"name": {...}}',
  },
  catalog: {
    mailersDefault: {
      title: '默认发信方',
      description: '系统邮件未指定发信方时使用。',
    },
    driveDefault: {
      title: '默认磁盘',
      description: '新上传的文件保存到该磁盘。',
    },
    publicOrigin: {
      title: '公开地址',
      description: '用户访问应用的地址，用于 OAuth 回调、邀请和分享链接。',
    },
    defaultLocale: {
      title: '默认语言',
      description: '浏览器没有保存偏好时使用的语言。',
    },
    appTitle: {
      title: '应用名称',
      description: '显示在浏览器标签页和登录页上。',
    },
    defaultColorScheme: {
      title: '默认配色方案',
      description: '用户未单独选择前使用的配色方案。',
    },
    defaultTheme: {
      title: '默认主题',
      description: '用户未单独选择前使用的主题预设。',
    },
    appLogoLight: {
      title: 'Logo（浅色模式）',
      description:
        '展开侧边栏在浅色模式下显示的完整 Logo：支持根路径（/assets/...）、HTTP(S) 链接或内联图片。',
    },
    appLogoDark: {
      title: 'Logo（深色模式）',
      description:
        '展开侧边栏在深色模式下显示的完整 Logo；未设置时回退到浅色 Logo。',
    },
    appLogoMark: {
      title: '图标标志（浅色模式）',
      description: '折叠侧边栏、登录页及分享卡片使用的方形标志。',
    },
    appLogoMarkDark: {
      title: '图标标志（深色模式）',
      description:
        '深色模式下的方形标志；未设置时依次回退到浅色标志、深色 Logo 或浅色 Logo。',
    },
    appFavicon: {
      title: '浏览器标签页图标',
      description:
        '浏览器标签页图标，支持根路径（/assets/...）、HTTP(S) 链接或内联图片。',
    },
    appWatermark: {
      title: '背景水印',
      description:
        '在内容区域背后显示 NocoBase 几何水印；配置自定义 Logo 后默认关闭。',
    },
    systemSettingsEntry: {
      title: '系统设置入口',
      description: '从哪里打开系统设置：侧边栏、顶栏或不显示。',
    },
    personalSettingsOpenMode: {
      title: '个人设置打开方式',
      description: '从账号菜单以页面或对话框打开个人设置。',
    },
    sidebarFooterTitle: {
      title: '侧边栏页脚标题',
      description: '显示在侧边栏底部的自定义标题，用于替代默认标语。',
    },
    sidebarFooterSubtitle: {
      title: '侧边栏页脚副标题',
      description: '显示在自定义侧边栏页脚标题下方的副文本；须同时设置标题。',
    },
    sidebarFooterHref: {
      title: '侧边栏页脚链接',
      description:
        '点击自定义侧边栏页脚标题时打开的 HTTP(S) 链接；须同时设置标题。',
    },
    settingsMenuStyle: {
      title: '设置菜单样式',
      description: '设置菜单如何对分类进行分组。',
    },
    sidebarVariant: {
      title: '侧边栏样式',
      description: '贴边、浮动卡片或内嵌。',
    },
    apiBodyLimit: {
      title: 'API 请求体上限',
      description: '/api 路由可接受的最大请求体。',
    },
    apiTimeout: {
      title: 'API 超时',
      description: '非流式请求在返回 503 前允许的最长时间。',
    },
    apiRateLimitMax: {
      title: '单客户端限流',
      description: '每个时间窗口内允许单个客户端地址发出的请求数。',
    },
    loggingLevel: {
      title: '日志级别',
      description: '写入日志的最低级别；修改后无需重启即可生效。',
    },
    loggingPretty: {
      title: '易读的控制台日志',
      description: '以便于阅读的终端格式输出，而非 JSON。',
    },
    auditEnabled: {
      title: '审计日志',
      description: '是否记录审计事件。',
    },
    emailAndPassword: {
      title: '邮箱和密码登录',
      description: '允许成员使用用户名或邮箱加密码登录。',
    },
    passwordReset: {
      title: '自助重置密码',
      description: '需要配置公开地址和邮件发件人。',
    },
    concurrencyDefault: {
      title: '并发后端',
      description: '应用默认使用的锁后端。',
    },
    jobsDefault: {
      title: '任务后端',
      description: '定时任务和后台任务的运行位置；多实例时需要 redis。',
    },
    queueDefault: {
      title: '队列后端',
      description: '后台工作默认使用的队列。',
    },
    configPollInterval: {
      title: '配置轮询间隔（毫秒）',
      description: '通知未送达时，各实例检查存储的频率。',
    },
    serverPort: {
      title: '服务端口',
      description: 'HTTP 服务器监听的端口。',
    },
    databaseDialect: {
      title: '主数据库类型',
      description: '主连接的数据库类型。',
    },
  },
};

export default zhCN;
