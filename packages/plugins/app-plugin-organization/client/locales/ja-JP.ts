import { accessLabels } from '../../shared/access-labels.js';
import type { OrganizationClientResource } from './en-US.js';

const jaJP: OrganizationClientResource = {
  recordAccess: accessLabels['ja-JP'],
  permissions: {
    organization: '組織',
    actions: {
      read: '部署とメンバーを表示',
      manage: '部署とメンバーを管理',
    },
  },
  navigation: {
    organization: '組織',
    departments: '部署',
    members: 'メンバー',
  },
  actions: {
    loading: '読み込み中',
    close: '閉じる',
    cancel: 'キャンセル',
    retry: '再試行',
    create: '作成',
    save: '保存',
    delete: '削除',
    rename: '名前を変更',
    createRoot: 'ルート部署を作成',
    createChild: '下位部署を追加',
  },
  tree: {
    check: '「{{name}}」を選択',
    title: '部署',
    expand: '「{{name}}」を展開',
    collapse: '「{{name}}」を折りたたむ',
    dropHint: 'ドロップすると、「{{name}}」を「{{target}}」の下に移動します。',
    dragHint: '部署を別の部署にドラッグすると、その下に移動できます。',
  },
  departments: {
    title: '部署',
    description:
      '部署の階層を作成します。所属メンバーは「メンバー」ページで設定します。',
    search: '部署を検索',
    empty: {
      title: '組織を作成しましょう',
      description:
        'まずルート部署を作成します。その後、下位部署の追加、メンバーの割り当て、責任者の設定ができます。',
      readOnly:
        '組織はまだ作成されていません。組織の管理者に作成を依頼してください。',
    },
    createChild: '下位部署を追加',
    createChildDescription: '新しい部署は「{{parent}}」の下に追加されます。',
    rename: '部署名を変更',
    deleteTitle: '部署「{{name}}」を削除しますか？',
    deleteDescription: '部署は完全に削除されます。',
  },
  setup: {
    label: '組織の設定',
    members:
      '組織はまだ作成されていません。部署を作成すると、メンバーを割り当てられます。',
    action: '部署ページを開く',
  },
  details: {
    title: '部署の詳細',
    memberCount: 'この部署{{direct}}人 · 下位部署を含めて{{total}}人',
    separator: '、',
    viewMembers: 'メンバーを表示',
    viewMembersOf: '「{{name}}」のメンバーを表示',
  },
  fields: {
    name: '名前',
    parent: '上位部署',
    head: '部署責任者',
    members: 'メンバー',
    children: '下位部署',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'ルート部署は組織全体を表すため、削除できません。',
      HAS_CHILDREN:
        '下位部署があります。先に下位部署を移動または削除してください。',
      HAS_MEMBERS:
        'メンバーが所属しています。先に「メンバー」ページでメンバーを外してください。',
      HAS_DELETED_ACCOUNTS:
        '削除済みアカウントの所属情報が残っているため、この部署は削除できません。',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: 'ルート部署は移動できません。',
      INVALID_PARENT:
        '部署を自身やその下位部署の下に移動することはできません。',
      DEPARTMENT_NAME_TAKEN: '移動先には同じ名前の下位部署がすでにあります。',
      SAME_PARENT: 'この部署はすでにその場所にあります。',
    },
  },
  toasts: {
    created: '「{{name}}」を作成しました',
    renamed: '名前を「{{name}}」に変更しました',
    moved: '「{{name}}」を「{{parent}}」の下に移動しました',
    deleted: '「{{name}}」を削除しました',
    added: '「{{department}}」に{{added}}人追加しました',
    addedSkipped:
      '「{{department}}」に{{added}}人追加しました（所属済み：{{skipped}}人）',
    departmentsSaved: '「{{name}}」の所属部署を保存しました',
    transferred: '{{count}}人の主所属を変更しました（スキップ：{{skipped}}人）',
    versioned: '{{title}} · 組織バージョン {{version}}',
  },
  search: {
    noDepartments: '一致する部署はありません',
    empty: '一致する部署やメンバーはありません',
    departments: '部署',
    people: 'メンバー',
    noDepartment: '部署未所属',
  },
  members: {
    title: 'メンバー',
    description:
      'メンバーの一覧を確認し、所属部署、主所属、部署責任者を設定します。部署へのメンバーの追加もここで行います。',
    search: '部署、氏名、ユーザー名で検索',
    personTitle: '「{{name}}」の所属',
    clearPerson: 'クリア',
    refreshing:
      '保存した内容を一覧に反映しています。読み込みが終わると、メンバーの選択や部署の変更ができます。',
    refreshFailed:
      '保存した部署を読み込み直せませんでした。再試行してから変更してください。',
    add: 'メンバーを追加',
    addTitle: '「{{name}}」にメンバーを追加',
    addDescription:
      '「{{name}}」に追加する人を選択してください。すでに所属している人は追加されません。',
    searchPeople: '氏名、ユーザー名、メールアドレスで検索',
    people: 'メンバー',
    chosen: '選択したメンバー',
    unchoose: '「{{name}}」を選択から外す',
    noPeople: '一致するメンバーはいません',
    alreadyMember: 'この部署に所属済み',
    addSubmit: '追加（{{count}}）',
    empty: {
      title: 'メンバーはいません',
      description: 'まだ誰も所属していません。',
      readOnly: 'この部署に所属している人はいません。',
    },
    includeDescendants: '下位部署を含める',
    headBadge: '責任者',
    total: '合計：{{count}}人',
    allPeople: '全員',
    unassigned: '部署未所属',
    tabs: {
      all: 'すべて',
      own: 'この部署のみ',
    },
    scope: '表示範囲',
    searchTitle: '「{{q}}」の検索結果',
    picked: '{{count}}人を選択中',
    clearPicked: '選択を解除',
    pick: '「{{name}}」を選択',
    pickPage: 'このページの全員を選択',
    moreHint:
      '全{{total}}人のうち最初の{{count}}人を表示しています。検索して絞り込んでください。',
    joinsMain: '{{name}}：主所属として追加',
    joinsOther: '{{name}}：その他の所属として追加（主所属は変わりません）',
  },
  columns: {
    name: '氏名',
    username: 'ユーザー名',
    actions: '操作',
    mainDepartment: '主所属',
    otherDepartments: 'その他の所属',
  },
  pagination: {
    previous: '前のページ',
    next: '次のページ',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: '問題が発生しました。もう一度お試しください。',
    AUTHORIZATION_DENIED: 'この操作を行う権限がありません。',
    DEPARTMENT_NOT_FOUND:
      'この部署はもう存在しません。再読み込みして最新の部署を確認してください。',
    ROOT_DEPARTMENT_EXISTS: '組織にはすでにルート部署があります。',
    ROOT_DEPARTMENT_LOCKED: 'ルート部署は移動も削除もできません。',
    DEPARTMENT_NAME_TAKEN: '同じ上位部署に、同じ名前の部署がすでにあります。',
    INVALID_PARENT: '部署を自身やその下位部署の下に移動することはできません。',
    INVALID_DEPARTMENT_NAME: '名前は1～100文字で入力してください。',
    DEPARTMENT_NOT_EMPTY:
      '先にメンバーを外し、下位部署を移動または削除してください。',
    HEAD_POSITION_MISSING: 'この部署には責任者を設定できません。',
    MEMBER_POSITION_MISSING: 'この部署にはメンバーを追加できません。',
    NOT_A_MEMBER: 'このメンバーはもうこの部署に所属していません。',
    USER_NOT_FOUND: '選択したアカウントが存在しないか、部署に追加できません。',
    ORGANIZATION_BUSY:
      'ほかのユーザーが組織を変更しています。しばらくしてからもう一度お試しください。',
    PRIMARY_REQUIRED: '主所属を1つだけ選択してください。',
    VALIDATION_FAILED: 'この変更は組織のルールに反しています：',
  },
  changes: {
    after: '保存後：',
    chooseDepartment: '部署を選択…',
    edit: '所属を変更',
    editFor: '「{{name}}」の所属を変更',
    editTitle: '「{{name}}」の所属部署',
    editDescription:
      '{{account}} · 1行に1つずつ部署を選び、そのうち1つを主所属に設定します。「外す」を押すと、その行を削除します。',
    departmentRow: '部署{{index}}',
    head: '部署責任者',
    main: '主所属',
    remove: '外す',
    removeRow: '部署{{index}}を外す',
    addRow: '部署を追加',
    noRows:
      '所属部署がありません。保存すると、このメンバーはすべての部署から外れます。',
    missingDepartment: '部署が選択されていない行があります。',
    missingMain:
      '主所属が設定されていません。「主所属」列で1つ選択してください。',
    nothing: '変更はまだありません。',
    batchTitle: '所属を一括変更',
    batchDescription:
      '選択した{{count}}人の主所属を、1つの部署にまとめて変更します。',
    newMain: '新しい主所属',
    previousMain: '変更前の主所属',
    previous: {
      end: '外す',
      keep: 'その他の所属として残す',
    },
  },
  business: {
    departments: '部署',
    allDepartments: 'すべての部署',
    search: '部署を検索',
    expand: '「{{name}}」を展開',
    collapse: '「{{name}}」を折りたたむ',
    expandAll: 'すべて展開',
    collapseAll: 'すべて折りたたむ',
    includeDescendants: '下位部署を含める',
    clear: 'クリア',
    clearSelection: '選択を解除',
    selectedCount: '選択中：{{n}}件',
    loading: '部署を読み込み中…',
    empty: '利用できる部署はありません',
    noMatches: '一致する部署はありません',
    failed: '部署を読み込めませんでした。',
    busy: '組織が変更されています。もう一度お試しください。',
    forbidden: 'これらの部署にアクセスする権限がありません。',
    signedOut: '部署を読み込むには、もう一度サインインしてください。',
    retry: '再試行',
    loadMore: 'さらに読み込む（{{shown}} / {{total}}）',
    placeholder: '部署を選択',
    placeholderMultiple: '部署を選択',
    primary: '主所属',
    revoked: '廃止済み',
    unavailable: '利用できない部署',
  },
};

export default jaJP;
