# @onetwosmall/plugin-verification-email

NocoBase 邮箱验证码验证插件。通过 SMTP 发送验证码，并向 `@nocobase/plugin-verification` 的使用方（认证器、双因素、用户中心绑定）提供该验证类型。

## 功能特性

- **`email-otp` 验证类型** — 每个验证器可单独配置验证码长度、类型（数字/字母/混合）、有效期与重发间隔
- **SMTP 服务商** — 主机、端口、SSL、账号密码，以及邮件主题与 HTML 模板（带实时预览）
- **邮件模板** — 发送时自动替换 `[code]` 与 `[expires]` 占位符
- **资源接口** — `emailOTP`（发送验证码）与 `emailOTPProviders`（服务商列表），v1/v2 客户端共用
- **V1 与 V2 客户端支持** — 验证器管理表单、验证表单、绑定表单同时兼容旧版 SchemaComponent 与 FlowEngine V2 运行时

## 安装

```bash
yarn add @onetwosmall/plugin-verification-email
```

## 配置

1. 启用 `@nocobase/plugin-verification` 与本插件。
2. 进入 **验证** > **验证器** > **新建**，选择 **邮箱验证码**。
3. 配置验证码参数与 **服务商**（SMTP）：主机、端口、安全连接、用户名、密码、发件人、主题与 HTML 模板。

## 使用方

`@onetwosmall/plugin-auth-email` 使用本插件的验证器完成邮箱验证码登录：它注册 `auth:signIn:email` 动作，并允许管理员在认证器上选择邮箱验证器。

## 许可

AGPL-3.0
