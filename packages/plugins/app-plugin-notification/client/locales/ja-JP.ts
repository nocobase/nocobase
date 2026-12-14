import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  templates: {
    inheritHint: '欄を空にすると組み込みの文面に戻ります。',
    messageTitle: 'タイトル',
    messageBody: '本文',
    save: '保存',
    invalidTemplate: 'テンプレートの形式または変数が正しくありません。',
    templateChanged: 'テンプレートが変更されました。再読み込みしてください。',
    title: '通知テンプレート',
    coverage:
      'システムが自動で送る通知とその内容です。ワークフローや独自コードが直接送る通知は含まれません。',
    filters: 'テンプレートを絞り込む',
    search: 'テンプレートを検索',
    category: 'カテゴリ',
    channel: 'チャネル',
    all: 'すべて',
    details: 'テンプレートの詳細',
    close: '閉じる',
    providedBy: '提供元: {{name}}',
    trigger: '送信のタイミング',
    recipients: '送信先',
    businessRule: '送信条件',
    languagePolicy: '言語',
    combined:
      '1 通の通知にすべての言語（{{languages}}）が含まれます。受信者全員が同じ内容を受け取ります。',
    singleLocale: '{{language}}のみで送信されます。',
    status: '送信チャネル',
    statusHelp:
      'チャネルポリシーはプラグインが宣言し、ここでは読み取り専用です。「設定済み」は config.yml に有効なチャネルがあることだけを示し、配信の成功を意味しません。',
    configured: '設定済み',
    unconfigured: '未設定',
    enabled: 'オン',
    disabled: 'オフ',
    variables: '変数',
    variablesHelp:
      '通知の送信時に実際の値に置き換えられるプレースホルダーです。',
    language: '言語',
    synthetic: '架空のサンプルデータを使い、送信はしません。',
    preview: 'プレビュー',
    technical: '技術情報',
    templateId: 'テンプレート ID',
    package: 'パッケージ',
    channelTypes: {
      inApp: 'アプリ内メッセージ',
      email: 'メール',
    },
    loading: '読み込み中…',
    failed: 'テンプレートを読み込めませんでした。',
    forbidden: '通知テンプレートを表示する権限がありません。',
    notFound: 'このテンプレートはもう存在しません。',
    retry: '再試行',
    empty: '通知テンプレートはまだありません。',
    noResults: '条件に一致するテンプレートはありません。',
    allCategories: 'すべてのカテゴリ',
    allChannels: 'すべてのチャネル',
    builtIn: '組み込みの文面を使用中',
    customized: 'カスタムの文面を使用中',
    discard: '変更を破棄',
    discardOnClose: '閉じると、文面の変更は失われます。',
    discardOnLanguage:
      '言語を切り替えると、現在の言語の未保存の変更は失われます。',
    discardTitle: '未保存の変更を破棄しますか？',
    editForbidden: '文面を変更するには管理権限が必要です。',
    insertVariable: '変数を挿入：',
    keepEditing: '編集を続ける',
    kind: '通知種類',
    noChannel: 'チャネル未設定',
    notEditable:
      'この通知種類の文面はプラグインのコードが提供するため、ここでは変更できません。',
    reload: '再読み込み',
    restore: '組み込みの文面に戻す',
    restoreDescription:
      '{{language}} のカスタムのタイトルと本文を削除し、組み込みの文面に戻します。',
    restoreTitle: '組み込みの文面に戻しますか？',
    restored: '組み込みの文面に戻しました。',
    saveFailed: '文面を保存できませんでした。',
    saved: '文面を保存しました。',
    text: '文面',
    unknownVariables:
      '不明な変数 {{variables}} があります。修正してから保存してください。',
    unsaved: '未保存の変更があります',
  },
  logs: {
    deliveryOperations: '配送業務',
    recipeDescription:
      '各チャネルのハンドオフとすべてのプロバイダーの試行をトレースします。',
    redacted: 'メッセージ本文、受信者、リーストークンは編集されます。',
    providerAttempts: 'プロバイダーの試行',
    eyebrow: '通知',
    title: '通知ログ',
    description:
      '通知配信とすべてのプロバイダーの試行を追跡します。メッセージ本文、受信者、およびリース トークンは編集されます。',
    refreshing: '爽やか…',
    refresh: '更新',
    deliveriesShown: '配送状況を表示',
    needAttention: '注意が必要です',
    unavailable: 'ログが利用できません',
    recent: '最近のお知らせ',
    loading: '配信履歴を読み込み中…',
    emptyTitle: 'まだ納品されていません',
    emptyDescription: '通知が送信された後、配信記録がここに表示されます。',
    expand: '拡張通知',
    collapse: '通知を折りたたむ',
    noDeliveries: '配達記録はありません。',
    noAttempts: '試みは記録されていない。',
    columns: {
      source: 'ソース',
      notificationId: '通知ID',
      status: '状態',
      deliveries: '配送',
      created: '作成しました',
      channel: 'チャンネル',
      provider: 'プロバイダー',
      attempts: '試み',
      updated: '更新しました',
    },
  },
  status: {
    pending: '保留中',
    processing: '加工',
    completed: '完了しました',
    partial: '部分的',
    failed: '失敗しました',
    unknown: '不明',
    preparing: '準備中',
    submitting: '送信中',
    retrying: '再試行中',
    accepted: '承認されました',
  },
  errors: {
    requestFailed: '通知リクエストが失敗しました。',
    inAppRecipientNotFound: 'アプリ内通知の受信者が存在しません。',
  },
  common: {
    close: '閉じる',
    cancel: 'キャンセル',
  },
  nav: {
    notifications: '通知',
    notificationsDescription: 'チャネル、通知の種類、配信ログ。',
    preferencesDescription: '通知の種類ごとに受け取り方法を選びます。',
  },
  authorization: {
    section: 'メッセージ',
    title: '通知',
    read: '表示',
    manage: '管理',
  },
  settings: {
    title: '通知',
    description:
      '通知が使うチャネル、システムが送る通知の種類、すべての配信。チャネルは config.yml で設定します。',
    tabs: {
      channels: 'チャネル',
      kinds: '通知の種類',
      deliveries: '配信ログ',
    },
    loading: '読み込み中…',
    retryLoad: '再試行',
    errors: {
      unauthorized:
        'セッションの有効期限が切れました。もう一度サインインしてください。',
      network: 'サーバーに接続できません。接続を確認して再試行してください。',
      forbidden: '通知設定を表示する権限がありません。',
      notFound: 'この項目はもう存在しません。',
      failed: '読み込めませんでした。接続を確認して再試行してください。',
    },
    failedBadge: '{{count}} 件失敗',
    refresh: '更新',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'チャネルの追加・変更方法',
    promptTitle: '開発エージェント向けプロンプト',
    copied: 'Prompt copied.',
    manualCopy:
      'コピーできませんでした。テキストを選択して手動でコピーしてください。',
    agentPrompt:
      'この NocoBase アプリで「{{type}}」通知チャネルを設定してください。まず提供するプラグインが登録されていることを確認し、アプリの設定機構で {{fields}} を設定します。シークレットはデプロイ環境から明示的にマッピングし、認証情報はリポジトリに含めないでください。最後に変更したファイルとデプロイに必要な環境変数を挙げ、再起動とテストの方法、テストメッセージの送信先を説明してください。',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary: '過去 24 時間に {{count}} 件の送信が失敗しました。',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: '再試行ポリシー',
    },
    title: 'チャネル',
    failing: '{{channel}} は過去 24 時間に {{count}} 回失敗しました。',
    showFailures: '失敗した記録を見る',
    empty:
      'チャネルが設定されていません。config.yml の notification.channels に追加してください。',
    columns: {
      name: 'チャネル',
      type: '種類と設定',
      contributor: '提供元',
      last24h: '過去 24 時間',
    },
    reachesUsers: 'ユーザーに届く',
    groupOnly: 'グループまたは固定アドレスのみ',
    disabled: '無効',
    failedCount: '失敗 {{count}}',
    acceptedCount: '受付 {{count}}',
    test: 'テスト',
    fromConfig: 'config.yml から',
    fromDefault: '既定値',
    delivery: {
      title: '配信',
      retry: '再試行',
      noRetry: '配信の再試行：失敗後は再試行しません',
      retryValue: '配信の再試行：失敗後に最大 {{count}} 回、{{seconds}} 秒間隔',
      retryHint: 'config.yml の notification.retry で設定します。',
      jobs: 'ジョブ',
      jobsHint: '配信はこの設定のバックグラウンドジョブで実行されます。',
    },
    howTo: 'チャネルの追加方法',
    howToHint:
      'config.yml の notification.channels にチャネルを追加し、アプリを再起動します。インストール済みプラグインが提供するチャネル種類だけを表示します。シークレットは環境変数に置いてください。',
    testTitle: '{{channel}} をテスト',
    testToYou:
      'あなた自身のアカウントまたはデバイスにだけテスト通知を送ります。配信ログに記録されます。',
    testToGroup:
      'このチャネルに設定されたグループまたはアドレスにテストメッセージを 1 件送ります。配信ログに記録されます。',
    testSend: 'テストを送信',
    testSent:
      'テストを受け付けました · 記録 {{id}}。過去 24 時間の件数を更新しました。',
    testFailed: 'テストを送信できませんでした。',
    acceptedLabel: '· 受付',
    attention: '要確認',
    builtinBadge: '組み込み',
    config: {
      audience: '送信先',
      description:
        'config.yml の notification.channels.{{name}} から読み込み、読み取り専用です。変更は再起動後に反映されます。',
      disabled: '無効（enabled: false）',
      enabled: '有効',
      howToChange: '変更方法',
      name: 'チャネル名',
      secretHint:
        'シークレットは設定済みかどうかのみ表示し、内容は表示しません。',
      set: '設定済み',
      settings: '設定',
      status: '状態',
      type: '種類',
      unset: '未設定',
    },
    configured: '設定済みのチャネル',
    configuredHint:
      'config.yml の notification.channels から。変更は再起動後に反映されます',
    copy: 'コピー',
    emptyHint:
      'メール、グループボット、SMS、ブラウザープッシュは config.yml の notification.channels に追加し、再起動後にここに表示されます。',
    emptyTitle: 'ほかのチャネルはまだありません',
    howToAdd: 'チャネルの追加方法',
    noFailures: '失敗なし',
    pendingCount: '待機・再試行中 {{count}}',
    showDeliveries: '送信記録を見る',
    testDisabled: 'このチャネルは config.yml で無効になっています。',
    testSending: '送信中…',
    testToEmail:
      'あなたのアカウントのメールアドレスにだけテストメールを 1 通送り、送信記録に残します。',
    testToInbox:
      '自分のアプリ内受信箱にテストメッセージを 1 件送り、送信記録に残します。',
    testToPhone:
      '認証済みの電話番号にだけテスト SMS を 1 通送り、送信記録に残します。',
    testUnsupported: 'このチャネル種類はテスト送信できません。',
    unknownCount: '結果不明 {{count}}',
    viewConfig: '{{channel}} の設定を見る',
    yamlCopied: '設定例をコピーしました。',
    yamlTitle: 'config.yml の例',
  },
  kinds: {
    policies: {
      sender: '送信側が選択',
      required: '必須',
      on: '既定でオン',
      off: '既定でオフ',
    },
    adjustable: 'ユーザーが変更可能：{{channels}}',
    notAdjustable: 'ユーザーは変更できません',
    sentDirectly: '設定されたチャネルへ直接送信',
    sentLast7Days: '7 日間で {{count}} 件送信',
    policyTitle: 'チャネルの方針',
    personCanChange: 'ユーザーが変更可能',
    adjustableShort: 'ユーザーが変更可',
    notAdjustableShort: 'ユーザーは変更不可',
    policyHint:
      '必須：ユーザーはオフにできません。既定でオン／オフ：個人設定 › 通知 で変更できます。チャネルポリシーは通知種類を登録したプラグインが宣言します。',
    senderSelects: '送信側がチャネルを選び、設定済みチャネルに直接送信',
  },
  channelTypes: {
    'in-app': 'アプリ内メッセージ',
    email: 'メール',
    'web-push': 'ブラウザープッシュ',
    sms: 'SMS',
    im: 'グループチャット',
  },
  deliveries: {
    filters: '配信を絞り込む',
    outcome: '結果',
    all: 'すべて',
    outcomes: {
      failed: '失敗',
      retrying: '再試行中',
      unknown: '結果不明',
      pending: '待機中',
      accepted: '受付済み',
    },
    channel: 'チャネル',
    kind: '通知の種類',
    time: '時間',
    ranges: {
      '24h': '過去 24 時間',
      '7d': '過去 7 日間',
      '30d': '過去 30 日間',
      all: '全期間',
    },
    search: '宛先・通知 ID・ソース ID（完全一致）',
    columns: {
      time: '時間',
      notification: '通知',
      channel: 'チャネル',
      recipient: '受信者',
      result: '結果',
      attempts: '試行',
    },
    directSend: '直接送信',
    empty: '条件に一致する配信はありません。',
    details: '配信の詳細',
    source: 'ソース',
    idempotencyKey: '冪等キー',
    nextRun: '次の試行',
    lastError: '直近のエラー',
    unknownHint:
      'プロバイダーが結果を確認していません。届いている可能性があり、再試行すると重複して送られることがあります。',
    attempts: '試行',
    attempt: '試行 {{sequence}}',
    noAttempts: 'まだ試行はありません。',
    audits: '再試行の監査',
    retry: '再試行',
    retryHint: '失敗した配信だけ再試行できます。',
    retryTitle: '配信を再試行',
    retryDescription:
      '{{channel}} でこの配信をもう一度送ります。理由は再試行の監査に記録されます。',
    reason: '理由',
    retryFailed: '配信を再試行できませんでした。',
    allChannels: 'すべてのチャネル',
    allKinds: 'すべての通知種類',
    clearFilters: '絞り込みをクリア',
    clearSearch: '検索をクリア',
    copied: 'コピーしました。',
    copy: '{{value}} をコピー',
    deliveryId: '配信 ID',
    notificationId: '通知 ID',
    emptyHint: '通知を送信すると、ここに記録が表示されます。',
    emptyTitle: '送信記録はまだありません',
    noResults: '条件に一致する送信記録はありません。',
    reasonPlaceholder: '例：SMTP のパスワードを更新した',
    recipientLabel: '宛先',
    retried: '配信を再送信しました。',
    total: '合計 {{count}} 件',
  },
  preferences: {
    title: '通知',
    description:
      '通知の種類ごとに受け取る場所を選びます。変更は自動保存されます。',
    methods: {
      title: '受信方法',
      inApp: 'オン',
      inAppDetail: '上部バーのベルと受信箱ページ',
      noEmail: 'メールアドレス未設定',
      emailDetail: 'アカウントのメール',
    },
    tableTitle: '通知の受信設定',
    tableDescription:
      '各スイッチは個別に保存され、ほかのスイッチには影響しません。',
    notification: '通知',
    required: '常に送信',
    requiredHint:
      '鍵付きの「必須」は通知の受信ポリシーで決まっており、オフにできません。',
    notSent: 'このチャネルでは送信されません',
    empty: '選択できる通知はまだありません。',
    emptyHint:
      'インストール済みのプラグインが受信方法を選べる通知を送ると、ここに表示されます。メンバー招待など、送信側がチャネルを決める通知は含まれません。',
    saveFailed: '保存できませんでした。',
    errors: {
      unauthorized:
        'セッションの有効期限が切れました。もう一度サインインして通知設定を表示してください。',
      forbidden: '個人の通知設定を表示する権限がありません。',
      notFound: 'このアプリケーションでは個人の通知設定を利用できません。',
      network: 'サーバーに接続できません。接続を確認して再試行してください。',
      failed: '通知設定を読み込めませんでした。もう一度お試しください。',
    },
  },
  dataTable: {
    firstPage: '最初のページ',
    lastPage: '最後のページ',
    nextPage: '次のページ',
    previousPage: '前のページ',
    pageOf: '{{pageCount}} ページ中 {{page}} ページ',
    rowsPerPage: '1 ページの行数',
    selectedCount: '{{total}} 行中 {{selected}} 行を選択。',
  },
  configForms: {
    section: {
      title: '通知チャネル',
      description: '通知を送るチャネル。アプリ内の受信箱は組み込みです',
      channels: '通知チャネル',
    },
    links: {
      configure: 'チャネルを設定',
    },
    builtIn: {
      title: '組み込みのチャネル',
      description: '常に利用できます。ここでは変更も削除もできません。',
      protected: '組み込み・保護済み',
      plugin: 'プラグインが提供し、そのセクションで設定します',
      view: '表示',
    },
    variants: {
      email: {
        title: 'メール',
        description: 'システムのメール送信者で送信',
        hint: 'システムのメール送信者（mailers）から送信者を選びます。送信者の追加と変更はそのセクションで行い、このチャネルはそのひとつを参照するだけです。',
      },
      smtp: {
        title: 'SMTP',
        description: '独自の SMTP サーバー',
        hint: '独自の SMTP サーバーを使うチャネル向けです。複数の機能がメールを送るなら、共有のメール送信者を参照するメールチャネルをおすすめします。',
      },
      resend: {
        title: 'Resend',
        description: 'Resend のメール API',
        hint: 'Resend のダッシュボードで API キーを作成し、差出人アドレスのドメインを認証してください。',
      },
      sms: {
        title: 'SMS',
        description: 'Alibaba Cloud または Tencent Cloud の SMS',
        hint: 'サービスを選び、aliyun または tencent の下に認証情報を入力します。通知の種類ごとに承認済みテンプレートが必要です。templates.<kind>.templateId を設定し、templates.<kind>.params.<name> でテンプレートのパラメーターを埋めます。',
      },
      'feishu-webhook': {
        title: 'Feishu Webhook',
        description: 'Feishu のグループボット',
        hint: 'Feishu のグループにカスタムボットを追加し、Webhook URL を貼り付けます。署名検証がオンなら署名シークレットも設定します。',
      },
      'dingtalk-webhook': {
        title: 'DingTalk Webhook',
        description: 'DingTalk のグループロボット',
        hint: 'DingTalk のグループにカスタムロボットを追加し、Webhook URL を貼り付けます。ロボットが署名を使うなら署名シークレットも設定します。',
      },
      'wecom-webhook': {
        title: 'WeCom Webhook',
        description: 'WeCom のグループロボット',
        hint: 'WeCom でグループロボットを追加し、https://qyapi.weixin.qq.com/ で始まる Webhook URL を貼り付けます。',
      },
    },
    fields: {
      enabled: {
        title: '有効',
        description: 'このチャネルで通知を送ります。',
      },
      mailer: {
        title: 'メール送信者',
        description: 'このチャネルが使うシステムのメール送信者の項目。',
      },
      from: {
        title: '差出人',
        description: '例: NocoBase <noreply@example.com>。',
      },
      replyTo: {
        title: '返信先',
      },
      host: {
        title: 'SMTP ホスト',
      },
      port: {
        title: 'SMTP ポート',
      },
      secure: {
        title: '最初から TLS',
        description: '最初から TLS で接続します。通常はポート 465 です。',
      },
      authUser: {
        title: 'ユーザー名',
      },
      authPass: {
        title: 'パスワード',
        description:
          '暗号化して保存します。編集時に空のままにすると現在の値を保持します。',
      },
      apiKey: {
        title: 'API キー',
        description:
          '暗号化して保存します。編集時に空のままにすると現在の値を保持します。',
      },
      service: {
        title: 'SMS サービス',
        description: 'aliyun または tencent。対応する認証情報を入力します。',
      },
      signName: {
        title: '署名',
        description: '承認済みの SMS 署名。',
      },
      templateId: {
        title: 'テンプレート ID',
        description: 'この種類の通知に使う承認済みテンプレート。',
      },
      templateParam: {
        title: 'テンプレートのパラメーター',
        description: '通知の値でテンプレートのパラメーターを埋めます。',
      },
      aliyunAccessKeyId: {
        title: 'Alibaba Cloud AccessKey ID',
      },
      aliyunAccessKeySecret: {
        title: 'Alibaba Cloud AccessKey シークレット',
      },
      aliyunEndpoint: {
        title: 'Alibaba Cloud エンドポイント',
      },
      aliyunRegionId: {
        title: 'Alibaba Cloud リージョン',
      },
      tencentSecretId: {
        title: 'Tencent Cloud SecretId',
      },
      tencentSecretKey: {
        title: 'Tencent Cloud SecretKey',
      },
      tencentSdkAppId: {
        title: 'SMS SdkAppId',
        description: 'Tencent Cloud コンソールの SMS アプリケーション ID。',
      },
      tencentEndpoint: {
        title: 'Tencent Cloud エンドポイント',
      },
      tencentRegion: {
        title: 'Tencent Cloud リージョン',
      },
      webhookUrl: {
        title: 'Webhook URL',
        description: 'ボットのトークンを含むため暗号化して保存します。',
      },
      secret: {
        title: '署名シークレット',
        description: 'ボットが署名を検証する場合のみ。',
      },
    },
  },
};

export default jaJP;
