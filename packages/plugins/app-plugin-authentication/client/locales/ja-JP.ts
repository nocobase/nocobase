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
      '誰がどの方法でサインインできるか、自分で登録できるか、パスワードの再設定方法、サインイン状態の保持期間。登録・パスワード・セッションの設定はこのページで直接変更でき、保存すると新しいサインインとリクエストにすぐ適用されます。サインイン方法はコードで追加し、ここに一覧表示されます。',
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
      details: '詳細',
      howToEnable: '有効にする方法',
      addProvider: 'プロバイダーを追加',
      missingSettings: '{{provider}} に {{settings}} がありません',
      migration: 'データベース移行',
      noteRedeploy:
        'サインイン方法を有効にするには、コードまたは設定を変更して再デプロイします。新しいテーブルが必要な方法（2 要素認証、パスキー）はデータベースの移行も必要です。',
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
      hidden: '表示しない',
    },
    registration: {
      title: 'セルフ登録',
      selfSignUp: 'ユーザーが自分で登録できる',
      selfSignUpHint:
        'サインインページに「アカウントがありませんか？登録」が表示されます。オフにすると入口が隠れ、サーバーも登録を拒否します。後で再びオンにできます。',
      allowed: '許可',
      notAllowed: '許可しない',
      autoSignIn: '登録後すぐにサインイン',
      requireEmailVerification: 'メール確認',
      requireEmailVerificationHint:
        '新しいアカウントはメールアドレスを確認してからサインインします。',
      required: '必須',
      notRequired: '不要',
      invite: '招待',
      inviteAction: 'ユーザーで招待する',
      inviteDescription:
        'セルフ登録をオフにすると、新しいメンバーはユーザー一覧から送られる招待リンクで参加します。',
      autoSignInHint:
        '登録後すぐにサインインします。これとメール確認がオフの場合、既存アカウントのメールで登録しても何も通知されません。',
      requireEmailVerificationNoSender:
        '新しいアカウントはメールアドレスを確認してからサインインします。確認メールの送信方法が必要ですが、まだ設定されていません。',
      inviteLabel: '招待リンク',
      inviteValue: '「ユーザー」から送信',
    },
    password: {
      title: 'パスワードのルール',
      username: 'ユーザー名',
      usernameValue:
        '{{min}}～{{max}} 文字の英字、数字、アンダースコア、ドット（大文字と小文字は区別しません）',
      minLength: '最小の長さ',
      minLengthHint:
        '登録、変更、再設定のときに、これより短いパスワードは拒否されます。',
      maxLength: '最大の長さ',
      maxLengthHint: 'これより長いパスワードは拒否されます。',
      characters: '文字',
      usernameHint: 'コードの username() で設定されています。',
    },
    reset: {
      title: 'パスワードを忘れた場合（メールで再設定）',
      off: 'オフ',
      custom:
        'アプリケーションが独自の sendResetPassword コールバックで再設定メールを送信します。これは以下の確認より優先されます。',
      enabled: 'メールで再設定',
      senderMailer: 'メーラー {{name}} を使用',
      senderInline: 'auth.email（{{provider}}）を使用',
      sender_legacyChannel: '従来の通知チャンネルを使用',
      sender_custom: 'アプリケーション独自のコールバック',
      sender_none: 'メール送信元が設定されていません',
      publicOrigin: 'アプリケーションの公開アドレス',
      publicOriginMissing: '未設定のため、再設定リンクを作成できません',
      availableNote:
        'サインインページに「パスワードを忘れた場合」が表示され、ユーザーはメールのリンクからパスワードを再設定できます。',
      unavailableNote:
        'これがオンで、メール送信元が選ばれ、公開アドレスが設定されているときだけ、サインインページに「パスワードを忘れた場合」が表示されます。それまでは、パスワードを忘れた人は「ユーザー」で管理者に再設定してもらいます。',
      customLabel: '再設定メール',
      mailer: '再設定メールの送信元',
      mailerHint:
        '使用中：{{sender}}。再設定メールはメールアドレスと IP アドレスごとに送信回数が制限されます。',
      mailerMissing:
        '使えるメール送信元がありません。先にアプリケーションにメーラーを追加してください。',
      mailerDeployment: 'デプロイ設定に従う',
      mailerDeploymentNamed: 'デプロイ設定に従う（{{name}}）',
      mailerDefault: '{{name}}（既定）',
      publicOriginHint:
        '再設定メールのリンクはこれから作られます。デプロイ設定で app.publicOrigin を設定してください。',
    },
    session: {
      title: 'セッション',
      expiresIn: 'サインイン状態を維持する期間',
      expiresInHint: 'サインインの有効期間です。使用中は自動的に延長されます。',
      updateAge: '更新間隔',
      updateAgeValue: '{{duration}} に最大 1 回',
      storage: '保存先',
      storageHint:
        'データベースに保存すると再起動後もセッションが残り、管理者は「ユーザー」でセッションを取り消せます。',
      storage_database: 'データベース',
      storage_cache: 'キャッシュのみ',
      cookieCache: 'Cookie キャッシュ',
      cookieCacheHint:
        'オンの場合、サインアウトしたデバイスも、キャッシュされたセッションの有効期限が切れるまでサインインしたままになります。',
      cookie: 'Cookie',
      httpsOnly: 'HTTPS のみ',
      httpAndHttps: 'HTTP と HTTPS',
      updateAgeHint:
        '使用中のセッションはこの間隔で最大 1 回延長されます。有効期間より長くはできません。',
      cookieHint:
        'デプロイ設定で設定されます。Cookie 属性を変えると全員がサインアウトします。',
    },
    security: {
      title: '鍵と Cookie',
      signingKeys: '署名キー',
      signingKeysHint:
        'アプリケーションのシークレットで管理され、ここには表示されません。古いバージョンを削除すると全員がサインアウトします。',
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
      rateLimitHint:
        '同じアドレスからのサインインなどの認証リクエストを受け付ける頻度を制限します。',
      rateLimitEnabled: 'リクエストを制限',
      rateLimitWindow: '時間枠',
      rateLimitWindowHint: 'この期間でリクエスト数を数えます。',
      rateLimitMax: '時間枠あたりのリクエスト数',
      rateLimitMaxHint:
        '超えると、時間枠が過ぎるまで同じアドレスからのリクエストは拒否されます。',
      requests: '回',
      oauthTokensHint:
        'デプロイ設定で設定されます。変更すると保存済みのトークンが読めなくなります。',
    },
    blocked: {
      title: 'サインインできないアカウント',
      disabled: '無効なユーザー',
      disabledDescription:
        'サインインしようとするとアカウントが無効であると表示されます。サインイン中のデバイスはサインアウトされ、リアルタイム接続は切断されます。',
      service: 'サービスアカウント',
      serviceDescription:
        'システム API キーの背後にある ID です。キーで API を呼び出すだけで、パスワードやシングルサインオンではサインインできません。',
      cannotSignIn: 'サインインできません',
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
          'アプリケーションはまだ確認メールを送信できません。オンにする前に、コードで確認メールの送信方法（emailVerification.sendVerificationEmail）を設定してください。',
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
