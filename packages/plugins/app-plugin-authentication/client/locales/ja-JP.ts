import auditLabels from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: '問題が発生しました。もう一度お試しください。',
    network:
      'サーバーに接続できませんでした。ネットワーク接続を確認して、もう一度お試しください。',
    rateLimited:
      '試行回数が多すぎます。しばらくしてからもう一度お試しください。',
    INVALID_EMAIL_OR_PASSWORD:
      'メールアドレスまたはパスワードが正しくありません。',
    INVALID_USERNAME_OR_PASSWORD:
      'ユーザー名またはパスワードが正しくありません。',
    INVALID_PASSWORD: 'パスワードが正しくありません。',
    INVALID_EMAIL: '正しいメールアドレスを入力してください。',
    INVALID_USERNAME:
      'ユーザー名に使えるのは、半角の英数字、アンダースコア、ピリオドだけです。',
    USERNAME_TOO_SHORT: 'ユーザー名が短すぎます。',
    USERNAME_TOO_LONG: 'ユーザー名が長すぎます。',
    USERNAME_IS_ALREADY_TAKEN: 'このユーザー名はすでに使用されています。',
    USER_ALREADY_EXISTS: 'このメールアドレスのアカウントはすでにあります。',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      'このメールアドレスのアカウントはすでにあります。別のメールアドレスを使ってください。',
    PASSWORD_TOO_SHORT: 'パスワードが短すぎます。',
    RESET_PASSWORD_DISABLED:
      '自分でパスワードをリセットする機能は無効になっています。管理者に依頼してください。',
    PASSWORD_TOO_LONG: 'パスワードが長すぎます。',
    EMAIL_NOT_VERIFIED:
      'サインインする前に、メールアドレスの確認を完了してください。',
    INVALID_TOKEN: 'リンクが正しくないか、有効期限が切れています。',
    TOKEN_EXPIRED: 'リンクの有効期限が切れています。',
    ACCOUNT_DISABLED:
      'このアカウントは無効になっています。管理者に問い合わせてください。',
    SERVICE_ACCOUNT_NO_LOGIN:
      'サービスアカウントではサインインできません。API キーでのみ使えます。',
    invalidOriginWithAddress:
      'このアドレスからのアクセスは許可されていません。config.yml の app.publicOrigin を {{origin}} に設定し、アプリケーションを再起動してから、もう一度お試しください。',
    INVALID_ORIGIN:
      'このアドレスからのアクセスは許可されていません。config.yml の app.publicOrigin を確認し、アプリケーションを再起動してから、もう一度お試しください。',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'ほかにサインイン方法がないため、連携を解除できません。',
    INVALID_CSRF_ORIGIN:
      '別のサイトから送信されたため、リクエストを受け付けませんでした。ページを再読み込みして、もう一度お試しください。',
    SESSION_NOT_FRESH:
      'セキュリティ保護のため、いったんサインアウトし、サインインし直してからもう一度お試しください。',
    ACCOUNT_NOT_FOUND:
      'アカウントが見つかりませんでした。ページを再読み込みして、もう一度お試しください。',
    APP_ACCESS_DENIED:
      'このアカウントでは、このアプリケーションにアクセスできません。',
    SESSION_EXPIRED:
      'セッションが切れました。もう一度サインインしてからお試しください。',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      'この外部アカウントは、すでに別のユーザーと連携されています。',
    LINKED_ACCOUNT_ALREADY_EXISTS: 'このアカウントはすでに連携されています。',
    CREDENTIAL_ACCOUNT_NOT_FOUND:
      'このアカウントにはパスワードが設定されていません。',
    INVALID_CODE:
      'コードが正しくありません。スマートフォンの時刻が合っているか確認し、現在のコードを入力してください。',
    INVALID_BACKUP_CODE:
      'バックアップコードが正しくないか、すでに使用されています。',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      'コードの誤りが多すぎます。もう一度パスワードでサインインしてください。',
    ACCOUNT_TEMPORARILY_LOCKED:
      'コードの誤りが多すぎるため、アカウントを一時的にロックしました。15分後にもう一度お試しください。',
    INVALID_TWO_FACTOR_COOKIE:
      '時間が経過しました。もう一度パスワードでサインインしてください。',
    TWO_FACTOR_NOT_ENABLED: 'このアカウントには2要素認証が設定されていません。',
    TOTP_ALREADY_ENABLED:
      '2要素認証はすでに設定されています。ページを再読み込みしてください。',
  },
  settings: {
    title: '認証',
    navigationDescription:
      'サインイン、登録、パスワードの再設定、サインインの有効期間を設定します。',
    description:
      'サインイン、登録、パスワードの再設定、サインインの有効期間を設定します。',
    loadFailed: '認証設定を読み込めませんでした。',
    retry: '再試行',
    yes: 'はい',
    no: 'いいえ',
    source: {
      env: '環境変数',
      file: 'config.yml',
      code: 'コード',
      default: '既定',
      store: 'この画面で保存',
    },
    columns: {
      source: '設定元',
    },
    duration: {
      days_one: '{{count}}日',
      days_other: '{{count}}日',
      hours_one: '{{count}}時間',
      hours_other: '{{count}}時間',
      minutes_one: '{{count}}分',
      minutes_other: '{{count}}分',
      seconds_one: '{{count}}秒',
      seconds_other: '{{count}}秒',
    },
    tabs: {
      authenticators: 'サインイン方法',
      session: 'セッションとセキュリティ',
    },
    status: {
      enabled: '有効',
      incomplete: '設定に不足あり',
      disabled: '無効',
      error: '使用されていません',
      notConfigured: '未設定',
    },
    methods: {
      missingSettings: '「{{provider}}」に不足している設定：{{settings}}',
      migration: 'データベースのマイグレーション',
      password: {
        title: 'パスワード',
        descriptionEmail: 'メールアドレスとパスワード',
        description: 'メールアドレスまたはユーザー名とパスワード',
      },
      device: {
        title: 'コマンドラインからのサインイン',
        description:
          'コマンドラインツールのサインインをブラウザーで承認（/device）',
      },
      apiKey: {
        title: 'API キー',
        description:
          'サインインページを使わずに、プログラムから API を呼び出し',
      },
      sso: {
        title: 'シングルサインオン（OIDC）',
        description: 'Feishu、DingTalk、WeCom、Okta、Microsoft Entra ID など',
      },
      social: {
        title: 'ソーシャルアカウント',
        description: 'Google、GitHub、Microsoft など',
      },
      twoFactor: {
        title: '2要素認証',
        description: 'パスワードに続けてワンタイムコードを入力',
      },
      passkey: {
        title: 'パスキー',
        description: '指紋、顔、セキュリティキーでサインイン',
      },
    },
    registration: {
      title: 'セルフ登録',
      selfSignUp: 'ユーザー自身による登録',
      allowed: '許可',
      notAllowed: '許可しない',
      autoSignIn: '登録後すぐにサインイン',
      requireEmailVerification: 'メールアドレスの確認',
      required: '必須',
      notRequired: '不要',
      invite: '招待',
      inviteAction: '「ユーザー」で招待',
      inviteLabel: '招待リンク',
      inviteValue: '「ユーザー」から送信',
      inviteEmail: '招待メール',
    },
    password: {
      username: 'ユーザー名',
      usernameValue:
        '半角の英数字、アンダースコア、ピリオドで{{min}}〜{{max}}文字（大文字と小文字は区別しません）',
      minLength: '最小文字数',
      maxLength: '最大文字数',
      characters: '文字',
    },
    reset: {
      enabled: 'メールで再設定',
      senderMailer: '送信サービス「{{name}}」を使用',
      senderInline: 'auth.email（{{provider}}）を使用',
      sender_legacyChannel: '以前の形式の通知チャネルを使用',
      sender_custom: 'アプリケーション独自の送信処理',
      sender_none: 'メールの送信サービスが設定されていません',
      publicOrigin: 'アプリケーションの公開アドレス',
      publicOriginMissing: '未設定のため、再設定用のリンクを作成できません',
      customLabel: 'パスワード再設定メール',
      mailer: '送信サービス',
      mailerDefault: '既定の送信サービス（{{name}}）',
      mailerDefaultNone: '既定の送信サービス',
      addMailChannel: '「通知」でメールチャネルを追加',
    },
    session: {
      title: 'セッション',
      expiresIn: 'サインインの有効期間',
      updateAge: '更新間隔',
      updateAgeValue: '{{duration}}に1回まで',
      storage: '保存先',
      storage_database: 'データベース',
      storage_cache: 'キャッシュのみ',
      cookieCache: 'Cookie キャッシュ',
      cookie: 'Cookie',
      httpsOnly: 'HTTPS のみ',
      httpAndHttps: 'HTTP と HTTPS',
    },
    security: {
      title: '鍵と Cookie',
      signingKeys: '署名キー',
      keys_authSecret: 'auth.secret を1つだけ使用（バージョン管理なし）',
      keys_authSecrets_one:
        'auth.secrets で設定、現在は v{{version}}、以前のバージョンを{{count}}件保持',
      keys_authSecrets_other:
        'auth.secrets で設定、現在は v{{version}}、以前のバージョンを{{count}}件保持',
      keys_secretsKeys_one:
        'secrets.keys から生成、現在は v{{version}}、以前のバージョンを{{count}}件保持',
      keys_secretsKeys_other:
        'secrets.keys から生成、現在は v{{version}}、以前のバージョンを{{count}}件保持',
      oauthTokens: '外部サービスのトークン',
      encrypted: '暗号化して保存',
      notEncrypted: '暗号化せずに保存',
      rateLimit: 'サインインの回数制限',
      rateLimitEnabled: 'リクエスト数を制限',
      rateLimitWindow: '集計する時間',
      rateLimitMax: '時間内の最大リクエスト数',
      requests: '回',
    },
    blocked: {
      title: 'サインインできないアカウント',
      disabled: '無効なユーザー',
      service: 'サービスアカウント',
      none: 'なし',
      count_one: '{{count}}件',
      count_other: '{{count}}件',
    },
    off: '無効',
    form: {
      unsaved: '保存していない変更があります',
      discard: '変更を破棄',
      save: '保存',
      saved: '設定を保存しました',
      savedNow: 'これ以降のサインインとリクエストに適用されます。',
      shadowed:
        'まだ適用されていません。環境変数の設定が優先されています：{{name}}',
      overridden:
        'まだ適用されていません。デプロイ時の設定が優先されています。',
      discardTitle: '保存していない変更を破棄しますか？',
      discardDescription:
        '変更はまだ保存されていません。このまま続けると失われます。',
      keepEditing: '編集を続ける',
      readOnlyFrom: 'ここでは変更できません。設定元：',
      unit: '単位',
      units: {
        seconds: '秒',
        minutes: '分',
        hours: '時間',
        days: '日',
      },
      viewOnly:
        'これらの設定は閲覧のみ可能です。変更するには、「認証」の「設定」の権限が必要です。',
      storeDisabled:
        'このアプリケーションは設定を保存する仕組みを使っていないため、ここでは保存できません。config.yml を編集して再起動してください。',
      noStore:
        'アプリケーションの実行中は、これらの設定を変更できません。config.yml を編集して再起動してください。',
      errors: {
        range: '{{min}}〜{{max}}の整数を入力してください。',
        durationRange: '{{min}}〜{{max}}の範囲で入力してください。',
        minAboveMax: '最小文字数は、最大文字数以下にしてください。',
        updateAgeAboveExpiry: 'サインインの有効期間以下にしてください。',
        noVerificationSender:
          '確認メールを送る送信サービスがまだありません。先にメールチャネルを追加してください。',
        noResetSender:
          '再設定メールを送る送信サービスがまだありません。先にメールチャネルを追加してください。',
        invalid: 'この値は使用できません。',
        conflict:
          'ほかの人が先にこの設定を変更しました。最新の値を読み込みましたが、入力した変更は残っています。確認してもう一度保存してください。',
        readOnly: 'この設定はここでは保存できません。',
        locked:
          '変更した設定の中に、デプロイ時の設定で固定されているものがあります。ここでは変更できません。',
        forbidden: 'この設定を変更する権限がありません。',
        failed: '設定を保存できませんでした。もう一度お試しください。',
        partial: '変更の一部だけが保存されました。',
      },
    },
  },
  guide: {
    handOver: 'エージェントに依頼',
    promptHint:
      'このアプリケーションの設定をもとに作成しています。必要に応じて編集してからコピーしてください。',
    publicOriginMissing:
      'app.publicOrigin が設定されていないため、プロンプトでは現在表示中のアドレス（{{origin}}）を使っています。公開アドレスと同じか確認してください。',
    notes: '注意事項',
    after: 'デプロイ後',
    passkey: {
      title: 'パスキーを有効にする',
      description:
        '有効にすると、「アカウントとセキュリティ」でパスキー（指紋、顔、セキュリティキー）を追加でき、サインインページに「パスキーでサインイン」が表示されます。コードの変更、データベースのマイグレーション、再デプロイが必要です。次のプロンプトを、アプリケーションのリポジトリで開発用エージェント（Claude Code や Codex など）に渡してください。このページでは何も保存されません。',
      note1:
        'パスキーは HTTPS でのみ使えます（localhost は例外）。それ以外では、ブラウザーに拒否されます。',
      note2:
        'デプロイ後にドメインを変更すると、追加済みのパスキーはすべて使えなくなります。',
      after:
        'サインインページには「パスキーでサインイン」、「アカウントとセキュリティ」には「パスキー」が表示されます。',
    },
  },
  prompt: {
    title: 'プロンプト',
    copy: 'プロンプトをコピー',
    label: '開発用エージェントへのプロンプト',
    followSignIn:
      'nocobase-app-plugin-authentication スキルのリファレンス「Adding sign-in methods」に従ってください：',
    followPlugin:
      'nocobase-app-plugin-authentication スキルのリファレンス「Enabling an official Better Auth plugin」に従ってください：',
    discoveryUnknown:
      '（{{name}} が公開している OIDC ディスカバリー URL。末尾は /.well-known/openid-configuration）',
    sso: {
      intro:
        'この NocoBase アプリケーションで、{{name}} によるシングルサインオンを有効にしてください（auth.authenticators、type: oidc）。',
      add: 'server/config/auth.ts の authenticators に、type: oidc、discoveryUrl {{discovery}} の {{id}} を追加し、すでにある項目は残してください。',
    },
    application:
      'アプリケーション名は {{appName}}、アドレスは {{origin}} です。',
    oauth: {
      intro:
        'この NocoBase アプリケーションで {{name}} でのサインインを有効にしてください。type: social は {{name}} に対応していないため、auth.authenticators で type: oidc を使って接続します。これは OAuth 2.0 プロバイダーのエンドポイントも受け付けます。',
      add: 'server/config/auth.ts の authenticators に type: oidc の {{id}} を追加し、すでにある項目は残してください。{{name}} が OIDC ディスカバリーを公開している場合は discoveryUrl を設定します。公開していない場合は、{{name}} のドキュメントに従って authorizationUrl、tokenUrl、userInfoUrl を設定してください。この場合、ユーザー情報はアカウント ID を sub または id で返し、メールアドレスも返す必要があります。{{name}} の仕様がこれと異なる場合は、Skill の authenticators リファレンスの「Provide a type from the application」に従って、専用の認証方法のタイプを登録してください。',
    },
    social: {
      intro:
        'この NocoBase アプリケーションで、{{name}} によるサインインを有効にしてください（auth.authenticators、type: social）。',
      add: 'server/config/auth.ts の authenticators に、type: social、provider: {{id}} の {{id}} を追加し、すでにある項目は残してください。',
    },
    custom: {
      intro:
        'この NocoBase アプリケーションで {{name}} とのシングルサインオンを有効にしてください。{{name}} のサインインは OIDC 標準に従っていないため、type: oidc では接続できません。専用の認証方法のタイプを登録し、auth.authenticators で設定してください。',
      add: 'Skill の authenticators リファレンスの「Provide a type from the application」に従い、server/providers/{{id}}-sign-in.ts で authenticatorTypesToken を通じてタイプ {{type}} を登録し、そのプロバイダーを server/providers/index.ts に追加してください。次に、server/config/auth.ts の authenticators にこのタイプの {{id}} を追加し、すでにある項目は残してください。',
      feishu:
        'クライアント ID は Feishu アプリの App ID、クライアントシークレットは App Secret です。アカウントは union_id で識別します。メールアドレスが必要な場合は、Feishu アプリで権限 contact:user.email:readonly を有効にし、scopes で要求してください。',
      dingtalk:
        'クライアント ID とクライアントシークレットは DingTalk アプリのものを使います。アプリには権限 Contact.User.Read が必要です。アカウントは unionId で識別します。自分の組織だけに限定する場合は、scopes で openid と corpid を要求し、corpId が異なるトークンを拒否してください。',
      wecom:
        'クライアント ID は企業の CorpID、クライアントシークレットはアプリの Secret、agentId はアプリの AgentId です。アカウントは userid で識別します。WeCom の管理コンソールで、{{origin}} のドメインをアプリの Web サインイン用コールバックドメインに設定し、サーバーの送信元 IP アドレスを信頼済み IP に追加してください。',
    },
    credentials:
      'clientId と clientSecret は、env で環境変数 {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET から割り当て、コードには決して書き込まないでください。',
    firstSignIn: {
      create:
        '初回サインイン：アカウントを自動で作成し、セルフ登録と同じロールを割り当てます（signUp: create）。',
      existing:
        '初回サインイン：既存のアカウントのみ許可します（signUp: existing）。先に「ユーザー」で招待し、本人が「アカウントとセキュリティ」で {{name}} を連携してからサインインします。',
    },
    matching:
      'authenticators はプロバイダー側の ID でアカウントを照合し、メールアドレスで既存ユーザーに統合することはありません。account.accountLinking は変更しないでください。',
    callback:
      'コールバック URL は {{callback}} です。app.publicOrigin が {{origin}} であることを確認してください。',
    checkProvider:
      'サインインページに「{{name}} でサインイン」が表示されることと、アカウントとセキュリティで {{name}} の連携と連携解除ができることを確認してください。どちらにも自動で表示されるため、client/plugins.ts の変更は不要です。サインインページがまだ useAuthenticatorSignInButtons() を呼び出していない場合だけ、追加してください。',
    testsProvider:
      'サインインの流れを確認するテストを追加し、lint、typecheck、test、build を実行してください。データベースのマイグレーションは不要です。',
    configIntro: '設定例：',
    config: {
      merge: '既存の defineAuthConfig() に統合し、すでにある項目は残す',
      discovery: 'A. プロバイダーが OIDC discovery を公開している場合。',
      endpoints:
        'B. 通常の OAuth 2.0: 代わりにこの項目を使います。ユーザー情報は sub または id と、email を返す必要があります。',
      placeholderEmail:
        'Better Auth にはメールアドレスが必要です。.invalid で終わるアドレスにメールは届きません。',
      authCode:
        'DingTalk は認可コードを authCode で返しますが、Better Auth は code を読み取ります。',
      corpToken:
        '企業のアクセストークンは返さないでください。Better Auth が本人のトークンとして保存してしまいます。',
    },
    doneProvider:
      '完了したら、変更したファイルと、デプロイ時に設定が必要な環境変数を教えてください。',
    passkey: {
      intro:
        'この NocoBase アプリケーションでパスキーを有効にしてください（Better Auth の公式プラグイン passkey、パッケージは @better-auth/passkey）。',
      add: "better-auth と同じバージョンの @better-auth/passkey をインストールしてください。server/config/auth.ts の plugins に @better-auth/passkey の passkey を追加し、rpName は {{appName}} とします。rpID（ホスト名）と origin はコードに直接書かず、app.publicOrigin から読み取ってください。公開アドレスは {{origin}} なので、app.publicOrigin にはこの値を設定します。snake_case の列名からは credentialID という名前に戻せないため、schema: { passkey: { fields: { credentialID: 'credentialId' } } } を渡してください。client/config/auth.ts には @better-auth/passkey/client の passkeyClient を追加します。既存のプラグインは残してください。",
      migration:
        'インストール済みのバージョンの passkey スキーマ（1.7.21 用はスキルに記載）に沿ったマイグレーションを database/main/migrations/ に追加してください。credentialID は credentialId として保存します。passkey テーブルを作成し、down も実装してください。better-auth 自体の migrate やスキーマ生成は実行しないでください。',
      account:
        '「アカウントとセキュリティ」に「パスキー」のセクションを追加し（ページを拡張するか、authentication({ accountSecurityComponentLoader }) で差し替え）、パスキーの追加、名前の変更、削除をできるようにしてください。',
      signIn:
        'サインインページに「パスキーでサインイン」を追加してください（signIn.passkey）。',
      tests:
        '「アカウントとセキュリティ」に「パスキー」、サインインページにパスキーのボタンが表示されることを確認してください。マイグレーションのテストを追加し、lint、typecheck、test、build を実行してください。',
    },
    doneMethod:
      '完了したら、変更したファイルと、デプロイ時の注意点を教えてください。',
  },
  sso: {
    breadcrumb:
      'シングルサインオンまたは外部アカウントでのサインインを有効にする',
    title: 'シングルサインオン（OIDC）を有効にする',
    socialTitle: 'ソーシャルアカウントでのサインインを有効にする',
    description:
      'ID プロバイダーでアプリケーションを作成してから、次のプロンプトをアプリケーションのリポジトリで開発用エージェント（Claude Code や Codex など）に渡してください。クライアントシークレットはデプロイ環境の環境変数に保存し、ここには入力しません。このページでは何も保存されません。',
    provider: 'ID プロバイダー',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'その他',
    id: '識別子',
    idLocked:
      '{{name}} の ID で、コールバック URL の一部になります。別のプロバイダーを使う場合は「その他」を選んでください。',
    idHint:
      'コールバック URL の一部になります。デプロイ後に変更すると、連携済みのアカウントが使えなくなります。',
    createApp: '1. {{name}} でアプリケーションを作成',
    copy: 'コピー',
    copied: 'コピーしました',
    callbackHint:
      '{{name}} の開発者コンソールで、このコールバック URL をリダイレクト URL に設定し、クライアント ID とクライアントシークレットを控えておいてください。',
    publicOriginMissing:
      'app.publicOrigin が設定されていないため、コールバック URL には現在表示中のアドレスを使っています。公開アドレスと同じか確認してください。',
    firstSignIn: '2. 初回サインイン',
    create: 'アカウントを自動で作成',
    createHint:
      '{{name}} で初めてサインインすると、セルフ登録と同じロールで新しいユーザーを作成します。',
    existing: '既存のアカウントのみ',
    existingHint:
      '先に「ユーザー」で招待します。招待された人は「アカウントとセキュリティ」で {{name}} を連携すると、サインインに使えるようになります。',
    handOver: '3. エージェントに依頼',
    promptHint:
      '上で選んだ内容が反映されます。必要に応じて編集してからコピーしてください。',
    deploy: '4. デプロイ',
    deployDescription:
      'デプロイ環境に {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET を設定し、再デプロイしてください。「サインイン方法」の該当する行が「有効」になり、サインインページに「{{name}} でサインイン」が表示されます。',
    back: '戻る',
  },
  authenticatorUi: {
    listFailed: '認証方法を読み込めませんでした。',
    loadFailed: 'ページのこの部分を読み込めませんでした。',
    copy: '{{name}}をコピー',
    copied: 'コピーしました',
    copyFailed:
      'コピーできませんでした。テキストを選択してコピーしてください。',
    columns: {
      name: '名前',
      type: 'タイプ',
      config: '設定場所：{{path}}',
    },
    signIn: {
      failed: 'サインインできませんでした。もう一度お試しください。',
      notLinked:
        'このアカウントはまだユーザーと連携されていません。別の方法でサインインし、「アカウントとセキュリティ」で連携してください。',
      signUpDisabled:
        'このアカウントに対応するユーザーがいません。管理者に依頼してください。',
      cancelled: 'サインインはキャンセルされました。',
    },
    form: {
      addTitle: '認証方法を追加',
      addDescription: '保存するとすぐに使用されます。再起動は不要です。',
      nameHint:
        '英小文字、数字、ハイフンを使用し、英字で始めます。後から変更できません。',
      callbackUrl: 'コールバック URL',
      callbackHint: 'この URL を ID プロバイダーに登録してください。',
      locked: 'デプロイで設定されているため、ここでは変更できません。',
      onePerLine: '1 行に 1 つ入力します。',
      choose: '選択してください',
      keepSecret: '保存済みです。変更しない場合は空のままにします。',
      test: '接続テスト',
      testPassed: '接続できました。',
      testFailed: '接続をテストできませんでした。もう一度お試しください。',
      saved: '{{name}} を保存しました',
      saveFailed: '認証方法を保存できませんでした。もう一度お試しください。',
      errors: {
        required: 'この項目を入力してください。',
        name: '英小文字、数字、ハイフンを 32 文字以内で使用し、英字で始めてください。',
        nameTaken: 'この名前はすでに使用されています。',
      },
      added: '{{name}} を追加しました',
      create: '追加して有効にする',
      advanced: '詳細設定',
    },
    restore: {
      title: '{{name}} を元に戻しますか？',
      description:
        'ここで保存した設定を削除し、デプロイの設定を再び使用します。',
      action: 'デプロイの設定に戻す',
      done: '{{name}} を元に戻しました',
    },
    identityChange: {
      title: 'アカウントの識別方法を変更しますか？',
      description:
        '{{name}} には連携済みのアカウントが {{total}} 件あります。変更後はプロバイダーがこれらの人を別の ID で識別し、サインインできなくなる可能性があります。',
      action: '変更する',
    },
    actionsFor: '{{name}} の操作',
    use: '{{name}} を使用',
    turnOn: '有効にする',
    turnOff: '無効にする',
    turnedOn: '{{name}} を有効にしました',
    turnedOff: '{{name}} を無効にしました',
    toggleFailed: '{{name}} を変更できませんでした。もう一度お試しください。',
    linkedAccounts: '連携済みアカウント',
    usedByLabel: '使用元',
    usedBy: '使用元：{{names}}',
    inCode:
      'アプリケーションのコードが {{path}} で設定しているため、ここでは表示のみです。',
    notOnPage: '有効ですが、サインインページには表示されません。',
    openSettings: '設定を開く',
    password: {
      title: 'メールとパスワード',
      rules: 'サインインとパスワード',
      registration: '登録と招待',
      recovery: 'パスワードの再設定',
      off: 'パスワードによるサインイン、登録、アカウントの再設定はできません。パスワード、ユーザー名、この設定は保持されます。',
      username: 'ユーザー名でのサインイン',
      usernameHint:
        'オフにすると、メールアドレスとパスワードでのみサインインできます。',
    },
    commandLine: {
      bearer: 'Bearer トークンによるアクセス',
      bearerHint:
        'コマンドラインツールはサインイン後、このトークンで API を呼び出します。',
    },
    apiKeys: {
      description:
        'キーの作成と失効は API キーのページで行います。無効の間、既存のキーは保持されますが受け付けられません。',
      manage: 'API キーを管理',
    },
    twoFactor: {
      description:
        'パスワードに続けてワンタイムコードを入力します。利用は任意で、各自が「アカウントとセキュリティ」で設定します。',
    },
    activation: {
      title: '{{name}} を利用できるようにする',
      hint: 'この行を開発エージェントに渡してください。アプリケーションを再デプロイすると、この種類をここで追加できます。',
    },
    remove: {
      title: '{{name}} を削除しますか？',
      description:
        'すぐにこの方法ではサインインできなくなり、設定も削除されます。',
      linked:
        'すぐにこの方法ではサインインできなくなり、設定も削除されます。連携済みアカウント：{{total}}。',
      action: '削除',
      done: '{{name}} を削除しました',
      failed: '{{name}} を削除できませんでした。もう一度お試しください。',
    },
  },
  twoFactorSignIn: {
    title: '2要素認証',
    description: '認証アプリに表示されている6桁のコードを入力してください。',
    code: '確認コード',
    backupDescription:
      '保存したバックアップコードを1つ入力してください。各コードは1回だけ使えます。',
    backupCode: 'バックアップコード',
    trust: 'このデバイスを{{duration}}間信頼する',
    submit: '確認',
    useBackup: 'バックアップコードを使う',
    useApp: '認証アプリを使う',
    back: 'サインインに戻る',
  },
  account: {
    title: 'アカウントとセキュリティ',
    navigationDescription: 'サインイン情報、パスワード、デバイスを管理します。',
    description:
      'サインイン情報、パスワード、デバイスを管理します。変更は自分のアカウントだけに適用されます。',
    cancel: 'キャンセル',
    save: '保存',
    failed: '問題が発生しました。もう一度お試しください。',
    loadFailed: 'サインイン情報を読み込めませんでした。',
    profile: {
      title: 'プロフィール',
      name: '表示名',
      change: '表示名を変更',
      changed: '表示名を変更しました',
    },
    signIn: {
      title: 'サインイン情報',
      username: 'ユーザー名',
      email: 'メールアドレス',
      contactAdmin:
        'ユーザー名やメールアドレスを変更するには、管理者に依頼してください。',
    },
    password: {
      title: 'パスワード',
      changedAt: '最終変更：{{date}}',
      change: 'パスワードを変更',
      none: '連携したアカウントでサインインしているため、パスワードはありません。',
      mismatch: '新しいパスワードが一致しません。',
      changed: 'パスワードを変更しました',
      current: '現在のパスワード',
      new: '新しいパスワード',
      confirm: '新しいパスワード（確認）',
      revokeOthers: 'ほかのデバイスからサインアウト',
      revokeOthersCount_one: 'ほかのデバイスからサインアウト（{{count}}台）',
      revokeOthersCount_other: 'ほかのデバイスからサインアウト（{{count}}台）',
    },
    twoFactor: {
      title: '2要素認証',
      descriptionOn:
        'サインイン時に、パスワードに続けて認証アプリのコードを入力します。',
      descriptionOff:
        'サインイン時に、パスワードに続けて認証アプリのコードを入力します。パスワードが漏れても、それだけではサインインできません。',
      noPassword:
        'アカウントにパスワードが設定されていないため、2要素認証は必要ありません。',
      setUp: '設定する',
      newCodes: 'バックアップコードを再発行',
      turnOff: '無効にする',
      setUpTitle: '2要素認証を設定',
      setUpDescription:
        'Google Authenticator、Microsoft Authenticator、1Password などの認証アプリをスマートフォンに用意し、パスワードを入力して開始してください。',
      continue: '続ける',
      scan: '認証アプリで QR コードを読み取り、表示されたコードを入力してください。',
      qrCode: '認証アプリ用の QR コード',
      keyHint: '読み取れない場合は、このキーをアプリに入力してください：',
      key: 'セットアップキー',
      code: '6桁のコード',
      verify: '確認して有効にする',
      codesTitle: 'バックアップコードを保存',
      codesDescription:
        'スマートフォンが手元にないとき、1つのコードで1回サインインできます。表示されるのは今回だけなので、安全な場所に保管してください。',
      copyCodes: 'コードをコピー',
      done: '保存しました',
      newCodesTitle: 'バックアップコードを再発行しますか？',
      newCodesDescription:
        '現在のバックアップコードは使えなくなります。続けるにはパスワードを入力してください。',
      createCodes: '再発行',
      turnOffTitle: '2要素認証を無効にしますか？',
      turnOffDescription:
        'サインインはパスワードだけになり、バックアップコードも使えなくなります。続けるにはパスワードを入力してください。',
      turnedOn: '2要素認証を有効にしました',
      turnedOff: '2要素認証を無効にしました',
    },
    devices: {
      title: 'サインイン中のデバイス',
      count_one: '{{count}}台のデバイス',
      count_other: '{{count}}台のデバイス',
      signOutOthers: 'ほかのすべてのデバイスからサインアウト',
      signedOutOthers: 'ほかのすべてのデバイスからサインアウトしました',
      signOutOthersTitle: 'ほかのすべてのデバイスからサインアウトしますか？',
      signOutOthersDescription_one:
        'ほかの{{count}}台のデバイスでは、もう一度サインインが必要になります。このデバイスはサインインしたままです。',
      signOutOthersDescription_other:
        'ほかの{{count}}台のデバイスでは、もう一度サインインが必要になります。このデバイスはサインインしたままです。',
      loadFailed: 'デバイスを読み込めませんでした。',
      commandLine: '{{client}} · コマンドライン',
      unknown: '不明なデバイス',
      noAddress: 'IP アドレス不明',
      current: 'このデバイス',
      lastUsed: '最終使用：{{date}}',
      signOut: 'サインアウト',
      signedOut: 'デバイスからサインアウトしました',
      note: '/device で承認したコマンドラインツールもここに表示されます。サインアウトすると、そのツールは再度サインインするまで使えません。API キーは表示されません。',
    },
    linked: {
      title: '連携しているアカウント',
      description: 'サインインに使えるシングルサインオンとソーシャルアカウント',
      linkedAs: '連携済み · {{id}}',
      notLinked: '未連携',
      link: '連携する',
      unlink: '連携を解除',
      unlinked: 'アカウントの連携を解除しました',
      unlinkTitle: '「{{name}}」の連携を解除しますか？',
      unlinkDescription:
        'もう一度連携するまで、{{name}} ではサインインできなくなります。',
      loadFailed: '連携しているアカウントを読み込めませんでした。',
      lastMethod: 'ほかにサインイン方法がないため、連携を解除できません。',
    },
  },
};

export default jaJP;
