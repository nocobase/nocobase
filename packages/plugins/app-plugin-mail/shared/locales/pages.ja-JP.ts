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
      'メールプロバイダー、各アカウントの状態、同期ログと送信ログ。',
  },
  access: {
    denied: 'このメールデータを表示する権限がありません。',
    workspace: {
      title: 'メールボックス',
      actions: { use: 'メールボックスを使用', send: 'メールを送信' },
    },
    section: 'メールボックス',
    team: {
      title: 'チームメールボックス',
      description: 'メンバーが同期したメール（閲覧のみ）。',
      actions: {
        view: '表示',
        process: '処理（既読にする、スター、アーカイブ）',
      },
    },
    settings: {
      title: 'メールボックス',
      actions: {
        read: '表示',
        manage: '管理（メンバーの同期と送信の再試行・キャンセル）',
      },
    },
    configuration: {
      title: 'メールボックスの設定',
      actions: {
        manage: 'プロバイダーと実行設定の変更',
      },
    },
  },
  pages: {
    loading: '読み込み中…',
    empty: '表示する項目はありません。',
    member: 'メンバー',
    allMembers: 'すべてのメンバー',
    workspace: {
      reauthorizationNotice:
        '{{addresses}} を再接続する必要があります。再接続するまで同期も送信も行われません。',
      reauthorize: 'メール設定で再接続',
      needsReauthorization: '再認証が必要',
    },
    accounts: {
      title: 'メール設定',
      description:
        'メールボックスを接続すると、メールを送受信できます。あなたのメールはあなただけが見られます。チームメールボックスの権限を持つ人は変更せずに閲覧できます。',
      reauthorizationNotice:
        '{{addresses}} の認証は受け付けられなくなりました。同じプロバイダーで再接続するまで、同期も送信も行われません。',
      reauthorize: '再接続',
      tabs: {
        accounts: 'アカウント',
        signatures: '署名',
        templates: 'テンプレート',
        labels: 'ラベル',
        activity: 'アクティビティ',
      },
    },
    activity: {
      sends: '送信',
      syncs: '同期',
    },
    logs: {
      started: '開始日時',
      time: '日時',
      account: 'アカウント',
      accountMember: 'アカウント · メンバー',
      mode: 'モード',
      initial: '初回同期',
      incremental: '差分同期',
      result: '結果',
      allResults: 'すべての結果',
      detail: '詳細',
      reason: '理由',
      processed_one: '{{count}} 件のメッセージ',
      processed_other: '{{count}} 件のメッセージ',
      subject: '件名',
      recipients: '宛先',
      recipientCount: '宛先',
      bulk: '一括送信',
      bulkCount: '{{count}}（一括）',
      showRecipients: '受信者を表示',
      hideRecipients: '受信者を隠す',
      scheduled: '予約送信',
      retry: '再試行',
      cancel: 'キャンセル',
      window: '期間',
      windows: {
        day: '過去 24 時間',
        week: '過去 7 日間',
        month: '過去 30 日間',
        all: '全期間',
      },
    },
    team: {
      anyFolder: 'すべてのフォルダー',
      anyReadState: '既読と未読',
      attachments: '添付ファイル（{{count}}）',
      batchActions: '選択したメールの操作',
      cancel: 'キャンセル',
      cc: 'Cc',
      clearSelection: '選択を解除',
      confirmArchive_one: '{{count}} 件のメールをアーカイブしますか？',
      confirmArchive_other: '{{count}} 件のメールをアーカイブしますか？',
      confirmDescription:
        'メンバー自身のメールボックスが変更され、次回の同期でメールプロバイダーにも反映されます。',
      confirmMarkRead_one: '{{count}} 件のメールを既読にしますか？',
      confirmMarkRead_other: '{{count}} 件のメールを既読にしますか？',
      download: '{{name}} をダウンロード',
      folder: 'フォルダー',
      from: '差出人',
      hasAttachments: '添付ファイルあり',
      nextMessage: '次のメール',
      participantInvalid:
        '完全なメールアドレスまたは @ドメイン を入力してください。正しく入力されるまで絞り込まれません。',
      position: '{{index}} / {{total}}',
      previousMessage: '前のメール',
      read: '既読',
      readState: '既読状態',
      received: '受信',
      resetFilters: 'フィルターをリセット',
      filter: 'フィルター',
      removeFilter: 'フィルター {{value}} を解除',
      selectedCount: '{{count}} 件選択中',
      sent: '送信',
      starredOnly: 'スター付きのみ',
      to: '宛先',
      unread: '未読',
      title: 'チームメールボックス',
      description:
        'メンバーが同期したメールを、引き継ぎやコンプライアンス確認のために閲覧します。メッセージを開いても既読にはならず、返信もできません。',
      account: 'アカウント',
      allAccounts: 'すべてのアカウント',
      participant: 'アドレスまたは @ドメイン',
      keyword: '件名のキーワード',
      memberAccount: 'メンバー · アカウント',
      counterpart: '相手',
      selectAll: 'このページをすべて選択',
      empty: '一致する同期済みメールはありません。',
      readOnly: '閲覧のみ。開いても既読にはなりません。',
      applied: '{{succeeded}} 件を更新、{{failed}} 件が失敗しました。',
      actions: {
        markUnread: '未読にする',
        unstar: 'スターを外す',
        markRead: '既読にする',
        star: 'スター',
        archive: 'アーカイブ',
      },
    },
    settings: {
      title: 'メールボックス',
      description:
        'メンバーが接続できるメールプロバイダーと、各アカウントの接続・同期・送信の状態です。メールの内容はここには表示されません。',
      refresh: '更新',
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
      clearSearch: '検索をクリア',
      clearFilters: 'フィルターをクリア',
      locked:
        'デプロイの設定で指定されているため、その設定でのみ変更できます。',
      noMatches: '一致する項目がありません',
      tabs: {
        providers: 'プロバイダー',
        accounts: 'アカウント',
        syncRuns: '同期ログ',
        submissions: '送信ログ',
        runtime: '実行時設定',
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
        'Outlook.com / Hotmail はパスワードによる基本認証を廃止しました。接続するには、タイプを「Microsoft 365（OAuth）」に切り替えてください。',
      alerts: {
        reauthorization_one:
          '{{count}} 件のアカウントで再認証が必要です。メンバーが再接続するまで同期も送信も行われません',
        reauthorization_other:
          '{{count}} 件のアカウントで再認証が必要です。メンバーが再接続するまで同期も送信も行われません',
        syncFailures_one: '過去 24 時間に同期が {{count}} 回失敗しました',
        syncFailures_other: '過去 24 時間に同期が {{count}} 回失敗しました',
        sendFailures_one: '過去 24 時間に送信が {{count}} 件失敗しました',
        sendFailures_other: '過去 24 時間に送信が {{count}} 件失敗しました',
        separator: '。',
        join: '{{items}}。',
        showAccounts: 'アカウントを表示',
        showSyncFailures: '失敗した同期を表示',
        showSendFailures: '失敗した送信を表示',
        dismiss: '失敗の通知を閉じる',
      },
      notes: {
        certificateCheckOff:
          'TLS 証明書の検証がオフです（rejectUnauthorized: false）。社内ネットワークの自己署名証明書にのみ使用してください。それ以外では通信が傍受されるおそれがあります。',
        reauthorization_one:
          '{{count}} 件のアカウントでメンバーによる再認証が必要です。',
        reauthorization_other:
          '{{count}} 件のアカウントでメンバーによる再認証が必要です。',
        disabledWithAccounts_one:
          '無効化されています。接続済みの {{count}} 件のアカウントは同期と送信を停止しています。',
        disabledWithAccounts_other:
          '無効化されています。接続済みの {{count}} 件のアカウントは同期と送信を停止しています。',
        secretMissing:
          '{{secret}} が設定されていないため、メンバーは接続できません。',
        noPushTopic:
          'pushTopicName が未設定のため、新着メールは同期間隔で確認されます。',
      },
      providers: {
        disabled: '無効',
        accountCount_one: '{{count}} 件のアカウント',
        accountCount_other: '{{count}} 件のアカウント',
        view: '表示',
        howToAdd: 'プロバイダーの追加方法',
        emptyTitle: '利用できるメールプロバイダーがありません',
        add: 'プロバイダーを追加',
        search: 'プロバイダーを検索',
        allTypes: 'すべての種類',
        allStatuses: 'すべての状態',
        noMatches: '条件に一致するプロバイダーはありません。',
        actionsFor: '{{name}} の操作',
        edit: '編集',
        enable: '有効にする',
        disable: '無効にする',
        delete: '削除',
        saved: '{{name}} を保存しました',
        enabledDone: '{{name}} を有効にしました',
        disabledDone: '{{name}} を無効にしました',
        deleted: '{{name}} を削除しました',
        disableTitle: '{{name}} を無効にしますか？',
        deleteTitle: '{{name}} を削除しますか？',
        deleteDescription:
          'メンバーはこのプロバイダーでメールボックスを接続できなくなります。',
        inUseTitle: '{{name}} は使用中です',
        disableDescription_one:
          '接続済みの {{count}} 件のアカウントは、再度有効にするまで同期と送信を停止します。',
        disableDescription_other:
          '接続済みの {{count}} 件のアカウントは、再度有効にするまで同期と送信を停止します。',
        inUseDescription_one:
          '{{count}} 件のアカウントが接続されています。先にメンバーがアカウントを削除する必要があります。',
        inUseDescription_other:
          '{{count}} 件のアカウントが接続されています。先にメンバーがアカウントを削除する必要があります。',
      },
      provider: {
        title: 'プロバイダー設定',
        name: '名前',
        type: '種類',
        status: '状態',
        enabled: '有効',
        accounts: '接続済みアカウント',
        settings: '設定項目',
        capabilities: '機能',
        key: '設定キー',
        copyKey: '設定キーをコピー',
        sentCopyServer: 'メールサーバーが保存',
        sentCopyClient: 'アプリケーションが {{folder}} に保存',
        noPushTopic: '未設定。新着メールは同期間隔で確認されます',
        quotaPerUser_one: 'ユーザーごとに毎分 {{count}} ユニット',
        quotaPerUser_other: 'ユーザーごとに毎分 {{count}} ユニット',
        quotaPerProject_one: 'プロジェクトごとに毎分 {{count}} ユニット',
        quotaPerProject_other: 'プロジェクトごとに毎分 {{count}} ユニット',
        defaultQuota: 'Gmail の既定値',
        noSettings: 'このプロバイダーに表示できる設定はありません。',
        fields: {
          imap: 'IMAP サーバー',
          smtp: 'SMTP サーバー',
          certificateCheck: '証明書の検証',
          sentCopy: '送信済みのコピー',
          clientId: 'Client ID',
          clientSecret: 'Client Secret',
          pushTopic: 'プッシュトピック',
          quota: 'クォータ',
          tenant: 'テナント',
          password: 'パスワード',
          apiKey: 'API キー',
          secret: 'シークレット',
        },
      },
      guide: {
        title: 'config.yml で設定する',
        description:
          'config.yml に書いた設定は、アプリケーションの再起動後に反映されます。',
        configYml: 'config.yml',
        environment: '環境変数',
        prompt: '開発エージェントへのプロンプト',
        'imap-smtp': {
          step1:
            'メールサービスの IMAP・SMTP サーバーのアドレス、ポート、暗号化方式を確認します。',
          step2:
            '下の例のように config.yml の mail.providers にインスタンスを追加し、アプリケーションを再起動します。',
          step3:
            'メンバーは メールボックス › メール設定 で自分のメールアドレスとパスワードを使って接続します。共有シークレットはここに保存されません。',
          prompt:
            'この NocoBase 3 アプリケーションに IMAP / SMTP メールプロバイダーを追加してください：\n- config.yml の mail.providers に type: imap-smtp のインスタンスを追加する\n- 当社のメールサービスに合わせて imap と smtp の host、port、secure を設定し、証明書の検証はオンのままにする\n- SMTP サーバーが送信済みメールを保存しない場合は sentCopyMode: client と sentFolder を設定する\n変更後、設定が起動時の検証を通ることを確認してください。',
        },
        gmail: {
          step1:
            'Google Cloud Console で Gmail API を有効にし、「ウェブ アプリケーション」タイプの OAuth クライアントを作成します。',
          step2:
            '下の OAuth リダイレクト URL を「承認済みのリダイレクト URI」に登録します。',
          step3:
            '下の例のとおり Client ID と Client Secret の値を config.yml に直接書き込み、アプリケーションを再起動します。config.yml はサーバー専用の非公開ファイルなので、リポジトリにコミットしないでください。',
          prompt:
            'この NocoBase 3 アプリケーションに Gmail をメールプロバイダーとして追加してください：\n- config.yml の mail.providers に type: gmail のインスタンス gmail を追加する\n- clientId と clientSecret の値を config.yml に直接書き込む。config.yml はサーバー専用の非公開ファイルなので、リポジトリにコミットしない。アプリケーションに独自のサーバー設定の仕組みがある場合は、その仕組みで値を割り当てる\n- Google Cloud Console に登録する OAuth リダイレクト URL を教えてください：{{callbackUrl}}\n- リアルタイムのプッシュを使う場合は、pushTopicName と mail.pushWebhookUrl の設定方法を説明する\n変更後、設定が起動時の検証を通ることを確認してください。',
        },
        microsoft: {
          step1:
            'Microsoft Entra 管理センターでアプリケーションを登録し、Web プラットフォームを追加します。',
          step2:
            '下の OAuth リダイレクト URL をリダイレクト URI に登録し、クライアント シークレットを作成します。',
          step3:
            '下の例のとおりアプリケーション (クライアント) ID とシークレットの値を config.yml に直接書き込み、アプリケーションを再起動します。config.yml はサーバー専用の非公開ファイルなので、リポジトリにコミットしないでください。',
          prompt:
            'この NocoBase 3 アプリケーションに Microsoft 365 をメールプロバイダーとして追加してください：\n- config.yml の mail.providers に type: microsoft のインスタンス microsoft を追加する\n- clientId と clientSecret の値を config.yml に直接書き込む。config.yml はサーバー専用の非公開ファイルなので、リポジトリにコミットしない。アプリケーションに独自のサーバー設定の仕組みがある場合は、その仕組みで値を割り当てる\n- tenant を common、organizations、または当社のディレクトリ (テナント) ID に設定する\n- Microsoft Entra に登録する OAuth リダイレクト URL を教えてください：{{callbackUrl}}\n変更後、設定が起動時の検証を通ることを確認してください。',
        },
        runtime: {
          step1:
            '実行時設定は config.yml の mail の直下に書くか、下の MAIL_* 環境変数で設定します。環境変数が config.yml より優先されます。',
          step2: 'プッシュのシークレットは環境変数にのみ置いてください。',
          step3: 'アプリケーションを再起動すると反映されます。',
          prompt:
            'この NocoBase 3 アプリケーションのメール実行時設定を調整してください：\n- config.yml の mail の設定、または対応する MAIL_* 環境変数を変更する\n- MAIL_PUSH_WEBHOOK_SECRET などのシークレットは環境変数にのみ置く\n変更後、設定が起動時の検証を通ることを確認し、変更点を一覧にしてください。',
        },
        custom: {
          step1:
            '{{title}} はこのアプリケーションのプラグインが登録しています。設定項目はそのプラグインのドキュメントを参照してください。',
          step2:
            'config.yml の mail.providers に type: {{type}} のインスタンスを追加し、アプリケーションを再起動します。',
          step3: '',
          prompt:
            'この NocoBase 3 アプリケーションに種類 {{type}}（{{title}}）のメールプロバイダーを追加してください：\n- config.yml の mail.providers に type: {{type}} のインスタンスを追加する\n- 登録しているプラグインが必要とする設定項目を記入する。config.yml はサーバー専用の非公開ファイルなので、リポジトリにコミットしない\n変更後、設定が起動時の検証を通ることを確認してください。',
        },
      },
      accounts: {
        filter: {
          all: 'すべて',
        },
        statuses: {
          active: '正常',
          reauthorizationRequired: '再認証が必要',
          connecting: '接続中',
          suspended: '無効化',
          revoked: '認証取り消し',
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
        noMatches: '条件に一致するアカウントはありません。',
        empty: 'まだアカウントを接続したメンバーはいません。',
        note: '管理者はメンバーのアカウントを認証または削除できません。メンバーは メールボックス › メール設定 で自分のアカウントを再接続します。',
      },
      logs: {
        accountFilter: 'アカウント：{{address}}',
        removeAccountFilter: 'アカウントの絞り込みを解除',
        asOf: '{{time}} 時点（ページ移動で変わりません）',
        empty: 'この期間の記録はありません。',
        keep: '戻る',
        retrySyncTitle: 'この同期を再試行しますか？',
        retrySyncDescription:
          'このメンバーのアカウントで新しい同期を開始します。',
        retrySyncDone: '同期を再開しました。',
        cancelSyncTitle: 'この同期をキャンセルしますか？',
        cancelSyncDescription:
          '同期は停止します。取り込み済みのメールは残り、次回の自動同期はそこから続行します。',
        cancelSync: '同期をキャンセル',
        cancelSyncDone: '同期をキャンセルしました。',
        retrySendTitle: 'このメールを再送信しますか？',
        retrySendDescription:
          'このメンバーのアカウントから、メールをもう一度プロバイダーに渡します。',
        retryUnknownDescription:
          '最初の送信をプロバイダーが受け付けたか不明なため、受信者に同じメールが 2 通届く可能性があります。',
        retrySend: '再送信',
        retrySendDone: '再送信の待機列に追加しました。',
        cancelSendTitle: 'この送信をキャンセルしますか？',
        cancelSendDescription:
          'メールは送信されません。メンバーは送信履歴で引き続き確認できます。',
        cancelSend: '送信をキャンセル',
        cancelSendDone: '送信をキャンセルしました。',
      },
      runtime: {
        groups: {
          sync: '同期とログ',
          oauth: 'Gmail と Microsoft 365 の接続',
          push: '新着メールの即時受信',
        },
        automaticSyncInterval: '自動同期の間隔',
        automaticSyncIntervalEffect: '新着メールを確認する間隔です。',
        syncBatchSize: '同期バッチあたりのメール数',
        syncBatchSizeEffect:
          '一度に取得するメールの件数です。プロバイダーにリクエストを制限される場合は減らしてください。',
        logRetention: 'ログの保持期間',
        logRetentionEffect:
          '同期ログと送信ログの保持期間です。0 にすると無期限に保持します。メールは削除されません。',
        oauthCallbackUrl: 'OAuth リダイレクト URL',
        oauthCallbackUrlEffect:
          'Gmail または Microsoft 365 のプロバイダーを追加するときに、Google または Microsoft のコンソールに入力します。',
        oauthReturnUrl: '接続後に開くページ',
        oauthReturnUrlEffect:
          'メンバーがメールボックスを接続した後に表示されるページです。',
        minutes_one: '{{count}} 分',
        minutes_other: '{{count}} 分',
        days_one: '{{count}} 日',
        days_other: '{{count}} 日',
        keepForever: '無期限に保持',
        minutesUnit: '分',
        messagesUnit: '通',
        daysUnit: '日',
        saved: '設定を保存しました',
        push: '新着メールをすぐに受信',
        pushEffect:
          'Gmail と Microsoft 365 が次の確認を待たずに新着メールを通知します。公開された HTTPS アドレスが必要です。',
        pushAddress: '通知を受け取るアドレス',
        pushGmailAddress: 'Google Cloud に入力するアドレス',
        pushGmailTokenHint:
          '認証を有効にした Pub/Sub の push サブスクリプションのエンドポイントとして使用し、設定済みのサービス アカウントで署名します。',
        pushGmailHint:
          '保存する前に Pub/Sub のプッシュサブスクリプションへコピーしてください。保存後は表示されません。',
        pushGmailTopic:
          '{{name}} には、編集画面の「詳細設定」でプッシュトピックも必要です。',
        pushRegenerate: '新しいアドレスを生成',
        pushGmailNeedsAddress:
          'Google Cloud に入力するアドレスを表示するには、上に有効なアドレスを入力してください。',
        copyPushGmailAddress: '{{name}} のアドレスをコピー',
        copyPushAddress: '通知を受け取るアドレスをコピー',
        setByEnvironment: '環境変数 {{name}} で設定されています',
      },
      change: {
        reverted: '空にした項目には、デプロイ時に設定された値が使われます。',
        shadowed:
          'まだ反映されていません。環境変数 {{name}} の値が優先されます。',
        overridden: 'まだ反映されていません。デプロイ設定の値が優先されます。',
        restart: 'アプリケーションの再起動後に反映されます。',
      },
      form: {
        addTitle: 'プロバイダーを追加',
        editTitle: 'プロバイダーを編集',
        save: '保存',
        discard: '変更を破棄',
        unsaved: '保存されていない変更があります',
        cancel: 'キャンセル',
        keepSecret: '変更なし',
        conflict:
          'ほかの人が先に設定を変更しました。最新の設定を読み込み直したので、もう一度保存して変更を適用してください。',
        preset: 'プリセット',
        presetCustom: 'カスタム',
        presetHints: {
          'gmail-imap':
            'メンバーは 2 段階認証を有効にし、アプリパスワードで接続します。チームや Google Workspace では「Gmail（OAuth）」タイプをおすすめします。',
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
        typeFixed: '追加後は種類を変更できません。',
        advanced: '詳細設定',
        port: 'ポート',
        encryption: '暗号化',
        sentCopyServer: 'メールサーバーが保存',
        sentCopyClient: 'アプリケーションが保存',
        sentFolder: '送信済みフォルダー',
        verifyCertificate: 'サーバー証明書を検証する',
        quotaProject: '割り当てプロジェクト',
        quotaPerUser: 'ユーザーごとの 1 分あたりの単位数',
        quotaPerProject: 'プロジェクトごとの 1 分あたりの単位数',
        errors: {
          required: 'この項目は必須です。',
          nameTaken: 'この名前はすでに使用されています。',
          port: '1～65535 のポートを入力してください。',
          positiveInteger: '0 より大きい整数を入力してください。',
          range: '{{min}}～{{max}} の整数を入力してください。',
          https: 'https:// で始まる公開アドレスを入力してください。',
          returnPage:
            '/main/mailboxes/accounts のようなパス、または完全なアドレスを入力してください。',
          tooLong: '{{max}} 文字以内で入力してください。',
          secretMissing:
            'Client Secret が保存されていないため、メンバーは接続できません。入力してください。',
        },
      },
    },
  },
};

export default pagesJaJP;
