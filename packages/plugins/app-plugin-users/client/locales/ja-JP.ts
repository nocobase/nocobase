import auditLabels from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: '自分のアカウント',
    myDepartment: '自分の部署',
    nonProtected: '保護対象でないアカウント（役員を除く）',
  },
  actions: {
    close: '閉じる',
    done: '完了',
  },
  dataTable: {
    filters: '絞り込み',
    filtersApplied: '絞り込み（{{count}}件）',
    firstPage: '最初のページへ',
    hideColumn: '非表示にする',
    lastPage: '最後のページへ',
    nextPage: '次のページへ',
    pageOf: '{{page}} / {{pageCount}}ページ',
    previousPage: '前のページへ',
    rowsPerPage: '1ページの表示件数',
    selectPage: 'このページの行をすべて選択',
    selectedCount: '{{total}}件中{{selected}}件を選択',
    sort: '並べ替え',
    sortAscending: '昇順',
    sortBy: '並べ替えの基準',
    sortDescending: '降順',
    toggleColumns: '列の表示を切り替え',
    view: '表示',
  },
  formFeedback: {
    required: 'この項目を入力してください。',
    invalidValue: 'この値を確認してください。',
    denied:
      '現在の権限ではこのフォームを送信できません。入力内容は残っています。',
    failed:
      '保存できませんでした。入力内容は残っています。もう一度お試しください。',
    field: 'この値は使用できません。確認してもう一度お試しください。',
    invalid: '強調表示された項目を確認して、もう一度お試しください。',
    network:
      '接続できませんでした。ネットワーク接続を確認して、もう一度お試しください。入力内容は残っています。',
  },
  listFeedback: {
    clear: '絞り込みを解除',
    loading: '読み込み中',
    refreshFailed: '再読み込みできませんでした。前回のデータを表示しています。',
    retry: '再試行',
    retrying: '再試行中…',
    signIn: 'サインイン',
    forbidden: 'アクセス権限がありません',
    unauthenticated: 'セッションが切れました',
  },
  pendingFeedback: {
    longWait: '通常より時間がかかっています。このままお待ちください。',
    working: '処理中…',
  },
  routeOverlay: {
    close: '閉じる',
  },
  status: {
    loading: '読み込み中',
    refreshing: '再読み込み中',
  },
  management: {
    noMatch: '検索や絞り込みの条件に一致するユーザーはいません。',
    loadFailed: 'ユーザーを読み込めませんでした',
    outcomeRetryRefused:
      '保存を再試行しましたが、次の理由で受け付けられませんでした。前回の保存が完了したかどうかは、まだわかりません。ユーザー一覧で確認し、見つからない場合は「未保存として続行」を選び、フォームを編集してもう一度保存してください。',
    assignRoleRequired:
      'ユーザーを作成するとロールも設定されますが、ロールを割り当てる権限がありません。管理者に権限の付与を依頼してください。',
    createdAt: '作成日時',
    delete: '削除',
    deleteHint:
      'アカウントは削除され、サインインできなくなります。この操作は元に戻せません。',
    deleteTitle: 'ユーザー「{{name}}」を削除しますか？',
    edit: '編集',
    hidePassword: 'パスワードを非表示',
    moreRoles: '+{{count}}',
    newPassword: '新しいパスワード',
    noRoleDefaultAccess:
      'ロールが選択されていません。それでも、サインインしたユーザー全員に共通のアクセス権は残ります。',
    passwordHint: '{{min}}〜{{max}}文字で入力してください。',
    refresh: '再読み込み',
    resetPassword: 'パスワードをリセット',
    resetPasswordRetry:
      '前回の操作が完了していません。確定すると、同じパスワードをもう一度送信します。',
    resetPasswordHint:
      '新しいパスワードを設定し、安全な方法で本人に伝えてください。現在のパスワードは使えなくなります。',
    resetPasswordTitle: '「{{name}}」のパスワードをリセットしますか？',
    showPassword: 'パスワードを表示',
    errors: {
      roleScopeRequired: '必須のロールスコープごとにロールを選択してください。',
      invalidRoleScopeValue:
        '選択したロールの中に、ここでは割り当てられないものがあります。ページを再読み込みして選び直してください。',
      roleScopeNotFound:
        'ロールスコープが見つかりません。削除された可能性があります。ページを再読み込みして、もう一度お試しください。',
      deletionNotConfigured:
        'このアプリケーションではユーザーを削除できません。代わりにアカウントを無効にしてください。',
      emailConflict: 'このメールアドレスは別のアカウントで使用されています。',
      invalidInvitation:
        '招待できないメールアドレスがあります。確認して、もう一度お試しください。',
      invitationClosed:
        'この招待はすでに承諾されたか、取り消されています。一覧を再読み込みしてください。',
      invitationLinkForbidden:
        '招待リンクを取得できるのは、招待を送信した本人だけです。代わりにメールで再送信してください。',
      lastAssignment:
        '必ず誰かに割り当てておく必要があるロールを、現在持っているのはこのアカウントだけです。先に別のアカウントにそのロールを割り当ててください。',
      precondition: 'アカウントの現在の状態では、この操作を実行できません。',
      protectedRole:
        'このロールは保護されているため、ここでは割り当ても解除もできません。',
      selfDelete: '自分のアカウントは削除できません。',
      serviceAccountPassword:
        'サービスアカウントにはパスワードがありません。API キーでのみアクセスします。',
      invalidUsername:
        'ユーザー名は3〜30文字で、半角の英数字、アンダースコア（_）、ピリオド（.）だけを使って入力してください。',
      usernameCharacters:
        'ユーザー名に使えるのは、半角の英数字、アンダースコア（_）、ピリオド（.）だけです。スペースやハイフンなどは使えません。',
      usernameLength: 'ユーザー名は3〜30文字で入力してください。',
      usernameConflict: 'このユーザー名は別のアカウントで使用されています。',
    },
    actions: '操作',
    actionsFor: '「{{name}}」の操作',
    all: 'すべての状態',
    allRoles: 'すべてのロール',
    assignedRoles: '割り当てられたロール',
    backToSource: '前のページに戻る',
    cancel: 'キャンセル',
    confirm: '確定',
    conflict:
      'ほかの人の変更と競合しました。最新の内容を確認してから、もう一度お試しください。',
    create: '作成',
    created: 'ユーザー「{{name}}」を作成しました',
    denied: 'アクセス権限がありません。管理者に問い合わせてください。',
    disable: '無効にする',
    disableHint:
      'このユーザーはサインインできなくなり、現在のセッションもすべて終了します。',
    disableTitle: 'ユーザー「{{name}}」を無効にしますか？',
    disabled: '無効',
    discardHint: '保存していない変更は失われます。',
    discardTitle: '変更を破棄しますか？',
    keepEditing: '編集を続ける',
    discardChanges: '変更を破棄',
    editUser: 'ユーザーを編集',
    userDetails: 'ユーザーの詳細',
    close: '閉じる',
    email: 'メールアドレス',
    enable: '有効にする',
    enableHint: 'このユーザーは再びサインインできるようになります。',
    enableTitle: 'ユーザー「{{name}}」を有効にしますか？',
    enabled: '有効',
    failed: '処理を完了できませんでした。もう一度お試しください。',
    identityConflict:
      'このメールアドレスまたはユーザー名はすでに使用されています。',
    invalidEmail: '有効なメールアドレスを入力してください',
    invalidRequest:
      '使用できない値があります。入力内容または絞り込み条件を確認して、もう一度お試しください。',
    listChanged: '一覧が変更されました。もう一度お試しください。',
    loading: '読み込み中',
    missing: 'このレコードは存在しないか、削除されています。',
    name: '氏名',
    newUser: '新しいユーザー',
    noAssignedRoles: '割り当てられたロールはありません',
    noRoleAccess:
      'サインインとアカウントの基本機能は引き続き使えますが、ロールによる業務へのアクセス権はありません。',
    noRolesFound: '条件に一致するロールはありません',
    password: '初期パスワード',
    passwordPolicy:
      'パスワードが、現在のパスワードポリシーを満たしていません。',
    required: 'この項目を入力してください',
    retry: '再試行',
    revokeHint:
      'すべてのブラウザーとデバイスからサインアウトされます。引き続き使うには、もう一度サインインする必要があります。',
    revokeRoleHint: '次のロールによるアクセス権がなくなります。',
    revokeRoleTitle: '「{{name}}」からロールを外しますか？',
    revokeSessions: 'セッションを終了',
    revokeTitle: '「{{name}}」のセッションを終了しますか？',
    roleFilter: 'ロールで絞り込み',
    roleFilterIncomplete:
      'ロールスコープとロールの両方を選択するか、絞り込みを解除してください。',
    save: '保存',
    saved: '「{{name}}」を保存しました',
    saving: '保存中…',
    searchRoles: 'ロールを検索',
    selectRoles: 'ロールを選択',
    sessionEnded: 'セッションが終了しました。もう一度サインインしてください。',
    signInAgain: 'もう一度サインイン',
    status: '状態',
    total_one: '{{count}}人のユーザー',
    total_other: '{{count}}人のユーザー',
    userActionSaved: {
      resetPassword: '「{{name}}」のパスワードをリセットしました',
      delete: 'ユーザー「{{name}}」を削除しました',
      disable: 'ユーザー「{{name}}」を無効にしました',
      enable: 'ユーザー「{{name}}」を有効にしました',
      revokeSessions: '「{{name}}」の有効なセッションを終了しました',
    },
    userSearch: '氏名、ユーザー名、メールアドレスを検索',
    clearSearch: '検索をクリア',
    outcomeUnresolved:
      'このフォームの前回の保存結果がわからず、入力内容も残っていません。まずユーザー一覧で確認してください。見つからない場合は「未保存として続行」を選び、もう一度入力してください。',
    outcomeNotSaved: '未保存として続行',
    username: 'ユーザー名',
    usernameHint:
      '3〜30文字。半角の英数字、アンダースコア（_）、ピリオド（.）だけを使えます。',
    outcomeUnknown:
      '保存できたかどうかを確認できませんでした。入力内容は残っています。「再試行」で同じ内容をもう一度送信するか、ユーザー一覧で保存されているか確認してください。',
    users: 'ユーザー',
    usersDescription: 'アカウント、アクセス権、有効なセッションを管理します。',
  },
  invitations: {
    tooManyEmails: '一度に招待できるのは{{max}}件までです。',
    assignRoleRequired:
      '新しいアカウントにはロールが必要ですが、ロールを割り当てる権限がありません。管理者に権限の付与を依頼してください。',
    actionFailed: '招待を更新できませんでした',
    actionsFor: '「{{email}}」への招待の操作',
    copyLink: 'リンクをコピー',
    copyManually:
      '自動でコピーできませんでした。選択されているリンクを手動でコピーしてください。',
    done: '完了',
    emails: 'メールアドレス',
    emailsPlaceholder: '1行に1件ずつ、またはカンマで区切って入力',
    emailsRequired: 'メールアドレスを1件以上入力してください。',
    expired: '期限切れ',
    expiredAt: '{{date}}に期限切れ',
    expiresAt: '有効期限：{{date}}',
    invalidEmails: '正しくないメールアドレス：{{emails}}',
    invite: 'ユーザーを招待',
    inviteHint:
      '入力したアドレスごとに、アカウント作成の招待を送ります。すでにアカウントがあるアドレスには送りません。',
    inviteTitle: 'ユーザーを招待',
    invitedBy: '招待者：{{name}}',
    inviting: '招待しています…',
    loadingRoles: '招待時に割り当てられるロールを読み込み中…',
    linkCopied: 'リンクをコピーしました',
    linkFor: '「{{email}}」への招待リンク',
    linkHint: '新しいリンクを発行しました。以前のリンクは使えません。',
    linkTitle: '「{{email}}」への招待リンク',
    newLink: '新しいリンクをコピー',
    notSent:
      '「{{email}}」に招待メールを送信できませんでした。しばらくしてからもう一度お試しください。',
    outcome: {
      emailSent: '招待メールを送信しました。',
      existingUser: 'すでにアカウントがあるため、招待は作成していません。',
      linkOnly:
        'メールは送信していません。リンクをコピーして相手に伝えてください。',
    },
    pending: '承諾待ち',
    resend: 'メールを再送信',
    resent: '「{{email}}」に招待を再送信しました',
    results: '招待の結果',
    resultsHint: '各アドレスの結果：',
    revoke: '取り消す',
    revokeHint:
      '招待リンクは使えなくなります。このアドレスはあとでもう一度招待できます。',
    revokeTitle: '「{{email}}」への招待を取り消しますか？',
    revoked: '「{{email}}」への招待を取り消しました',
    send: '招待を送信',
    title: '招待（{{count}}件）',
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
        '管理者がメール送信を選んでユーザーを招待したとき、または招待を再送信したとき。',
      recipients: '招待される人。招待時に入力したメールアドレスに送信します。',
      businessRule:
        'メール送信を選んで招待を作成または再送信するたびに送信します。このメールだけを無効にする設定はありません。',
      languagePolicy:
        '招待時に選んだ1つの言語で送信します。既定は招待した人の表示言語で、別の言語も選べます。再送信でも同じ言語を使います。その言語の文面がない場合は、アプリケーションの既定の言語と英語で送信します。',
      channel: '招待メールの送信元',
      variables: {
        app: 'アプリケーション名',
        inviter: '招待した人の名前',
        items: '招待で割り当てられるロールやアクセス権',
        date: '招待の有効期限（メールの言語で表示、UTC）',
        url: '招待を承諾するためのリンク（プレビューでは架空のリンクを表示）',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    loadNamesFailed: '選択した一部のユーザーを読み込めませんでした。',
    types: {
      users: '特定のユーザー',
      role: 'ロールを持つユーザー',
    },
    conditions: '追加したユーザー',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      'ユーザーはまだ選択されていません。特定のユーザーを選ぶか、ロールや部署などで追加できます。',
    addCondition: 'ユーザーを追加',
    anyCondition:
      '以下のユーザーがすべて対象です。重複するユーザーは1人として数えます。',
    reorder: '「{{label}}」を並べ替え',
    remove: '「{{label}}」を外す',
    unknownType:
      '選択方法「{{type}}」は、このアプリケーションでは使えません。項目を外すか、この方法を提供するプラグインをインストールしてください。',
    preview: '対象ユーザーを確認',
    previewing: '対象ユーザーを確認中…',
    previewResult: '対象ユーザー',
    subject: '対象者',
    previewFor: '誰を基準に確認するか',
    previewForPlaceholder: '名前で検索',
    trace: {
      title: '決まるまでの流れ',
      separator: '、',
      more: 'ほか{{count}}人',
      nobody: '該当者なし',
      withheld: 'この項目でたどった部署や人を表示する権限がありません。',
      passed: '{{step}}（{{people}}）',
      noted: '{{step}}（{{note}}）',
    },
    previewRefused:
      '対象を特定できない項目があります。印の付いた項目を修正して、もう一度確認してください。',
    resolvedCount_one: '{{count}}人のユーザー',
    resolvedCount_other: '{{count}}人のユーザー',
    andMore_one: 'ほか{{count}}人',
    andMore_other: 'ほか{{count}}人',
    searchUsers: '氏名でユーザーを検索',
    searchUsersFor: '「{{label}}」のユーザーを検索',
    unavailableUser: '表示できないユーザー',
    loading: '読み込み中…',
    searching: '検索中…',
    loadMore: 'さらに読み込む（{{total}}件中{{shown}}件を表示）',
    noUsersFound: '条件に一致するユーザーはいません',
    loadUsersFailed: 'ユーザーを読み込めませんでした。',
    searchRoles: 'ロールを検索',
    searchRolesFor: '「{{label}}」のロールを検索',
    roleScopeFor: '「{{label}}」のロールの種類',
    multipleRoles: '複数のロール',
    noRolesFound: '条件に一致するロールはありません',
    loadRolesFailed: 'ロールを読み込めませんでした。',
    missingRole: '削除されたロール：{{role}}',
    missingRoleScope: 'ロールの種類「{{scope}}」はすでに存在しません。',
    invalidCondition:
      '保存されているこの項目の設定は正しくありません。リセットするか、項目を外してください。',
    resetCondition: '項目をリセット',
    errors: {
      incomplete: 'この項目をすべて入力するか、外してください。',
      unavailable: 'この選択方法はここでは使えません。',
      typeNotFound: 'この選択方法は、サーバーで使えません。',
      subjectRequired:
        'この項目は対象者によって決まりますが、対象者が選択されていません。',
      referenceNotFound:
        'この項目で指定しているもの（ロールなど）が削除されています。項目を修正するか、外してください。',
      invalidParams: 'この項目には不足または誤りがあります。',
      previewFailed:
        '対象ユーザーを確認できませんでした。もう一度お試しください。',
      previewForbidden:
        '対象ユーザーを確認するには、ユーザーの閲覧権限が必要です。',
      previewForForbidden:
        '他の人を基準に対象ユーザーを確認するには、その人の編集権限が必要です。',
      previewSubjectMissing:
        'このユーザーは存在しません。別の人を選択してください。',
    },
  },
  accept: {
    passwordTooLong: 'パスワードは{{max}}文字以内で入力してください。',
    signInFailed: 'アカウントは作成しましたが、サインインできませんでした。',
    summarySeparator: '、',
    title: '招待の承諾',
    language: '言語',
    description: '{{inviter}}さんから招待が届いています。',
    summary: 'あわせて以下にも参加します：{{items}}',
    loading: '招待を読み込み中…',
    email: 'メールアドレス',
    name: '氏名',
    username: 'ユーザー名（任意）',
    outcomeUnknown:
      'アカウントが作成されたかどうかを確認できませんでした。入力内容は残っています。「再試行」で同じ内容をもう一度送信してください。アカウントが二重に作成されることはありません。',
    usernameHint:
      'このユーザー名でもサインインできます。3〜30文字で、半角の英数字、アンダースコア（_）、ピリオド（.）だけを使えます。',
    password: 'パスワード',
    nameRequired: '氏名を入力してください。',
    passwordTooShort: 'パスワードは{{min}}文字以上で入力してください。',
    submit: 'アカウントを作成して参加',
    join: '招待を承諾',
    submitting: '参加中…',
    signedIn:
      '「{{name}}」としてサインインしています。この招待を新しいアカウントで承諾するには、サインアウトしてください。',
    signOut: 'サインアウト',
    signOutFailed: 'サインアウトできませんでした。',
    existingAccount:
      'このメールアドレスのアカウントはすでにあります。続けるには、そのアカウントでサインインしてください。',
    alreadyHaveAccount: 'アカウントをお持ちの場合はサインイン',
    goToLogin: 'サインインに進む',
    signOutAndSignIn: 'サインアウトしてサインインに進む',
    verifyEmail:
      'アカウントを作成し、{{email}} に確認メールを送信しました。メール内のリンクを開いてからログインしてください。',
    resendVerification: '確認メールを再送信',
    verificationResent:
      '{{email}} に確認メールを再送信しました。メール内のリンクを開いてからログインしてください。',
    accountCreated:
      'アカウントを作成しました。続けるにはサインインしてください。',
    errors: {
      notFound: 'この招待リンクは無効です。',
      expired: 'この招待は期限が切れています。新しい招待を依頼してください。',
      accepted: 'この招待はすでに承諾されています。',
      revoked: 'この招待は取り消されています。',
      password: 'パスワードが要件を満たしていません。',
      usernameConflict:
        'このユーザー名は、ユーザー名またはメールアドレスとしてすでに使われています。別のユーザー名を入力してください。',
      accountConflict: 'このアドレスではアカウントを作成できません。',
      failed: '問題が発生しました。もう一度お試しください。',
    },
  },
};

export default jaJP;
