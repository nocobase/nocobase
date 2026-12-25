# @nocobase/app-plugin-authentication

`@nocobase/app-plugin-authentication` 是 NocoBase 应用的认证基础包。它把 Better Auth 接入 NocoBase 的数据库和缓存，提供 Hono 中间件、浏览器认证客户端、React 上下文、路由守卫和不依赖页面的认证动作 hooks，并注册「系统设置 › 身份认证」和「个人设置 › 账号与安全」两个页面。

内置的默认登录方式是邮箱或用户名加密码。社交登录、OIDC、设备登录等其他登录方式通过 Better Auth 的配置和插件扩展。

两步验证已经内置，默认关闭：管理员在「系统设置 › 身份认证」打开「两步验证」后立即生效，不需要重启，也不需要写代码。之后每个人可以在「个人设置 › 账号与安全」用身份验证器应用自行开启，并保存备用码；没有开启的人登录方式不变。开启的人用密码登录时要再输入 6 位验证码或一个备用码，可以选择信任当前设备。单点登录、社交登录和 LDAP 登录不经过这一步。

## 接管页面和接口

应用可以接管（eject）以下页面和接口，把源码复制到应用中定制：

| 单元                            | 内容                                                                     |
| ------------------------------- | ------------------------------------------------------------------------ |
| `authenticationSettings`        | 页面：系统设置 › 身份认证（`/settings/authentication`）                  |
| `authenticationSsoGuide`        | 旧的单点登录指南地址，跳转到「认证器」标签页                             |
| `authenticationPasskeyGuide`    | 页面：通行密钥指南（`/settings/authentication/passkey`）                 |
| `accountSecurity`               | 页面：个人设置 › 账号与安全（`/me/security`）                            |
| `authenticationGetCapabilities` | 接口：`GET /api/authentication/capabilities`，登录前读取，保持匿名可访问 |
| `authenticationGetSettings`     | 接口：`GET /api/authentication/settings`                                 |
| `authenticationUpdateSettings`  | 接口：`PATCH /api/authentication/settings`                               |
| `authenticationListProviders`   | 接口：`GET /api/authentication/providers`                                |

Better Auth 的 `/api/auth/*` 协议随配置和所启用的 Better Auth 插件变化，仍由插件提供，不能接管。

运行 `pnpm nocobase plugin eject authentication --list` 查看清单，或者指定要接管的单元：

```sh
pnpm nocobase plugin eject authentication authenticationSettings authenticationListProviders
```

接管后的身份认证页面通过 `client/page-parts/authentication-settings-page` 组合 `useAuthenticationSettingsPage` 和各个面板；账号与安全页面通过 `client/page-parts/account-security-page` 组合 `useAccountSecurity` 和各个面板。如果只想整页替换而不复制源码，也可以在 `authentication({ settingsComponentLoader, accountSecurityComponentLoader })` 中传入组件，或通过 `routeComponentOverrides` 按路由 ID 替换。

## 权限

身份认证页面的路由声明了 `pageAccess('settings.authentication')`。页面数据来自 `authentication.settings` 资源：`GET /api/authentication/settings` 需要其 `read` 操作（`resource:authentication.settings`，旧授权中写作 `settings:authentication.settings`），`PATCH` 还需要 `configure` 操作。这两个接口只接受个人登录会话，不接受 API Key。

本插件不依赖授权插件。安装了授权插件时，授权插件绑定 `authenticationAuthorizationToken`，本插件据此声明 `authentication.settings` 资源，并自行绑定 `authenticationSettingsAccessToken` 和 `authenticationSettingsConfigureAccessToken` 两个检查；没有授权插件时，这两个设置接口对所有人返回 `403`。

## 文档入口

- 面向应用开发者的功能介绍和 Agent 用法：NocoBase 文档站「内置能力 / 登录注册」。
- 面向应用 Agent 的开发约定：本包的 `skills/nocobase-app-plugin-authentication/`。插件注册到应用后会同步到应用的 `.agents/skills/`，不要直接修改同步后的副本。

## 包入口

