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
      actions: '操作',
      source: '設定元',
      method: '方法',
      config: '設定',
      status: '状態',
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
      methods: 'サインイン方法',
      registration: '登録',
      password: 'パスワードと再設定',
      session: 'セッションとセキュリティ',
    },
    issues: {
      title_one: '確認が必要な項目：{{count}}件',
      title_other: '確認が必要な項目：{{count}}件',
      passwordResetUnavailable:
        'パスワードの再設定が無効になっています。パスワードを忘れた人は、管理者にリセットを依頼する必要があります。',
      publicOriginMissing:
        'app.publicOrigin が設定されていないため、メールに載せるリンクと、外部サービスでのサインインに使うコールバック URL を作成できません。',
      registrationFeedback:
        'すでにアカウントがあるメールアドレスで登録しても、本人には何も表示されません。登録後の自動サインイン、メールアドレスの確認、既存ユーザーへの通知のいずれかを有効にしてください。',
      view: '表示',
    },
    status: {
      enabled: '有効',
      incomplete: '設定に不足あり',
      notConfigured: '未設定',
    },
    methods: {
      details: '詳細',
      howToEnable: '有効にする方法',
      addProvider: 'プロバイダーを追加',
      missingSettings: '「{{provider}}」に不足している設定：{{settings}}',
      migration: 'データベースのマイグレーション',
      noteRedeploy:
        'サインイン方法を有効にするには、コードまたは設定を変更して再デプロイします。新しいテーブルを使う方法（2要素認証とパスキー）では、データベースのマイグレーションも必要です。',
      noteUsers:
        'ユーザーを無効にする、パスワードをリセットする、セッションを終了するには、「ユーザー」で該当する行の操作メニューを使います。',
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
    signInPage: {
      title: 'サインインページの内容',
      password: 'メールアドレスまたはユーザー名とパスワード',
      signUp: 'アカウントをお持ちでない場合は登録',
      forgotPassword: 'パスワードを忘れた場合',
      providers: '「{{names}}」でサインイン',
      noProviders: '外部サービスのサインインボタン',
      noButton: '設定済みですが、サインインページにボタンがありません',
      notRendered: '有効ですが、サインインページに表示されていません',
      hidden: '非表示',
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
      title: 'パスワードのルール',
      username: 'ユーザー名',
      usernameValue:
        '半角の英数字、アンダースコア、ピリオドで{{min}}〜{{max}}文字（大文字と小文字は区別しません）',
      minLength: '最小文字数',
      maxLength: '最大文字数',
      characters: '文字',
    },
    reset: {
      title: 'パスワードを忘れた場合（メールで再設定）',
      off: '無効',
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
        'auth.secrets で設定 · 現在は v{{version}}、以前のバージョンを{{count}}件保持',
      keys_authSecrets_other:
        'auth.secrets で設定 · 現在は v{{version}}、以前のバージョンを{{count}}件保持',
      keys_secretsKeys_one:
        'secrets.keys から生成 · 現在は v{{version}}、以前のバージョンを{{count}}件保持',
      keys_secretsKeys_other:
        'secrets.keys から生成 · 現在は v{{version}}、以前のバージョンを{{count}}件保持',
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
      readOnlyFrom: 'ここでは変更できません · 設定元：',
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
    twoFactor: {
      title: '2要素認証を有効にする',
      description:
        '有効にすると、「アカウントとセキュリティ」で認証アプリを設定し、パスワードに続けて6桁のコードを入力できるようになります。コードの変更、データベースのマイグレーション、再デプロイが必要です。次のプロンプトを、アプリケーションのリポジトリで開発用エージェント（Claude Code や Codex など）に渡してください。このページでは何も保存されません。',
      note1:
        '利用は任意です。使いたい人が「アカウントとセキュリティ」で各自設定します。',
      after:
        '「サインイン方法」の該当する行が「有効」になり、「アカウントとセキュリティ」に「2要素認証」が表示されます。',
    },
    passkey: {
      title: 'パスキーを有効にする',
      description:
        '有効にすると、「アカウントとセキュリティ」でパスキー（指紋、顔、セキュリティキー）を追加でき、サインインページに「パスキーでサインイン」が表示されます。コードの変更、データベースのマイグレーション、再デプロイが必要です。次のプロンプトを、アプリケーションのリポジトリで開発用エージェント（Claude Code や Codex など）に渡してください。このページでは何も保存されません。',
      note1:
        'パスキーは HTTPS でのみ使えます（localhost は例外）。それ以外では、ブラウザーに拒否されます。',
      note2:
        'デプロイ後にドメインを変更すると、追加済みのパスキーはすべて使えなくなります。',
      after:
        '「サインイン方法」の該当する行が「有効」になります。サインインページには「パスキーでサインイン」、「アカウントとセキュリティ」には「パスキー」が表示されます。',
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
        'この NocoBase アプリケーションで、{{name}} によるシングルサインオンを有効にしてください（Better Auth genericOAuth、OIDC）。',
      add: 'server/config/auth.ts の plugins に、better-auth/plugins の genericOAuth を追加してください。既存のプラグインは残し、providerId は {{id}}、discoveryUrl は {{discovery}} とします。clientId と clientSecret は環境変数 {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET から読み取り、コードには絶対に書かないでください。ブラウザー側のクライアントプラグインは不要です。サインインとアカウント連携には signIn.social と linkSocial を使います。',
    },
    application:
      'アプリケーション名は {{appName}}、アドレスは {{origin}} です。',
    oauth: {
      intro:
        'この NocoBase アプリケーションで、{{name}} によるサインインを有効にしてください。{{name}} は Better Auth に組み込まれたソーシャルプロバイダーではありません。socialProviders は組み込みの ID しか受け付けないため、汎用 OAuth プラグイン（genericOAuth、OAuth 2.0 または OIDC）で接続してください。',
      add: 'server/config/auth.ts の plugins に、better-auth/plugins の genericOAuth を追加してください。既存のプラグインは残し、providerId は {{id}} とします。{{name}} が OIDC ディスカバリーを公開している場合は、discoveryUrl を設定し、accountSubject は設定しないでください。Better Auth が sub クレームからアカウント ID を取得します。公開していない場合は、{{name}} のドキュメントに従って authorizationUrl、tokenUrl、userInfoUrl を設定してください。この場合、アカウント ID はユーザー情報の id フィールドから読み取られます。{{name}} の固定のアカウント ID が user_id など別の名前の場合だけ、そのフィールドを読み取る accountSubject を追加してください（例：({ profile }) => String(profile.user_id)）。mapProfileToUser は、メールアドレス、名前、画像などのプロフィール情報にだけ使ってください。clientId と clientSecret は環境変数 {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET から読み取り、コードには絶対に書かないでください。ブラウザー側のクライアントプラグインは不要です。サインインとアカウント連携には signIn.social と linkSocial を使います。',
    },
    social: {
      intro:
        'この NocoBase アプリケーションで、{{name}} によるサインインを有効にしてください（Better Auth socialProviders.{{id}}）。',
      add: 'server/config/auth.ts の socialProviders に {{id}} を追加してください。clientId と clientSecret は環境変数 {{prefix}}_CLIENT_ID と {{prefix}}_CLIENT_SECRET から読み取り、コードには絶対に書かないでください。',
    },
    firstSignIn: {
      create:
        '初回サインイン：アカウントを自動で作成し、セルフ登録と同じロールを割り当てます（disableSignUp: false）。',
      existing:
        '初回サインイン：既存のアカウントのみ許可します（disableSignUp: true）。先に「ユーザー」で招待し、本人が「アカウントとセキュリティ」で {{name}} を連携してからサインインします。',
    },
    matching:
      'アカウントはプロバイダーの識別情報（issuer + subject）で照合し、メールアドレスをもとに既存ユーザーと統合しないでください。account.accountLinking.disableImplicitLinking: true を設定します。',
    callback:
      'コールバック URL は {{callback}} です。app.publicOrigin が {{origin}} であることを確認してください。',
    checkProvider:
      'サインインページに「{{name}} でサインイン」が表示されること（authentication({ signInButtons }) にもプロバイダー名を指定）、「アカウントとセキュリティ」で {{name}} の連携と解除ができることを確認してください。',
    testsProvider:
      'サインインの流れを確認するテストを追加し、lint, typecheck, test and build を実行してください。データベースのマイグレーションは不要です。',
    configIntro: '設定例：',
    config: {
      noImplicitLinking:
        'メールアドレスをもとに、サインインを既存ユーザーと自動で連携しない',
      chooseOne: 'どちらか一方を使います。',
      discovery:
        'A. プロバイダーが OIDC ディスカバリーを公開している場合：Better Auth が sub クレームからアカウント ID を取得します。accountSubject は設定しません。',
      plainOauth:
        'B. 通常の OAuth 2.0 の場合：Better Auth がユーザー情報の id フィールドからアカウント ID を読み取ります。',
      accountSubject:
        '固定のアカウント ID が user_id など別の名前の場合だけ設定：',
      profileOnly:
        'プロフィール情報専用です。アカウント ID はここから取得しません。',
      noClientPlugin:
        'ブラウザー側のクライアントプラグインは不要です。サインインとアカウント連携には signIn.social と linkSocial を使います。',
    },
    doneProvider:
      '完了したら、変更したファイルと、デプロイ時に設定が必要な環境変数を教えてください。',
    twoFactor: {
      intro:
        'この NocoBase アプリケーションで2要素認証を有効にしてください（Better Auth の公式プラグイン twoFactor）。',
      add: 'server/config/auth.ts の plugins に better-auth/plugins の twoFactor({ issuer: {{appName}} }) を、client/config/auth.ts に better-auth/client/plugins の twoFactorClient() を追加してください。既存のプラグインは残します。',
      migration:
        'インストール済みの better-auth の twoFactor スキーマ（1.7.21 用はスキルに記載）に沿ったマイグレーションを database/main/migrations/ に追加してください。twoFactor テーブルを作成し、user に twoFactorEnabled を追加します。down も実装してください。better-auth 自体の migrate やスキーマ生成は実行しないでください。',
      account:
        '「アカウントとセキュリティ」に「2要素認証」のセクションを追加してください（ページを拡張するか、authentication({ accountSecurityComponentLoader }) で差し替え）。パスワードを入力して有効にし、認証アプリでコードを読み取って確認し、バックアップコードを保管し、あとから無効にもできるようにします。利用は全員任意のままとします。',
      signIn:
        'サインインページでは、サインインの応答が twoFactorRedirect の場合にコードの入力を求め、twoFactor.verifyTotp で完了してください。バックアップコードの場合は twoFactor.verifyBackupCode を使います。',
      tests:
        '「アカウントとセキュリティ」に「2要素認証」が表示されることを確認してください。マイグレーションとサインインの流れのテストを追加し、lint, typecheck, test and build を実行してください。',
    },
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
        '「アカウントとセキュリティ」に「パスキー」、サインインページにパスキーのボタンが表示されることを確認してください。マイグレーションのテストを追加し、lint, typecheck, test and build を実行してください。',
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
      'Better Auth で決められている {{name}} の ID です。socialProviders で必要なため変更できません。別のプロバイダーを使う場合は「その他」を選んでください。',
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
  account: {
    title: 'アカウントとセキュリティ',
    navigationDescription: 'サインイン情報、パスワード、デバイスを管理します。',
    description:
      'サインイン情報、パスワード、サインイン中のデバイスを管理します。ここでの変更は、自分のアカウントだけに適用されます。',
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
