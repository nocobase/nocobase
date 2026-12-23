import auditLabels from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: '問題が発生しました。もう一度試してください。',
    network:
      'サーバーに接続できませんでした。接続を確認して、もう一度試してください。',
    rateLimited:
      '試行回数が多すぎます。しばらく待ってから、もう一度試してください。',
    INVALID_EMAIL_OR_PASSWORD:
      'メールアドレスまたはパスワードが間違っています。',
    INVALID_USERNAME_OR_PASSWORD:
      'ユーザー名またはパスワードが正しくありません。',
    INVALID_PASSWORD: 'パスワードが正しくありません。',
    INVALID_EMAIL: '有効なメールアドレスを入力してください。',
    INVALID_USERNAME:
      'ユーザー名には文字、数字、アンダースコア、ドットのみを含めることができます。',
    USERNAME_TOO_SHORT: 'このユーザー名は短すぎます。',
    USERNAME_TOO_LONG: 'このユーザー名は長すぎます。',
    USERNAME_IS_ALREADY_TAKEN: 'このユーザー名はすでに使用されています。',
    USER_ALREADY_EXISTS: 'このメールアドレスのアカウントはすでに存在します。',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      'このメールアドレスのアカウントはすでに存在します。別のメールアドレスを使用してください。',
    PASSWORD_TOO_SHORT: 'このパスワードは短すぎます。',
    RESET_PASSWORD_DISABLED:
      'セルフサービスによるパスワードのリセットが有効になっていません。管理者に連絡してパスワードをリセットしてください。',
    PASSWORD_TOO_LONG: 'このパスワードは長すぎます。',
    EMAIL_NOT_VERIFIED: 'サインインする前にメールアドレスを確認してください。',
    INVALID_TOKEN: 'このリンクは無効であるか、有効期限が切れています。',
    TOKEN_EXPIRED: 'このリンクの有効期限は切れています。',
    ACCOUNT_DISABLED:
      'このアカウントは無効になっています。管理者に連絡してください。',
    SERVICE_ACCOUNT_NO_LOGIN:
      'サービス アカウントはサインインできません。 API キーを通じてのみ機能します。',
    invalidOriginWithAddress:
      'この発信元は信頼できません。 config.yml の app.publicOrigin を {{origin}} に設定し、アプリケーションを再起動して、再試行してください。',
    INVALID_ORIGIN:
      'この発信元は信頼できません。 config.yml の app.publicOrigin を確認し、アプリケーションを再起動して、再試行してください。',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'サインインに使える唯一の方法は、連携を解除できません。',
    INVALID_CSRF_ORIGIN:
      'このリクエストは別のサイトから来たもので拒否されました。ページをリロードして、もう一度お試しください。',
    SESSION_NOT_FRESH:
      'セキュリティのため、いったんサインアウトして再度サインインしてから、もう一度お試しください。',
    ACCOUNT_NOT_FOUND:
      'このアカウントが見つかりません。ページを再読み込みして、もう一度お試しください。',
    APP_ACCESS_DENIED:
      'このアカウントには、このアプリケーションへのアクセス権がありません。',
    SESSION_EXPIRED:
      'セッションの有効期限が切れました。もう一度サインインしてから、再度お試しください。',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      'この外部アカウントは別のユーザーにリンクされています。',
    LINKED_ACCOUNT_ALREADY_EXISTS: 'このアカウントはすでにリンクされています。',
    CREDENTIAL_ACCOUNT_NOT_FOUND:
      'このアカウントにはパスワードが設定されていません。',
  },
  settings: {
    title: '認証',
    navigationDescription:
      'サインイン、登録、パスワードの再設定、サインイン状態の維持の方法です。',
    description:
      'サインイン、登録、パスワードの再設定、サインイン状態の維持の方法です。',
    loadFailed: '認証設定を読み込めませんでした。',
    retry: '再試行',
    yes: 'はい',
    no: 'いいえ',
    source: {
      env: '環境変数',
      file: 'config.yml',
      code: 'コード',
      default: 'デフォルト',
      store: 'このページで設定',
    },
    columns: {
      actions: '操作',
      source: '取得元',
      method: '方法',
      config: '設定',
      status: 'ステータス',
    },
    duration: {
      days_one: '{{count}} 日',
      days_other: '{{count}} 日',
      hours_one: '{{count}} 時間',
      hours_other: '{{count}} 時間',
      minutes_one: '{{count}} 分',
      minutes_other: '{{count}} 分',
      seconds_one: '{{count}} 秒',
      seconds_other: '{{count}} 秒',
    },
    tabs: {
      methods: 'サインイン方法',
      registration: '登録',
      password: 'パスワードと再設定',
      session: 'セッションとセキュリティ',
    },
    issues: {
      title_one: '対応が必要な項目が {{count}} 件あります',
      title_other: '対応が必要な項目が {{count}} 件あります',
      passwordResetUnavailable:
        'パスワードの再設定が無効です。パスワードを忘れた場合は、管理者にリセットを依頼する必要があります。',
      publicOriginMissing:
        'app.publicOrigin が設定されていないため、メール内のリンクと外部サインインのコールバック URL を作成できません。',
      registrationFeedback:
        'すでにアカウントがあるメールアドレスで登録しても、本人には何も案内されません。登録後のサインイン、メール確認、または既存ユーザーへの通知を有効にしてください。',
      view: '表示',
    },
    status: {
      enabled: 'オン',
      incomplete: '未完了',
      disabled: 'オフ',
      error: '使用されていません',
      notConfigured: '未設定',
    },
    methods: {
      details: '詳細',
      howToEnable: '有効にする方法',
      missingSettings: '{{provider}} に {{settings}} がありません',
      migration: 'データベース移行',
      noteMigration:
        '新しいテーブルが必要な方法（2 要素認証、パスキー）は、データベースの移行が必要です。',
      noteUsers:
        'ユーザーの無効化、パスワードのリセット、セッションの取り消しは、ユーザー一覧の各行のアクションメニューから行えます。',
      password: {
        title: 'パスワード',
        descriptionEmail: 'メールアドレスとパスワード',
        description: 'メールアドレスまたはユーザー名とパスワード',
      },
      device: {
        title: 'コマンドラインのサインイン',
        description:
          'コマンドラインツールのサインインをブラウザーで承認します（/device）',
      },
      apiKey: {
        title: 'API キー',
        description:
          'サインインページを経由せず、プログラムから API を呼び出します',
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
        title: '2 要素認証',
        description: 'パスワードの後にワンタイムコードを入力します',
      },
      passkey: {
        title: 'パスキー',
        description: '指紋、顔、セキュリティキーでサインインします',
      },
    },
    signInPage: {
      title: 'サインインページの構成',
      password: 'メールアドレスまたはユーザー名とパスワード',
      signUp: 'アカウントをお持ちでない場合は、登録',
      forgotPassword: 'パスワードを忘れた場合',
      providers: '{{names}} でサインイン',
      noProviders: '外部サービスのサインインボタン',
      noButton: '設定済み、サインインページにボタンなし',
      notRendered: '有効ですが、サインインページに表示されていません',
      hidden: '表示しない',
    },
    registration: {
      title: 'セルフ登録',
      selfSignUp: 'ユーザーが自分で登録できる',
      allowed: '許可',
      notAllowed: '許可しない',
      autoSignIn: '登録後すぐにサインイン',
      requireEmailVerification: 'メール確認',
      required: '必須',
      notRequired: '不要',
      invite: '招待',
      inviteAction: 'ユーザーで招待する',
      inviteLabel: '招待リンク',
      inviteValue: '「ユーザー」から送信',
      inviteEmail: '招待メール',
    },
    password: {
      title: 'パスワードのルール',
      username: 'ユーザー名',
      usernameValue:
        '{{min}}～{{max}} 文字の英字、数字、アンダースコア、ドット（大文字と小文字は区別しません）',
      minLength: '最小の長さ',
      maxLength: '最大の長さ',
      characters: '文字',
    },
    reset: {
      title: 'パスワードを忘れた場合（メールで再設定）',
      off: 'オフ',
      enabled: 'メールで再設定',
      senderMailer: 'メーラー {{name}} を使用',
      senderInline: 'auth.email（{{provider}}）を使用',
      sender_legacyChannel: '従来の通知チャンネルを使用',
      sender_custom: 'アプリケーション独自のコールバック',
      sender_none: 'メール送信元が設定されていません',
      publicOrigin: 'アプリケーションの公開アドレス',
      publicOriginMissing: '未設定のため、再設定リンクを作成できません',
      customLabel: '再設定メール',
      mailer: '送信サービス',
      mailerDefault: '既定の送信サービス（{{name}}）',
      mailerDefaultNone: '既定の送信サービス',
      addMailChannel: '「通知」でメールチャネルを追加',
    },
    session: {
      title: 'セッション',
      expiresIn: 'サインイン状態を維持する期間',
      updateAge: '更新間隔',
      updateAgeValue: '{{duration}} に最大 1 回',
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
      keys_authSecret: 'バージョンなしの単一の auth.secret',
      keys_authSecrets_one:
        'auth.secrets で設定 · 現在 v{{version}}、古いバージョンを {{count}} 件保持',
      keys_authSecrets_other:
        'auth.secrets で設定 · 現在 v{{version}}、古いバージョンを {{count}} 件保持',
      keys_secretsKeys_one:
        'secrets.keys から導出 · 現在 v{{version}}、古いバージョンを {{count}} 件保持',
      keys_secretsKeys_other:
        'secrets.keys から導出 · 現在 v{{version}}、古いバージョンを {{count}} 件保持',
      oauthTokens: '外部サービスのトークン',
      encrypted: '暗号化して保存',
      notEncrypted: '暗号化せずに保存',
      rateLimit: 'サインインのレート制限',
      rateLimitEnabled: 'リクエストを制限',
      rateLimitWindow: '時間枠',
      rateLimitMax: '時間枠あたりのリクエスト数',
      requests: '回',
    },
    blocked: {
      title: 'サインインできないアカウント',
      disabled: '無効なユーザー',
      service: 'サービスアカウント',
      none: 'なし',
      count_one: '{{count}} 件',
      count_other: '{{count}} 件',
    },
    off: 'オフ',
    form: {
      unsaved: '未保存の変更があります',
      discard: '変更を破棄',
      save: '保存',
      saved: '設定を保存しました',
      savedNow: '新しいサインインとリクエストに適用されています。',
      shadowed: 'まだ使われていません：環境変数 {{name}} が設定しています。',
      overridden: 'まだ使われていません：デプロイ設定が設定しています。',
      discardTitle: '未保存の変更を破棄しますか？',
      discardDescription: '変更はまだ保存されていません。続けると失われます。',
      keepEditing: '編集を続ける',
      readOnlyFrom: 'ここでは変更できません · 設定元',
      unit: '単位',
      units: {
        seconds: '秒',
        minutes: '分',
        hours: '時間',
        days: '日',
      },
      viewOnly:
        'これらの設定は表示できますが変更できません。変更には「認証」の「設定」権限が必要です。',
      storeDisabled:
        'アプリケーションに設定ストアがないため、ここでは保存できません。config.yml で変更して再起動してください。',
      noStore:
        'アプリケーションの実行中はこれらの設定を変更できません。config.yml で変更して再起動してください。',
      errors: {
        range: '{{min}} から {{max}} までの整数を入力してください。',
        durationRange: '{{min}} から {{max}} までの時間を入力してください。',
        minAboveMax: '最小の長さは最大の長さを超えられません。',
        updateAgeAboveExpiry: 'サインインの有効期間より長くはできません。',
        noVerificationSender:
          '確認メールを送信できる送信サービスがまだありません。先にメールチャネルを追加してください。',
        noResetSender:
          '再設定メールを送信できる送信サービスがまだありません。先にメールチャネルを追加してください。',
        invalid: 'この値は受け付けられませんでした。',
        conflict:
          '他のユーザーが先に設定を変更しました。最新の値を読み込み、入力内容は残しています。確認してもう一度保存してください。',
        readOnly: 'これらの設定はここでは保存できません。',
        locked:
          '変更した設定の一部はデプロイ設定で固定されているため、ここでは変更できません。',
        forbidden: 'これらの設定を変更する権限がありません。',
        failed: '設定を保存できませんでした。もう一度お試しください。',
      },
    },
  },
  guide: {
    handOver: 'エージェントに引き継ぐ',
    promptHint:
      'このアプリケーションの設定から入力済みです。必要に応じて、コピーする前に編集してください。',
    publicOriginMissing:
      'app.publicOrigin が設定されていないため、プロンプトでは現在閲覧しているアドレス（{{origin}}）を使用しています。これが公開アドレスであることを確認してください。',
    notes: '注意事項',
    after: 'デプロイ後',
    twoFactor: {
      title: '2 要素認証を有効にする',
      description:
        '有効にすると、ユーザーはアカウントとセキュリティで認証アプリを設定し、パスワードの後に 6 桁のコードを入力します。コードの変更、データベースのマイグレーション、再デプロイが必要です。以下のプロンプトを開発用エージェント（アプリケーションのリポジトリで動作する Claude Code、Codex など）に渡してください。このページでは何も保存されません。',
      note1:
        '利用を強制されることはありません。各ユーザーがアカウントとセキュリティで自分で設定します。',
      after:
        'サインイン方法の該当行が「オン」になり、アカウントとセキュリティに「2 要素認証」セクションが表示されます。',
    },
    passkey: {
      title: 'パスキーを有効にする',
      description:
        '有効にすると、ユーザーはアカウントとセキュリティでパスキー（指紋、顔、セキュリティキー）を追加でき、サインインページに「パスキーでサインイン」が表示されます。コードの変更、データベースのマイグレーション、再デプロイが必要です。以下のプロンプトを開発用エージェント（アプリケーションのリポジトリで動作する Claude Code、Codex など）に渡してください。このページでは何も保存されません。',
      note1:
        'パスキーは HTTPS（localhost を除く）でのみ動作します。それ以外では、ブラウザーが拒否します。',
      note2:
        'デプロイ後にドメインを変更すると、追加済みのパスキーはすべて無効になります。',
      after:
        'サインイン方法の該当行が「オン」になり、サインインページに「パスキーでサインイン」が表示され、アカウントとセキュリティに「パスキー」セクションが表示されます。',
    },
  },
  prompt: {
    title: 'プロンプト',
    copy: 'プロンプトをコピー',
    label: '開発用エージェントに渡すプロンプト',
    followSignIn:
      'nocobase-app-plugin-authentication Skill の「Adding sign-in methods」リファレンスに従ってください。',
    followPlugin:
      'nocobase-app-plugin-authentication Skill の「Enabling an official Better Auth plugin」リファレンスに従ってください。',
    discoveryUnknown:
      '（{{name}} が公開している OIDC ディスカバリー URL。/.well-known/openid-configuration で終わります）',
    sso: {
      intro:
        'この NocoBase アプリケーションで {{name}} とのシングルサインオンを有効にしてください（auth.authenticators、type: oidc）。',
      add: 'server/config/auth.ts の authenticators に、type: oidc、discoveryUrl {{discovery}} の {{id}} を追加し、すでにある項目は残してください。',
    },
    application:
      'アプリケーションは {{appName}} で、{{origin}} からアクセスします。',
    oauth: {
      intro:
        'この NocoBase アプリケーションで {{name}} でのサインインを有効にしてください。type: social は {{name}} に対応していないため、auth.authenticators で type: oidc を使って接続します。これは OAuth 2.0 プロバイダーのエンドポイントも受け付けます。',
      add: 'server/config/auth.ts の authenticators に type: oidc の {{id}} を追加し、すでにある項目は残してください。{{name}} が OIDC ディスカバリーを公開している場合は discoveryUrl を設定します。公開していない場合は、{{name}} のドキュメントに従って authorizationUrl、tokenUrl、userInfoUrl を設定してください。この場合、ユーザー情報はアカウント ID を sub または id で返し、メールアドレスも返す必要があります。{{name}} の仕様がこれと異なる場合は、Skill の authenticators リファレンスの「Provide a type from the application」に従って、専用の認証方法のタイプを登録してください。',
    },
    social: {
      intro:
        'この NocoBase アプリケーションで {{name}} でのサインインを有効にしてください（auth.authenticators、type: social）。',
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
        '初回サインイン: セルフ登録と同じロールでアカウントを自動作成します（signUp: create）。',
      existing:
        '初回サインイン: 既存のアカウントのみ（signUp: existing）。ユーザーはまずユーザー一覧で招待され、アカウントとセキュリティで {{name}} を連携してから、それでサインインします。',
    },
    matching:
      'authenticators はプロバイダー側の ID でアカウントを照合し、メールアドレスで既存ユーザーに統合することはありません。account.accountLinking は変更しないでください。',
    callback:
      'コールバック URL は {{callback}} です。app.publicOrigin が {{origin}} であることを確認してください。',
    checkProvider:
      'サインインページに「{{name}} でサインイン」が表示されることと、アカウントとセキュリティで {{name}} の連携と連携解除ができることを確認してください。どちらにも自動で表示されるため、client/plugins.ts の変更は不要です。サインインページがまだ useAuthenticatorSignInButtons() を呼び出していない場合だけ、追加してください。',
    testsProvider:
      'サインインフローのテストを追加し、lint, typecheck, test and build を実行してください。データベースのマイグレーションは不要です。',
    configIntro: '出発点となる設定:',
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
    twoFactor: {
      intro:
        'この NocoBase アプリケーションで 2 要素認証を有効にしてください（Better Auth 公式プラグイン twoFactor）。',
      add: 'server/config/auth.ts で、better-auth/plugins の twoFactor({ issuer: {{appName}} }) を plugins に追加し、client/config/auth.ts で、better-auth/client/plugins の twoFactorClient() を追加してください。すでにあるプラグインは残します。',
      migration:
        'database/main/migrations/ に、インストール済みの better-auth バージョンの twoFactor スキーマに沿ったマイグレーションを追加してください（Skill に 1.7.21 用のものがあります）。twoFactor テーブルを作成し、user に twoFactorEnabled を追加します。down も含めてください。better-auth 自身の migrate やスキーマ生成は実行しないでください。',
      account:
        'アカウントとセキュリティに「2 要素認証」セクションを追加してください（ページを拡張するか、authentication({ accountSecurityComponentLoader }) で置き換えます）。ユーザーはパスワードで有効化し、認証アプリでコードをスキャンして確認し、バックアップコードを保管し、再び無効にできます。全員にとって任意のままにします。',
      signIn:
        'サインインページで、サインインが twoFactorRedirect を返したらコードを求め、twoFactor.verifyTotp で完了してください。バックアップコードの場合は twoFactor.verifyBackupCode を使います。',
      tests:
        'アカウントとセキュリティに「2 要素認証」セクションが表示されることを確認してください。マイグレーションのテストとサインインフローのテストを追加し、lint, typecheck, test and build を実行してください。',
    },
    passkey: {
      intro:
        'この NocoBase アプリケーションでパスキーを有効にしてください（Better Auth 公式プラグイン passkey、@better-auth/passkey パッケージ）。',
      add: "better-auth と同じバージョンの @better-auth/passkey をインストールしてください。server/config/auth.ts で、@better-auth/passkey の passkey を plugins に追加し、rpName は {{appName}} にします。rpID（ホスト名）と origin はハードコードせず app.publicOrigin から読み取ってください。公開アドレスは {{origin}} なので、app.publicOrigin をそれに設定します。snake_case のカラム名では credentialID を元に戻せないため、schema: { passkey: { fields: { credentialID: 'credentialId' } } } を渡してください。client/config/auth.ts では、@better-auth/passkey/client の passkeyClient を追加してください。すでにあるプラグインは残します。",
      migration:
        'database/main/migrations/ に、インストール済みバージョンの passkey スキーマに沿ったマイグレーションを追加してください（Skill に 1.7.21 用のものがあります）。credentialID は credentialId として保存します。passkey テーブルを作成し、down も含めてください。better-auth 自身の migrate やスキーマ生成は実行しないでください。',
      account:
        'アカウントとセキュリティに「パスキー」セクションを追加してください（ページを拡張するか、authentication({ accountSecurityComponentLoader }) で置き換えます）。ユーザーはここでパスキーの追加、名前の変更、削除を行います。',
      signIn:
        'サインインページに「パスキーでサインイン」を追加してください（signIn.passkey）。',
      tests:
        'アカウントとセキュリティに「パスキー」セクションが表示され、サインインページにパスキーのボタンが表示されることを確認してください。マイグレーションのテストを追加し、lint, typecheck, test and build を実行してください。',
    },
    doneMethod:
      '完了したら、変更したファイルと、デプロイ時の注意点を教えてください。',
  },
  sso: {
    breadcrumb: 'シングルサインオンまたはソーシャルサインインを有効にする',
    title: 'シングルサインオン（OIDC）を有効にする',
    socialTitle: 'ソーシャルサインインを有効にする',
    description:
      'ID プロバイダーでアプリケーションを作成し、以下のプロンプトを開発用エージェント（アプリケーションのリポジトリで動作する Claude Code、Codex など）に渡してください。クライアントシークレットはデプロイ環境の環境変数に置き、ここには入力しません。このページでは何も保存されません。',
    provider: 'ID プロバイダー',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'その他',
    id: '識別子',
    idLocked:
      '{{name}} の ID で、コールバック URL の一部になります。別のプロバイダーを使う場合は「その他」を選んでください。',
    idHint:
      'コールバック URL の一部です。デプロイ後に変更すると、連携済みのアカウントが使えなくなります。',
    createApp: '1. {{name}} でアプリケーションを作成',
    copy: 'コピー',
    copied: 'コピーしました',
    callbackHint:
      'このコールバック URL を {{name}} の開発者コンソールにリダイレクト URL として入力し、クライアント ID とクライアントシークレットを控えてください。',
    publicOriginMissing:
      'app.publicOrigin が設定されていないため、コールバック URL には現在閲覧しているアドレスを使用しています。これが公開アドレスであることを確認してください。',
    firstSignIn: '2. 初回サインイン',
    create: 'アカウントを自動作成する',
    createHint:
      '{{name}} での初回サインイン時に、セルフ登録と同じロールで新しいユーザーを作成します。',
    existing: '既存のアカウントのみ',
    existingHint:
      'まずユーザー一覧でユーザーを招待します。ユーザーはアカウントとセキュリティで {{name}} を連携してから、それでサインインします。',
    handOver: '3. エージェントに引き継ぐ',
    promptHint:
      '上の選択内容に合わせて更新されます。必要に応じて、コピーする前に編集してください。',
    deploy: '4. デプロイ',
    deployDescription:
      'デプロイ環境に {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET を設定して再デプロイしてください。サインイン方法の該当行が「オン」になり、サインインページに「{{name}} でサインイン」が表示されます。',
    back: '戻る',
  },
  authenticatorUi: {
    listFailed: '認証方法を読み込めませんでした。',
    loadFailed: 'ページのこの部分を読み込めませんでした。',
    edit: '編集',
    editNamed: '{{name}} を編集',
    view: '表示',
    viewNamed: '{{name}} を表示',
    close: '閉じる',
    copy: '{{name}}をコピー',
    copied: 'コピーしました',
    copyFailed:
      'コピーできませんでした。テキストを選択してコピーしてください。',
    columns: {
      name: '名前',
      type: 'タイプ',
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
      editTitle: '{{name}} を編集',
      addDescription: '保存するとすぐに使用されます。再起動は不要です。',
      nameHint:
        '英小文字、数字、ハイフンを使用し、英字で始めます。後から変更できません。',
      enabled: '有効にする',
      usernameHint:
        'オフにすると、メールアドレスとパスワードでのみサインインできます。',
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
  },
  account: {
    title: 'アカウントとセキュリティ',
    navigationDescription: 'サインイン情報、パスワード、デバイスです。',
    description:
      'サインイン情報、パスワード、サインインしているデバイスを確認できます。ここでの変更は自分にのみ影響します。',
    cancel: 'キャンセル',
    save: '保存',
    failed: '問題が発生しました。もう一度試してください。',
    loadFailed: 'サインインに使うアカウントを読み込めませんでした。',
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
        'ユーザー名またはメールアドレスの変更は、管理者に依頼してください。',
    },
    password: {
      title: 'パスワード',
      changedAt: '最終変更: {{date}}',
      change: 'パスワードを変更',
      none: '連携したアカウントを通じて、パスワードなしでサインインしています。',
      mismatch: '新しいパスワードが一致しません。',
      changed: 'パスワードを変更しました',
      current: '現在のパスワード',
      new: '新しいパスワード',
      confirm: '新しいパスワード（確認）',
      revokeOthers: '他のデバイスからサインアウト',
      revokeOthersCount_one: '他のデバイスからサインアウト（{{count}}）',
      revokeOthersCount_other: '他のデバイスからサインアウト（{{count}}）',
    },
    devices: {
      title: 'サインイン中のデバイス',
      count_one: '{{count}} 台のデバイス',
      count_other: '{{count}} 台のデバイス',
      signOutOthers: '他のすべてのデバイスからサインアウト',
      signedOutOthers: '他のすべてのデバイスからサインアウトしました',
      signOutOthersTitle: '他のすべてのデバイスからサインアウトしますか？',
      signOutOthersDescription_one:
        '他の {{count}} 台のデバイスは、再度サインインする必要があります。このデバイスはサインインしたままです。',
      signOutOthersDescription_other:
        '他の {{count}} 台のデバイスは、再度サインインする必要があります。このデバイスはサインインしたままです。',
      loadFailed: 'デバイスを読み込めませんでした。',
      commandLine: '{{client}} · コマンドライン',
      unknown: '不明なデバイス',
      noAddress: 'アドレス不明',
      current: 'このデバイス',
      lastUsed: '最終使用: {{date}}',
      signOut: 'サインアウト',
      signedOut: 'デバイスをサインアウトしました',
      note: '/device で承認したコマンドラインツールもここに表示されます。サインアウトすると、そのサインインは取り消されます。API キーはここには表示されません。',
    },
    linked: {
      title: '連携アカウント',
      description: 'サインインに使えるシングルサインオンとソーシャルアカウント',
      linkedAs: '連携済み · {{id}}',
      notLinked: '未連携',
      link: '連携',
      unlink: '連携解除',
      unlinked: 'アカウントの連携を解除しました',
      unlinkTitle: '{{name}} の連携を解除しますか？',
      unlinkDescription:
        '再び連携するまで、{{name}} ではサインインできなくなります。',
      loadFailed: '連携アカウントを読み込めませんでした。',
      lastMethod: 'サインインに使える唯一の方法は、連携を解除できません。',
    },
  },
};

export default jaJP;