| 入口                                                                                 | 用途                                                                                                                                    |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `@nocobase/app-plugin-authentication`                                                | 服务端入口，与 `/server` 相同                                                                                                           |
| `@nocobase/app-plugin-authentication/server`                                         | 服务端插件、`authenticationToken`、`defineAuthConfig`、`AuthConfig`、用户管理服务、`signInMethodsToken`、存储和数据库适配等             |
| `@nocobase/app-plugin-authentication/server/route-kit`                               | 接管接口时使用：接口的 schema、`requireAuthenticationSettings()`、`requireAuthenticationSettingsConfigure()`、设置读取和保存服务        |
| `@nocobase/app-plugin-authentication/testing`                                        | 供其他包测试使用：`signIn()` 以真实会话登录测试应用，`DEFAULT_ADMIN_CREDENTIALS` 为默认管理员账号                                       |
| `@nocobase/app-plugin-authentication/client`                                         | 客户端注册函数 `authentication()`（默认导出）、`AuthenticationProvider`、`useAuthentication()`、路由守卫、路由 ID、无页面依赖的认证动作 |
| `@nocobase/app-plugin-authentication/client/plugin`                                  | 只导入客户端注册函数 `authentication()`                                                                                                 |
| `@nocobase/app-plugin-authentication/client/actions`                                 | 无页面依赖的认证动作 hooks 和 `useAuthenticationErrorResolver()`                                                                        |
| `@nocobase/app-plugin-authentication/client/settings-components`                     | 设置页面通用组件：`PageContainer`、`PageHeader`、`Panel`、`SettingsPage`、`SettingsLoadError`、`RetryButton`                            |
| `@nocobase/app-plugin-authentication/client/page-parts/authentication-settings-page` | 接管身份认证页面使用：`useAuthenticationSettingsPage`、`AuthenticatorsTab`、`SessionTab`                                                |
| `@nocobase/app-plugin-authentication/client/page-parts/sso-guide-page`               | 原单点登录指南的内容 `SsoGuideContent`，供仍使用它的应用保留；默认页面不再渲染它，而是跳转到「认证器」标签页                            |
| `@nocobase/app-plugin-authentication/client/page-parts/method-guide-page`            | 接管两步验证或通行密钥指南使用：`MethodGuideContent`                                                                                    |
| `@nocobase/app-plugin-authentication/client/page-parts/account-security-page`        | 接管账号与安全页面使用：`useAccountSecurity`、`ProfilePanel`、`PasswordPanel`、`DevicesPanel`、`LinkedAccountsPanel`                    |
| `@nocobase/app-plugin-authentication/package.json`                                   | 包的清单                                                                                                                                |

根入口是服务端入口，浏览器代码必须从 `@nocobase/app-plugin-authentication/client` 或其子路径导入。

`/client` 还导出：

- 会话：`useAuthentication()` 返回 `{ client, session, isPending, refresh, signedOut, adoptSession, pendingSessionToken }`，`useAuthenticationClient()` 只返回 Better Auth 客户端。`refresh()` 读取会话失败（5xx、429 或网络错误）时会拒绝（reject）并保留当前会话，只有服务端明确答复无人登录时才清空会话。服务端确认退出登录后调用 `signedOut()`，即使随后读取会话失败也会立即清空本地身份；改密并退出其他设备后，`adoptSession(token)` 记下新会话并持续重读，直到读取成功，期间 `pendingSessionToken` 标识当前设备。
- 守卫：`AuthenticationGuard`、`RequiredAuthentication`、`GuestAuthentication`。访客路由在登录成功后跳转到 `?redirect=` 指定的应用内路径，没有时跳转到 `/`。
- 路由 ID：`AUTHENTICATION_SETTINGS_ROUTE_ID`、`AUTHENTICATION_SSO_GUIDE_ROUTE_ID`、`AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID`、`AUTHENTICATION_PASSKEY_GUIDE_ROUTE_ID`、`ACCOUNT_SECURITY_ROUTE_ID`。
- 认证动作：`usePasswordLogin`、`usePasswordRegistration`、`usePasswordResetRequest`、`usePasswordReset`，均返回 `{ submit, isPending, error }`，后三个还返回 `isSuccess`。`error` 为 `{ message, code }`：`code` 是服务端错误码，`message` 是插件按错误码给出的本地化文案，不会是服务端返回的英文消息。
- 其他：`usePasswordSignInAvailable()`、`useSignUpAvailable()`、`usePasswordResetCapability()`、`useAuthenticationSettings()`、`useAuthenticationProviders()`、`createAuthClient`、`AuthConfig`（Better Auth 客户端选项类型）、`authenticationClientToken`、`authenticationPermissionCheckToken`、`authenticatorPlaceholdersToken`。

## API 文档

应用的 OpenAPI 文档在 `GET /api/swagger`（JSON），Swagger UI 页面在 `GET /api/swagger/docs`。本插件为它们注册访问检查：带有效登录会话的请求可以读取，匿名请求得到 `401`，`error.reason` 为 `API_DOCS_UNAUTHENTICATED`。检查按插件自己的方式解析会话，但不延长会话有效期、不写 Cookie。注册了 `@nocobase/app-plugin-api-keys` 的应用里，带有效 API Key 的请求同样可以读取。

