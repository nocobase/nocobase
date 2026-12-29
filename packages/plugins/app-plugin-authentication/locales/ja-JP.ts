import type { AuditLocaleResource } from './en-US.js';

const jaJP: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: 'サインイン',
      signInWithEmail: 'メールアドレスでサインイン',
      signInWithUsername: 'ユーザー名でサインイン',
      signUp: 'アカウントを登録',
      signOut: 'サインアウト',
      changePassword: 'パスワードを変更',
      resetPassword: 'パスワードを再設定',
      updateProfile: 'プロフィールを編集',
      createApiKey: 'API キーを作成',
      revokeApiKey: 'API キーを失効させる',
      signInWithProvider: '外部アカウントでサインイン',
      requestPasswordReset: 'パスワードの再設定をリクエスト',
      changeEmail: 'メールアドレスを変更',
      deleteAccount: 'アカウントを削除',
      revokeSessions: 'セッションを終了',
      linkAccount: 'アカウントを連携',
      unlinkAccount: 'アカウントの連携を解除',
      deviceAuthorization: 'デバイスを承認',
      twoFactor: '2要素認証',
      passkey: 'パスキー',
      testAuthenticator: '認証方法をテスト',
    },
  },
  authenticators: {
    types: {
      username: 'ユーザー名でのサインイン',
      deviceAuthorization: 'コマンドラインでのサインイン',
      bearer: 'Bearer トークン',
      twoFactor: '2要素認証',
      social: 'ソーシャルサインイン',
      oidc: 'シングルサインオン（OIDC）',
    },
    fields: {
      verificationUri: '承認ページ',
      verificationUriHint: 'サインインを承認するページです。例：/device',
      expiresIn: 'コードの有効期間',
      expiresInHint: 'コードを承認できる時間です。例：10m',
      interval: 'ポーリング間隔',
      intervalHint: 'コマンドラインが結果を確認する間隔です。例：5s',
      clientIds: '許可するクライアント',
      clientIdsHint:
        'サインインを要求できるコマンドラインクライアントです。空の場合は nocobase-cli です。',
      provider: 'プロバイダー',
      clientId: 'クライアント ID',
      clientSecret: 'クライアントシークレット',
      tenantId: 'テナント ID',
      tenantIdHint:
        'Microsoft のみ：サインインを許可する Entra ID テナントです。',
      signUp: '不明なアカウント',
      signUpHint:
        'まだ連携されていないアカウントでサインインしたときに、ユーザーを作成するか、既存のユーザーのみに許可するかを選びます。',
      label: 'サインインページでの名前',
      labelHint:
        'サインインボタンの文字です。空の場合は認証方法の名前を使います。',
      socialLabelHint:
        'サインインボタンの文字です。空の場合は GitHub などのプロバイダー名を使います。',
      discoveryUrl: 'ディスカバリー URL',
      discoveryUrlHint:
        'プロバイダーの OpenID Connect 設定の URL です。ほかの URL は自動で取得されます。',
      authorizationUrl: '認可 URL',
      authorizationUrlHint:
        'ディスカバリー URL がないプロバイダーのみ、トークン URL と一緒に設定します。',
      tokenUrl: 'トークン URL',
      userInfoUrl: 'ユーザー情報 URL',
      scopes: 'スコープ',
      scopesHint:
        'アプリがプロバイダーに要求する範囲です。空の場合は openid、profile、email です。',
      pkce: 'PKCE',
      pkceHint:
        'サインインコードが他人に使われることを防ぎます。プロバイダーが対応していない場合のみオフにしてください。',
      issuer: '認証アプリに表示する名前',
      issuerHint:
        'Google Authenticator や 1Password などでコードの横に表示されます。空の場合は NocoBase です。',
      trustDeviceDays: 'デバイスを信頼する日数',
      trustDeviceDaysHint:
        '0～365。この期間、信頼したデバイスではコードを求めません。0 の場合はサインインのたびに求めます。',
    },
    signUp: {
      create: 'ユーザーを作成',
      existing: '既存のユーザーのみサインイン可能',
    },
    hints: {
      callbackUrl: 'コールバック URL',
      savedNotInUse: '保存しましたが、使用されていません：{{message}}',
      shadowed:
        '環境変数が現在の値を固定しています：{{paths}}。ここで変更するには環境変数を削除してください。',
    },
    usedBy: {
      notificationChannel: '通知チャネル：{{name}}',
      userSync: 'ユーザー同期：{{name}}',
    },
    test: {
      connected: '接続できました。',
      failed: '接続に失敗しました。',
      unreachable:
        'プロバイダーに接続できません。URL とネットワークを確認してください。',
      discoveryInvalid:
        'この URL は有効な OpenID Connect 設定を返しませんでした。ディスカバリー URL を確認してください。',
      credentialsRejected:
        'プロバイダーがクライアント ID またはクライアントシークレットを拒否しました。',
      tokenEndpointFailed:
        'プロバイダーのトークン URL が正しく応答しませんでした。トークン URL を確認してください。',
    },
    problems: {
      duration:
        '{{label}}には 30s、10m、1h のような時間の長さを指定してください。',
      trustDeviceDays: '{{label}}には 0～365 の整数を指定してください。',
    },
    errors: {
      readOnly: 'このアプリは実行中に設定を変更できません。',
      notFound: '{{name}} という認証方法はありません。',
      nameTaken: '名前 {{name}} は使用されています。別の名前にしてください。',
      typeUnknown:
        '認証タイプ {{type}} を提供するプラグインがこのアプリにありません。',
      singletonExists:
        'このタイプの認証方法は 1 つだけです。{{name}} がすでにあります。',
      notRestorable:
        '{{name}} はここで追加されたため、復元できるデプロイ設定がありません。',
      notDeletable:
        '{{name}} はデプロイ設定で定義されているため削除できません。代わりに無効にしてください。',
      inUse:
        '{{name}} は使用中です：{{labels}}。先にそちらで別の認証方法を選んでください。',
      identityChange:
        'この変更により、連携済みの {{total}} 件のアカウントがサインインできなくなる可能性があります。続行するには確認してください。',
      identityChangeUsedBy:
        'この変更により、この認証方法を使用している同期ソース（{{names}}）が同期できなくなる可能性があります。続行するには確認してください。',
      identityChangeLinkedAndUsedBy:
        'この変更により、連携済みの {{total}} 件のアカウントがサインインできなくなり、この認証方法を使用している同期ソース（{{names}}）が同期できなくなる可能性があります。続行するには確認してください。',
      lastSignInMethod:
        'これは利用できる最後のサインイン方法です。先に別のサインイン方法を有効にしてください。',
      secretRequired:
        'アドレスが別のサーバーを指しているため、シークレットをもう一度入力してください。シークレットがデプロイ側で設定されている場合は、アドレスもそちらで変更してください。',
      testLimited:
        '接続テストの回数が多すぎます。1 分後にもう一度お試しください。',
      testUnsupported: 'タイプ {{type}} の認証方法には接続テストがありません。',
      invalid: '{{name}} はこの設定では使用できません：{{message}}',
    },
  },
};

export default jaJP;
