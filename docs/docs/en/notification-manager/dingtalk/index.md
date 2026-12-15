---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "DingTalk notifications"
description: "Use DingTalk work notifications to send messages from NocoBase, such as notifying a requester when an order is approved."
keywords: "DingTalk,DingTalk notifications,NocoBase,ActionCard,Markdown"
---

# DingTalk notifications

Use DingTalk work notifications to send messages from NocoBase, such as notifying a requester when an order is approved.

## Configure the channel

1. Enable the **DingTalk** and **Notification Manager** plugins. Follow [DingTalk authentication](../../auth-verification/auth-dingtalk/index.md) to configure and enable an authenticator. Enter the Client ID, Client Secret, and Agent ID of the same DingTalk application.
2. In **Notification Manager**, add a **DingTalk** channel, select the authenticator, and save.

NocoBase first checks for a DingTalk account linked to the selected authenticator. For unlinked users, it tries the configured identifier field and the username. If you selected `mobile`, it also checks the user's phone number. Recipients can receive notifications without signing in through DingTalk first if NocoBase can resolve their DingTalk `userid`.

## Send a workflow notification

In the workflow's **Notification** node, select the DingTalk channel, add recipients, and choose a message template.

- **Text** — Send a plain text message of up to 500 characters.
- **Markdown** — Enter a title and Markdown body with optional images and links.
- **ActionCard** — Link the whole card to one page or assign a separate URL to each button.
- **Form (OA)** — Display key-value pairs such as an order number and amount. You can set separate links for mobile and desktop.

![Send a workflow notification — Text](https://static-docs.nocobase.com/20260513232435.png)

![Send a workflow notification — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## Related links

- [DingTalk authentication](../../auth-verification/auth-dingtalk/index.md)
- [Synchronize user data from DingTalk](../../users-permissions/sync/sources/dingtalk.md)
