---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "认证：钉钉"
description: "NocoBase 钉钉登录：配置登录回调地址，并在钉钉客户端中通过 OAuth 自动跳转或微应用免登访问 NocoBase。"
keywords: "钉钉,DingTalk,钉钉登录,自动登录,微应用免登,OAuth,Client ID,回调 URL,NocoBase"
---

# 认证：钉钉

## 介绍

启用「钉钉」插件后，用户可以使用钉钉账号登录 NocoBase。

## 激活插件

![](https://static-docs.nocobase.com/20260513231045.png)

## 在钉钉开发者后台申请接口权限

参考 <a href="https://open.dingtalk.com/document/orgapp/tutorial-obtaining-user-personal-information" target="_blank">钉钉开放平台 - 实现登录第三方网站</a>，创建一个应用。

进入应用管理后台，开通“个人手机号信息”和“通讯录个人信息读权限”。

![](https://static-docs.nocobase.com/202406120006620.png)

## 从钉钉开发者后台获取密钥

复制 Client ID 和 Client Secret。

![](https://static-docs.nocobase.com/202406120000595.png)

## 在 NocoBase 上添加钉钉认证

进入用户认证插件管理页面。

![](https://static-docs.nocobase.com/202406112348051.png)

添加 - 钉钉

![](https://static-docs.nocobase.com/202406112349664.png)

### 配置

![](https://static-docs.nocobase.com/20260513231225.png)

- Sign up automatically when the user does not exist - 开启后，如果通过账号绑定、用户名和手机号都找不到已有用户，NocoBase 会自动创建用户。
- Client ID 和 Client Secret - 填写上一步复制的信息。
- Redirect URL - 回调 URL，复制并进入下一步。

### 自动登录

在钉钉认证器中勾选「自动登录」，选择「自动登录模式」并保存。保存后，其他钉钉认证器的自动登录会同时关闭。用户在钉钉客户端内打开应用链接时，NocoBase 会尝试自动登录。在普通浏览器中，用户仍需在登录页点击钉钉登录按钮。

- **OAuth** — 选择「OAuth 自动跳转」并按下一步配置回调 URL。钉钉授权完成后，用户会回到原页面。此模式无需配置微应用首页
- **微应用免登** — 填写企业的 `Corp ID`，将微应用首页设为钉钉客户端可以访问的 NocoBase 地址。打开微应用时，NocoBase 会通过钉钉 JSAPI 获取 `authCode` 并完成登录

## 在钉钉开发者后台配置回调 URL

将复制的回调 URL 填写到钉钉开发者后台。

![](https://static-docs.nocobase.com/202406120012221.png)

## 登录

访问登录页面，点击登录表单下方按钮发起第三方登录。

![](https://static-docs.nocobase.com/202406120014539.png)
