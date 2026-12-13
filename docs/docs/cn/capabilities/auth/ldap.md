---
title: '目录账号登录（LDAP / Active Directory）'
description: '让员工使用 Active Directory 或 LDAP 账号登录，并按目录组分配权限集。'
keywords: 'LDAP, Active Directory, AD, 域账号登录, LDAPS, StartTLS, Google Workspace Secure LDAP'
---

# 目录账号登录（LDAP / Active Directory）

[← 认证概览](./index.mdx) · [查看企业账号登录场景](./index.mdx#sso)

Northstar 的员工账号统一保存在 Active Directory 中。员工使用登录 Windows 工作站的同一套用户名和密码进入运输系统，由应用服务端向目录校验。

> 目录账号登录由 LDAP 登录插件 `@nocobase/app-plugin-auth-ldap` 提供。插件不会预装；在 Agent 完成注册并开启 `ldap.enabled` 之前，应用不会有任何变化。支持 Microsoft Active Directory、OpenLDAP 及其他 LDAP 目录。

[LDAP 还是 OIDC](#ldap-还是-oidc) · [目录管理员需要提供什么](#目录管理员需要提供什么) · [示例](#示例员工用-ad-账号登录运输系统) · [账号规则](#账号规则) · [命名登录标签](#命名登录标签) · [不同目录的注意事项](#不同目录的注意事项) · [排查问题](#排查问题)

## LDAP 还是 OIDC

两种方式都能沿用企业账号，区别在于谁能看到密码。

|                | 目录账号登录（LDAP）                                          | 企业账号登录（OIDC）                                          |
| -------------- | ------------------------------------------------------------- | ------------------------------------------------------------- |
| 在哪里输入密码 | 应用自己的登录页，目录账号标签下                              | 跳转后的身份平台页面                                          |
| 谁校验密码     | 应用服务端以该用户身份绑定目录                                | 身份平台；应用不会收到密码                                    |
| 网络要求       | 应用服务器能访问目录（LDAPS 636 或 StartTLS 389）             | 浏览器能访问身份平台，身份平台回调应用                        |
| 适用场景       | 只有 Active Directory 或 OpenLDAP、没有统一登录门户，内网环境 | 已有身份平台，例如 Microsoft Entra ID、Okta、Google Workspace |

如果公司已有支持 OpenID Connect 的身份平台，优先参考[增加认证方式](./sign-in-methods.md)。当目录本身就是账号来源时，使用目录账号登录。

## 目录管理员需要提供什么

| 项目         | Northstar 示例                                                             | 说明                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 服务器地址   | `ldaps://dc1.corp.northstar.example`、`ldaps://dc2.corp.northstar.example` | LDAPS（636），或 `ldap://` 并设置 `startTls: true`（389；StartTLS 默认关闭）。某台服务器连不上时按顺序尝试下一台。默认不接受未加密的 LDAP。 |
| CA 证书      | 公司根 CA 的 PEM 文件                                                      | 签发域控制器证书的 CA（`tls.ca`）。服务器主机名必须与证书一致。                                                                             |
| 服务账号     | `CN=svc-nocobase,OU=Service Accounts,DC=corp,DC=northstar,DC=example`      | 专用账号，只授予所需的最小权限（普通域用户即可），密码纳入公司的密码管理定期轮换。用于查找用户、读取用户所在的组。                          |
| 用户搜索起点 | `OU=Staff,DC=corp,DC=northstar,DC=example`                                 | 在哪里查找员工。                                                                                                                            |
| 登录名       | `dana.reed`                                                                | Active Directory 接受账户名、账号上保存的用户主体名称（UPN）或 `NORTHSTAR\dana.reed`；OpenLDAP 使用 `uid`。                                 |
| 组与权限集   | `Finance` 组 → **Finance** 权限集                                          | 每个组的 DN 及其授予的权限集。权限集需要先创建。                                                                                            |

服务端凭据和私钥只放在服务端环境中，不写入 `config.yml`、代码仓库或前端代码：服务账号密码放在 `LDAP_BIND_PASSWORD`，客户端证书的私钥放在 `LDAP_TLS_KEY`（加密私钥的口令放在 `LDAP_TLS_PASSPHRASE`）。其他设置写在 `config.yml` 的 `ldap` 部分或 `LDAP_*` 环境变量中。发布到浏览器的只有是否开启、标签名称和目录类型。`pnpm nocobase config check` 会指出无法生效的设置；传输加密和服务账号密码的检查只在 `enabled` 为 `true` 时进行。

```yaml
ldap:
  enabled: false # 连接测试通过后再开启
  labels:
    en-US: Northstar AD
    zh-CN: Northstar 域账号
  url:
    - ldaps://dc1.corp.northstar.example
    - ldaps://dc2.corp.northstar.example
  tls:
    ca: /etc/nocobase/northstar-root-ca.pem
  bindDn: CN=svc-nocobase,OU=Service Accounts,DC=corp,DC=northstar,DC=example
  userSearch:
    base: OU=Staff,DC=corp,DC=northstar,DC=example
  groups:
    mappings:
      - group: CN=Finance,OU=Groups,DC=corp,DC=northstar,DC=example
        permissionSets: [finance]
```

## 示例：员工用 AD 账号登录运输系统

```text
Northstar 的员工账号在 Active Directory 中，请用 LDAP 插件为运输系统增加目录账号登录。
保留本地管理员的账号密码登录，在登录页增加「Northstar 域账号」标签。
通过 LDAPS 连接 dc1 和 dc2，使用公司 CA 证书和服务账号 svc-nocobase。
在 OU=Staff 下查找员工，员工使用 Windows 用户名登录。
首次登录时创建应用账号，按目录的 objectGUID 关联；不要按邮箱关联已有账号。
Finance 组成员获得 Finance 权限集；目录不授予任何管理员权限。
服务账号密码放在 LDAP_BIND_PASSWORD。连接测试通过前保持 LDAP 关闭，通过后再开启。
请列出目录管理员需要提供的信息。
```

### 1. 在 LDAP 关闭时测试连接

保持 `enabled: false`，打开**系统设置 › 身份认证 › LDAP / Active Directory** 的详情页（`/settings/authentication/ldap`）。该页面只读，显示当前生效的设置：服务器只显示协议、主机和端口，不会显示服务账号密码。在**测试连接**中输入用户名，例如 `dana.reed`，点击**测试**。测试会按 LDAP 已开启的情况检查配置，再显示每一步的结果，最后列出该用户所在的组及这些组授予的权限集。测试不需要员工的密码，也不会让任何人登录：服务端使用已配置的服务账号，通过加密连接绑定目录。

![连接测试通过，并列出 Dana Reed 所在的组及其授予的权限集](../assets/northstar-ldap-connection-test-cn.png)

_测试中的「不会发送密码」指的是员工的密码。截图来自测试目录，因此其中的 DN 和服务器与 Northstar 示例不同。_

测试连接需要单独的权限：**角色与权限**中的 **LDAP 目录 › 测试连接**（`authLdap.directory` `testConnection`），因为它会绑定服务账号并搜索目录。每人每分钟最多测试六次，每次测试都会记录到审计日志。

### 2. 开启 LDAP

把 `enabled` 设为 `true`（或设置 `LDAP_ENABLED=true`），然后重新加载配置或重启应用；环境变量在启动时读取。在**系统设置 › 身份认证**中，**LDAP / Active Directory** 显示为**已开启**，**登录页上会显示**中列出 **Northstar 域账号**标签。

![登录方式中的 LDAP / Active Directory，以及登录页上的 Northstar 域账号标签](../assets/northstar-ldap-methods-cn.png)

### 3. 使用目录账号登录

在登录页选择 **Northstar 域账号**，输入目录用户名和密码，点击**登录**。

![登录页上的 Northstar 域账号标签与目录用户名](../assets/northstar-ldap-sign-in-cn.png)

### 4. 确认登录身份

打开右上角用户菜单，可以看到 **Dana Reed** 和来自目录的邮箱。首次登录时已为她创建应用账号，并关联到她的目录条目。

![Dana Reed 登录后显示来自目录的姓名和邮箱](../assets/northstar-ldap-signed-in-cn.png)

### 5. 检查按组分配的权限集

详情页列出每个组映射及其授予的权限集。

![从目录组到权限集的组映射](../assets/northstar-ldap-group-mappings-cn.png)

在**用户管理**中，Dana Reed 除应用默认的**成员**外，还因目录组获得了 **Finance** 权限集。

![Dana Reed 因目录组获得 Finance 权限集](../assets/northstar-ldap-users-cn.png)

每次登录都会让用户恰好持有其所在映射组对应的权限集：离开 Finance 组的成员，下次登录时会失去 **Finance**。未纳入组映射的权限集，例如管理员手动分配的，不受影响。映射中引用了不存在的权限集时，详情页会显示错误、连接测试不通过，并拒绝会获得该权限集的用户登录。

目录组只通过你配置的映射授予业务权限。如果应用需要维护自己的组织或部门模型，可以通过 `authLdapServiceToken` 的 `onSignIn()` 监听已完成的登录，读取其中的 `directoryUser.groups`；`onBeforeSignIn()` 可以在写入任何数据之前拒绝登录。

## 账号规则

- **一个目录。** 一个应用连接一个目录，即它的 `ldap` 配置，可以配置多台服务器用于故障切换。`providerId`（默认 `ldap`）不能与其他登录方式使用的相同。
- **稳定标识。** 目录用户通过 `objectGUID`（Active Directory）或 `entryUUID`（OpenLDAP）关联到唯一的应用用户，改名或在组织单位之间移动都不受影响。有人登录后不要再修改 `attributes.id` 或 `providerId`。
- **首次登录。** 开启 `users.autoCreate`（默认开启）时，首次登录会用目录中的姓名和邮箱创建用户。关闭后，只有已关联或已匹配的用户可以登录。目录中没有邮箱的用户，会得到保留域名 `.invalid` 下的占位邮箱，该地址不会收到邮件。`users.defaultPermissionSets` 为新用户追加权限集。
- **已有账号。** `users.linkExistingBy: [email]` 或 `[username]` 会在首次登录时关联已有账号。这等于把该账号交给能控制目录中对应属性的人；只有当该属性由目录管理员管理、内容可信（例如经过验证的邮箱）时才开启。未开启时，新用户的邮箱若已属于其他账号，登录会被拒绝。
- **个人资料。** 每次登录都会用目录中的姓名更新，除非将 `users.syncName` 设为 `false`。邮箱同时也是账号的找回地址，只有开启 `users.syncEmail` 才会更新。
- **停用账号。** 在目录中被停用的 Active Directory 账号，会得到与密码错误相同的提示。被管理员停用的应用用户或服务账号，即使目录验证通过，也不能通过 LDAP 登录。
- **从目录中删除。** 下次登录找不到目录条目，登录被拒绝。应用用户、业务记录和权限集仍然保留，需要时在**用户管理**中停用。目录只在登录时检查，停用或删除目录账号不会结束已有会话，需要在**用户管理**中撤销。
- **没有定时同步。** 从未登录的人不会被创建，也不会按计划自动停用任何人。

目录拒绝的所有情况（用户不存在、密码错误或为空、账号已停用、匹配到多个条目）都返回同一条错误提示。具体原因写在服务端 `auth-ldap` 日志中。

![目录拒绝登录时统一显示的提示](../assets/northstar-ldap-wrong-password-cn.png)

## 命名登录标签

未命名时，标签显示 **LDAP 登录**。建议使用员工熟悉的目录名称：`ldap.label` 为所有语言设置同一个名称，`ldap.labels` 按语言分别设置。登录页依次使用读者所用语言的名称、同一语言其他地区的名称（简体与繁体中文之间不互通）、`label`、`en-US` 的名称。

```yaml
ldap:
  labels:
    en-US: Northstar AD
    zh-CN: Northstar 域账号
```

不要使用 Google、Microsoft 等云端登录的名称：用户会以为点击后跳转到对应平台，而这个标签是在本页直接输入目录密码。登录页属于应用源码，参见[声明登录页显示的登录方式](./sign-in-methods.md#声明登录页显示的登录方式)。

## 不同目录的注意事项

### Windows Active Directory

- **登录名。** 默认过滤器接受账户名（`dana.reed`）、账号上保存的 UPN（`dana.reed@northstar.example`）和 `NORTHSTAR\dana.reed`。账号上没有保存的 `name@domain` 无法找到。`NORTHSTAR\` 部分不会被校验，多域林中请只搜索一个域。
- **LDAP 签名。** 要求 LDAP 签名的域控制器（Windows Server 2025 新建域的默认设置）会以 `strongerAuthRequired` 拒绝未加密 LDAP 上的密码绑定，连接测试中显示为 `STRONGER_AUTH_REQUIRED`。请使用 LDAPS，或 `ldap://` 并设置 `startTls: true`；未加密的 LDAP 默认被拒绝，只有用于测试目录的 `allowInsecureTransport` 才会接受。
- **所属组很多。** 用户所属的组很多时，Active Directory 会分段返回 `memberOf`（`memberOf;range=0-1499`），插件会读取所有分段。组成员关系必须完整：返回不完整或引用其他服务器时，登录失败，而不是只授予部分权限集。Active Directory 返回指向应用分区的引用时，把 `groups.searchBase` 设为存放这些组的容器。
- **嵌套组。** `groups.nested: true` 会包含组所属的上级组。它在 `groups.searchBase` 下查找这些组，未设置时改用 `userSearch.base`，因此请设置存放组的容器，例如 `groups.searchBase: OU=Groups,DC=corp,DC=northstar,DC=example`。
- **限定组。** 只允许某个组的成员登录时，在用户过滤器的 `(&…)` 中加入 `(memberOf:1.2.840.113556.1.4.1941:=CN=NocoBase Users,OU=Groups,DC=corp,DC=northstar,DC=example)`。

### Google Workspace Secure LDAP

Secure LDAP 需要包含该功能的 Google Workspace 或 Cloud Identity 版本。在管理控制台的 **Apps › LDAP** 中添加 LDAP 客户端，授予验证用户凭据、读取用户信息和读取组信息的权限，下载客户端证书和私钥，并开启该客户端。

```yaml
ldap:
  enabled: false # 连接测试通过后再开启
  directoryType: openldap
  url: ldaps://ldap.google.com:636
  tls:
    cert: /etc/nocobase/ldap-client.crt
    key: /etc/nocobase/ldap-client.key # 或在 LDAP_TLS_KEY 中提供 PEM 文本
  userSearch:
    base: ou=Users,dc=northstar,dc=example
  groups:
    searchBase: ou=Groups,dc=northstar,dc=example
```

在 `directoryType: openldap` 下，即使没有配置组映射，插件每次登录也会查找用户所在的组，因此 LDAP 客户端需要读取组的权限；不需要组时，设置 `groups.mode: none`。客户端证书用于识别应用，不需要服务账号。私钥放在 `LDAP_TLS_KEY` 或只有应用可读的文件中，加密私钥的口令放在 `LDAP_TLS_PASSPHRASE`。在原路径更新证书后无需重启即可生效。用户按 `uid`（邮箱 `@` 之前的部分）查找；如需使用完整邮箱登录，把 `userSearch.filter` 设为 `(&(objectClass=person)(mail={{username}}))`。以上设置依据 Google 的 Secure LDAP 文档编写，尚未在真实的 Google Workspace 中测试；开启 LDAP 之前，请先用一个用户名运行连接测试。如果希望员工通过 Google 本身登录，请使用 OIDC。

### OpenLDAP

设置 `directoryType: openldap`。默认值随之变为按 `uid` 查找 `inetOrgPerson`、以 `entryUUID` 作为标识，并查找 `member` 为该用户的 `groupOfNames` 组。

## 排查问题

先在详情页运行连接测试；输入用户名时还会查找该用户并列出其所在的组。与目录通信时在第一个失败的步骤处停止，配置和权限集方面的问题则会全部列出。页面会把每一步显示为翻译后的提示；下表列出测试返回的、提示背后的响应代码。

| 连接测试响应代码                                                             | 含义                                                                                     | 检查什么                                                         |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `HOST_NOT_FOUND`                                                             | 无法解析主机名                                                                           | 应用服务器上的 DNS，而不是你自己电脑上的                         |
| `CONNECTION_REFUSED`、`TIMEOUT`、`HOST_UNREACHABLE`                          | 服务器拒绝连接或没有响应                                                                 | 636 或 389 端口、防火墙、`connectTimeout`                        |
| `TLS_FAILED`、`STARTTLS_FAILED`                                              | 证书不受信任或与主机名不符；`STARTTLS_FAILED` 也可能是服务器拒绝了 StartTLS              | `tls.ca`，以及 URL 中的主机名（或 `tls.serverName`）是否在证书中 |
| `CLIENT_CERT_REQUIRED`、`CLIENT_CERT_REJECTED`、`CLIENT_CERT_MAYBE_REJECTED` | 服务器要求客户端证书，或不接受所提供的证书；所有服务器都未说明原因就断开连接时为 `MAYBE` | `tls.cert` 和 `tls.key`、签发者和有效期                          |
| `CA_UNREADABLE`、`CLIENT_CERT_UNREADABLE`                                    | 证书或私钥文件无法读取                                                                   | 文件路径与权限                                                   |
| `SERVICE_BIND_REFUSED`                                                       | 目录拒绝了服务账号                                                                       | 完整的 `bindDn` 和当前的 `LDAP_BIND_PASSWORD`                    |
| `STRONGER_AUTH_REQUIRED`                                                     | 服务器拒绝在该连接上进行密码绑定                                                         | 使用 LDAPS 或 StartTLS                                           |
| `SEARCH_BASE_MISSING`                                                        | 用户搜索起点不存在                                                                       | `userSearch.base`                                                |
| `USER_NOT_FOUND`、`USER_AMBIGUOUS`                                           | 没有条目或有多个条目匹配该用户名                                                         | `userSearch.filter` 和 `userSearch.base`                         |
| `USER_DISABLED`                                                              | 账号在目录中已停用                                                                       | Active Directory 中的该账号                                      |
| `USER_NO_IDENTIFIER`                                                         | 条目没有 `objectGUID` / `entryUUID`                                                      | `attributes.id`，以及服务账号能否读取它                          |
| `GROUPS_FAILED`、`GROUPS_INCOMPLETE`                                         | 无法完整读取用户所在的组                                                                 | 组的读取权限、`groups.searchBase`                                |
| `GROUPS_MAPPING_AMBIGUOUS`                                                   | 按名称的映射匹配到用户的两个组                                                           | 改为按完整 DN 映射这些组                                         |
| `PERMISSION_SET_MISSING`                                                     | 组映射或 `users.defaultPermissionSets` 引用了不存在的权限集                              | 创建该权限集，或修正映射                                         |
| `DEADLINE_EXCEEDED`                                                          | 目录未在总时限内完成                                                                     | 服务器响应时间、`deadline`                                       |

| 登录返回                           | 含义                                                                               | 处理方式                                                                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `401 INVALID_USERNAME_OR_PASSWORD` | 目录拒绝：用户不存在、密码错误、账号已停用或匹配到多个条目                         | `auth-ldap` 日志会写明原因，包括 Active Directory 自己的原因，例如密码过期或账号锁定                                                                         |
| `503 LDAP_UNAVAILABLE`             | 无法使用目录                                                                       | 运行连接测试；日志会写明失败的步骤和代码                                                                                                                     |
| `404 LDAP_SIGN_IN_DISABLED`        | 已安装登录接口但 LDAP 登录未开启，或提供该接口的 `ldap(runtime)` 属于其他应用      | `ldap.enabled`，以及应用自己的 `server/config/auth.ts` 中的 `ldap(runtime)`。完全没有 `ldap(runtime)` 时该接口不存在，请求得到的是普通的 404，而不是这个代码 |
| `403 LDAP_USER_NOT_PROVISIONED`    | `users.autoCreate` 已关闭，且没有已关联或已匹配的应用用户                          | 创建或关联该用户，或允许自动创建                                                                                                                             |
| `403 LDAP_ACCOUNT_CONFLICT`        | 已有未关联的应用用户使用该邮箱，或多个匹配条件指向不同用户                         | 修改其中一个邮箱，或在可信目录中开启 `linkExistingBy`                                                                                                        |
| `403 LDAP_SIGN_IN_REFUSED`         | 应用拒绝：要授予的权限集不存在、按名称的映射有歧义，或 `onBeforeSignIn()` 检查拒绝 | 详情页和 `auth-ldap` 日志                                                                                                                                    |
| `403 ACCOUNT_DISABLED`             | 应用用户已被停用或删除                                                             | 在**用户管理**中启用被停用的用户；已删除的用户无法以此恢复                                                                                                   |
| `403 SERVICE_ACCOUNT_NO_LOGIN`     | 关联的用户是服务账号                                                               | 服务账号使用 [API keys](./api-keys.md)                                                                                                                       |

有两种错误会让应用在启动时就失败，而不是在请求时返回错误：注册了 LDAP 插件后，`auth.plugins` 中如果有不是用本应用自己的 runtime 创建的 `ldap(runtime)`，即使 LDAP 关闭，应用也无法启动；开启 `ldap.enabled` 而 `auth.plugins` 中没有 `ldap(runtime)` 时，校验不通过，应用同样无法启动。存在上述问题的配置重新加载会被拒绝，原有设置保持不变。

## 完成后如何检查

- 使用真实用户名运行连接测试，测试通过并列出预期的组和权限集。
- 目录用户可以从目录账号标签登录；再次登录时复用同一个应用用户。
- 密码错误、用户不存在、目录账号已停用时，显示同一条提示。
- 映射组的成员持有对应权限集，离开该组并重新登录后失去它；目录不会授予任何人管理员权限。
- 本地管理员的账号密码登录仍然可用，服务账号密码和客户端私钥都不在 `config.yml`、代码仓库和浏览器中。

需要调整需求时，返回[认证概览中的企业账号登录场景](./index.mdx#sso)，修改提示词后继续与 Agent 对话。
