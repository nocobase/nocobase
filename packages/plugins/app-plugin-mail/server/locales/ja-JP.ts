import type { LocaleResource } from '@nocobase/i18n';

import pagesJaJP from '../../shared/locales/pages.ja-JP.js';
import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  access: pagesJaJP.access,
  errors: {
    originalNotFound: '元のメールは、メールプロバイダーにもう残っていません。',
    originalTooLarge:
      '元のメールが、ダウンロードの上限の 40 MiB を超えています。',
    operationUnsupported: 'このメールの操作は利用できません。',
    connectionAuthenticationFailed:
      '{{protocol}} の認証に失敗しました。ログイン名と、パスワードまたはアプリパスワードを確認してください。',
    connectionHostNotFound:
      '{{protocol}} のホストが見つかりません。サーバーのホスト名を確認してください。',
    connectionConnectionRefused:
      '{{protocol}} の接続が拒否されました。ホスト、ポート、サーバーの稼働状況を確認してください。',
    connectionConnectionTimeout:
      '{{protocol}} の接続がタイムアウトしました。サーバーとネットワークの設定を確認してください。',
    connectionCertificateInvalid:
      '{{protocol}} の証明書を検証できませんでした。証明書とホスト名を確認してください。',
    connectionTlsFailed:
      '{{protocol}} の TLS ネゴシエーションに失敗しました。SSL/STARTTLS の設定とポートを確認してください。',
    connectionConnectionFailed:
      '{{protocol}} で接続できませんでした。サーバーとネットワークの設定を確認してください。',
    connectionHostNotAllowed:
      'この {{protocol}} サーバーのアドレスは使用できません。メールプロバイダーが公開しているサーバーのアドレスを使用してください。',
    connectionConnectionLost:
      '{{protocol}} の接続が切れました。もう一度お試しください。',
    imapMoveLocationChanged:
      '選択したフォルダーまたはメールが変更されました。同期してから、元のフォルダーを開き直してください。',
    imapMoveNotWritable:
      '選択したフォルダーではこの操作を行えません。メールボックスの権限を確認してください。',
    imapMoveSourceRequired:
      '移動または削除する前に、このメールがあるフォルダーを開いてください。',
    imapMoveUnsupported:
      'このサーバーではメールを安全に移動できません。お使いのメールアプリで操作してください。',
    imapTrashNotFound:
      'このアカウントにはゴミ箱フォルダーがありません。お使いのメールアプリで操作してください。',
    imapMoveOutcomeUnknown:
      '移動が完了していないか、結果を確認できません。メールボックスを確認してから再試行してください。',
    invalidRecipient:
      '送信する前に、宛先のメールアドレスと表示名を修正してください。',
    accessDenied: 'メールへのアクセス権が必要です。',
    idempotencyConflict:
      'この冪等キーは、すでに別のリクエストで使用されています。',
    invalidRequest: 'メールのリクエストが正しくありません。',
    accountCredentialsInvalid:
      'メールボックスの認証に失敗しました。ログイン名と、パスワードまたは認証コードを確認し、IMAP/SMTP が有効になっていることを確かめてください。Gmail などのサービスでは、アプリパスワードが必要な場合があります。',
    requestFailed: 'メールのリクエストを処理できませんでした。',
    providerRateLimited:
      'メールサービスへのリクエストが多すぎます。しばらくしてからもう一度お試しください。',
    providerUnavailable:
      'メールサービスに接続できませんでした。しばらくしてからもう一度お試しください。',
    reauthorizationRequired:
      'このメールアカウントを使用するには、再接続してください。',
    syncRunNotFound: 'メールの同期ログが見つかりません。',
    forwardAttachmentUnavailable:
      '元の添付ファイルをダウンロードできません。元のメールを確認して再試行してください。',
    attachmentsTooLarge:
      '添付ファイルの合計サイズは 25 MB 以下にしてください。',
    messageNotFound: 'メールが見つかりません。',
    authorizationStateRequired: 'メールの認証状態の情報が必要です。',
    settingsChanged:
      'ほかのユーザーが設定を変更しました。再読み込みしてからもう一度お試しください。',
    settingsStoreDisabled:
      'このアプリケーションには設定ストアがないため、設定は config.yml でのみ変更できます。',
    settingsSecretKeys:
      'ここにシークレットを保存する前に、config.yml で secrets.keys を設定してください。',
    settingsRejected:
      '設定を適用できませんでした。値を確認してもう一度お試しください。',
    providerNameTaken: 'この名前はすでに使用されています。',
    providerInUse: 'このプロバイダーで接続しているアカウントがまだあります。',
    providerNotDeletable:
      'このプロバイダーはデプロイの設定に含まれているため、無効化のみ可能です。',
    providerNotFound: 'このプロバイダーはもう存在しません。',
  },
};

export default jaJP;
