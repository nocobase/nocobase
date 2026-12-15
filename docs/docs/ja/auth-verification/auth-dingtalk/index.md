---
pkg: '@nocobase/plugin-auth-dingtalk'
---

# 認証：DingTalk

## はじめに

「認証：DingTalk」**プラグイン**を利用すると、ユーザーはDingTalkアカウントを使ってNocoBaseにログインできます。

## プラグインを有効にする

![](https://static-docs.nocobase.com/20260513231045.png)

## DingTalk開発者コンソールでAPI権限を申請する

<a href="https://open.dingtalk.com/document/orgapp/tutorial-obtaining-user-personal-information" target="_blank">DingTalkオープン**プラットフォーム** - サードパーティWebサイトへのログインを実装する</a> を参考に、アプリケーションを作成してください。

アプリケーション管理コンソールに入り、「個人携帯電話番号情報」と「アドレス帳個人情報読み取り権限」を有効にしてください。

![](https://static-docs.nocobase.com/202406120006620.png)

## DingTalk開発者コンソールから認証情報を取得する

Client ID と Client Secret をコピーします。

![](https://static-docs.nocobase.com/202406120000595.png)

## NocoBaseにDingTalk認証を追加する

ユーザー認証**プラグイン**管理ページに移動します。

![](https://static-docs.nocobase.com/202406112348051.png)

「追加」-「DingTalk」

![](https://static-docs.nocobase.com/202406112349664.png)

### 設定

![](https://static-docs.nocobase.com/20260513231225.png)

- ユーザーが存在しない場合に自動でサインアップする - 連携済みのアカウント、ユーザー名、電話番号のいずれでも既存のユーザーが見つからない場合にユーザーを作成します。
- Client ID と Client Secret - 前のステップでコピーした情報を入力します。
- Redirect URL - コールバックURLです。コピーして次のステップに進んでください。

### 自動ログイン

DingTalk 認証器で「自動ログイン」を有効にし、モードを選んで保存します。他の DingTalk 認証器の自動ログインは無効になります。DingTalk 内でアプリのリンクを開くと、NocoBase が自動ログインを試みます。通常のブラウザーではログイン画面で DingTalk を選択します。

- **OAuth** — OAuth リダイレクトを選び、次の手順でコールバック URL を設定します。認可後に元のページに戻ります。ミニアプリのホームページは不要です。
- **DingTalk ミニアプリ** — 組織の `Corp ID` を入力し、DingTalk からアクセスできる NocoBase の URL をミニアプリのホームページに設定します。起動時に NocoBase が DingTalk JSAPI で `authCode` を取得してログインします。

## DingTalk開発者コンソールでコールバックURLを設定する

コピーしたコールバックURLをDingTalk開発者コンソールに貼り付けます。

![](https://static-docs.nocobase.com/202406120012221.png)

## ログイン

ログインページにアクセスし、ログインフォームの下にあるボタンをクリックして、サードパーティログインを開始します。

![](https://static-docs.nocobase.com/202406120014539.png)
