import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesJaJP from '../../shared/locales/pages.ja-JP.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...pagesJaJP,
  content: {
    tooLarge:
      '本文が16 MiBの閲覧制限を超えています。元のメールボックスで開きます。添付ファイルは引き続きダウンロードできます。',
    deferred:
      'メッセージの詳細のみが同期されます。必要に応じて本体をダウンロードしてください。',
    failed:
      'メッセージ内容を同期できませんでした。他のメッセージは同期を続けます。',
    size: 'メッセージ サイズ: {{size}} MiB',
    retry: 'メッセージ本文のロード',
    loading: '読み込み中…',
    retryFailed: 'コンテンツをロードできませんでした。再試行できます。',
  },
  pagination: {
    label: 'ページネーション',
    page: 'ページあたり {{page}} · {{pageSize}}',
    total: '{{count}} レコード',
    pageSize: 'ページあたりの行数',
    perPage: '{{count}}/ページ',
    selectPage: 'ページ {{page}}',
    jumpTo: 'ページへ',
    go: '行く',
    pageOf: '{{page}} / {{pageCount}} ページ',
    firstPage: '最初のページ',
    lastPage: '最後のページ',
  },
  logs: {
    pagination: 'ログのページネーション',
    page: 'ページあたり {{page}} · {{pageSize}}',
  },
  nav: {
    myAccounts: '私のメールボックス',
    mail: 'メール',
    unread: '{{count}} 未読メッセージ',
    syncLogs: 'ログを同期する',
    sendLogs: 'ログを送信する',
    devAccounts: 'メールアカウント',
    devBulkSend: '一括送信',
  },
  actions: {
    refresh: '更新',
  },
  workspace: {
    imapSourceRequired:
      'このメッセージを移動または削除する前に、移動元のフォルダーを開いてください。',
    imapTrashMissing:
      'このアカウントにはゴミ箱フォルダーがありません。メールクライアントで操作してください。',
    deleteUnsupported:
      'このアカウントは削除に対応していません。メールクライアントで操作してください。',
    imapScheduled:
      'この下書きを削除する前に、予約送信をキャンセルしてください。',
    invalidRecipient:
      'メールアドレスまたは表示名を修正してください: {{value}}。各欄の宛先は最大100件です。',
    senderLabel: 'から',
    attachmentNumber: 'アタッチメント {{number}}',
    pendingDelivery:
      'これらの送信リクエストは確認できませんでした。それらの内容はここに保存されます。',
    reconcileDelivery: '元の送信リクエストを再開します',
    pendingDeliveryOffline:
      'メールサービスにアクセスできません。元のリクエストはまだ保存されています。',
    sentContent: 'メッセージ内容',
    deleteImage: '画像を削除',
    scheduledSaved: '予定。下書きで表示またはキャンセルします。',
    scheduledCancelFailed:
      '送信が開始された、またはステータスが変化しました。更新して送信ステータスを確認します。',
    scheduledPending: '予定',
    scheduledPendingCompact: '予定',
    cancelScheduled: '予約送信をキャンセルする',
    cancelScheduledEdit: 'スケジュールをキャンセルして編集する',
    reviewDeliveryBeforeSending:
      '配信結果を確認し、既に受け付けた受信者を削除してから再送信してください。',
    deliveryReviewed: '配信を確認し、受信者を修正しました',
    resizeImage: '画像のサイズを変更する',
    quotedContent: '引用内容',
    removeQuote: '引用された内容を削除する',
    restoreQuote: '引用されたコンテンツを復元する',
    quotedMessage: '引用メッセージ',
    uploadImage: '画像をアップロードする',
    invalidImageType: 'PNG、JPEG、GIF、または WebP 画像を選択します。',
    pagination: 'メッセージページ',
    previousPage: '前のページへ',
    nextPage: '次のページ',
    pageNumber: 'ページ {{page}}',
    pageRange: '{{start}}-{{end}}/{{total}}',
    noResults: '0 件の結果',
    submissionUnknown:
      '送信結果が確認できませんでした。再度送信する前にプロバイダーにメールボックスを確認してください。',
    submissionPartial:
      'プロバイダーは次の受信者を拒否しました: {{recipients}}。他の受信者への送信リクエストは受け付けられました。拒否されたアドレスにのみ再送信します。',
    submissionFailed:
      '1 つ以上のメッセージを送信できませんでした。配信結果を確認してから再実行してください。',
    keepEditing: '編集を続ける',
    closeDraftTitle: 'このメッセージを閉じますか?',
    discardChanges: '保存されていない変更を破棄します',
    dismiss: '却下',
    accepted: 'メッセージは配信のためにキューに入れられました。',
    loadedCount: '{{count}}がロードされました',
    mailboxNavigation: 'メールボックスとフォルダー',
    backToMessages: 'メッセージ一覧に戻る',
    closeNavigation: 'メールボックスナビゲーションを閉じる',
    retry: 'もう一度お試しください',
    noAccountsTitle: '最初のメールボックスを接続する',
    connectAccount: 'メールアカウントを接続する',
    title: 'メール',
    allAccounts: 'すべてのアカウント',
    allMail: 'すべてのメール',
    search: 'メール検索',
    participant: '参加者',
    participantPlaceholder: 'Sender, recipient or @domain',
    participantInvalid:
      '有効な完全な電子メール アドレスまたは @ドメインを入力してください。',
    unreadOnly: '未読',
    starredOnly: 'スター付き',
    folders: 'フォルダー',
    accounts: 'アカウント',
    defaultFolders: {
      inbox: '受信トレイ',
      sent: '送信済み',
      drafts: '下書き',
      trash: 'ゴミ箱',
      junk: 'スパムメール',
      archive: 'アーカイブ',
    },
    systemFolders: {
      allMail: 'すべてのメール',
      chat: 'チャット',
      important: '重要',
      starred: 'スター付き',
      unread: '未読',
      personal: '個人',
      social: 'ソーシャル',
      promotions: 'プロモーション',
      updates: 'アップデート',
      forums: 'フォーラム',
    },
    noAccounts:
      '同期されたメッセージを表示するには、[メール アカウント] ページからメール アカウントに接続します。',
    empty: 'このメールボックス ビューに一致するメッセージはありません。',
    selectMessage: 'メッセージを選択して読みます。',
    conversation: 'この会話内の {{count}} メッセージ',
    subjectCount: 'この会話内の {{count}} メッセージ',
    attachmentCount: '{{count}} アタッチメント',
    unknownSender: '不明な送信者',
    noSubject: '(主語なし)',
    loadMore: 'もっと読み込む',
    loadEarlier: '以前のメッセージをロードする',
    loading: 'メールを読み込み中…',
    syncAll: 'すべてのメールボックスを同期します',
    incrementalRefresh: 'メールボックスを同期する',
    syncing: '同期中…',
    archive: 'アーカイブ',
    delete: '削除',
    permanentlyDelete: '完全に削除',
    permanentlyDeleteConfirm:
      'このメッセージを完全に削除しますか?この操作は元に戻すことができません。',
    download: 'ダウンロード',
    downloadOriginal: '元のメッセージをダウンロード',
    downloadOriginalFailed: '元のメッセージをダウンロードできませんでした。',
    downloadFailed: '添付ファイルをダウンロードできません。',
    markRead: '既読マーク',
    markUnread: '未読としてマークする',
    star: 'スター',
    unstar: 'スターを削除',
    collapseMessage: 'メッセージを折りたたむ',
    expandMessage: 'メッセージを展開します',
    compose: 'メールを作成',
    composerTitle: '新しいメッセージ',
    replyLatest: '最新のメッセージに返信',
    forwardLatest: '最新のメッセージを転送する',
    composer: {
      new: '新しいメッセージ',
      reply: '返信',
      forward: '転送',
      edit: 'ドラフト編集',
    },
    closeComposer: 'メール作成画面を閉じる',
    to: 'へ',
    cc: 'Cc',
    bcc: 'Bcc',
    showCc: 'Cc',
    showBcc: 'Bcc',
    from: '差出人アドレス',
    noSenders: '利用可能な送信者アドレスがありません',
    collapseRecipients: '受信者を折りたたむ',
    expandRecipients: '受信者を拡張する',
    subject: '件名',
    messageBody: 'メッセージを書いてください…',
    messageBodyLabel: 'メッセージ本文',
    forwardedMessage: '転送されたメッセージ',
    editor: {
      toolbar: 'フォーマット',
      bold: 'ボールド',
      italic: '斜体',
      underline: '下線',
      bulletList: '箇条書きリスト',
      numberedList: '番号付きリスト',
      undo: '元に戻す',
      redo: 'やり直し',
      clearFormatting: '書式設定のクリア',
      fontSize: '文字サイズ',
      heading: '見出しレベル',
      link: 'リンクを挿入',
      image: '画像の挿入',
      normal: 'ノーマル',
      heading1: '見出し 1',
      heading2: '見出し 2',
      heading3: '見出し 3',
      heading4: '見出し 4',
      heading5: '見出し 5',
      heading6: '見出し6',
      fontSizeSmall: '小',
      fontSizeNormal: 'ノーマル',
      fontSizeLarge: '大',
    },
    scheduledAt: '後で送信 (オプション)',
    scheduleSendToggle: 'スケジュール送信',
    scheduledAtRequired: '送信時間を選択します。',
    cancel: 'キャンセル',
    send: '送信',
    sending: '送信中…',
    scheduleSend: 'スケジュール送信',
    saveDraft: '下書きの保存',
    draftSaving: '保存中…',
    draftSaved: '下書きを保存しました',
    draftPending: '保存されていない変更',
    draftSaveFailed: '下書きが保存されませんでした',
    draftConflict: {
      title: '編集中にリモートドラフトが変更されました。',
      remoteSummary: 'リモートバージョン: {{subject}}',
      viewRemote: 'リモート版を表示',
      attachments: '{{count}} リモートアタッチメント',
      useRemote: 'ローカルの変更を破棄し、リモートを使用します',
    },
    unsavedChangesConfirm:
      'このメッセージには保存されていない変更が含まれています。とにかく閉じますか？',
    recoveryAvailable: '未完成のメッセージを復元することができます。',
    restoreDraft: '復元',
    discardRecovery: '廃棄',
    recipientRequired: '少なくとも 1 人の受信者を追加します。',
    emptySubjectConfirm: '件名なしでこのメッセージを送信しますか?',
    messageRequired: 'メッセージ本文を追加します。',
    reply: '返信',
    forward: '転送',
    editDraft: 'ドラフト編集',
    applyTemplate: 'テンプレートを適用する',
    uploadingAttachment: 'アップロード中…',
    addAttachment: '添付ファイルを追加する',
    removeAttachment: '{{fileName}}を削除',
    labels: 'ラベル',
    note: 'メモ',
    notePlaceholder: 'プライベートメモを追加…',
    more: 'その他のアクション',
    saveNote: 'メモを保存する',
    todo: 'やるべきこと',
    markTodo: 'やるべきこととしてマークを付ける',
    cancelTodo: 'ToDoマークを削除する',
    completeTodo: '完了としてマークを付ける',
    editNote: '編集メモ',
    addLabel: 'ラベルを追加する',
    signature: '署名',
    template: 'テンプレート',
    defaultSignature: 'デフォルトの署名',
    noSignature: '署名なし',
    templateReplaceConfirm:
      'これにより、既存の件名とメッセージ本文が置き換えられます。続く？',
  },
  templates: {
    list: 'テンプレート',
    loading: 'テンプレートを読み込み中…',
    empty: 'テンプレートはまだありません。',
    emptyHint: 'コンポーザーで再利用するために作成します。',
    formEyebrow: 'テンプレートのセットアップ',
    new: '新しいテンプレート',
    edit: 'テンプレートの編集',
    name: 'テンプレート名',
    delete: 'テンプレートの削除',
    deleteTitle: 'テンプレートを削除しますか?',
    deleteDescription:
      'これにより、テンプレートが完全に削除されます。この操作は元に戻すことができません。',
    deleting: '削除中…',
    close: '閉じる',
    deleteAction: '{{name}}を削除',
    add: 'テンプレートの追加',
    save: 'テンプレートの保存',
    cancel: 'キャンセル',
    saving: '保存中…',
    variablesHelp:
      '{{record.customer.name}} などのプレースホルダーを使用します。このコンポーネントを埋め込むページは、対応するデータを提供する必要があります。一致しないプレースホルダーは変更されません。',
  },
  labels: {
    list: 'ラベル',
    loading: 'ラベルを読み込み中…',
    empty: 'まだラベルがありません。',
    emptyHint: 'メッセージを視覚的に整理するために作成します。',
    formEyebrow: 'ラベルの設定',
    new: '新ラベル',
    edit: 'ラベルを編集する',
    name: 'レーベル名',
    namePlaceholder: '例:お客様',
    color: 'カラー',
    colorOption: '{{color}}を選択してください',
    preview: 'プレビュー',
    previewName: 'レーベル名',
    add: 'ラベルを追加する',
    save: 'ラベルを保存',
    cancel: 'キャンセル',
    adding: 'ラベルを追加中…',
    saving: '保存中…',
    deleting: '削除中…',
    delete: 'ラベルの削除',
    editAction: '{{name}}を編集',
    deleteAction: '{{name}}を削除',
    deleteTitle: 'ラベルを削除しますか?',
    deleteDescription:
      'これにより、ラベルが削除され、すべてのメッセージから削除されます。メッセージは削除されません。',
    close: '閉じる',
    colors: {
      slate: 'スレート',
      red: 'レッド',
      orange: 'オレンジ',
      amber: 'アンバー',
      green: 'グリーン',
      sky: '空',
      blue: 'ブルー',
      violet: 'バイオレット',
      pink: 'ピンク',
    },
  },
  settings: {
    eyebrow: 'コミュニケーション',
    loading: 'メール設定を読み込み中…',
    authorizationSuccess:
      'アカウントを接続しました。同期するフォルダーを選択すると、メールの取り込みが始まります。初回同期には時間がかかる場合があります。進捗は同期ログで確認できます。',
    authorizationFailure:
      'メールアカウントに接続できませんでした。もう一度やり直してください。',
    initialSync: {
      title: '初期同期日',
      description:
        '新しいアカウントの最初の同期開始日を選択します。各アカウントの保存日はアカウントリストに表示されます。',
      receivedAfter: '後に受信したインポートメッセージ',
      pickDate: '日付を選択してください',
    },
    syncFolders: {
      title: '同期範囲の確認',
      descriptionFirst:
        'アカウントが接続されました。範囲を確認すると最初の同期を開始します。',
      description:
        '同期するフォルダーを確認してください。以降の自動同期も同じ範囲を使用します。',
      scope: '同期範囲',
      allFolders: 'メールボックス全体',
      allFoldersHint:
        'すべてのフォルダーを同期します。今後作成されるフォルダーも含みます。',
      someFolders: '指定したフォルダー',
      someFoldersHint:
        'チェックしたフォルダーのみ同期します。新しいフォルダーは手動で追加します。',
      loading: 'フォルダーを読み込んでいます…',
      listingFailed: 'メールサーバーからフォルダー一覧を読み取れませんでした。',
      retry: '再試行',
      waiting: 'メールサーバーからフォルダー一覧を取得しています…',
      selectedCount: '{{total}} 個中 {{count}} 個のフォルダーを選択',
      selectAll: 'すべて選択',
      clearAll: 'すべて選択解除',
      emptySelection: 'フォルダーを1つ以上選択してください。',
      sentHint:
        '「送信済み」が選択されていないため、会話に自分の返信が表示されないことがあります。メールの送信には影響しません。',
      removeTitle: '範囲外のローカルメールを削除しますか？',
      removeDescription:
        'この変更により、ローカルメール {{count}} 件とそのローカルデータが削除されます。メールサーバー上のメールは削除されず、選択したフォルダーに残るメールは保持されます。',
      back: '戻る',
      confirm: 'ローカルメールを削除して同期',
      saving: '保存中…',
      cancel: 'キャンセル',
      submit: '確認して同期',
      outcomeInitial: '{{date}} 以降のメールを同期します。',
      outcomeIncremental: '前回の同期以降の新着と変更を同期します。',
      outcomeRescan:
        '新しい範囲で再同期します。既存のメールが重複して追加されることはありません。',
      pending: 'フォルダーを選択して同期を開始',
    },
    providers: {
      title: 'メールアカウントの追加',
      description:
        'アカウントの種類を選択し、認証するかメールボックスの認証情報を入力します。接続後に同期するフォルダーを選択すると、初回同期の開始日以降のメールが取り込まれます。初回同期はメール数やネットワーク状況により時間がかかる場合があります。進捗は同期ログで確認できます。',
      accountType: 'メールアカウントの種類',
      chooseAccountType: 'アカウントの種類を選択してください',
      emptyTitle: 'メールプロバイダーが設定されていません',
      emptyDescription:
        'Gmail、Microsoft、または IMAP/SMTP プロバイダーを構成するように管理者に依頼してください。',
      connect: 'アカウントを接続する',
      connecting: '接続中…',
      connected: '{{count}} が接続されました',
      configurationRequired:
        '最初にこのメールプロバイダーを構成するよう管理者に依頼してください',
      emailAddress: 'メールアドレス',
      username: 'ユーザー名 (オプション)',
      usernameDescription:
        '通常はあなたのメールアドレスです。入力したメールアドレスを使用する場合は空白のままにしてください。',
      password: 'パスワード',
      displayName: '差出人名（任意）',
    },
    accounts: {
      emptyTitle: 'アカウントが接続されていません',
      sync: '同期',
      syncProgress: '{{pages}} バッチ内の {{messages}} メッセージ',
      deactivate: '無効化',
      deactivateTitle: 'メールアカウントを無効にしますか?',
      deactivateDescription:
        'このアカウントはメールの同期と送信を停止し、メール センターから非表示になります。同期されたメールは引き続きメール管理で利用できます。アカウントは後で再度アクティブ化できます。',
      deactivateCancel: 'キャンセル',
      deactivateConfirm: 'アカウントを無効化する',
      deactivating: '無効化中…',
      activate: 'アクティブ化',
      remove: 'アカウントを削除する',
      removalFailed: '削除に失敗しました。自動的に再試行します',
      removing: '削除中…',
      removeTitle: 'メールアカウントを削除しますか?',
      removeDescription:
        'このアプリに保存されている同期メール、フォルダー、署名、同期レコード、認証データが削除されます。プロバイダーからメールは削除されません。',
      removeLocalDataNotice:
        'このアプリケーションのローカルアカウントデータのみが削除されます。',
      removeCancel: 'キャンセル',
      removeConfirm: 'アカウントを削除する',
    },
    identities: {
      title: 'アカウントの署名',
      list: '署名',
      loading: '署名を読み込み中…',
      empty: 'まだ署名がありません。',
      emptyHint: '接続されているメールアカウント用に作成します。',
      formEyebrow: '署名の設定',
      new: '新しい署名',
      edit: '署名の編集',
      cancel: 'キャンセル',
      account: 'メールアカウント',
      chooseAccount: 'メールアカウントを選択してください',
      signatureFor: '署名テキスト',
      signaturePlaceholder: '送信メッセージに署名が追加される',
      saving: '保存中…',
      save: '署名の保存',
      name: '署名名',
      add: '署名を追加する',
      default: 'デフォルト',
      clearDefault: 'デフォルトをクリア',
      makeDefault: 'デフォルトにする',
      delete: '署名の削除',
      deleteTitle: '署名を削除しますか?',
      deleteDescription:
        'これにより、署名が完全に削除されます。この操作は元に戻すことができません。',
      deleting: '削除中…',
      close: '閉じる',
    },
    sendLogs: {
      eyebrow: 'メール',
      title: 'ログを送信する',
      description: '最近のメール配信の送信と結果を確認します。',
    },
  },
  dev: {
    sendHub: {
      sendSeparately: '別送',
      bulkNoCopies:
        '個別送信はCc、Bccには対応していません。個別に送信するにはクリアしてください。',
      bulkHelp:
        '[個別に送信] では、受信者ごとに独立したメッセージが作成されます (最大 100 件)。重複したアドレスは削除されます。',
      compose: 'メールを作成',
      bulk: '一括送信',
      bulkSubmitted:
        'バッチが送信されました。メールログで配信の進行状況を確認します。',
    },
    eyebrow: '開発ツール',
    title: 'メールプレイグラウンド',
    description:
      '接続されたアカウントに対して送信 API と同期 API を実行します。このルートは実稼働ビルドから除外されます。',
    accountsTitle: 'メールアカウント',
    accountsDescription:
      'メール アカウントに接続して管理し、メッセージの同期をいつ開始するかを選択します。',
    connectedAccountsTitle: '接続されたアカウント',
    connectedAccountsDescription:
      'メールアカウントとその保存された初期同期日を管理します。',
    connectedAccountsEmptyDescription:
      '[アカウントの接続] を選択して、最初のメールボックスに接続します。',
    associateAccount: 'アカウントを接続する',
    templateManagement: 'テンプレート',
    labelManagement: 'ラベル',
    templateManagementTitle: 'テンプレート管理',
    templateManagementDescription:
      '再利用可能なメールテンプレートを管理します。',
    labelManagementTitle: 'ラベル管理',
    labelManagementDescription: 'メールラベルを管理します。',
    closePanel: '閉じる',
    accountColumn: 'アカウント',
    providerColumn: 'プロバイダー',
    statusColumn: '状態',
    initialSyncColumn: '初期同期開始日',
    actionsColumn: '操作',
    signatureManagement: '署名',
    signatureManagementTitle: '署名管理',
    signatureManagementDescription:
      '接続されているアカウントごとに署名を管理します。',
    syncLogsCategory: '実行履歴',
    sendLogsCategory: '配信履歴',
    management: {
      pageSize: 'ページあたりのメッセージ数',
      perPage: '{{count}}/ページ',
      providerMessageId: 'プロバイダメッセージID',
      loadMore: 'さらにメッセージを読み込む',
    },
    bulkSend: {
      previousLogs: '前のページへ',
      nextLogs: '次のページ',
      category: 'オペレーション',
      description:
        '受信者ごとに 1 つの独立した提出物を作成し、すべての結果を確認します。',
      title: '一括送信',
      sender: '差出人アドレス',
      noSenders: '利用可能な送信者アドレスがありません',
      recipients: '受信者',
      clearRecipients: 'クリア',
      recipientPlaceholder:
        '1 行に 1 つのアドレス、またはカンマまたはセミコロンで区切る',
      duplicatesRemoved: '重複が削除されました',
      removeRecipient: '受信者を削除する',
      body: 'メッセージ本文',
      bodyPlaceholder: 'すべての受信者にメッセージを書きます。',
      review: 'レビュー受信者',
      signatureSelected: '署名: {{name}}',
      accountRequired: 'アカウントと送信者アドレスを選択します。',
      recipientRequired: '少なくとも 1 人の有効な受信者を追加します。',
      invalidRecipient:
        'まず無効な受信者アドレスを削除または修正してください。',
      tooManyRecipients: '一括送信は最大 100 人の受信者をサポートします。',
      contentRequired: '最初に件名とメッセージ本文を追加します。',
      templateConfirm:
        'これにより、既存の件名とメッセージ本文が置き換えられます。続く？',
      reviewTitle: 'レビュー一括送信',
      attachments: 'アタッチメント',
      sendNow: '今すぐ送信',
      back: '編集に戻る',
      confirm: '確認して送信',
      sending: '送信中…',
      resultsTitle: '納品実績',
      recipient: '受信者',
    },
    sendPageTitle: 'メールを送信する',
    sendCategory: 'オペレーション',
    sendPageDescription:
      '接続されたアカウントとそのプライマリ アドレスに対して API を送信するメールを実行します。',
    account: 'アカウント',
    send: {
      title: 'メッセージを送信する',
      description:
        '各送信は新しい冪等キーを受け取り、メール送信操作を実行します。',
      to: 'へ',
      toPlaceholder: 'alice@example.com、bob@example.com',
      from: '差出人アドレス',
      noSenders: '利用可能な送信者アドレスがありません',
      subject: '件名',
      subjectPlaceholder: 'NocoBaseメールテスト',
      body: 'プレーンテキスト本文',
      bodyPlaceholder:
        'このメッセージは、NocoBase メール開発ページから送信されました。',
      sending: '送信中…',
      submit: 'メッセージを送信する',
      accepted: '提出',
      templateConfirm:
        'これにより、既存の件名とメッセージ本文が置き換えられます。続く？',
    },
    sync: {
      title: 'メールボックスを同期する',
      description:
        '新しいアカウントには制限付きの初期同期を使用します。ベースライン カーソルが存在した後は、増分同期を使用します。',
      mode: 'モード',
      initial: 'イニシャル',
      incremental: 'インクリメンタル',
      receivedAfter: '後に受信したインポートメッセージ',
      start: '同期を開始します',
      run: 'シンクロラン',
    },
    messages: {
      title: '同期されたメッセージ',
      empty: 'ローカルメッセージは利用できません。まず同期を​​実行します。',
      noSubject: '(主語なし)',
      unknownSender: '不明な送信者',
    },
  },
  capabilities: {
    receive: '受け取る',
    send: '送信',
    incrementalSync: '増分同期',
    pushNotifications: 'プッシュ通知',
    folders: 'フォルダー',
    labels: 'プロバイダーラベル',
    drafts: '下書き',
    moveMessage: 'メッセージの移動',
    aliases: '別名',
    downloadOriginal: '元のメールをダウンロード',
  },
  status: {
    account: {
      connecting: '接続中',
      active: 'アクティブ',
      reauthorizationRequired: '再認証が必要です',
      suspended: '無効化されました',
      revoked: '取り消されました',
      removalFailed: '削除に失敗しました。自動的に再試行します',
      removing: '削除',
    },
    sync: {
      partial: '一部完成',
      pending: '保留中',
      running: '実行中',
      completed: '完成',
      failed: '失敗しました',
      cancelled: 'キャンセル済み',
    },
    syncPhase: {
      preparing: '準備中',
      history: '履歴を同期しています',
      catchUp: '追いつく',
      incremental: '増分同期',
      completed: '完成',
    },
    submission: {
      partial: 'プロバイダーによって部分的に受け入れられました',
      cancelled: 'キャンセル済み',
      pending: '保留中',
      submitting: '送信中',
      accepted: 'プロバイダーによって受け入れられました',
      failed: '失敗しました',
      unknown: '不明',
    },
  },
  errors: {
    messageNotFound: 'メールメッセージが見つかりませんでした。',
    requestFailed: 'メールリクエストが失敗しました。',
    authorizationFailed: 'メール認証を開始できませんでした。',
    syncFailed: 'メールボックスの同期を開始できませんでした。',
    sendFailed: 'メッセージを送信できませんでした。',
    gmailRateLimitExceeded:
      'Gmail は、このメールボックスに対するリクエストを一時的に制限しています。再試行する前に待ってください。再接続しても役に立ちません。',
    gmailUserRateLimitExceeded:
      'このメールボックスは、Gmail のユーザーごとのリクエスト制限に達しました。再試行する前に待ってください。再接続しても制限は解決されません。',
    gmailDailyLimitExceeded:
      'Gmail API の 1 日あたりの割り当てに達しました。クォータがリセットされるまで待つか、Google Workspace 管理者にプロジェクト クォータを確認するよう依頼してください。',
    gmailDomainPolicy:
      'Google Workspace 管理者がこの Gmail 操作をブロックしています。このアプリのドメイン ポリシーを確認するよう依頼してください。',
    gmailInsufficientPermissions:
      'この Google アカウントには、必要な Gmail 権限が付与されていません。再接続し、要求されたアクセスを承認します。',
    gmailAuthError:
      'Google はメールボックスの資格情報を拒否しました。 Google アカウントを再接続して、もう一度試してください。',
    gmailApiNotEnabled:
      'Gmail API は、この Google プロジェクトでは有効になっていません。アプリ管理者に有効化を依頼してください。',
    authentication:
      'メールアカウントの認証が無効、または期限切れです。アカウントを再接続して、もう一度試してください。',
    configuration:
      'メールプロバイダーの設定が不完全または無効です。メール管理者にアカウントの設定を確認してもらいます。',
    recipient:
      'メールプロバイダーが 1 人以上の受信者を拒否しました。アドレスと受信者ポリシーを確認してください。',
    content:
      'プロバイダーがメッセージの内容を拒否しました。メッセージのサイズ、形式、添付ファイルを確認してください。',
    rateLimit:
      'メールプロバイダーが一時的にリクエストを制限しています。再試行する前に待ってください。再接続しても制限は解決されません。',
    network:
      'メールサービスに接続できませんでした。ネットワーク接続を確認して、再試行してください。',
    timeout:
      'メールサービスの応答が間に合いませんでした。再試行する前にメールボックスの状態を確認してください。',
    provider:
      'メールプロバイダーが操作を拒否しました。プロバイダーの設定と以下のエラーコードを確認してください。',
    unknown:
      '予期しない理由によりメール操作が失敗しました。以下のエラー コードをメール管理者と共有してください。',
  },
  configForms: {
    section: {
      title: 'メールボックス',
      description:
        'メンバーがメールボックスを接続するメールプロバイダーと、メールの同期方法',
      providers: 'メールプロバイダー',
    },
    callback: {
      title: 'OAuth リダイレクト URL',
      description:
        'Gmail または Microsoft 365 のプロバイダーを追加する前に、この URL を Google Cloud Console または Microsoft Entra ID に登録してください。',
    },
    links: {
      configure: 'プロバイダーを設定',
      addProvider: 'プロバイダーを追加',
    },
    variants: {
      gmail: {
        title: 'Gmail',
        description: 'Google OAuth で Gmail または Google Workspace に接続',
        hint: 'Google Cloud Console で種類が「ウェブ アプリケーション」の OAuth クライアントを作成し、プロバイダーの上に表示されている OAuth リダイレクト URL を「承認済みのリダイレクト URI」に追加してから、クライアント ID とクライアント シークレットをここに入力します。',
      },
      microsoft: {
        title: 'Microsoft 365',
        description: 'Microsoft Entra ID で Exchange Online に接続',
        hint: 'Microsoft Entra ID にアプリケーションを登録し、プロバイダーの上に表示されている OAuth リダイレクト URL を Web リダイレクト URI に追加してクライアント シークレットを作成し、アプリケーション（クライアント）ID とシークレットをここに入力します。',
      },
      'imap-smtp': {
        title: 'IMAP / SMTP',
        description:
          '社内メールサーバーなど、IMAP と SMTP に対応したメールサービス',
        hint: 'ここに保存するのはサーバーのアドレスだけなので、シークレットは不要です。メンバーはメールボックスを接続するときに自分のアドレスとパスワードまたはアプリ パスワードを入力します。',
      },
    },
    fields: {
      enabled: {
        title: '有効',
        description:
          'メンバーはこのプロバイダーで新しいメールボックスを接続できます。',
      },
      clientId: {
        title: 'クライアント ID',
      },
      clientSecret: {
        title: 'クライアント シークレット',
        description:
          '暗号化して保存します。編集時に空のままにすると現在のシークレットを保持します。',
      },
      scopes: {
        title: 'スコープ',
        description: '既定の代わりに要求する OAuth スコープ。',
      },
      pushTopicName: {
        title: 'Pub/Sub トピック',
        description:
          'リアルタイム同期に使う Google Cloud Pub/Sub トピック（例: projects/<project>/topics/<topic>）。プッシュ Webhook URL も設定してください。',
      },
      tenant: {
        title: 'テナント',
        description:
          'common、organizations、またはディレクトリ（テナント）ID。',
      },
      imapHost: {
        title: 'IMAP ホスト',
      },
      imapPort: {
        title: 'IMAP ポート',
      },
      imapSecure: {
        title: 'IMAP で最初から TLS',
        description: '最初から TLS で接続します。通常はポート 993 です。',
      },
      smtpHost: {
        title: 'SMTP ホスト',
      },
      smtpPort: {
        title: 'SMTP ポート',
      },
      smtpSecure: {
        title: 'SMTP で最初から TLS',
        description: '最初から TLS で接続します。通常はポート 465 です。',
      },
      sentCopyMode: {
        title: '送信済みのコピー',
        description:
          'server: メールサーバーが送信済みメールを保存します。client: サーバーが保存しない場合に、アプリケーションが送信済みフォルダーへコピーを保存します。',
      },
      automaticSyncIntervalMs: {
        title: '自動同期の間隔（ミリ秒）',
        description: '接続済みメールボックスを同期する間隔。60000 以上。',
      },
      syncBatchSize: {
        title: '同期 1 回あたりのメール数',
        description: '1〜200。',
      },
      logRetentionDays: {
        title: 'ログの保存期間（日）',
        description: '完了した同期と送信の記録を保存する日数。0 は無期限です。',
      },
      oauthCallbackUrl: {
        title: 'OAuth リダイレクト URL のパス',
        description:
          'Google と Microsoft が承認後に戻る先。config.yml または MAIL_OAUTH_CALLBACK_URL で設定します。',
      },
      oauthReturnUrl: {
        title: '承認後のページ',
        description: 'メールボックスを接続したメンバーが移動するページ。',
      },
      pushWebhookUrl: {
        title: 'プッシュ Webhook URL',
        description: 'Gmail のプッシュ通知を受け取る公開 URL。',
      },
      pushWebhookSecret: {
        title: 'プッシュ Webhook シークレット',
        description:
          'プッシュ通知が自分の Pub/Sub サブスクリプションから来たことを確認します。',
      },
      jobs: {
        title: 'ジョブ設定',
        description:
          '同期と予約送信に使うジョブ設定。空なら jobs.default に従います。',
      },
    },
  },
};

export default jaJP;
