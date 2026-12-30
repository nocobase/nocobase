import type { AuthLdapServerResource } from './en-US.js';

const zhCN: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: '登录页上的名称',
    labelHint: '留空时显示认证器的名称。',
    directoryType: '目录类型',
    url: '服务器',
    userSearch_base: '用户搜索起点',
    bindDn: '服务账号 DN',
    bindPassword: '服务账号密码',
    tls_ca: 'CA 证书',
    attributes_id: '外部 ID 属性',
    userSearch_filter: '用户搜索过滤器',
    attributes_username: '用户名属性',
    attributes_email: '邮箱属性',
    attributes_name: '姓名属性',
    users_autoCreate: '首次登录时创建用户',
    users_linkExistingBy: '自动关联已有用户',
    users_syncName: '登录时更新姓名',
    users_syncEmail: '登录时更新邮箱',
    users_defaultPermissionSets: '新用户的权限集',
    baseDn: '起始 DN',
    baseDnHint: '只同步该位置下的内容。',
    userFilter: '用户筛选条件',
    userFilterHint:
      '用于筛选需要同步的用户的 LDAP 过滤器。自定义 Active Directory 的筛选条件时，需要自行排除计算机账号。',
  },
  problems: {
    hiddenSet: '有已保存的权限集无法在此显示。请移除它，再重新选择权限集。',
    url: '{{label}}必须是 ldap:// 或 ldaps:// 地址，只包含主机和可选的端口，最多 10 个。',
    ca: '{{label}}必须是 PEM 证书的内容。',
    filter: '{{label}}必须是一个带括号的过滤器，并包含用户名占位符。',
    attribute: '{{label}}必须是目录中的属性名称。',
    baseDn: '{{label}}必须是可分辨名称，例如 DC=example,DC=com。',
    userFilter:
      '{{label}}必须是一个带括号的有效 LDAP 过滤器，且不包含用户名占位符。',
  },
  syncErrors: {
    authenticatorInvalid: '认证器的设置无法使用，请在「身份认证」中检查。',
    connectionInvalid: '连接设置无法使用，请在来源设置中检查。',
    baseDnMissing: '请在来源设置中填写起始 DN。',
    userFilterMissing: '请在来源设置中填写用户筛选条件。',
    baseDnNotFound: '起始 DN 不存在、位于其他服务器，或服务账号无权查看。',
    userFilterRefused: '目录不接受该用户筛选条件。',
    accessDenied: '目录不允许服务账号读取起始 DN，请检查账号及其权限。',
    tooManyUsers:
      '符合条件的用户超过 10,000 个。请拆分为多个来源，分别设置起始 DN 或用户筛选条件。',
    tooManyUnits:
      '起始 DN 下的组织单位超过 2,500 个。请拆分为多个来源，分别设置起始 DN。',
    serverLimit:
      '服务器限制了返回数量，未能读取全部内容。请为服务账号提高服务器的返回上限。',
    interrupted: '读取目录时中断，内容不完整。请稍后重试。',
    unitWithoutId:
      '有组织单位没有可用的外部 ID，请检查外部 ID 属性和服务账号的权限。',
  },
  testFailures: {
    SERVICE_BIND_REFUSED: '目录拒绝了服务账号，请检查 DN 和密码。',
    BIND_FAILED: '目录无法验证服务账号。',
    SEARCH_FAILED: '目录无法搜索用户搜索起点。',
    LDAP_RESULT: '目录返回了错误。',
    PERMISSION_SET_MISSING:
      '新用户的权限集中有已删除的权限集，没有账号的人将无法登录，请重新选择。',
    RATE_LIMITED: '连接测试过于频繁，请一分钟后再试。',
  },
  diagnostics: {
    CONNECTION_REFUSED: '服务器拒绝了连接。',
    HOST_NOT_FOUND: '无法解析主机名。',
    HOST_UNREACHABLE: '无法访问该主机。',
    CONNECTION_CLOSED: '服务器关闭了连接。',
    TIMEOUT: '服务器未在规定时间内响应。',
    TLS_FAILED: 'TLS 握手失败：服务器证书不受信任或与主机名不匹配。',
    STARTTLS_FAILED:
      'StartTLS 失败：服务器拒绝了请求，或其证书不受信任或与主机名不匹配。',
    SERVICE_BIND_REFUSED: '目录拒绝了服务账号（bindDn / bindPassword）。',
    BIND_FAILED: '绑定失败，LDAP 结果为 {{result}}。',
    SEARCH_BASE_MISSING: '用户搜索起点不存在。',
    SEARCH_FAILED: '搜索失败，LDAP 结果为 {{result}}。',
    GROUPS_FAILED: '读取用户所在组失败，LDAP 结果为 {{result}}。',
    CA_UNREADABLE: '无法读取 CA 证书文件。',
    INSECURE_TRANSPORT:
      '服务器 {{index}} 未加密，且 allowInsecureTransport 未开启。',
    NO_SERVER: '未配置可用的服务器 URL。',
    DEADLINE_EXCEEDED: '目录未在时限内完成响应。',
    LDAP_RESULT: '服务器返回 LDAP 结果 {{result}}。',
    UNKNOWN: '无法使用该目录。',
    USER_NOT_FOUND: '没有用户匹配该过滤器。',
    USER_AMBIGUOUS: '有多个用户匹配该过滤器；请将其改为只匹配一个条目。',
    USER_DISABLED: '该用户在目录中已被禁用。',
    USER_NO_IDENTIFIER: '该用户没有可用的 {{attribute}} 标识符。',
    USER_REFUSED: '该用户无法登录。',
    NOT_REACHED: '未执行。',
    RESOLVED: '已解析。',
    PARTLY_RESOLVED: '已解析；未解析：{{hosts}}。',
    CONNECTED: '已连接到 {{url}}。',
    CONNECTED_STARTTLS: '已连接到 {{url}} 并启动 TLS。',
    SERVICE_BOUND: '服务账号已登录。',
    ANONYMOUS_BOUND: '已匿名绑定。',
    NO_SEARCH_BASE: '未设置用户搜索起点：用户通过 DN 模板直接绑定。',
    SEARCH_BASE_READABLE: '可以读取用户搜索起点。',
    USER_FOUND: '找到 {{dn}}。',
    GROUPS_NOT_READ: '未读取组。',
    GROUPS_COUNTED: '{{count}} 个组。',
    GROUPS_INCOMPLETE:
      '无法完整读取用户所属的组：目录只返回了部分列表，或引用了其他服务器。',
    GROUPS_USERNAME_MISSING:
      '组搜索过滤器需要用户的 {{attribute}} 属性，但目录没有返回该属性。',
    DN_TEMPLATE_NOT_TESTED:
      '用户直接按 DN 模板绑定；输入用户名以读取其对应的条目。',
    DN_TEMPLATE_UNREADABLE:
      '条目 {{dn}} 不存在，或没有该用户的密码无法读取，因此未测试用户查找和用户组。',
    GROUPS_MAPPING_AMBIGUOUS:
      '按名称的映射 {{group}} 匹配了该用户的多个用户组，因此该用户的登录会被拒绝。请改用完整 DN 映射这些用户组。',
    STRONGER_AUTH_REQUIRED:
      '目录拒绝在此连接上进行简单绑定（strongerAuthRequired）：请使用 ldaps:// 或 startTls；要求 LDAP 签名的域控制器会拒绝未加密 LDAP 上的简单绑定。',
    CLIENT_CERT_UNREADABLE: '无法读取客户端证书或其私钥（tls.cert、tls.key）。',
    CLIENT_CERT_REQUIRED:
      '服务器在 TLS 握手期间关闭了连接：它可能要求客户端证书，而当前没有配置（tls.cert、tls.key）。',
    CLIENT_CERT_REJECTED:
      '服务器拒绝了出示的客户端证书：它不接受该证书（不是它信任的 CA 签发的、已过期或已吊销）。',
    CLIENT_CERT_MAYBE_REJECTED:
      '出示客户端证书后，每台服务器都关闭了连接且未说明原因：可能是它不接受该证书（不是它信任的 CA 签发的、已过期或已吊销），也可能是网络中断了连接。',
  },
};

export default zhCN;
