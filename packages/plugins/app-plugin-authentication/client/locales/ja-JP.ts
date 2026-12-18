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
  },
  settings: {
    title: '認証',
    navigationDescription:
      'サインイン、登録、パスワードの再設定、サインイン状態の維持の方法です。',
    description:
      'このページでは、現在有効な認証設定、その取得元、対応が必要な問題を確認できます（表示のみ）。設定を変更したら、アプリケーションを再デプロイまたは再起動すると反映されます。',
    loadFailed: '認証設定を読み込めませんでした。',
    retry: '再試行',
    howToChange: '変更方法',
    howToChangeNote:
      '変更後は、アプリケーションを再デプロイまたは再起動してください。このページでは何も保存されません。',
    yes: 'はい',
    no: 'いいえ',
    snippet: {
      setByEnv:
        '{{path}} は {{env}} で設定されています。変更はそちらで行ってください。',
      invitationOnly: '招待制',
      needsMailer: 'true にするにはメール送信設定が必要です',
      seconds: '秒（{{duration}}）',
    },
    check: { met: '満たしています', missing: '不足しています' },
    source: {
      env: '環境変数',
      file: 'config.yml',
      code: 'コード',
      default: 'デフォルト',
    },
    columns: {
      setting: '設定項目',
      value: '現在の値',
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
    status: { enabled: 'オン', incomplete: '未完了', notConfigured: '未設定' },
    methods: {
      title: 'すべてのサインイン方法',
      details: '詳細',
      howToEnable: '有効にする方法',
      addProvider: 'プロバイダーを追加',
      missingSettings: '{{provider}} に {{settings}} がありません',
      migration: 'データベース移行',
      noteRedeploy:
        'サインイン方法を有効にするには、コードまたは設定を変更して再デプロイする必要があります。新しいテーブルが必要な方法（2 要素認証、パスキー）では、データベースのマイグレーションも必要です。このページでは何も保存されません。',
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
      title: 'サインインページの表示内容',
      password: 'メールアドレスまたはユーザー名とパスワード',
      signUp: 'アカウントをお持ちでない場合は、登録',
      forgotPassword: 'パスワードを忘れた場合',
      providers: '{{names}} でサインイン',
      noProviders: '外部サービスのサインインボタン',
      noButton: '設定済み、サインインページにボタンなし',
      notRendered: '有効ですが、サインインページに表示されていません',
      shown: '表示中',
      notShown: '非表示',
    },
    registration: {
      title: 'セルフ登録',
      selfSignUp: 'ユーザーが自分で登録できる',
      selfSignUpHint:
        'サインインページに「アカウントをお持ちでない場合は、登録」と表示されます。',
      allowed: '許可',
      notAllowed: '許可しない',
      autoSignIn: '登録後すぐにサインイン',
      requireEmailVerification: 'メール確認',
      requireEmailVerificationHint: 'オンにするにはメール送信設定が必要です。',
      required: '必須',
      notRequired: '不要',
      invite: '招待',
      inviteAction: 'ユーザーで招待する',
      inviteDescription:
        'セルフ登録をオフにすると、新しいメンバーはユーザー一覧から送られる招待リンクで参加します。',
      noteDisable:
        '登録をオフにすると入口が非表示になり、サーバーは登録を拒否します。あとで再びオンにできます。',
      noteFeedback:
        '登録後のサインインやメール確認がない場合、すでにアカウントがあるメールアドレスで登録しても本人には何も伝わりません。上部で警告されます。',
    },
    password: {
      title: 'パスワードのルール',
      length: '長さ',
      lengthValue: '{{min}}～{{max}} 文字',
      username: 'ユーザー名',
      usernameValue:
        '{{min}}～{{max}} 文字の英字、数字、アンダースコア、ドット（大文字と小文字は区別しません）',
    },
    reset: {
      title: 'パスワードを忘れた場合（メールで再設定）',
      off: 'オフ',
      custom:
        'アプリケーションが独自の sendResetPassword コールバックで再設定メールを送信します。これは以下の確認より優先されます。',
      enabled: 'パスワードの再設定は有効です',
      notSet: '未設定',
      sender: 'メール送信元',
      senderMailer: 'メーラー {{name}} を使用',
      senderInline: 'auth.email（{{provider}}）を使用',
      sender_legacyChannel: '従来の通知チャンネルを使用',
      sender_custom: 'アプリケーション独自のコールバック',
      sender_none: 'メール送信元が設定されていません',
      publicOrigin: 'アプリケーションの公開アドレス',
      publicOriginMissing: '未設定のため、再設定リンクを作成できません',
      tokenExpiresIn: 'リセットリンクの有効期間',
      tokenExpiresInHint:
        'メールで届いたリンクが使える期間です。サインインの保持期間とは別です。',
      availableNote:
        'サインインページに「パスワードを忘れた場合」が表示され、ユーザーはメールのリンクからパスワードを再設定できます。',
      unavailableNote:
        '3 つの条件がすべて満たされた場合のみ、サインインページに「パスワードを忘れた場合」が表示されます。それまでは、パスワードを忘れたユーザーは、ユーザー一覧の各行のアクションメニューから、管理者にリセットを依頼する必要があります。',
      noteRateLimit:
        '再設定メールは、メールアドレスと IP アドレスごとに回数が制限されます。メールアドレスが存在するかどうかにかかわらず、ページは同じ応答を返します。',
      noteSessions:
        '管理者がパスワードをリセットした場合や、本人がパスワードを変更した場合、その本人は他のデバイスからサインアウトされます。',
    },
    session: {
      title: 'セッション',
      expiresIn: 'サインイン状態を維持する期間',
      expiresInHint: '使用中は自動的に延長されます。',
      updateAge: '延長',
      updateAgeValue: '{{duration}} に最大 1 回',
      storage: '保存先',
      storageHint:
        '管理者は、ユーザー一覧の各行のアクションメニューから、そのユーザーのセッションを取り消せます。',
      storage_database: 'データベース',
      storage_cache: 'キャッシュのみ',
      cookieCache: 'Cookie キャッシュ',
      cookieCacheHint:
        'オンの場合、サインアウトしたデバイスも、キャッシュされたセッションの有効期限が切れるまでサインインしたままになります。',
      cookie: 'Cookie',
      httpsOnly: 'HTTPS のみ',
      httpAndHttps: 'HTTP と HTTPS',
    },
    security: {
      title: 'セキュリティ',
      signingKeys: '署名キー',
      signingKeysHint:
        'アプリケーションのシークレットでローテーションします。古いバージョンを削除すると、全員がサインアウトされます。',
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
      rateLimitOn: 'オン · {{window}} あたり最大 {{max}} リクエスト',
      rateLimitOff: 'オフ',
      keysNote:
        '署名キーはアプリケーションのシークレットで管理され、ここには表示されません。変更後は再デプロイまたは再起動してください。',
    },
    blocked: {
      title: 'サインインできないアカウント',
      disabled: '無効なユーザー',
      disabledDescription:
        'サインインしようとするとアカウントが無効であると表示されます。サインイン中のデバイスはサインアウトされ、リアルタイム接続は切断されます。',
      service: 'サービスアカウント',
      serviceDescription:
        'システム API キーの背後にある ID です。キーで API を呼び出すだけで、パスワードやシングルサインオンではサインインできません。',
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
        'この NocoBase アプリケーションで {{name}} とのシングルサインオンを有効にしてください（Better Auth genericOAuth、OIDC）。',
      add: 'server/config/auth.ts で、better-auth/plugins の genericOAuth を plugins に追加してください。すでにあるプラグインは残し、providerId は {{id}}、discoveryUrl は {{discovery}} にします。clientId と clientSecret は環境変数 {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET から読み込み、コードには決して書き込まないでください。ブラウザー側にクライアントプラグインは不要です。サインインとアカウント連携は signIn.social と linkSocial を通じて行います。',
    },
    application:
      'アプリケーションは {{appName}} で、{{origin}} からアクセスします。',
    oauth: {
      intro:
        'この NocoBase アプリケーションで {{name}} でのサインインを有効にしてください。{{name}} は Better Auth 組み込みのソーシャルプロバイダーではないため、組み込みの ID しか受け付けない socialProviders ではなく、汎用 OAuth プラグイン（genericOAuth、OAuth 2.0 または OIDC）で接続します。',
      add: 'server/config/auth.ts で、better-auth/plugins の genericOAuth を plugins に追加してください。すでにあるプラグインは残し、providerId は {{id}} にします。{{name}} が OIDC ディスカバリーを公開している場合は、discoveryUrl を設定し、accountSubject は設定しないでください。Better Auth は sub クレームからアカウント ID を取得します。公開していない場合は、{{name}} のドキュメントに従って authorizationUrl、tokenUrl、userInfoUrl を設定してください。この場合、Better Auth はユーザー情報の id フィールドからアカウント ID を読み取ります。{{name}} が安定したアカウント ID を user_id などの別の名前で返す場合に限り、そのフィールドを読む accountSubject を追加してください（例: ({ profile }) => String(profile.user_id)）。mapProfileToUser は、メールアドレス、名前、画像などのプロフィール情報にのみ使用してください。clientId と clientSecret は環境変数 {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET から読み込み、コードには決して書き込まないでください。ブラウザー側にクライアントプラグインは不要です。サインインとアカウント連携は signIn.social と linkSocial を通じて行います。',
    },
    social: {
      intro:
        'この NocoBase アプリケーションで {{name}} でのサインインを有効にしてください（Better Auth socialProviders.{{id}}）。',
      add: 'server/config/auth.ts で、socialProviders に {{id}} を追加してください。clientId と clientSecret は環境変数 {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET から読み込み、コードには決して書き込まないでください。',
    },
    firstSignIn: {
      create:
        '初回サインイン: セルフ登録と同じロールでアカウントを自動作成します（disableSignUp: false）。',
      existing:
        '初回サインイン: 既存のアカウントのみ（disableSignUp: true）。ユーザーはまずユーザー一覧で招待され、アカウントとセキュリティで {{name}} を連携してから、それでサインインします。',
    },
    matching:
      'アカウントはプロバイダーの ID（issuer + subject）で照合し、メールアドレスで既存ユーザーに統合することは決してしないでください。account.accountLinking.disableImplicitLinking: true を設定します。',
    callback:
      'コールバック URL は {{callback}} です。app.publicOrigin が {{origin}} であることを確認してください。',
    checkProvider:
      'サインインページに「{{name}} でサインイン」が表示されること（authentication({ signInButtons }) にもプロバイダー名を指定）と、アカウントとセキュリティで {{name}} の連携と連携解除ができることを確認してください。',
    testsProvider:
      'サインインフローのテストを追加し、lint, typecheck, test and build を実行してください。データベースのマイグレーションは不要です。',
    configIntro: '出発点となる設定:',
    config: {
      noImplicitLinking:
        'メールアドレスで、サインインを既存ユーザーに自動で紐付けない',
      chooseOne: 'どちらか一方を使用します。',
      discovery:
        'A. プロバイダーが OIDC discovery を公開している場合: Better Auth は sub クレームからアカウント ID を取得します。accountSubject は設定しません。',
      plainOauth:
        'B. 通常の OAuth 2.0: Better Auth はユーザー情報の id フィールドからアカウント ID を読み取ります。',
      accountSubject:
        'プロバイダーが安定したアカウント ID を別の名前で提供している場合のみ（例: user_id）:',
      profileOnly:
        'プロフィールデータ専用: アカウント ID はここからは取得されません。',
      noClientPlugin:
        'ブラウザーにクライアントプラグインは不要です。サインインとリンクは signIn.social と linkSocial を通じて行われます。',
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
      '{{name}} 用の Better Auth 固有の ID で、socialProviders に必要です。別のプロバイダーを使う場合は「その他」を選んでください。',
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
  account: {
    title: 'アカウントとセキュリティ',
    navigationDescription: 'サインイン情報、パスワード、デバイスです。',
    description:
      'サインイン情報、パスワード、サインインしているデバイスを確認できます。ここでの変更は自分にのみ影響します。',
    cancel: 'キャンセル',
    save: '保存',
    failed: '問題が発生しました。もう一度試してください。',
    loadFailed: 'サインインに使うアカウントを読み込めませんでした。',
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
