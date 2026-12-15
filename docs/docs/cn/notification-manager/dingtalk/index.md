---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "通知：钉钉"
description: "在 NocoBase 中，你可以通过钉钉工作通知向用户发送消息，比如在订单通过审批时通知申请人。"
keywords: "钉钉,工作通知,通知渠道,工作流,DingTalk,NocoBase,ActionCard,Markdown"
---

# 通知：钉钉

在 NocoBase 中，你可以通过钉钉工作通知向用户发送消息，比如在订单通过审批时通知申请人。

## 配置通知渠道

1. 启用「钉钉」和「通知管理」插件。按照[认证：钉钉](../../auth-verification/auth-dingtalk/index.md)配置并启用认证器，填写同一钉钉应用的 Client ID、Client Secret 和应用 AgentId
2. 进入「通知管理」，添加「钉钉」渠道，选择刚才配置的认证器并保存

NocoBase 优先使用收件人与该认证器绑定的钉钉账号。对于尚未绑定的用户，系统会尝试根据认证器配置的唯一标识字段和用户名查找钉钉用户。如果选择了 `mobile`，还会尝试使用用户的手机号。只要能匹配到钉钉 `userid`，收件人就无需先登录钉钉完成绑定。

## 在工作流中发送通知

在工作流的「通知」节点中选择钉钉渠道，添加收件人，再根据消息内容选择模板。

- **文本** — 发送纯文本，建议控制在 500 字以内
- **Markdown** — 填写标题和 Markdown 正文，可以添加图片和链接
- **ActionCard** — 填写卡片标题和正文，选择整张卡片跳转到同一页面，或为每个按钮分别设置跳转链接
- **Form (OA)** — 用键值对展示订单号、金额等信息，可以分别设置移动端和电脑端的详情链接

![在工作流中发送通知 — 文本](https://static-docs.nocobase.com/20260513232435.png)

![在工作流中发送通知 — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## 相关链接

- [认证：钉钉](../../auth-verification/auth-dingtalk/index.md)
- [从钉钉同步用户数据](../../users-permissions/sync/sources/dingtalk.md)
