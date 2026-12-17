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
    check: '{{name}} を選択',
    title: '部署',
    expand: '{{name}} を展開',
    collapse: '{{name}} を折りたたむ',
    dropHint: 'ドロップすると「{{name}}」を「{{target}}」の配下に移動します。',
    dragHint: '部署を別の部署にドラッグすると、その配下に移動します。',
  },
  departments: {
    title: '部署',
    description:
      '部署ツリーを作成します。人員の所属は「メンバー」ページで設定します。',
    search: '部署を検索',
    empty: {
      title: '組織の構築を始めましょう',
      description:
        'ルート部署を作成すると、下位部署の追加、メンバーの配置、責任者の設定ができるようになります。',
      readOnly:
        '組織はまだ構築されていません。組織を管理できる管理者に作成を依頼してください。',
    },
    createChild: '下位部署を追加',
    createChildDescription: '新しい部署は {{parent}} の配下に作成されます。',
    rename: '部署名を変更',
    deleteTitle: '{{name}} を削除しますか？',
    deleteDescription: 'この部署は完全に削除されます。',
  },
  setup: {
    label: '組織の構築',
    members:
      '組織はまだ構築されていません。部署を作成するとメンバーを配置できます。',
    action: '部署へ',
  },
  details: {
    title: '部署の詳細',
    memberCount: 'この部署 {{direct}} 人 · 下位部署を含め {{total}} 人',
    separator: '、',
    viewMembers: 'メンバーを表示',
    viewMembersOf: '{{name}}のメンバーを表示',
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
        'この部署には下位部署があります。削除する前に、下位部署を移動または削除してください。',
      HAS_MEMBERS:
        'この部署にはメンバーがいます。削除する前に、「メンバー」ページでメンバーを外してください。',
      HAS_DELETED_ACCOUNTS:
        'この部署には削除済みアカウントの所属が残っているため、削除できません。',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: 'ルート部署は移動できません。',
      INVALID_PARENT: '部署を自身やその下位部署の配下には移動できません。',
      DEPARTMENT_NAME_TAKEN: '移動先には同じ名前の下位部署がすでにあります。',
      SAME_PARENT: 'この部署はすでにその場所にあります。',
    },
  },
  toasts: {
    created: '{{name}} を作成しました',
    renamed: '名前を {{name}} に変更しました',
    moved: '{{name}} を {{parent}} の配下に移動しました',
    deleted: '{{name}} を削除しました',
    added: '{{added}} を {{department}} に追加しました',
    addedSkipped:
      '{{added}} を {{department}} に追加しました。{{skipped}} はすでに所属しています',
    departmentsSaved: '{{name}} の所属を保存しました',
    transferred:
      '{{count}} 人の主所属を変更しました（{{skipped}} 人はスキップ）',
    versioned: '{{title}} · 組織バージョン {{version}}',
  },
  search: {
    noDepartments: '一致する部署はありません。',
    empty: '一致する部署や人はいません。',
    departments: '部署',
    people: '人',
    noDepartment: 'どの部署にも所属していません',
  },
  members: {
    title: 'メンバー',
    description:
      '全員を確認し、各メンバーの所属部署・主所属・部署責任者を設定して、部署にメンバーを追加します。',
    search: '部署・氏名・ユーザー名を検索',
    personTitle: '組織内の {{name}}',
    clearPerson: 'クリア',
    refreshing:
      '保存後に一覧を更新しています。更新が終わるまで選択や部署の変更はできません。',
    refreshFailed:
      '保存後の部署を再読み込みできませんでした。再試行してから変更してください。',
    add: 'メンバーを追加',
    addTitle: '「{{name}}」にメンバーを追加',
    addDescription:
      '{{name}} に追加する人を選択してください。すでに所属している人はスキップされます。',
    searchPeople: '名前、ユーザー名、メールアドレスで検索',
    people: '人',
    chosen: '選択した人',
    unchoose: '{{name}} を選択から外す',
    noPeople: '一致する人はいません。',
    alreadyMember: 'この部門に所属済み',
    addSubmit: '追加（{{count}}）',
    empty: {
      title: 'メンバーはいません',
      description: 'まだ誰もいません。',
      readOnly: 'この部署に所属している人はいません。',
    },
    includeDescendants: '下位部署を含める',
    headBadge: '責任者',
    total: '合計：{{count}}',
    allPeople: '全員',
    unassigned: '部署未所属',
    tabs: {
      all: 'すべて',
      own: 'この部署のみ',
    },
    scope: '表示範囲',
    searchTitle: '「{{q}}」の検索結果',
    picked: '{{count}} 人を選択中',
    clearPicked: 'クリア',
    pick: '{{name}} を選択',
    pickPage: 'このページの全員を選択',
    moreHint:
      '全 {{total}} 人のうち最初の {{count}} 人を表示しています。検索で絞り込んでください。',
    joinsMain: '{{name}}：追加、主所属として',
    joinsOther: '{{name}}：追加、他の所属として（主所属は変わりません）',
  },
  columns: {
    name: '名前',
    username: 'ユーザー名',
    actions: '操作',
    mainDepartment: '主所属',
    otherDepartments: '他の所属',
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
      'この部署はもう存在しません。最新の部署を表示するには更新してください。',
    ROOT_DEPARTMENT_EXISTS: '組織にはすでにルート部署があります。',
    ROOT_DEPARTMENT_LOCKED: 'ルート部署は移動も削除もできません。',
    DEPARTMENT_NAME_TAKEN:
      '同じ上位部署の配下に、同じ名前の部署がすでにあります。',
    INVALID_PARENT: '部署を自身やその下位部署の配下には移動できません。',
    INVALID_DEPARTMENT_NAME: '1〜100 文字の名前を入力してください。',
    DEPARTMENT_NOT_EMPTY:
      'この部署を削除する前に、メンバーと下位部署を外してください。',
    HEAD_POSITION_MISSING: 'この部署には責任者を設定できません。',
    MEMBER_POSITION_MISSING: 'この部署には人を追加できません。',
    NOT_A_MEMBER: 'この人はもうこの部署に所属していません。',
    USER_NOT_FOUND: '選択したアカウントは存在しないか、部署に所属できません。',
    ORGANIZATION_BUSY:
      '他のユーザーが組織を変更しています。しばらくしてからもう一度お試しください。',
    PRIMARY_REQUIRED: '主所属を 1 つだけ選んでください。',
    VALIDATION_FAILED: 'この変更は組織のルールに違反しています：',
  },
  changes: {
    after: '保存後：',
    chooseDepartment: '部署を選択…',
    noDepartmentMatches: '一致する部署がありません',
    edit: '所属を調整',
    editFor: '{{name}} の所属を調整',
    editTitle: '{{name}} の所属部署',
    editAccount: 'アカウント：{{account}}',
    editDescription:
      'メンバーは複数の部署に所属でき、そのうち 1 つを主所属に指定する必要があります。部署から外してもメンバーのアカウントは削除されません。',
    departmentRow: '部署 {{index}}',
    head: '部署責任者',
    main: '主所属',
    remove: '外す',
    removeRow: '部署 {{index}} を外す',
    addRow: '部署を追加',
    noRows: '部署がありません。保存するとすべての部署から外れます。',
    missingDepartment: '部署が選択されていない行があります。',
    missingMain: '主所属がまだありません。「主所属」列で 1 つ選んでください。',
    nothing: 'まだ変更はありません。',
    batchTitle: '所属を一括調整',
    batchDescription: '選択した {{count}} 人の主所属を同じ部署に変更します。',
    newMain: '新しい主所属',
    previousMain: '元の主所属',
    previous: {
      end: '外す',
      keep: '他の所属として残す',
    },
  },
  business: {
    departments: '部署',
    allDepartments: 'すべての部署',
    search: '部署を検索',
    expand: '{{name}} を展開',
    collapse: '{{name}} を折りたたむ',
    expandAll: 'すべて展開',
    collapseAll: 'すべて折りたたむ',
    includeDescendants: '下位部署を含める',
    clear: 'クリア',
    clearSelection: '選択をクリア',
    selectedCount: '選択中：{{n}}',
    loading: '部署を読み込み中…',
    empty: '利用できる部署がありません',
    noMatches: '一致する部署がありません',
    failed: '部署を読み込めませんでした。',
    busy: '組織が変更中です。もう一度お試しください。',
    forbidden: 'これらの部署へのアクセス権がありません。',
    signedOut: '部署を読み込むには再度サインインしてください。',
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
