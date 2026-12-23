import auditLabels from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: '自分のアカウント',
    myDepartment: '自分の部署',
    nonProtected: '保護対象外のアカウント（役員を除く）',
  },
  actions: {
    close: '閉じる',
    done: '完了',
  },
  dataTable: {
    filters: 'フィルター',
    filtersApplied: 'フィルター ({{count}})',
    firstPage: '最初のページへ',
    hideColumn: '非表示',
    lastPage: '最後のページへ',
    nextPage: '次のページへ',
    pageOf: '{{page}} / {{pageCount}} ページ',
    previousPage: '前のページへ',
    rowsPerPage: '1 ページの行数',
    selectPage: 'このページをすべて選択',
    selectedCount: '{{total}} 行中 {{selected}} 行を選択中。',
    sort: '並べ替え',
    sortAscending: '昇順',
    sortBy: '並べ替え基準',
    sortDescending: '降順',
    toggleColumns: '列の表示切り替え',
    view: '表示',
  },
  formFeedback: {
    required: 'この項目を入力してください。',
    invalidValue: 'この値を確認してください。',
    denied:
      '現在の権限ではこのフォームを送信できません。入力内容は保持されています。',
    failed:
      '保存できませんでした。入力内容は保持されています。再試行してください。',
    field: 'この値は受け付けられませんでした。確認して再試行してください。',
    invalid: '強調表示された項目を確認して再試行してください。',
    network:
      '接続できません。接続を確認して再試行してください。入力内容は保持されています。',
  },
  listFeedback: {
    clear: 'フィルターをクリア',
    loading: '読み込み中',
    refreshFailed: '更新に失敗しました。以前のデータを表示しています',
    retry: '再試行',
    retrying: '再試行中…',
    signIn: 'ログイン',
    empty: 'データはまだありません',
    noResults: '結果がありません',
    forbidden: 'アクセスが拒否されました',
    unauthenticated: 'セッションの有効期限が切れました',
    failed: '一覧を読み込めません',
  },
  pendingFeedback: {
    longWait: '通常より時間がかかっています。そのままお待ちいただけます。',
    working: '処理中…',
  },
  routeOverlay: {
    close: '閉じる',
  },
  status: {
    loading: '読み込み中',
    refreshing: '更新中',
  },
  management: {
    outcomeRetryRefused:
      '前回の保存の再試行は以下の理由で拒否されたため、以前の保存が完了したかどうかはまだ不明です。まずユーザー一覧で確認してください。見つからない場合は「保存されていない、続行」を選んでフォームを編集し、もう一度保存してください。',
    assignRoleRequired:
      'ユーザーを作成するとロールも設定されますが、ロールを割り当てる権限がありません。管理者に権限を依頼してください。',
    createdAt: '作成日',
    delete: '削除',
    deleteHint:
      'アカウントは削除され、ログインできなくなります。この操作は元に戻せません。',
    deleteTitle: 'ユーザー「{{name}}」を削除しますか？',
    edit: '編集',
    hidePassword: 'パスワードを隠す',
    moreRoles: '+{{count}}',
    newPassword: '新しいパスワード',
    noRoleDefaultAccess:
      'ロールが選択されていません。このユーザーにはログイン済みの全ユーザーに共通するアクセス権が残ります。',
    passwordHint: '{{min}}〜{{max}} 文字で入力してください。',
    refresh: '更新',
    resetPassword: 'パスワードをリセット',
    resetPasswordRetry:
      '前回の送信は完了していません。確定すると同じパスワードをもう一度送信します。',
    resetPasswordHint:
      '新しいパスワードを設定し、安全な方法でこのユーザーに伝えてください。現在のパスワードは使えなくなります。',
    resetPasswordTitle: '「{{name}}」のパスワードをリセットしますか？',
    showPassword: 'パスワードを表示',
    errors: {
      roleScopeRequired: '必須のロールスコープごとにロールを選択してください。',
      invalidRoleScopeValue:
        '選択したロールの中に、ここでは付与できないものがあります。ページを再読み込みして選び直してください。',
      roleScopeNotFound:
        'ロールスコープが存在しなくなりました。ページを再読み込みしてもう一度お試しください。',
      deletionNotConfigured:
        'このアプリケーションではユーザーを削除できません。代わりにアカウントを無効にしてください。',
      emailConflict: 'このメールアドレスは別のアカウントで使用されています。',
      invalidInvitation:
        '招待できないアドレスがあります。確認してもう一度お試しください。',
      invitationClosed:
        'この招待はすでに承諾または取り消されています。一覧を更新してください。',
      invitationLinkForbidden:
        '招待リンクを取得できるのは招待した本人だけです。代わりにメールで再送信してください。',
      lastAssignment:
        '常に誰かが保持する必要があるロールを持つ最後のアカウントです。先にそのロールを別のアカウントに割り当ててください。',
      precondition: 'アカウントの現在の状態ではこの操作はできません。',
      protectedRole:
        'このロールは保護されているため、ここでは割り当てや解除ができません。',
      selfDelete: '自分のアカウントは削除できません。',
      serviceAccountPassword:
        'サービスアカウントにはパスワードがなく、API キーでのみアクセスします。',
      invalidUsername:
        'このユーザー名は規則を満たしていません：3～30 文字、半角英字・数字・アンダースコア（_）・ピリオド（.）のみ。',
      usernameCharacters:
        'ユーザー名には半角英字、数字、アンダースコア（_）、ピリオド（.）のみ使用できます。スペースやハイフンなどは使用できません。',
      usernameLength: 'ユーザー名は 3～30 文字で入力してください。',
      usernameConflict: 'このユーザー名は別のアカウントで使用されています。',
    },
    actions: '操作',
    actionsFor: '{{name}} の操作',
    all: 'すべてのステータス',
    allRoles: 'すべてのロール',
    assignedRoles: '割り当て済みロール',
    backToSource: '前のページに戻る',
    cancel: 'キャンセル',
    confirm: '確認',
    conflict:
      '現在のデータと競合しています。最新の記録を確認してから再試行してください。',
    create: '作成',
    created: 'ユーザー「{{name}}」を作成しました',
    denied: 'アクセス権がありません。管理者に連絡してください。',
    disable: '無効化',
    disableHint:
      'このユーザーはログインできなくなり、既存のセッションは終了します。',
    disableTitle: 'ユーザー「{{name}}」を無効にしますか？',
    disabled: '無効',
    discardHint: '保存されていない変更は失われます。',
    discardTitle: '変更を破棄しますか？',
    editUser: 'ユーザーを編集',
    userDetails: 'ユーザーの詳細',
    close: '閉じる',
    email: 'メールアドレス',
    enable: '有効化',
    enableHint: 'このユーザーは再びログインできるようになります。',
    enableTitle: 'ユーザー「{{name}}」を有効にしますか？',
    enabled: '有効',
    failed: 'リクエストを完了できませんでした。再試行してください。',
    identityConflict:
      'このメールアドレスまたはユーザー名はすでに使用されています。',
    invalidEmail: '有効なメールアドレスを入力してください',
    invalidRequest:
      '一部の値が無効です。入力内容またはフィルターを確認して再試行してください。',
    listChanged: '一覧が変更されました。再試行してください。',
    loading: '読み込み中',
    missing: 'この記録は存在しないか、削除されています。',
    name: '氏名',
    newUser: '新規ユーザー',
    noAssignedRoles: 'ロールの割り当てなし',
    noRoleAccess:
      'このユーザーは引き続きログインしてアカウントの基本機能を使用できます。ロールによる業務アクセスは付与されていません。',
    noRolesFound: '該当するロールがありません。',
    password: '初期パスワード',
    passwordPolicy: 'パスワードが現在のパスワードポリシーを満たしていません。',
    required: 'この項目を入力してください',
    retry: '再試行',
    revokeHint:
      'このアカウントはすべてのブラウザーとデバイスでログアウトされます。引き続き利用するには再度ログインする必要があります。',
    revokeRoleHint:
      '表示されているロールによって付与されたアクセス権が削除されます。',
    revokeRoleTitle: '「{{name}}」からロールを取り消しますか？',
    revokeSessions: 'セッションを取り消す',
    revokeTitle: '「{{name}}」のセッションを取り消しますか？',
    roleFilter: 'ロールで絞り込み',
    roleFilterIncomplete:
      'ロールスコープとロールの両方を選択するか、フィルターをクリアしてください。',
    save: '保存',
    saved: '「{{name}}」を保存しました',
    saving: '保存中…',
    searchRoles: 'ロールを検索',
    selectRoles: 'ロールを選択',
    sessionEnded: 'セッションが終了しました。再度ログインしてください。',
    signInAgain: '再度ログイン',
    status: 'ステータス',
    total_one: '{{count}} 人のユーザー',
    total_other: '{{count}} 人のユーザー',
    userActionSaved: {
      resetPassword: '「{{name}}」のパスワードをリセットしました',
      delete: 'ユーザー「{{name}}」を削除しました',
      disable: 'ユーザー「{{name}}」を無効にしました',
      enable: 'ユーザー「{{name}}」を有効にしました',
      revokeSessions: '「{{name}}」のアクティブなセッションを取り消しました',
    },
    userSearch: '氏名、ユーザー名、メールアドレスで検索',
    clearSearch: '検索をクリア',
    outcomeUnresolved:
      'このフォームの前回の保存結果が不明で、入力内容は残っていません。まずユーザー一覧で保存されたか確認してください。見つからない場合は「保存されていない、続行」を選んで入力し直してください。',
    outcomeNotSaved: '保存されていない、続行',
    username: 'ユーザー名',
    usernameHint:
      '3～30 文字。半角英字、数字、アンダースコア（_）、ピリオド（.）のみ使用できます。',
    outcomeUnknown:
      '前回の保存結果が不明です。入力内容は保持されています。「再試行」で同じ内容を再送信するか、ユーザー一覧で保存されたか確認してください。',
    users: 'ユーザー',
    usersDescription:
      'アカウント、アクセス権、アクティブなセッションを管理します。',
  },
  invitations: {
    tooManyEmails: '一度に招待できるアドレスは {{max}} 件までです。',
    assignRoleRequired:
      '新しいアカウントにはロールが必要ですが、あなたにはロールを割り当てる権限がありません。管理者に権限を依頼してください。',
    actionFailed: '招待を更新できませんでした',
    actionsFor: '{{email}} への招待の操作',
    copyLink: 'リンクをコピー',
    copyManually:
      '自動でコピーできませんでした。リンクを選択したので手動でコピーしてください。',
    done: '完了',
    emails: 'メールアドレス',
    emailsPlaceholder: '1 行に 1 件、またはカンマ区切り',
    emailsRequired: 'メールアドレスを 1 件以上入力してください。',
    expired: '期限切れ',
    expiredAt: '{{date}} に期限切れ',
    expiresAt: '{{date}} まで有効',
    invalidEmails: '無効なメールアドレス：{{emails}}',
    invite: 'ユーザーを招待',
    inviteHint:
      '各アドレスにアカウント作成の招待が届きます。すでにアカウントがあるアドレスはスキップされます。',
    inviteTitle: 'ユーザーを招待',
    invitedBy: '招待者：{{name}}',
    inviting: '招待中…',
    loadingRoles: '招待で付与できるロールを読み込み中…',
    linkCopied: 'リンクをコピーしました',
    linkFor: '{{email}} への招待リンク',
    linkHint: '新しいリンクに置き換えられ、以前のリンクは使えなくなりました。',
    linkTitle: '{{email}} への招待リンク',
    newLink: '新しいリンクをコピー',
    notSent:
      '{{email}} への招待メールを送信できませんでした。しばらくしてからもう一度お試しください。',
    outcome: {
      emailSent: '招待メールを送信しました。',
      existingUser: 'すでにアカウントがあるため、招待は作成されませんでした。',
      linkOnly:
        'メールは送信されていません。リンクをコピーして相手に共有してください。',
    },
    pending: '承諾待ち',
    resend: 'メールを再送信',
    resent: '{{email}} に招待を再送信しました',
    results: '招待の結果',
    resultsHint: '各アドレスの結果：',
    revoke: '取り消す',
    revokeHint:
      '招待リンクは使えなくなります。このアドレスは後でもう一度招待できます。',
    revokeTitle: '{{email}} への招待を取り消しますか？',
    revoked: '{{email}} への招待を取り消しました',
    send: '招待を送信',
    title: '招待（{{count}}）',
  },
  humanOnly: {
    manageAccounts:
      'アカウントを変更できるのはログインしたユーザーのみです。API キーでユーザー一覧を参照するには明示的な権限付与が必要です。',
  },
  page: {
    roles: 'ロール',
    loading: '読み込み中',
  },
  notificationTemplates: {
    invitation: {
      contributor: 'ユーザー',
      category: 'アカウント',
      name: 'ユーザー招待',
      trigger:
        '管理者がメールを選択してユーザーを招待したとき、または招待を再送信したとき。',
      recipients:
        '招待された人。その人用に入力されたメールアドレスに送信されます。',
      businessRule:
        'メールを選択して招待を作成または再送信するたびに送信されます。個別にオフにする設定はありません。',
      languagePolicy:
        'メールは招待時に決めた 1 つの言語で送られます。既定は招待者の表示言語で、別の言語も選べます。再送でも同じ言語を使います。その言語のメール文面がない場合は、アプリの既定言語と英語で送られます。',
      channel: '招待メールの送信設定',
      variables: {
        app: 'アプリケーション名',
        inviter: '招待を送った人の名前',
        items: '招待で付与されるロールまたはアクセス権',
        date: '招待の有効期限（メールの言語で表示、UTC）',
        url: '招待を承諾するためのリンク（プレビューでは架空のリンクを使用）',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    loadNamesFailed: '選択した一部のユーザーを読み込めませんでした。',
    types: {
      users: '指定ユーザー',
      role: 'ロール',
    },
    conditions: '追加したユーザー',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      'ユーザーはまだ選択されていません。ユーザーを直接指定するか、ロールや部署などで追加できます。',
    addCondition: 'ユーザーを追加',
    anyCondition:
      '以下のユーザーがすべて含まれます。重複するユーザーは 1 人として数えます。',
    reorder: '「{{label}}」を並べ替える',
    remove: '「{{label}}」を削除',
    unknownType:
      'このアプリケーションでは選択方法「{{type}}」を利用できません。削除するか、提供するプラグインをインストールしてください。',
    preview: 'ユーザーをプレビュー',
    previewing: 'プレビュー中…',
    previewResult: 'プレビュー結果',
    subject: '対象者',
    previewFor: 'プレビューの対象者',
    previewForPlaceholder: '名前で検索',
    trace: {
      title: '決まるまでの流れ',
      separator: '、',
      more: 'ほか {{count}} 人',
      nobody: '該当者なし',
      withheld: 'この項目でたどった部署や人を表示する権限がありません。',
      passed: '{{step}}（{{people}}）',
      noted: '{{step}}（{{note}}）',
    },
    previewRefused:
      '解決できない項目があります。示された項目を修正してもう一度プレビューしてください。',
    resolvedCount_one: '{{count}} 人のユーザー',
    resolvedCount_other: '{{count}} 人のユーザー',
    andMore_one: 'ほか {{count}} 人',
    andMore_other: 'ほか {{count}} 人',
    searchUsers: '名前でユーザーを検索',
    searchUsersFor: '「{{label}}」のユーザーを検索',
    unavailableUser: '利用できないユーザー',
    loading: '読み込み中…',
    searching: '検索中…',
    loadMore: 'さらに読み込む（{{shown}} / {{total}} 件表示）',
    noUsersFound: 'ユーザーが見つかりません',
    loadUsersFailed: 'ユーザーを読み込めませんでした。',
    searchRoles: 'ロールを検索',
    searchRolesFor: '「{{label}}」のロールを検索',
    roleScopeFor: '「{{label}}」のロールの種類',
    multipleRoles: '複数のロール',
    noRolesFound: 'ロールが見つかりません',
    loadRolesFailed: 'ロールを読み込めませんでした。',
    missingRole: '削除されたロール：{{role}}',
    missingRoleScope: 'ロールの種類「{{scope}}」は存在しません。',
    invalidCondition:
      'この項目の保存された設定は無効です。リセットするか削除してください。',
    resetCondition: '項目をリセット',
    errors: {
      incomplete: 'この項目を完成させるか、削除してください。',
      unavailable: 'ここではこの選択方法を使用できません。',
      typeNotFound: 'サーバーにこの選択方法はありません。',
      subjectRequired:
        'この項目は対象者によって決まりますが、対象者が選択されていません。',
      referenceNotFound:
        'この項目が参照するもの（削除されたロールなど）が存在しません。修正するか削除してください。',
      invalidParams: 'この項目は不完全か無効です。',
      previewFailed:
        'ユーザーをプレビューできませんでした。もう一度お試しください。',
      previewForbidden:
        'ユーザーをプレビューするには、ユーザーを表示する権限が必要です。',
      previewForForbidden:
        '他の人としてプレビューするには、そのユーザーの編集権限が必要です。',
      previewSubjectMissing:
        'このユーザーは存在しません。別の人を選択してください。',
    },
  },
  accept: {
    passwordTooLong: 'パスワードは {{max}} 文字以内で入力してください。',
    signInFailed: 'アカウントは作成されましたが、ログインに失敗しました。',
    summarySeparator: '、',
    title: '招待を受ける',
    language: '言語',
    description: '{{inviter}} さんがあなたを招待しました。',
    summary: 'あなたも参加します: {{items}}',
    loading: '招待状を読み込んでいます…',
    email: 'メール',
    name: '名前',
    username: 'ユーザー名（任意）',
    outcomeUnknown:
      'アカウントが作成されたか確認できませんでした。入力内容は保持されています。「再試行」で同じ内容を再送信してください。アカウントが重複して作成されることはありません。',
    usernameHint:
      'このユーザー名でログインできます。3～30 文字、半角英字・数字・アンダースコア（_）・ピリオド（.）のみ。',
    password: 'パスワード',
    nameRequired: 'あなたの名前を入力してください。',
    passwordTooShort: 'パスワードには少なくとも {{min}} 文字が必要です。',
    submit: 'アカウントを作成して参加する',
    join: '招待を受ける',
    submitting: '参加中…',
    signedIn:
      '{{name}} としてログインしています。新しいアカウントでこの招待を受けるには、先にログアウトしてください。',
    signOut: 'ログアウト',
    signOutFailed: 'ログアウトできませんでした。',
    existingAccount:
      'このアドレスにはすでにアカウントがあります。続行するには、ログインしてください。',
    alreadyHaveAccount: 'すでにアカウントをお持ちですか？ログイン',
    goToLogin: 'ログイン画面へ',
    signOutAndSignIn: 'ログアウトしてログイン画面へ',
    accountCreated:
      'アカウントが作成されました。ログインして続行してください。',
    errors: {
      notFound: 'この招待リンクは無効です。',
      expired:
        'この招待の有効期限が切れています。新しい招待を依頼してください。',
      accepted: 'この招待はすでに承諾されています。',
      revoked: 'この招待は取り消されました。',
      password: 'パスワードが要件を満たしていません。',
      usernameConflict:
        'このユーザー名はユーザー名またはメールアドレスとして使用されています。別の名前を選んでください。',
      accountConflict: 'このアドレスではアカウントを作成できません。',
      failed: '問題が発生しました。もう一度試してください。',
    },
  },
};

export default jaJP;
