import type { MailPagesResource } from './pages.en-US.js';

const pagesJaJP: MailPagesResource = {
  navigation: {
    mail: 'メールボックス',
    mailTeam: 'チームメールボックス',
    mailAccounts: 'メール設定',
    mailAccountsDescription:
      'メールボックスを接続し、署名、テンプレート、ラベルを管理します。',
    mailSettings: 'メールボックス',
    mailAdministration: 'メール管理',
    mailSettingsDescription:
      'メールプロバイダー、各アカウントの状態、同期ログと送信ログを管理します。',
  },
  access: {
    denied: 'このメール情報を表示する権限がありません。',
    workspace: {
      title: 'メールボックス',
      actions: { use: 'メールボックスの利用', send: 'メールの送信' },
    },
    section: 'メールボックス',
    team: {
      title: 'チームメールボックス',
      description: 'メンバーの同期済みメール（未送信の下書きを除く）',
      actions: {
        view: '表示',
        process: '処理',
        processDescription:
          '既読や未読、スター、アーカイブ、API での移動や削除',
      },
    },
    settings: {
      title: 'メールボックス',
      actions: {
        read: '表示',
        manage: '管理',
        manageDescription: 'メンバーの同期と送信の再試行、キャンセル',
      },
    },
    configuration: {
      title: 'メールボックス設定',
      actions: {
        manage: '設定の変更',
        manageDescription: 'プロバイダーと動作設定の変更',
      },
    },
  },
  pages: {
    loading: '読み込み中…',
    empty: '表示する内容がありません',
    member: 'メンバー',
    allMembers: 'すべてのメンバー',
    workspace: {
      reauthorizationNotice:
        '再接続が必要なアカウント：{{addresses}}。再接続するまで、メールの同期と送信はできません。',
      reauthorize: 'メール設定で再接続',
      needsReauthorization: '再認証が必要',
    },
    accounts: {
      title: 'メール設定',
      description:
        'メールボックスを接続すると、メールを送受信できます。チームメールボックスの表示権限を持つメンバーは、未送信の下書きを除き、同期済みのメールを閲覧できます。処理権限を持つメンバーは、既読・未読やスターの変更、アーカイブに加え、API 経由での移動や削除もできます。',
      reauthorizationNotice:
        '認証の有効期限が切れたアカウント：{{addresses}}。同じプロバイダーで再接続するまで、メールの同期と送信はできません。',
      reauthorize: '再接続',
      tabs: {
        accounts: 'アカウント',
        signatures: '署名',
        templates: 'テンプレート',
        labels: 'ラベル',
        activity: '履歴',
      },
    },
    activity: {
      sends: '送信',
      syncs: '同期',
      emptySends: '送信記録はまだありません',
      emptySendsHint:
        'このアプリから送信したメールとその結果がここに表示されます。',
      emptySyncs: '同期記録はまだありません',
      emptySyncsHint: 'アカウントの同期ごとに結果がここに表示されます。',
    },
    logs: {
      started: '開始日時',
      time: '日時',
      account: 'アカウント',
      accountMember: 'アカウント · メンバー',
      mode: '種類',
      initial: '初回同期',
      incremental: '差分同期',
      result: '結果',
      allResults: 'すべての結果',
      detail: '詳細',
      reason: '原因',
      processed_one: 'メール{{count}}件',
      processed_other: 'メール{{count}}件',
      subject: '件名',
      recipients: '宛先',
      recipientCount: '宛先',
      bulk: '個別送信',
      bulkCount: '{{count}}人（個別送信）',
      showRecipients: '宛先を表示',
      hideRecipients: '宛先を隠す',
      scheduled: '予約済み',
      retry: '再試行',
      cancel: 'キャンセル',
      window: '期間',
      windows: {
        day: '過去24時間',
        week: '過去7日間',
        month: '過去30日間',
        all: '全期間',
      },
    },
    team: {
      anyFolder: 'すべてのフォルダー',
      anyReadState: '既読と未読',
      attachments: '添付ファイル（{{count}}）',
      batchActions: '選択したメールの処理',
      cancel: 'キャンセル',
      cc: 'Cc',
      clearSelection: '選択を解除',
      confirmArchive_one: 'メール{{count}}件をアーカイブしますか？',
      confirmArchive_other: 'メール{{count}}件をアーカイブしますか？',
      confirmDescription:
        'メンバー本人のメールボックスが変更されます。変更はメールサービスにもすぐに送信されます。',
      confirmMarkRead_one: 'メール{{count}}件を既読にしますか？',
      confirmMarkRead_other: 'メール{{count}}件を既読にしますか？',
      download: '「{{name}}」をダウンロード',
      folder: 'フォルダー',
      from: '差出人',
      hasAttachments: '添付ファイルあり',
      nextMessage: '次のメール',
      participantInvalid:
        'メールアドレス全体または @ドメインを入力してください。正しく入力するまで、一覧は絞り込まれません。',
      position: '{{index}} / {{total}}',
      previousMessage: '前のメール',
      read: '既読',
      readState: '既読状態',
      received: '受信',
      resetFilters: 'フィルターをリセット',
      filter: 'フィルター',
      removeFilter: 'フィルター「{{value}}」を解除',
      selectedCount: '{{count}}件を選択中',
      sent: '送信',
      starredOnly: 'スター付きのみ',
      to: '宛先',
      unread: '未読',
      title: 'チームメールボックス',
      description:
        '引き継ぎやコンプライアンス確認のために、メンバーが同期したメールを閲覧します。メールを開いても既読にはならず、返信もできません。',
      account: 'アカウント',
      allAccounts: 'すべてのアカウント',
      participant: 'アドレスまたは @ドメイン',
      keyword: '件名のキーワード',
      memberAccount: 'メンバー · アカウント',
      counterpart: '相手',
      selectAll: 'このページをすべて選択',
      empty: '一致するメールがありません',
      readOnly: '読み取り専用です。開いても既読にはなりません。',
      applied: '{{succeeded}}件を更新しました。失敗：{{failed}}件',
      actions: {
        markUnread: '未読にする',
        unstar: 'スターを外す',
        markRead: '既読にする',
        star: 'スターを付ける',
        archive: 'アーカイブ',
      },
    },
    settings: {
      title: 'メールボックス',
      description:
        'メンバーが接続できるメールプロバイダーと、各アカウントの接続・同期・送信の状態を確認できます。メールの内容は表示されません。',
      refresh: '再読み込み',
      retry: '再試行',
      close: '閉じる',
      copy: 'コピー',
      copied: 'コピーしました',
      copyItem: '{{item}}をコピー',
      callbackUrl: 'OAuth リダイレクト URL',
      copyCallbackUrl: 'OAuth リダイレクト URL をコピー',
      howToChange: '変更方法',
      set: '設定済み',
      notSet: '未設定',
      on: 'オン',
      off: 'オフ',
      clearSearch: '検索条件をクリア',
      clearFilters: 'フィルターをクリア',
      locked:
        'デプロイ設定で指定された値のため、デプロイ設定でのみ変更できます。',
      noMatches: '一致する項目がありません',
      tabs: {
        providers: 'プロバイダー',
        accounts: 'アカウント',
        syncRuns: '同期ログ',
        submissions: '送信ログ',
        runtime: '動作設定',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo メール',
        'icloud-mail': 'iCloud メール',
        'zoho-mail': 'Zoho メール',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent 企業メール',
        'aliyun-qiye': 'Alibaba 企業メール',
        'qq-mail': 'QQ メール',
      },
      outlookNote:
        'Outlook.com / Hotmail はパスワードによる基本認証を廃止しました。接続するには、種類を「Microsoft 365（OAuth）」に切り替えてください。',
      alerts: {
        reauthorization_one:
          'アカウント{{count}}件で再認証が必要です。メンバーが再接続するまで、メールの同期と送信はできません。',
        reauthorization_other:
          'アカウント{{count}}件で再認証が必要です。メンバーが再接続するまで、メールの同期と送信はできません。',
        syncFailures_one: '過去24時間に同期が{{count}}回失敗しました',
        syncFailures_other: '過去24時間に同期が{{count}}回失敗しました',
        sendFailures_one: '過去24時間にメール{{count}}件の送信に失敗しました',
        sendFailures_other: '過去24時間にメール{{count}}件の送信に失敗しました',
        separator: '。',
        join: '{{items}}。',
        showAccounts: 'アカウントを表示',
        showSyncFailures: '失敗した同期を表示',
        showSendFailures: '失敗した送信を表示',
        dismiss: '失敗の通知を閉じる',
      },
      notes: {
        certificateCheckOff:
          'TLS 証明書の検証が無効になっています（rejectUnauthorized: false）。社内ネットワークで自己署名証明書を使う場合を除き、通信内容が漏えいするおそれがあります。',
        reauthorization_one:
          'メンバーによる再認証が必要なアカウントが{{count}}件あります。',
        reauthorization_other:
          'メンバーによる再認証が必要なアカウントが{{count}}件あります。',
        disabledWithAccounts_one:
          '無効です。接続済みのアカウント{{count}}件の同期と送信を停止しています。',
        disabledWithAccounts_other:
          '無効です。接続済みのアカウント{{count}}件の同期と送信を停止しています。',
        secretMissing:
          '{{secret}} が設定されていないため、メンバーは接続できません。',
        noPushTopic:
          'pushTopicName が設定されていないため、同期間隔ごとに新着メールを確認します。',
      },
      providers: {
        disabled: '無効',
        accountCount_one: 'アカウント{{count}}件',
        accountCount_other: 'アカウント{{count}}件',
        view: '表示',
        howToAdd: 'プロバイダーの追加方法',
        emptyTitle: '登録されているメールプロバイダーはありません',
        add: 'プロバイダーを追加',
        search: 'プロバイダーを検索',
        allTypes: 'すべての種類',
        allStatuses: 'すべての状態',
        actionsFor: '「{{name}}」を管理',
        edit: '編集',
        enable: '有効にする',
        disable: '無効にする',
        delete: '削除',
        saved: '「{{name}}」を保存しました',
        enabledDone: '「{{name}}」を有効にしました',
        disabledDone: '「{{name}}」を無効にしました',
        deleted: '「{{name}}」を削除しました',
        disableTitle: 'プロバイダー「{{name}}」を無効にしますか？',
        deleteTitle: 'プロバイダー「{{name}}」を削除しますか？',
        deleteDescription:
          'メンバーは、このプロバイダーでメールボックスを接続できなくなります。',
        inUseTitle: 'プロバイダー「{{name}}」は使用中です',
        disableDescription_one:
          '接続済みのアカウント{{count}}件の同期と送信は、再び有効にするまで停止します。',
        disableDescription_other:
          '接続済みのアカウント{{count}}件の同期と送信は、再び有効にするまで停止します。',
        inUseDescription_one:
          '接続済みのアカウントが{{count}}件あります。先にメンバーがアカウントを削除する必要があります。',
        inUseDescription_other:
          '接続済みのアカウントが{{count}}件あります。先にメンバーがアカウントを削除する必要があります。',
        emptyHint:
          'プロバイダーを追加すると、メンバーが自分のメールボックスを接続できます。',
      },
      provider: {
        title: 'プロバイダーの設定',
        name: '名前',
        type: '種類',
        status: '状態',
        enabled: '有効',
        accounts: '接続アカウント',
        settings: '設定項目',
        capabilities: '対応機能',
        key: '設定キー',
        copyKey: '設定キーをコピー',
        sentCopyServer: 'メールサーバーが保存',
        sentCopyClient: 'アプリケーションが「{{folder}}」に保存',
        noPushTopic: '未設定。同期間隔ごとに新着メールを確認します。',
        quotaPerUser_one: 'ユーザーごとに1分あたり{{count}}ユニット',
        quotaPerUser_other: 'ユーザーごとに1分あたり{{count}}ユニット',
        quotaPerProject_one: 'プロジェクトごとに1分あたり{{count}}ユニット',
        quotaPerProject_other: 'プロジェクトごとに1分あたり{{count}}ユニット',
        defaultQuota: 'Gmail の既定値',
        noSettings: 'このプロバイダーには表示できる設定がありません。',
        fields: {
          imap: 'IMAP サーバー',
          smtp: 'SMTP サーバー',
          certificateCheck: '証明書の検証',
          sentCopy: '送信済みメールの保存',
          clientId: 'クライアント ID',
          clientSecret: 'クライアントシークレット',
          pushTopic: 'プッシュトピック',
          quota: '割り当て',
          tenant: 'テナント',
          password: 'パスワード',
          apiKey: 'API キー',
          secret: 'シークレット',
        },
      },
      guide: {
        title: 'config.yml で設定',
        description:
          'config.yml に書いた設定は、アプリケーションを再起動すると反映されます。',
        configYml: 'config.yml',
        environment: '環境変数',
        prompt: '開発エージェント向けプロンプト',
        'imap-smtp': {
          step1:
            '利用しているメールサービスの IMAP サーバーと SMTP サーバーのアドレス、ポート、暗号化方式を確認します。',
          step2:
            '下の例のように、config.yml の mail.providers にインスタンスを追加し、アプリケーションを再起動します。',
          step3:
            'メンバーは、メールボックス › メール設定で自分のメールアドレスとパスワードを使って接続します。共有のシークレットはここには保存されません。',
          prompt:
            'この NocoBase 3 アプリケーションに、IMAP / SMTP のメールプロバイダーを追加してください：\n- config.yml の mail.providers に type: imap-smtp のインスタンスを追加する\n- 利用しているメールサービスに合わせて imap と smtp の host、port、secure を設定し、証明書の検証は有効のままにする\n- SMTP サーバーが送信済みメールを保存しない場合は、sentCopyMode: client と sentFolder を設定する\n変更後、設定が起動時の検証を通ることを確認してください。',
        },
        gmail: {
          step1:
            'Google Cloud Console で Gmail API を有効にし、種類が「ウェブ アプリケーション」の OAuth クライアントを作成します。',
          step2:
            '下の OAuth リダイレクト URL を、承認済みのリダイレクト URI に登録します。',
          step3:
            '下の例のように、クライアント ID とクライアントシークレットを config.yml に記述し、アプリケーションを再起動します。config.yml はサーバー上の非公開ファイルです。リポジトリにはコミットしないでください。',
          prompt:
            'この NocoBase 3 アプリケーションに、メールプロバイダーとして Gmail を追加してください：\n- config.yml の mail.providers に type: gmail のインスタンス gmail を追加する\n- clientId と clientSecret の値を config.yml に書く。サーバー上の非公開ファイルなので、リポジトリには絶対にコミットしない。このアプリケーションがサーバー設定を別の方法で管理している場合は、その方法で値を渡す\n- Google Cloud Console に登録する OAuth リダイレクト URL を提示する：{{callbackUrl}}\n- リアルタイムのプッシュを使う場合に、pushTopicName と mail.pushWebhookUrl をどう設定するか説明する\n変更後、設定が起動時の検証を通ることを確認してください。',
        },
        microsoft: {
          step1:
            'Microsoft Entra 管理センターでアプリケーションを登録し、Web プラットフォームを追加します。',
          step2:
            '下の OAuth リダイレクト URL をリダイレクト URI に登録し、クライアントシークレットを作成します。',
          step3:
            '下の例のように、アプリケーション（クライアント）ID とクライアントシークレットを config.yml に記述し、アプリケーションを再起動します。config.yml はサーバー上の非公開ファイルです。リポジトリにはコミットしないでください。',
          prompt:
            'この NocoBase 3 アプリケーションに、メールプロバイダーとして Microsoft 365 を追加してください：\n- config.yml の mail.providers に type: microsoft のインスタンス microsoft を追加する\n- clientId と clientSecret の値を config.yml に書く。サーバー上の非公開ファイルなので、リポジトリには絶対にコミットしない。このアプリケーションがサーバー設定を別の方法で管理している場合は、その方法で値を渡す\n- tenant には common、organizations、または自社のディレクトリ（テナント）ID を設定する\n- Microsoft Entra に登録する OAuth リダイレクト URL を提示する：{{callbackUrl}}\n変更後、設定が起動時の検証を通ることを確認してください。',
        },
        runtime: {
          step1:
            '動作設定は、config.yml の mail の直下に書くか、下の MAIL_* 環境変数で指定します。環境変数は config.yml より優先されます。',
          step2:
            'プッシュ Webhook のシークレットは、環境変数だけに保存してください。',
          step3: '変更を反映するには、アプリケーションを再起動します。',
          prompt:
            'この NocoBase 3 アプリケーションのメールの動作設定を変更してください：\n- config.yml の mail の設定、または対応する MAIL_* 環境変数を変更する\n- MAIL_PUSH_WEBHOOK_SECRET などのシークレットは環境変数だけに保存する\n変更後、設定が起動時の検証を通ることを確認し、変更内容をまとめてください。',
        },
        custom: {
          step1:
            '種類「{{title}}」は、このアプリケーションのプラグインが登録したものです。設定項目については、そのプラグインのドキュメントを参照してください。',
          step2:
            'config.yml の mail.providers に type: {{type}} のインスタンスを追加し、アプリケーションを再起動します。',
          step3: '',
          prompt:
            'この NocoBase 3 アプリケーションに、種類が {{type}}（{{title}}）のメールプロバイダーを追加してください：\n- config.yml の mail.providers に type: {{type}} のインスタンスを追加する\n- この種類を登録したプラグインに必要な設定を書く。config.yml はサーバー上の非公開ファイルなので、リポジトリには絶対にコミットしない\n変更後、設定が起動時の検証を通ることを確認してください。',
        },
      },
      accounts: {
        filter: { all: 'すべて' },
        statuses: {
          active: '正常',
          reauthorizationRequired: '再認証が必要',
          connecting: '接続中',
          suspended: '無効',
          revoked: '認証取り消し済み',
          removing: '削除中',
          removalFailed: '削除失敗',
        },
        provider: 'プロバイダー',
        allProviders: 'すべてのプロバイダー',
        search: 'メンバーまたはアドレス',
        lastSynced: '最終同期',
        status: '状態',
        showRuns: '同期ログ',
        showRunsOf: '{{address}} の同期ログ',
        empty: 'アカウントを接続しているメンバーはいません',
        note: '管理者がメンバーのアカウントを認証または削除することはできません。メンバー本人がメールボックス › メール設定で再接続する必要があります。',
        emptyHint:
          'メンバーがメールボックスを接続すると、ここにアカウントが表示されます。',
      },
      logs: {
        accountFilter: 'アカウント：{{address}}',
        removeAccountFilter: 'アカウントのフィルターを解除',
        asOf: '{{time}}時点（ページを移動しても固定）',
        empty: 'この期間のログはありません',
        keep: '戻る',
        retrySyncTitle: 'この同期を再試行しますか？',
        retrySyncDescription:
          'このメンバーのアカウントで新しい同期を開始します。',
        retrySyncDone: '新しい同期を開始しました。',
        cancelSyncTitle: 'この同期をキャンセルしますか？',
        cancelSyncDescription:
          '同期を停止します。取り込み済みのメールは残り、次回の自動同期で続きから再開します。',
        cancelSync: '同期をキャンセル',
        cancelSyncDone: '同期をキャンセルしました。',
        retrySendTitle: 'このメールを再送信しますか？',
        retrySendDescription:
          'このメンバーのアカウントから、もう一度プロバイダーにメールを送ります。',
        retryUnknownDescription:
          '1回目の送信をプロバイダーが受け付けたか確認できないため、宛先に同じメールが2通届く可能性があります。',
        retrySend: '再送信',
        retrySendDone: 'メールを再送信待ちに追加しました。',
        cancelSendTitle: 'この送信をキャンセルしますか？',
        cancelSendDescription:
          'メールは送信されません。メンバーは引き続き送信ログで確認できます。',
        cancelSend: '送信をキャンセル',
        cancelSendDone: '送信をキャンセルしました。',
        emptyHint: '期間を長くすると、以前の記録を表示できます。',
      },
      runtime: {
        groups: {
          sync: '同期とログ',
          oauth: 'Gmail と Microsoft 365 の接続',
          push: '新着メールの即時受信',
        },
        automaticSyncInterval: '自動同期の間隔',
        automaticSyncIntervalEffect:
          '各メールボックスで新着メールを確認する間隔です。',
        syncBatchSize: '1回に同期するメール数',
        syncBatchSizeEffect:
          '1回に取得するメールの件数です。プロバイダーがリクエストを制限する場合は減らしてください。',
        logRetention: 'ログの保存期間',
        logRetentionEffect:
          '同期ログと送信ログを保存する期間です。0にすると無期限に保存します。メールが削除されることはありません。',
        oauthCallbackUrl: 'OAuth リダイレクト URL',
        oauthCallbackUrlEffect:
          'Gmail または Microsoft 365 のプロバイダーを追加するときに、Google または Microsoft のコンソールに入力します。',
        oauthReturnUrl: '接続後に開くページ',
        oauthReturnUrlEffect:
          'メンバーがメールボックスを接続した後に表示されるページです。',
        minutes_one: '{{count}}分',
        minutes_other: '{{count}}分',
        days_one: '{{count}}日',
        days_other: '{{count}}日',
        keepForever: '無期限',
        minutesUnit: '分',
        messagesUnit: '件',
        daysUnit: '日',
        saved: '設定を保存しました',
        push: '新着メールをすぐに受け取る',
        pushEffect:
          '次回の確認を待たずに、Gmail と Microsoft 365 が新着メールをすぐに通知します。公開された HTTPS アドレスが必要です。',
        pushAddress: '通知を受け取るアドレス',
        pushGmailAddress: 'Google Cloud に入力するアドレス',
        pushGmailTokenHint:
          '認証付き Pub/Sub プッシュサブスクリプションのエンドポイントとして使います。署名には、設定済みのサービスアカウントを使ってください。',
        pushGmailHint:
          '保存する前に、Pub/Sub プッシュサブスクリプションにコピーしてください。保存すると再表示できません。',
        pushGmailTopic:
          'プロバイダー「{{name}}」にはプッシュトピックも必要です。編集画面の「詳細設定」で設定してください。',
        pushRegenerate: '新しいアドレスを生成',
        pushGmailNeedsAddress:
          'Google Cloud 用のアドレスを表示するには、上に正しいアドレスを入力してください。',
        copyPushGmailAddress: '「{{name}}」のアドレスをコピー',
        copyPushAddress: '通知を受け取るアドレスをコピー',
        setByEnvironment: '環境変数 {{name}} で設定済み',
      },
      change: {
        reverted: '空欄の項目には、デプロイ設定の値が使われます。',
        shadowed:
          'まだ反映されていません。環境変数 {{name}} の値が優先されます。',
        overridden: 'まだ反映されていません。デプロイ設定の値が優先されます。',
        restart: 'アプリケーションを再起動すると反映されます。',
      },
      form: {
        addTitle: 'プロバイダーを追加',
        editTitle: 'プロバイダーを編集',
        save: '保存',
        discard: '変更を破棄',
        unsaved: '保存していない変更があります',
        cancel: 'キャンセル',
        keepSecret: '変更なし',
        conflict:
          'ほかのユーザーが先に設定を変更したため、最新の設定を読み込み直しました。もう一度保存すると、変更内容が反映されます。',
        preset: 'プリセット',
        presetCustom: 'カスタム',
        presetHints: {
          'gmail-imap':
            'メンバーは2段階認証を有効にし、アプリパスワードで接続します。チームや Google Workspace では種類に「Gmail（OAuth）」を選ぶことをおすすめします。',
          'yahoo-mail':
            'メンバーは Yahoo アカウントのセキュリティ設定で生成したアプリパスワードで接続します。',
          'icloud-mail':
            'SMTP はポート 587 の STARTTLS のみ対応しています（入力済み）。メンバーは Apple のアプリ用パスワードで接続します。',
          'zoho-mail':
            '米国（.com）のサーバーを入力しています。EU、インド、中国のアカウントでは、ホスト名の末尾を .eu、.in、.com.cn に変更してください。',
          fastmail:
            'メンバーは Fastmail の設定で作成したサードパーティ製アプリ用のパスワードで接続します。',
          'tencent-exmail':
            'メンバーは Web メールで IMAP/SMTP を有効にしてから、認証コードまたはクライアント専用パスワードで接続します。',
          'aliyun-qiye':
            'メンバーは Web メールで IMAP/SMTP を有効にしてから、認証コードまたはクライアント専用パスワードで接続します。',
          'qq-mail':
            'メンバーは Web メールで IMAP/SMTP を有効にしてから、認証コードまたはクライアント専用パスワードで接続します。',
          custom:
            'メールサービスが案内しているサーバーアドレス、ポート、暗号化方式を入力してください。',
        },
        typeFixed: '追加した後は種類を変更できません。',
        advanced: '詳細設定',
        port: 'ポート',
        encryption: '暗号化',
        sentCopyServer: 'メールサーバーが保存',
        sentCopyClient: 'アプリケーションが保存',
        sentFolder: '送信済みフォルダー',
        verifyCertificate: 'サーバー証明書を検証',
        quotaProject: '割り当てプロジェクト',
        quotaPerUser: 'ユーザーごとの1分あたりのユニット数',
        quotaPerProject: 'プロジェクトごとの1分あたりのユニット数',
        errors: {
          required: '必須項目です。',
          nameTaken: 'この名前はすでに使われています。',
          port: 'ポートは1～65535の範囲で入力してください。',
          positiveInteger: '0より大きい整数を入力してください。',
          range: '{{min}}～{{max}}の整数を入力してください。',
          https: 'https:// で始まる公開アドレスを入力してください。',
          returnPage:
            '/main/mailboxes/accounts のようなパス、または完全なアドレスを入力してください。',
          tooLong: '{{max}}文字以内で入力してください。',
          secretMissing:
            'クライアントシークレットが保存されていないため、メンバーは接続できません。入力してください。',
        },
      },
    },
  },
};

export default pagesJaJP;
