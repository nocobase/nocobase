# @onetwosmall/plugin-auth-email

NocoBase 邮箱验证码登录插件：用户使用邮箱地址 + 一次性验证码登录。

## 功能特性

- **邮箱验证码登录** — `Email` 认证类型读取认证器上选择的验证器，并通过 `@nocobase/plugin-verification` 校验验证码
- **自动注册** — 可选：首次登录成功时自动创建用户
- **验证器选择** — 管理员在认证器上选择已有的邮箱验证器（场景 `auth-email`）
- **V1 与 V2 客户端支持** — 登录表单与认证器设置同时兼容旧版 SchemaComponent 与 FlowEngine V2 运行时

## 安装

```bash
yarn add @onetwosmall/plugin-auth-email
```

## 配置

1. 安装并启用 `@nocobase/plugin-verification` 与 `@onetwosmall/plugin-verification-email`，并创建 **邮箱验证码** 验证器（SMTP 配置在该验证器中完成）。
2. 启用本插件。
3. 进入 **认证** > **认证器** > **新建** > **邮箱**。
4. 选择邮箱验证器，可选开启 **"用户不存在时自动注册"**。

## 依赖

- `@nocobase/plugin-auth` — 核心认证插件
- `@nocobase/plugin-verification` — 验证码基础设施
- `@onetwosmall/plugin-verification-email` — 提供 `email-otp` 验证类型、SMTP 服务商与 `emailOTP` 资源（运行时必需）

## 许可

AGPL-3.0
