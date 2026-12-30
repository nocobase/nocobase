import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/zh-CN.js';

const zhCN: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description: '由 LDAP 服务器校验的目录用户名和密码',
  },
  login: {
    label: 'LDAP 登录',
    usernameLabel: '目录用户名',
    usernamePlaceholder: {
      activeDirectory: '用户名、用户名@域 或 域\\用户名',
      openldap: '用户 ID（uid）',
    },
    password: '密码',
    showPassword: '显示密码',
    hidePassword: '隐藏密码',
    submit: '登录',
    usernameRequired: '请输入用户名。',
    passwordRequired: '请输入密码。',
  },
  authenticator: {
    connection: '连接',
    attributes: '属性',
    users: '登录的用户',
    required: '此项必填。',
    choose: '请选择…',
    locked: '由部署设置，不能在此修改。',
    server: '服务器 {{index}}',
    serversHint:
      '使用 ldaps://，或通过 StartTLS 加密的 ldap://。按顺序尝试各服务器。',
    serverInvalid: '请输入 ldaps:// 或 ldap:// 地址，只包含主机和可选的端口。',
    addServer: '添加服务器',
    removeServer: '移除服务器 {{index}}',
    bindDnHint: '用于搜索用户的账号。留空时匿名搜索。',
    keepPassword: '留空则保留已保存的密码',
    passwordRequired: '请输入服务账号的密码。',
    caHint: '要信任的证书的 PEM 内容。留空时使用系统证书。',
    externalIdHint:
      '用于识别目录中的每个人。更改后，已绑定的账号可能无法登录，写入过数据的同步来源不能再同步。',
    filterHint:
      '{{placeholder}} 代表输入的用户名。留空时使用目录类型的默认过滤器。',
    autoCreateHint: '关闭后，只有账号已绑定，或能按下方设置关联的人可以登录。',
    linkBy: {
      username: '关联用户名相同的已有账号',
      email: '关联邮箱相同的已有账号',
    },
    linkWarning: '用户名或邮箱重新分配给他人后，对方登录时会进入原来的账号。',
    syncEmailHint: '同时会替换用于找回账号的邮箱。',
    setsNone: '无',
    setsSearch: '搜索权限集',
    setsEmpty: '没有找到权限集。',
    setsUnavailable: '需要查看角色的权限才能修改。',
    setHidden: '已保存，无法显示',
    setMissing: '{{name}}（不存在）',
    legacyTitle: '将沿用旧 LDAP 登录的账号',
    legacyDescription:
      '应用已通过名为 {{name}} 的 LDAP 登录。使用相同名称的认证器会登录到那里绑定的账号。',
    legacyConfirm: '沿用这些账号',
    legacyRequired: '请确认，或换一个名称。',
  },
  syncSource: {
    externalIdHint: '用于识别目录中的每个用户和部门，写入数据后不能修改。',
    bindDnHint: '用于读取需要同步的用户和组织单位。',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: '未启用目录账号登录。',
    LDAP_UNAVAILABLE: '无法连接目录服务。请稍后重试或联系管理员。',
    LDAP_USER_NOT_PROVISIONED:
      '你的目录账号没有本应用的访问权限，请联系管理员。',
    LDAP_ACCOUNT_CONFLICT: '已存在使用相同邮箱的账号，请联系管理员进行关联。',
    LDAP_SIGN_IN_REFUSED: '本次登录被拒绝，请联系管理员。',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      '只读。修改配置中的 ldap 部分或 LDAP_* 环境变量，然后重新加载配置或重启应用。',
    enabled: '已启用',
    disabled: '未启用',
    issues: '需要修正的配置',
    warnings: '检查配置',
    endpointMissing:
      '已启用 LDAP 登录，但应用未提供该服务：请在 server/config/auth.ts 的 auth.plugins 中添加来自 @nocobase/app-plugin-auth-ldap/server 的 ldap(runtime)。',
    loading: '加载中',
    loadError: '无法加载 LDAP 设置。',
    retry: '重试',
    yes: '是',
    no: '否',
    none: '无',
    connection: {
      title: '连接',
      servers: '服务器',
      encryption: '加密',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: '无（密码以明文传输）',
      insecureAllowed:
        'allowInsecureTransport 已开启：密码可能以未加密方式在网络上传输。仅限测试目录使用。',
      certificate: '服务器证书',
      verified: '已校验',
      verifiedWithCa: '按配置的 CA 校验',
      notVerified: '不校验',
      serviceAccount: '服务账号',
      anonymous: '匿名',
      passwordSet: '已设置密码',
      passwordMissing: '未设置密码',
      timeouts: '超时',
      timeoutValue:
        '连接 {{connect}} 毫秒，操作 {{operation}} 毫秒，整个登录 {{deadline}} 毫秒',
      clientCertificate: '客户端证书',
      clientCertificateSet: '已设置（服务器要求时出示）',
    },
    users: {
      title: '用户',
      searchBase: '搜索起点',
      filter: '搜索过滤器',
      dnTemplate: '绑定 DN 模板',
      idAttribute: '关联依据',
      attributes: '属性',
      autoCreate: '首次登录时创建用户',
      linkExisting: '按以下字段关联已有用户',
      syncName: '登录时更新姓名',
      syncEmail: '登录时更新邮箱',
      defaultPermissionSets: '新用户的权限集',
    },
    groups: {
      title: '组与权限集',
      mode: '组来源',
      modes: {
        memberOf: '组属性（{{attribute}}）',
        search: '组搜索',
        none: '不读取',
      },
      nested: '嵌套组',
      matchByName: '按名称匹配组',
      mappings: '组映射',
      missingSet: '（不存在）',
    },
    test: {
      title: '测试连接',
      description:
        '使用上面的设置连接；配置了服务账号时，会使用该账号的凭据。输入用户名可同时查找该用户，并列出其所在的组及这些组授予的权限集。不会发送该用户的密码，也不会以该用户身份登录。',
      username: '用户名（可选）',
      run: '测试',
      running: '正在测试…',
      ok: '目录可以使用。',
      failed: '测试未通过。',
      error: '无法运行测试。',
      stages: {
        config: '配置',
        dns: '主机名',
        connect: '连接',
        tls: 'TLS',
        bind: '服务账号',
        search: '搜索',
        groups: '组',
      },
      status: {
        ok: '通过',
        failed: '失败',
        skipped: '跳过',
      },
      noPermission:
        '测试连接需要 LDAP 目录的“测试连接”权限，你的角色没有该权限。',
      groupsTitle: '该用户所属的组及其授予的权限集',
      noSets: '无权限集',
    },
    enabledWithErrors: '已启用，但有错误',
  },
  permissions: {
    directory: 'LDAP 目录',
    testConnection: '测试连接',
  },
  audit: {
    operations: {
      testConnection: '测试 LDAP 连接',
    },
  },
  issues: {
    BOOLEAN: '必须为 true 或 false。',
    TEXT: '必须为文本。',
    ONE_OF: '必须是以下之一：{{values}}。',
    PROVIDER_ID:
      '必须以小写字母开头，只能包含小写字母、数字和连字符（最多 64 个字符）。',
    NUMBER_RANGE: '必须是 {{min}} 到 {{max}} 之间的整数。',
    URL_LIST: '必须是一个 URL 或 URL 列表。',
    URL_INVALID:
      '第 {{index}} 个服务器不是 ldap:// 或 ldaps:// URL，应由主机和可选端口组成，且不得包含用户名、密码、路径、查询或片段。',
    URL_TOO_MANY: '服务器超过 {{max}} 个。',
    URL_INSECURE:
      '第 {{index}} 个服务器是未加密的 ldap:// 且未启用 startTls，密码会以明文在网络上传输。请使用 ldaps:// 或 startTls，测试目录也可设置 allowInsecureTransport。',
    STARTTLS_WITH_LDAPS: '仅适用于 ldap:// URL；ldaps:// URL 本身已加密。',
    CERTIFICATE_UNCHECKED:
      '为 false，应用与目录之间的任何人都可以读取密码。请改为配置 tls.ca，测试目录也可设置 allowInsecureTransport。',
    INSECURE_ALLOWED:
      '已开启：密码可能以未加密方式传输，或发送到未经验证的服务器。仅限测试目录使用。',
    PLACEHOLDER_UNKNOWN: '使用了占位符 {{name}}；只能使用 {{allowed}}。',
    PLACEHOLDER_MISSING:
      '必须使用 {{placeholders}}，否则每次登录都会匹配相同的条目。',
    FILTER_SHAPE: '必须是一个带括号的 LDAP 过滤器。',
    ATTRIBUTE_NAME: '必须是属性名。',
    IDENTIFIER_UNSUPPORTED:
      '必须是 objectGUID 或 entryUUID；其他属性（包括 DN 以及 objectSid 等二进制属性）不是受支持的标识符。',
    LINK_ATTRIBUTES: '必须是 username 和 email 组成的列表。',
    PERMISSION_SETS: '必须是权限集 key 的列表。',
    MAPPINGS: '必须是 { group, permissionSets } 的列表。',
    MAPPING_NOT_DN:
      '第 {{index}} 条按名称指定组；请填写组的完整 DN，或开启 groups.matchByName。',
    MAPPING_INVALID_DN: '第 {{index}} 条不是有效的 DN。',
    MATCH_BY_NAME:
      '已开启：按名称映射会匹配任何组织单位中的所有同名组。建议使用完整 DN。',
    REQUIRED: '在启用 LDAP 时为必填。',
    SEARCH_BASE_REQUIRED: '在启用 LDAP 时为必填，除非设置了 userDnTemplate。',
    BIND_PASSWORD_REQUIRED: '使用 bindDn 时为必填；请设置 LDAP_BIND_PASSWORD。',
    NESTED_NEEDS_AD: '需要 Active Directory；其他目录没有传递成员关系规则。',
    CA_UNREADABLE: '既不是 PEM 文本，也不是可读取的文件。',
    AUTHORIZATION_MISSING:
      '需要授权插件才能分配权限集；请注册该插件或删除此设置。',
    ENDPOINT_MISSING:
      '为 true，但 auth.plugins 中没有 ldap(runtime) 插件。请在 server/config/auth.ts 的 auth.plugins 中添加来自 @nocobase/app-plugin-auth-ldap/server 的 ldap(runtime)。',
    ENDPOINT_DUPLICATE: '为 true，但 auth.plugins 中有多个 ldap(runtime)。',
    PERMISSION_SET_MISSING:
      '引用了不存在的权限集：{{keys}}。在创建这些权限集之前，会获得它们的用户将无法登录。',
    LABEL: '必须将语言（{{locales}}）映射到非空文本。',
    ENDPOINT_FOREIGN:
      '无法生效：auth.plugins 中有一个不是用本应用的 runtime 创建的 ldap(runtime)。请在本应用的 server/config/auth.ts 中用 defineAuthConfig({ defaults: (runtime) => … }) 提供的 runtime 创建 ldap(runtime)，不要在多个应用之间共用同一个实例。',
    ENDPOINT_NOT_SERVED:
      '为 true，但认证服务没有提供唯一一个为本应用创建的 ldap(runtime) 端点。请在 server/config/auth.ts 的 auth.plugins 中添加来自 @nocobase/app-plugin-auth-ldap/server 的 ldap(runtime)。',
    PROVIDER_ID_RESERVED:
      '已是另一种登录方式（{{method}}）的账号 provider id，LDAP 会与它共用账号关联。请给 LDAP 一个独有的 id，例如 ldap 或 ldap-corp。',
    CLIENT_CERT_PAIR:
      '需要同时设置 tls.cert 和 tls.key：客户端证书要与其私钥一起出示。',
    CLIENT_PASSPHRASE_WITHOUT_KEY: '已设置，但未设置 tls.key。',
    CLIENT_CERT_UNREADABLE: '既不是 PEM 文本，也不是可读取的证书文件。',
    CLIENT_KEY_UNREADABLE:
      '既不是 PEM 文本，也不是可读取的私钥文件，或其密码（tls.passphrase）缺失或不正确。',
    CLIENT_KEY_MISMATCH: '不是 tls.cert 中证书的私钥。',
  },
  diagnostics: server.diagnostics,
};

export default zhCN;