本插件还把 Better Auth 的端点并入文档：由 Better Auth 自带的 OpenAPI 生成器生成，路径为完整的 `/api/auth/...`，标签为 `Authentication`，包括应用配置的 Better Auth 插件（如用户名登录、API Key）的端点。只有浏览器才能走完的步骤不列入文档：社交登录跳转 `/sign-in/social`、`/link-social`，OAuth 回调 `/callback/{id}`，邮件链接 `/verify-email`、`/reset-password/{token}`、`/delete-user/callback`，以及 HTML 错误页 `/error`。Better Auth 自己的 `/reference` 页面不对外提供。

## 登录页面归应用所有

插件不提供 `/login` 等登录页面路由，也不提供这些路由的覆盖约定。认证守卫会跳转到 `/login`，因此使用本插件的应用必须在自己的 `client/routes.ts` 中声明 `/login`、`/register`、`/forgot-password` 和 `/reset-password` 四条 `auth: 'guest'` 路由。

仓库内唯一的应用模板 `app-template-default` 已内置这些路由：

- 页面在 `client/pages/auth/`，把插件的认证动作 hooks 接到通过 NocoBase UI Library 安装的展示组件上（`client/extensions/nocobase-auth-forms/`、`nocobase-auth-methods/`、`nocobase-auth-split-layout/`）。这些文件属于应用，可以直接修改，但优先通过页面和组件的 props 组合定制。
- `/device` 页面（`client/pages/auth/device.tsx`，`auth: 'optional'`）配合 `client/extensions/nocobase-device-approval/`，让命令行工具通过浏览器完成登录确认；未登录的访问者会被带到 `/login?redirect=...`，登录后再回到该页面。
- 登录页通过 `useAuthenticatorSignInButtons()` 和 `useAuthenticatorSignInMethods()` 显示已启用的登录方式，在「系统设置 › 身份认证 › 认证器」中添加或启用后，刷新登录页即可看到，无需修改代码。`client/plugins.ts` 以 `authentication()` 注册插件；只有自行编写按钮或表单、不使用这两个 hooks 的登录页，才需要传入 `signInButtons` 和 `signInMethods` 列出页面实际显示的内容。
- 在「认证器」标签页关闭「邮箱和密码」（即 `auth.emailAndPassword.enabled: false`）后，邮箱登录、用户名登录和密码注册立即不可用，登录页通过 `usePasswordSignInAvailable()` 隐藏密码表单；用户名、密码和相关设置保留，重新启用即可恢复。自行编写的登录页也应使用这个 hook。
- 关闭自助注册时设置 `auth.emailAndPassword.disableSignUp: true`；模板的登录表单会隐藏注册链接，`/register` 会跳转回 `/login`，页面和路由保留，改回设置即可恢复。

### 客户端会话准备

`useAuthentication()` 仍保留 `preparation` 和 `retryPreparation()` 以兼容旧代码，它们与会话查询的 `isPending`、`refresh()` 相互独立。`preparation` 始终为 `ready`：已登录页面不再等待实时连接，因为会话、权限和页面数据都经由 HTTP 传递。每当出现新的用户和会话组合（包括携带 Cookie 启动、退出登录和切换账号），Provider 仍会重连已经创建的实时客户端，确保连接不会沿用匿名或之前的身份。没有任何逻辑等待这次握手；重连的主题确认后，就绪屏障会让授权失效，已订阅的页面随之刷新。`retryPreparation()` 立即重连，而不是等待下一次自动重试。没有实时客户端时无需重连，也不会为此创建连接。过时的会话查询不会恢复旧会话。

模板把 `SessionPreparation` 放在 `RequiredAuthentication` 之内、应用布局之外。用户变化时它会重新挂载已登录区域；设备离线或连接无法建立时，在页头下方显示一条不阻塞页面的警告，并提供重试操作，但从不阻塞页面。运行时的重连和权限通知仍会让授权失效，卸载受保护的页面及其弹出层；服务端授权不受影响。

## 应用配置

模板中的 `server/config/auth.ts` 和 `client/config/auth.ts` 分别提供认证的服务端和客户端选项，两端都从对应入口导入 `AuthConfig`。服务端用 `defineAuthConfig({ defaults: { ... } })`（来自 `@nocobase/app-plugin-authentication/server`）声明 `auth` 配置段，以获得插件的配置校验、`AUTH_*` 环境变量映射、可在设置页面实时修改的配置项，以及登录页需要读取的公开字段；仍使用普通 `defineAppConfig` 的应用可以启动，但插件会在启动时给出警告，浏览器也无法得知注册是否开放。

登录方式写在 `auth.authenticators` 中，按名称列出，每项是带 `type` 和 `enabled` 的纯数据。模板默认启用 `username`、`api-key`、`device`（类型 `device-authorization`）和 `bearer`；社交登录和 OIDC 使用 `type: social` 和 `type: oidc`。可以在 `config.yml`、配置存储或环境变量中修改，无需重启，共享配置存储的所有实例都会生效；某一项配置有误时只停用这一项，并写入日志。`client/config/auth.ts` 不需要再列出对应的客户端插件。

