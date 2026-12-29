import type { UserSyncClientLocale } from './en-US.js';

const jaJP: UserSyncClientLocale = {
  title: 'ユーザー同期',
  description: '外部ディレクトリからユーザーと部署を同期します。',
  permission: {
    title: 'ユーザー同期',
    manage: 'ユーザー同期の管理',
    manageDescription:
      'アカウントの作成と関連付け、すべての部署の変更ができます。',
  },
  sources: {
    add: '同期元を追加',
    list: '同期元',
    total: '合計 {{count}} 件',
    columns: {
      name: '同期元',
      type: '同期元の種類',
      mode: '接続方法',
      scope: '同期対象',
      result: '結果',
      lastRun: '最終同期',
    },
    never: '未同期',
    syncing: '同期中',
    writing: 'この同期元は同期中です。完了後にもう一度お試しください。',
    moreOf: '「{{name}}」の操作',
    readOnly:
      'このアプリケーションは設定を保存できないため、同期元の追加、編集、削除はできません。',
    readOnlyShort: 'このアプリケーションは設定を保存できません。',
    emptyTitle: '同期元はまだありません',
    emptyDescription: '同期元を追加すると、そのユーザーと部署を同期できます。',
  },
  empty: {
    title: '利用できる同期元がありません',
    description:
      'まず、LDAP プラグインなど、ユーザー同期に対応したプラグインを有効にしてください。',
    plugins: 'プラグインへ移動',
    docs: 'ドキュメントを見る',
  },
  mode: {
    authenticator: '既存の認証方法を使用',
    authenticatorHint:
      '「認証」の接続設定を使用します。同期したユーザーはこの認証方法でサインインできます。',
    standalone: '個別に設定',
    standaloneHint:
      '専用の接続設定を使用します。ユーザーと部署の同期のみで、認証方法とは関連付けません。',
    recommended: '推奨',
    linkedTo: '認証方法を使用 - {{name}}',
  },
  scope: {
    both: 'ユーザーと部署',
    users: 'ユーザーのみ',
    departments: '部署のみ',
  },
  result: {
    success: '成功',
    partial: '一部成功',
    failed: '失敗',
  },
  problem: {
    of: '「{{name}}」の問題',
    pluginDisabled: '同期元のプラグインが有効ではありません',
    authenticatorMissing: '認証方法が削除されました',
    parentMissing: '上位部署が削除されました。設定で選び直してください。',
    departmentPluginOff:
      '部署プラグインが有効ではありません。設定で「部署を同期」をオフにできます。',
    departmentPluginOffOnly: '部署プラグインが有効ではありません',
  },
  form: {
    addTitle: '同期元を追加',
    editTitle: '同期元を編集',
    connection: '同期元と接続',
    scope: '同期範囲',
    name: '同期元の名前',
    type: '同期元の種類',
    typeFixed: '追加後に同期元の種類は変更できません。',
    mode: '接続方法',
    authenticator: '認証方法',
    choose: '選択してください',
    chooseAuthenticator: '認証方法を選択',
    disabledOption: '{{label}}（無効）',
    manageAuthenticator: '「認証」で接続を管理',
    goToAuth: '「認証」へ移動',
    noAuthenticator:
      '使用できる認証方法がありません。「認証」で追加してから戻ってください。',
    identityLocked: 'データが書き込まれているため、変更できません。',
    secretKept: '設定済みです。空欄のままなら変更しません。',
    secretDefault:
      '認証方法に設定されていますが表示できません。ここに入力してください。',
    onePerLine: '1 行に 1 つ入力します。',
    connectionFormFailed: '接続フォームを読み込めませんでした。',
    users: 'ユーザーを同期',
    linkByUsername: 'ユーザー名で紐付け',
    linkByUsernameHint:
      'ユーザー名と氏名の両方が一致すると、既存のアカウントに自動で紐付けます。それ以外は同期前に確認します。',
    linkByEmail: 'メールアドレスで紐付け',
    linkByEmailHint:
      'メールアドレスと氏名の両方が一致すると、既存のアカウントに自動で紐付けます。それ以外は同期前に確認します。',
    createAccounts: '新しいユーザーのアカウントを作成',
    createAccountsHint: 'オフにすると、既存のアカウントのみ更新します。',
    createAccountsLocked: 'どちらの紐付けもオフの間は、オンのままになります。',
    departments: '部署を同期',
    departmentsUnavailable:
      '部署プラグインが有効ではないため、部署を同期できません。',
    parent: '上位部署',
    parentHint: '指定しない場合、同期した部署は最上位に置かれます。',
    createDepartment: '部署を作成',
    createDepartmentHint:
      'オンにすると、最初の同期で上位部署の下にこの部署を作成し、同期元の部署をその下に置きます。',
    createDepartmentNeedsParent: '先に上位部署を選択してください。',
    departmentName: '部署名',
    save: '保存',
    saving: '保存中',
    saved: '「{{name}}」を保存しました',
    added: '「{{name}}」を追加しました',
    loadFailed: '設定を読み込めませんでした。',
    pluginDisabled:
      '同期元のプラグインが有効ではないため、設定の表示や変更はできません。有効にすると元の設定が再び使われます。',
  },
  test: {
    action: '接続をテスト',
    running: 'テスト中',
    succeeded: '接続に成功しました',
  },
  parent: {
    title: '上位部署を選択',
    choose: '上位部署を選択',
    clear: '上位部署をクリア',
    missing: '削除された部署',
    search: '部署を検索',
    noMatch: '一致する部署はありません',
    empty: '部署はまだありません',
    failed: '部署を読み込めませんでした。',
    expand: '「{{name}}」を展開',
    collapse: '「{{name}}」を折りたたむ',
    syncedBySource: 'この同期元が同期する部署のため、上位部署にできません。',
  },
  validation: {
    required: '{{label}}を入力してください。',
    nothingToSync:
      '「ユーザーを同期」または「部署を同期」をオンにしてください。',
  },
  delete: {
    title: '「{{name}}」を削除しますか？',
    description:
      '削除されるのは設定と紐付けだけです。同期済みのユーザー、部署、履歴は残ります。',
    done: '「{{name}}」を削除しました',
  },
  errors: {
    failed: '処理に失敗しました。もう一度お試しください。',
    denied: 'ユーザー同期を管理する権限がありません。',
    invalid: '無効な設定があります。確認してもう一度お試しください。',
  },
  actions: {
    close: '閉じる',
    done: '完了',
  },
  common: {
    actions: '操作',
    cancel: 'キャンセル',
    confirm: '確定',
    delete: '削除',
    discard: '破棄',
    discardConfirm: '保存していない変更を破棄しますか？',
    discardHint: '保存していない変更は失われます。',
    edit: '編集',
    loading: '読み込み中',
    refresh: '再読み込み',
    view: '表示',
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
    sortDefault: '既定の並び順',
    sortDescending: '降順',
  },
  listFeedback: {
    clear: '絞り込みを解除',
    forbidden: 'アクセス権限がありません',
    unauthenticated: 'セッションが切れました',
    listChanged: '一覧が変更されました。もう一度お試しください。',
    loading: '読み込み中',
    refreshFailed: '再読み込みできませんでした。前回のデータを表示しています。',
    retry: '再試行',
    retrying: '再試行中…',
    signIn: 'サインイン',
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
};

export default jaJP;
