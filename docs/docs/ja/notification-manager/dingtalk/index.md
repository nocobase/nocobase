---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "DingTalk 通知"
description: "NocoBase から DingTalk の業務通知を送信できます。たとえば、注文の承認を申請者に知らせることができます。"
keywords: "DingTalk,DingTalk 通知,NocoBase,ActionCard,Markdown"
---

# DingTalk 通知

NocoBase から DingTalk の業務通知を送信できます。たとえば、注文の承認を申請者に知らせることができます。

## 通知チャンネルの設定

1. 「DingTalk」と「通知管理」プラグインを有効にします。[DingTalk 認証](../../auth-verification/auth-dingtalk/index.md)に従って認証器を設定し、有効にします。同じアプリの Client ID、Client Secret、Agent ID を入力します。
2. 「通知管理」で「DingTalk」チャンネルを追加し、設定した認証器を選んで保存します。

NocoBase は選択した認証器に連携済みのアカウントを優先します。未連携の場合は、設定した識別子フィールドとユーザー名を使い、`mobile` の場合は電話番号も確認します。DingTalk の `userid` を特定できれば、受信者が事前に DingTalk でログインする必要はありません。

## ワークフローから通知を送信する

「通知」ノードで DingTalk チャンネルを選択し、受信者を追加してテンプレートを選びます。

- **テキスト** — 500 文字以内のプレーンテキストを送信します。
- **Markdown** — タイトルと Markdown 本文を入力します。画像やリンクも追加できます。
- **ActionCard** — カード全体にリンクを設定するか、ボタンごとにリンク先を指定します。
- **Form (OA)** — 注文番号や金額などをキーと値のペアで表示します。モバイルと PC で別々のリンクを指定できます。

![ワークフローから通知を送信する — テキスト](https://static-docs.nocobase.com/20260513232435.png)

![ワークフローから通知を送信する — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## 関連リンク

- [DingTalk 認証](../../auth-verification/auth-dingtalk/index.md)
- [DingTalk からユーザーデータを同期する](../../users-permissions/sync/sources/dingtalk.md)