`plugins` 和 `socialProviders` 仍然可用，并优先于相同 id 的 `authenticators` 配置；带回调的插件和 Better Auth 的其他插件仍写在 TS 中。插件通过 `authenticatorTypesToken`、`defineAuthenticatorVariant()` 和 `clientAuthenticatorTypesToken` 提供新的类型，用法见随包发布的 Skill。

部署密钥写在 `config.yml` 的 `secrets.keys` 或环境变量 `SECRETS_KEYS` 中：Better Auth 的密钥由它派生，已有的 `auth.secret` 作为旧密钥保留，用于解密之前加密的数据。更换当前密钥会让所有用户重新登录。

单点登录或社交登录的提供方缺少必要配置（如缺少 client id、client secret，或 `genericOAuth()` 缺少 discovery 或 authorization URL）时，身份认证页面会把该提供方标为异常，并在其右侧面板列出缺少的配置项。`GET /api/authentication/settings` 以 `incompleteProviders` 字段返回这些信息，没有任何一个配置完整的提供方时，该登录方式的状态为 `incomplete`。

关闭、恢复或删除登录方式时，如果操作后没有其他可以单独登录的方式，`PATCH /api/authentication/settings` 以及更新、删除认证器的接口会返回 `400`，`error.reason` 为 `AUTHENTICATION_LAST_SIGN_IN_METHOD`，避免所有人都无法登录。

### 初始管理员

在首次运行 Seed 前，通过应用的 `config.yml` 设置 `users.initialAdmin`：

```yaml
users:
  initialAdmin:
    username: my_admin
    email: admin@example.com
    password: your-initial-password
```

不配置整个 `initialAdmin` 节点时，非生产环境保留默认账号 `nocobase/admin123`；`NODE_ENV=production` 时缺少 `users.initialAdmin`，或密码仍是 `config.example.yml` 中的示例值（如 `admin123`），Seed 会拒绝执行并报错。显式配置时必须提供非空密码，长度须在 `auth.emailAndPassword.minPasswordLength` 与 `maxPasswordLength` 之间（默认 8–128），省略用户名则使用 `nocobase`，省略邮箱则使用 `admin@nocobase.com`。用户名支持 3–30 个字母、数字、下划线或点，邮箱须为有效地址，两者存储时均转为小写。密码经哈希后写入数据库，配置值不传给 Better Auth 的运行时选项。

配置只在用户表为空时生效。已有安装、重复执行 Seed 或之后修改配置，都不会重置账号或密码。root 授权 Seed 使用相同配置中的用户名定位管理员。

## 用户管理

`userAdministrationServiceToken` 提供用户管理服务，供用户插件和应用的服务端代码使用：查询、创建、修改、停用、启用、重置密码、注销会话、服务账号和删除。用户名不符合 `username()` 插件的规则时返回错误码 `INVALID_USERNAME`，为服务账号设置密码时返回 `SERVICE_ACCOUNT_NO_PASSWORD`。

`remove(userId, actorId)` 和 `removeMany(userIds, actorId)` 在事务内软删除账号：永久停用并隐藏账号，保留 `deletedAt`、`deletedBy` 和原身份用于历史归属，删除登录账户、会话、待用的验证记录以及通行密钥、两步验证和设备登录记录。删除前的业务检查由上层服务通过 `beforeUserRemovalToken` 注册的钩子完成；这两个方法不做授权，不能直接暴露为未经授权的接口。已删除的账号不能重新启用，用户名和邮箱仍然占用。

## 找回密码邮件

插件自己通过应用的 `mailers` 发送找回密码邮件，不需要通知插件或邮箱插件：用 `defineMailersConfig` 声明发件服务，可选地用 `auth.passwordReset.mailer` 指定其中一个（否则使用 `mailers.default`），配置 `app.publicOrigin`，并显式开启 `auth.passwordReset.enabled: true`。每封邮件发送时都会重新选择发件服务，因此运行中新增或修改的发件服务无需重启即可生效。旧应用中的内联 `auth.email`（SMTP 或 Resend）和已弃用的 `auth.passwordReset.emailChannel` 仍然兼容。示例、环境变量、优先级和迁移方法见 [身份认证邮件配置](skills/nocobase-app-plugin-authentication/references/authentication-email.md)。

## 常用命令

```bash
pnpm --filter @nocobase/app-plugin-authentication lint
pnpm --filter @nocobase/app-plugin-authentication typecheck
pnpm --filter @nocobase/app-plugin-authentication test
pnpm --filter @nocobase/app-plugin-authentication build
```
