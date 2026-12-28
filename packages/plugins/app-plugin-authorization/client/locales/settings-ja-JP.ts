import type { LocaleResource } from '@nocobase/i18n';

import type settingsEnUS from './settings-en-US.js';

const settings: LocaleResource<typeof settingsEnUS> = {
  permissionManagement: 'ロールと権限',
  refresh: '再読み込み',
  permissionManagementDescription:
    'ロールごとに、開けるページ、実行できる操作、閲覧できるデータを設定します。',
  rolesDescription: 'ロールごとに、開けるページと実行できる操作を選びます。',
  createRoleAction: '作成',
  deleteRole: 'ロールを削除',
  deleteRoleHint:
    'ロール「{{name}}」を削除しますか？このロールでのみ付与されていた権限は失われます。',
  roleKeyHint: 'ロールの識別子は作成後に変更できません。',
  editRole: 'ロールを編集',
  dataRules: 'データルール',
  chooseRecords: 'レコードを指定',
  recordsRequired: 'レコードを1件以上選択してください。',
  noRecords: '選択できるレコードがありません',
  moreRecords: 'レコードをさらに読み込む',
  wideDefault:
    '「{{name}}」は、既定のアクセス範囲がすべてのレコードになっています。ロール側で範囲を狭めても、アクセスは制限されません。制限するには制限ルールを使用してください。',
  wideRoleDefault:
    'この操作は、既定のアクセス範囲がすべてのレコードになっています。ロール側で範囲を狭めても、アクセスは制限されません。',
  dataRulesDescription:
    '既定のアクセス範囲、ロールの範囲、共有ルールを合わせ、そこから制限対象のレコードを除きます。操作の権限は別途必要です。',
  noDataRules:
    'このアプリケーションには、データルールの機能がインストールされていません',
  listChanged: '一覧が変更されました。もう一度お試しください。',
  defaultAccess: {
    title: '既定のアクセス範囲',
    scopeHint:
      '操作を許可されているユーザーは全員、ここで選んだレコードにもアクセスできます。',
    kindBusiness: '業務操作',
    kindTable: 'データテーブル',
    kindLabel: '{{title}}（{{kind}}）',
    keyFromName: 'ルール名をもとに自動入力されます。変更もできます。',
    keyFromResource: '業務オブジェクトから自動入力しました。変更できます。',
    noResourcesShort: '設定できるオブジェクトがありません',
    scopeInvalid:
      '有効なデータ範囲を選択するか、絞り込み条件をすべて入力してください。',
    deleteChanged:
      'このルールは変更または削除されています。一覧を更新しました。内容を確認してから削除してください。',
    filterDescription:
      '条件を編集中のルールに適用します。ルールを保存すると有効になります。',
    fieldLabels: {
      name: '名前',
      id: 'ID',
    },
    delete: '削除',
    description:
      '操作権限を持つユーザーがアクセスできるデータを追加します。ロールで付与した範囲と合算され、制限ルールも適用されます。',
    new: '既定の範囲を作成',
    edit: '既定の範囲の詳細',
    resource: '業務オブジェクト',
    chooseResource: '業務オブジェクトを選択',
    scopesAfterResource:
      '業務オブジェクトを選択すると、操作ごとのデータ範囲を設定できます。',
    action: '操作',
    scope: 'データ範囲',
    scopes: '操作とデータ範囲',
    none: '既定の範囲なし',
    all: 'すべてのレコード',
    custom: 'カスタム条件',
    records: '指定したレコード（{{count}}件）',
    retained: '既存の設定を維持',
    search: '業務オブジェクトまたは識別子を検索',
    noResources:
      'すべての業務オブジェクトに既定のアクセス範囲が設定済みか、設定できるオブジェクトが登録されていません。',
    unsupported:
      'このルールには、現在のプラグインにない設定が含まれています。設定はそのまま維持され、読み取り専用で表示されます。',
    changed:
      '編集中に、このルールが変更または削除されました。再読み込みしてから保存してください。編集内容は保存されていません。',
    duplicate:
      'この識別子または業務オブジェクトには、すでに既定のアクセス範囲があります。別の識別子を使うか、既存の設定を編集してください。',
    invalid:
      'この設定は受け付けられませんでした。業務オブジェクト、操作、データ範囲を確認してください。',
    keyRequired:
      '識別子を入力してください。options、subjects、records は使用できません。',
    resourceRequired: '業務オブジェクトを選択してください。',
    reload: 'ルールを再読み込み',
    saved: '既定の範囲「{{name}}」を保存しました',
    deleted: '既定の範囲「{{name}}」を削除しました',
    deleteTitle: '既定の範囲「{{name}}」を削除しますか？',
    deleteHint:
      'このルールによる基本のアクセス範囲がなくなります。ロールで付与した権限とほかのルールは残ります。この操作は元に戻せません。',
    back: '既定の範囲の一覧に戻る',
    open: '表示・編集',
    emptyTitle: '既定のアクセス範囲はまだありません',
    emptyHint:
      '追加すると、操作を許可されたすべてのユーザーが選択したレコードにアクセスできます。',
  },
  sharingRules: {
    title: '共有ルール',
    description:
      'ロールで許可された範囲に加えて、特定のレコードを特定のユーザーに公開します。すべてのレコードを共有することはできません。',
    new: '共有ルールを作成',
    edit: '共有ルール',
    search: 'ルール、オブジェクト、ユーザーを検索',
    rule: 'ルール',
    sentenceHeader: '内容',
    sentence: '{{resource}}（{{scopes}}）を{{subjects}}に共有',
    none: '共有しない',
    nobody: '未指定の相手',
    name: 'ルール名',
    namePlaceholder: '例：営業マネージャーがチームの顧客を閲覧',
    scope: '共有するレコード',
    scopeHint:
      '共有する操作と、その対象になるレコードを選びます。共有しない操作は「共有しない」のままにします。',
    subjects: '共有先',
    subjectsRequired:
      'ユーザー、ロール、グループのいずれかを1つ以上選択してください。',
    reason: '理由（任意）',
    reasonPlaceholder: 'これらのレコードが必要な理由',
    noResources: '共有できる業務オブジェクトがありません',
    saved: '共有ルール「{{name}}」を保存しました',
    deleted: '共有ルール「{{name}}」を削除しました',
    deleteTitle: '共有ルール「{{name}}」を削除しますか？',
    deleteHint:
      '共有先のユーザーは、共有されていたレコードにアクセスできなくなります。ただし、ロールやほかのルールで許可されている場合は引き続きアクセスできます。この操作は元に戻せません。',
    changed:
      '編集中に、このルールが変更または削除されました。再読み込みしてから保存してください。編集内容は保存されていません。',
    duplicate:
      'この識別子はすでに使用されています。別の識別子を入力してください。',
    emptyTitle: '共有ルールはまだありません',
    emptyHint:
      '追加すると、ロールの範囲外のレコードを特定のユーザーに共有できます。',
  },
  restrictionRules: {
    title: '制限ルール',
    description:
      'ロールやほかのルールでの許可にかかわらず、特定のユーザーがアクセスできる範囲の上限を設定します。',
    new: '制限ルールを作成',
    edit: '制限ルール',
    search: 'ルール、オブジェクト、ユーザーを検索',
    rule: 'ルール',
    sentenceHeader: '内容',
    sentence: '{{subjects}}：{{resource}}へのアクセスを{{scopes}}までに制限',
    none: '制限なし',
    nobody: '対象者未指定',
    name: 'ルール名',
    namePlaceholder: '例：インターンにはアーカイブ済みの契約を見せない',
    scope: '引き続き許可する範囲',
    scopeHint:
      '操作ごとに、引き続きアクセスできる範囲を選びます。範囲外のレコードは、ロールやほかのルールで許可されていてもアクセスできません。',
    subjects: '対象者',
    subjectsRequired:
      'ユーザー、ロール、グループのいずれかを1つ以上選択してください。',
    reason: '理由（任意）',
    reasonPlaceholder: 'アクセスを制限する理由',
    noResources: '制限できる業務オブジェクトがありません',
    saved: '制限ルール「{{name}}」を保存しました',
    deleted: '制限ルール「{{name}}」を削除しました',
    deleteTitle: '制限ルール「{{name}}」を削除しますか？',
    deleteHint:
      '対象者は、ロールやほかのルールで許可された範囲すべてに再びアクセスできるようになります。この操作は元に戻せません。',
    changed:
      '編集中に、このルールが変更または削除されました。再読み込みしてから保存してください。編集内容は保存されていません。',
    duplicate:
      'この識別子はすでに使用されています。別の識別子を入力してください。',
    emptyTitle: '制限ルールはまだありません',
    emptyHint:
      '追加すると、特定のユーザーがアクセスできるレコードを制限できます。',
  },
  permissionCheck: {
    key: {
      title: 'API キー',
      step: 'キー',
      disabled:
        'このキーは無効です。このキーでのリクエストはすべて拒否されます。',
      expired:
        'このキーは期限切れです。このキーでのリクエストはすべて拒否されます。',
      unbounded:
        'このキーでは、所有者のロールで許可された操作をすべて実行できます。ただし、ページアクセスは含まれません。',
      bounded:
        'キーで許可されている操作：{{count}}件。アクセスできるのは、所有者のロールとデータルールでも許可されている範囲だけです。',
      personless:
        'このキーは特定のユーザーとして動作しません。そのため、既定のアクセス範囲や共有ルールのうち「自分」を基準とするレコードは追加されません。制限ルールは適用されます。',
      objects: '{{business}}：指定したレコード（{{count}}件）に限定。',
      stepUnbounded: 'キーによる制限はありません。所有者のロールで決まります。',
      stepMissing: 'キーにこの操作が含まれていないため、拒否されます。',
      stepHumanOnly:
        'この操作を実行できるのはユーザー本人だけです。キーの設定にかかわらず、API キーでは実行できません。',
      stepSkipped:
        '未確認：ロールとデータルールを確認する前に、キーの段階で拒否されました。',
      stepCovers: 'キーにこの操作が含まれています。',
      configured: '{{scope}}の設定範囲：{{records}}。',
      reached: '現在アクセスできる範囲：{{records}}。',
      recordsFailed:
        'これらのレコードに現在アクセスできるか確認できませんでした。もう一度お試しください。',
      leftOut: '以下のロールとデータルールにより対象外：{{records}}。',
      intersection:
        'アクセスできるのは、キーで許可され、かつ以下のロールとデータルールでも許可されているレコードです。',
      allRecords: 'すべてのレコード',
      noRecords: 'なし',
      roles: 'キーの所有者のロール',
      unrestricted:
        'キーの所有者は制限のないロールを持っていますが、キーで使えるのはキーに含まれる操作だけです。',
      noRoles: 'キーの所有者にはロールがありません。',
      ownSet: 'キー専用の権限セット',
      ownSetTitle: 'キー専用の権限セット',
      ownSetHint:
        'このキーには、作成時に用意された専用の権限セットで権限が付与されています。ロールではないため、ロールの一覧には表示されません。',
      stepRoleNone: 'キーの所有者のロールでは、この操作は許可されていません。',
      chosen: '指定したレコード（{{count}}件）：{{ids}}',
    },
    subjectKind: 'チェック対象',
    member: 'メンバー',
    title: '権限チェック',
    description:
      'メンバーや API キーで実行できる操作と、権限の設定に矛盾がないかを確認します。',
    user: 'ユーザー',
    searchUser: '名前またはメールアドレスでユーザーを検索',
    noUsers: '該当するユーザーがいません',
    changeUser: '別のユーザーを選択',
    pickUser: 'ユーザーを選択すると、権限が表示されます。',
    mode: 'チェック内容',
    all: 'すべての権限',
    one: 'ページまたは操作を1つ確認',
    roles: 'ロール',
    noRoles: 'このユーザーにはロールがありません',
    unrestricted:
      'このユーザーは制限のないロールを持っているため、すべて許可されます。',
    withinScope: 'データ範囲内のみ',
    scopeTitle: 'アクセスできるレコード',
    scopeConditions: '条件：',
    fromRoles: '付与元：{{roles}}',
    object: 'オブジェクト',
    chooseObject: 'オブジェクトを選択',
    action: '操作',
    chooseAction: '操作を選択',
    can: '「{{object}}」の「{{action}}」を実行できます',
    canWithin: '「{{object}}」の「{{action}}」をデータ範囲内で実行できます',
    cannot: '「{{object}}」の「{{action}}」は実行できません',
    stepRole: 'ロール',
    stepRoleBy: '許可しているロール：',
    openRole: 'このロールを開く',
    stepRoleNone: 'このユーザーのロールでは、この操作は許可されていません。',
    step: {
      defaultAccess: '既定のアクセス範囲による追加',
      sharingRules: '共有ルールによる追加',
      restrictionRules: '制限ルールによる制限',
    },
    noRules: '該当するルールはありません',
    notInstalled: 'このアプリケーションにはインストールされていません。',
    view: '表示内容',
    checkAccess: '権限を確認',
    pickKey: 'キーを選択すると、実行できる操作が表示されます。',
    summary: 'タブごとの許可数',
    allowedCount: '件許可',
    overviewHint:
      'この対象が現在実行できる操作を、サーバーの判定に基づき、ロールの編集画面と同じ形式で表示しています。読み取り専用です。変更するには「ロール」を開いてください。',
    fromOther: '許可済み',
    scopeOf: '{{action}}：データ範囲内のみ',
    why: '理由を見る',
    openPage: 'ページを開く',
    canOpen: '「{{object}}」を開けます',
    cannotOpen: '「{{object}}」は開けません',
    stepUnrestricted: '制限のないロールにより、すべて許可されています。',
    stepScope: 'データ範囲',
    pageNoScope:
      'ページは開けるかどうかだけで判定されます。データ範囲は、ページで使う操作に適用されます。',
    switchNoScope:
      'この操作は許可か拒否かだけで判定され、データ範囲はありません。',
    denial: {
      noGrant: 'この操作を許可しているロールがありません。',
      humanOnly:
        'この操作は API キーでは実行できません。ユーザー本人が行ってください。',
      noRecords:
        'ロールで許可されていますが、データ範囲に該当するレコードがありません。',
      keyDisabled: 'キーが無効です。',
      keyExpired: 'キーの有効期限が切れています。',
      keyScope: 'キーにこの操作が含まれていません。',
      unknown: 'このオブジェクトには、この操作はもうありません。',
      other: '拒否されました。理由は「詳細デバッグ表示」で確認できます。',
    },
    layer: {
      role: 'ロールの範囲：',
      defaultAccess: '既定のアクセス範囲：',
      sharingRules: '共有ルール：',
      restrictionRules: '制限ルール：',
      keyScope: 'API キーの制限：',
      none: 'なし',
    },
    consistency: {
      title: 'ページと操作',
      count: '要確認：{{count}}件',
      fine: '問題なし',
      none: 'この対象が開けるページではすべてデータを表示でき、許可された操作にはすべて、使用できるページがあります。',
      emptyPage:
        '「{{page}}」は開けますが、「{{object}} · {{action}}」がオフです。ページが空になるか、403 が返されます。',
      unreachable:
        '「{{object}}」の操作はオンですが、使用するページ（{{pages}}）をどれも開けません。操作は API からのみ使用できます。',
    },
    editor: {
      objectsHint:
        'チェックが付いた操作は、この対象が現在実行できます。「理由を見る」で、根拠となるロールとデータルールを確認できます。',
      missingPage:
        'この対象は{{pages}}を開けません。これらの操作は、ほかのページまたは API からのみ使用できます。',
      settingsVisible: 'システム設定で表示されるページ：{{pages}}。',
      settingsNoneVisible:
        'この対象には、システム設定のページが1つも表示されません。',
      pageOpens: 'この対象はこのページを開けます',
      pageClosed: 'この対象はこのページを開けません',
      pageNotOpen: '操作はオンですが、この対象はページを開けません。',
      pageMissingView:
        'ページは開けますが、一覧のデータを表示する権限がないため、空のページになります。',
    },
    lowLevel: {
      title: '詳細デバッグ表示',
      hint: '対象のデータテーブルと、データベース層で適用される条件です。エンジニア向けの情報です。',
      none: '登録されているデータテーブルはありません',
      unrestricted: '制限のないロール',
      everything: 'すべてのレコードとフィールド',
    },
    health: {
      title: '設定の整合性',
      issues: '要確認：{{count}}件',
      fine: '設定に矛盾はありません。対応は不要です。',
      storedGrants: '効力のない保存済みの権限',
      storedGrantsHint:
        'ロールに保存されていますが、対象が変更または廃止されたため、何も許可していません。ロールを開いて削除してください。',
      grants: '{{object}} · {{action}} を付与',
      writeGrant: '{{field}} の書き込み権限に効力がありません',
      hidden: 'どのタブにも表示されないリソース',
      hiddenHint:
        '操作は登録されていますが、ロールの編集画面のどのタブにも表示されないため、そこではロールに付与できません。',
      untitled: 'パスで表示されるページ',
      untitledHint:
        'ルートにタイトルがないため、ロールの編集画面にはパスが表示されます。ルートにナビゲーションまたはパンくずリストのタイトルを設定してください。',
      none: '問題は見つかりませんでした',
      problems: {
        unknownAction: 'この操作はアプリケーションで廃止されています。',
        invalidPolicy: '保存されている設定が、この操作に合わなくなっています。',
        invalidWriteGrant:
          '書き込みできないフィールドまたはリレーションが含まれています。',
      },
    },
    grantProblems: {
      unknownAction: '不明な操作：{{action}}',
      unknownScope: '不明なデータ範囲：{{scope}}',
      invalidScope: 'データ範囲 {{scope}} の値が正しくありません',
      scopeNotOffered:
        'データ範囲 {{scope}} では {{selection}} を選択できません',
      duplicateScope: 'データ範囲 {{scope}} が重複して設定されています',
      invalidPolicy: '保存されている設定が正しくありません',
      unregisteredType:
        'データ範囲 {{scope}} の対象であるリソースの種類 {{resourceType}} は登録されていません',
      noRecordAccess:
        'データ範囲 {{scope}} の対象であるリソースの種類 {{resourceType}} は、データ範囲に対応していません',
      fieldNotWritable:
        '「{{field}}」は「{{collection}}」の書き込み可能なスカラーフィールドではありません',
      relationNotFound:
        '「{{collection}}」にリレーション「{{relation}}」はありません',
      relationTargetNotFound:
        'リレーション「{{relation}}」の関連先「{{target}}」が存在しません',
      throughNotSupported:
        'through を使えるのは belongsToMany リレーションだけですが、「{{relation}}」は該当しません',
      throughNotFound:
        'リレーション「{{relation}}」の中間テーブル「{{through}}」が存在しません',
    },
    reasons: {
      granted: '{{source}} が {{target}} を許可しています。',
      unrestricted:
        '無制限のアクセス権があるため、{{target}} が許可されています。',
      noGrant: '{{target}} を許可する権限がありません。',
      grantInvalid:
        '{{source}} が {{target}} を許可していますが、この権限は無効になっています。',
      fieldNotAllowed:
        '入力、出力、絞り込み、並べ替え、グループ化に使用できないフィールドがあります。',
      unknownField:
        '{{target}} で、登録されていないフィールドが要求されました。',
      noRecordAccess: 'この操作を許可するデータ範囲がありません。',
      emptyRecordAccess: 'データ範囲に該当するレコードがありません。',
      databaseUnavailable:
        'データベース権限は導入済みですが、データベースに接続されていません。',
      userRequired: 'データ範囲の判定にはサインイン中のユーザーが必要です。',
    },
  },
  ruleSubjects: {
    appliesTo: '対象者',
    preview: 'プレビュー',
    addSubject: '追加',
    removeSubject: '{{name}}を外す',
    addSubjectTitle: '対象者を追加',
    addSubjectDescription: '1つ以上選択できます：{{types}}。',
    subjectType: '種類',
    searchSubjects: '検索',
    noSubjects: '該当する項目がありません',
    required: '必須',
    coversEveryone:
      '今後追加されるユーザーも含め、サインインできるすべてのユーザーが対象です。',
    coversEveryoneAndOthers:
      '「{{name}}」には、今後追加されるユーザーも含め、ここにあるほかの対象者がすでに含まれています。ほかの対象者はルールに残り、「{{name}}」を外すとそれぞれ単独で有効になります。',
    coversAny: 'いずれか1つに当てはまるユーザーが対象です。',
  },
  unnamedPage: '名前のないページ（{{path}}）',
  keyConflict: 'このロール識別子はすでに使用されています。',
  userPermissions: 'ユーザーとアカウント',
  readUsers: 'ユーザーの表示',
  createUsers: 'ユーザーの作成',
  updateUsers: 'ユーザーの編集',
  assignRole: 'ロールの割り当て',
  identityConflict:
    'このメールアドレスまたはユーザー名はすでに使用されています。',
  signInAgain: 'もう一度サインイン',
  reload: 'ロールを再読み込み',
  roles: 'ロール',
  roleSearch: 'ロール名を検索',
  newRole: 'ロールを作成',
  roleName: 'ロール名',
  key: '識別子',
  actions: '操作',
  actionsFor: '{{name}}の操作',
  clear: '絞り込みを解除',
  save: '保存',
  cancel: 'キャンセル',
  saving: '保存中…',
  confirm: '確認',
  enable: '有効にする',
  disable: '無効にする',
  revokeSessions: 'セッションを無効化',
  saved: '「{{name}}」を保存しました',
  // Read by role pages ejected before the New role dialog returned; keep until such copies are gone.
  required: 'この項目を入力してください',
  protected: '保護',
  protectedHint: 'このロールは保護されています。許可された変更だけを行えます。',
  unsaved: '未保存の変更があります',
  discardTitle: '変更を破棄しますか？',
  discardHint: '保存していない変更は失われます。',
  keepEditing: '編集を続ける',
  failed: 'リクエストを完了できませんでした。もう一度お試しください。',
  invalidRequest:
    '無効な値があります。入力内容または絞り込み条件を確認して、もう一度お試しください。',
  retry: '再試行',
  loading: '読み込み中',
  loadMore: 'さらに読み込む（{{shown}} / {{total}}件）',
  loadingMore: '読み込み中…',
  denied: 'アクセス権限がありません。管理者にお問い合わせください。',
  missing: 'このレコードは存在しないか、削除されています。',
  conflict:
    '現在のデータと競合しています。最新の内容を確認してから、もう一度お試しください。',
  sessionEnded: 'セッションが終了しました。もう一度サインインしてください。',
  access: 'アクセス',
  menuPages: 'メニューのページ',
  otherPages: 'その他のページ',
  permissionReadOnlyHint: 'これらの権限は読み取り専用です。',
  noRecordScope: '既定のアクセス範囲を使用',
  permissionFilter: {
    limit: '条件は20個まで',
    configure: '条件',
    title: 'レコードの絞り込みを設定',
    description:
      '条件を編集中のロールに適用します。ロールを保存すると有効になります。',
    all: 'すべての条件に一致',
    any: 'いずれかの条件に一致',
    field: '項目',
    operator: '比較方法',
    valueType: '値の種類',
    value: '値',
    text: 'テキスト',
    number: '数値',
    boolean: 'はい / いいえ',
    true: 'はい',
    false: 'いいえ',
    add: '条件を追加',
    remove: '外す',
    cancel: 'キャンセル',
    apply: '適用',
    invalid:
      '有効な項目を選択し、値をすべて入力してください。条件は1つ以上必要です。',
    advanced:
      '現在の絞り込みには高度な条件が含まれています。設定し直さない限り、そのまま維持されます。',
    reconfigure: '設定し直す',
    operators: {
      $eq: '等しい',
      $ne: '等しくない',
      $includes: '含む',
      $gt: 'より大きい',
      $gte: '以上',
      $lt: 'より小さい',
      $lte: '以下',
      $empty: '空である',
      $notEmpty: '空ではない',
    },
  },
  copyOfRole: '{{name}}（コピー）',
  selectRole: 'ロールを選択',
  duplicateRole: '複製して新しいロールを作成',
  rename: '名前を変更',
  renameTitle: 'ロール名を変更',
  discardChanges: '変更を破棄',
  unrestrictedRole: 'すべての権限',
  openPage: 'アクセスを許可',
  escalation: {
    roles:
      'ロールを作成・変更できるユーザーは、自分のロールを含むどのロールにも、あらゆる権限を付与できます。本人が持つ権限の範囲には制限されないため、信頼できる管理者にだけ付与してください。',
    users:
      'ロールを割り当てられたユーザーは、管理者ロールも含め、そのロールの権限をすべて使えるようになります。信頼できる管理者にだけ付与してください。',
    deleteUsers:
      'ユーザーを削除するとアカウントは完全に失われ、サインインできなくなります。この操作は元に戻せません。信頼できる管理者にだけ付与してください。',
  },
  reviewAndSave: '確認して保存',
  unsavedRisky: '未保存の変更があります（高リスクの権限を含む）',
  review: {
    extensionRisky: '高リスク：{{count}}件',
    title: '変更内容の確認',
    description_one:
      '保存する前に、この{{count}}件の変更を確認してください。メンバーの追加と解除はすぐに反映されるため、ここには表示されません。',
    description_other:
      '保存する前に、この{{count}}件の変更を確認してください。メンバーの追加と解除はすぐに反映されるため、ここには表示されません。',
    highRisk_one:
      '{{count}}件の変更で高リスクの権限が付与されます。このロールの全員に付与してよいか確認してください。',
    highRisk_other:
      '{{count}}件の変更で高リスクの権限が付与されます。このロールの全員に付与してよいか確認してください。',
    role: 'ロール',
    lapsedRemoved: '効力のない権限 {{name}} を削除',
    other: 'レコードの絞り込みを変更',
    tabs: {
      menus: 'ページアクセス',
      objects: '業務操作',
      settings: 'システム設定',
    },
    added: '許可',
    removed: '取り消し',
    scope: '範囲を変更',
    ownerAction: '{{owner}}：{{action}}',
    scopeChange: '「{{before}}」から「{{after}}」に変更',
    scopeSet: '範囲：{{scope}}',
    scopeFilter: '「{{scope}}」の条件を変更',
    scopeOf: '{{name}}：{{change}}',
    back: '編集に戻る',
    confirm: '確認して保存',
  },
  ruleHints: {
    inEffect:
      '適用中のデータルール：{{rules}}。このロールで閲覧できる範囲が広がったり、狭まったりします。',
    defaults: '既定のアクセス範囲：{{count}}件',
    sharing: '共有ルール：{{count}}件',
    restrictions: '制限ルール：{{count}}件',
    wide: '既定のアクセス範囲により、このテーブルの表示権限を持つすべてのロールが全レコードを閲覧できます。「データルール」で範囲を狭めることを検討してください。',
  },
  // Read by role pages ejected before Members became a permission tab.
  roleSections: 'ロールのセクション',
  sectionPermissions: '権限',
  roleCreated: 'ロール「{{name}}」を作成しました',
  roleRenamed: 'ロール名を「{{name}}」に変更しました',
  roleDuplicated: 'ロールを複製し、「{{name}}」を作成しました',
  roleDeleted: 'ロール「{{name}}」を削除しました',
  members: {
    removeTitle: 'このロールから{{name}}を外しますか？',
    removeHint:
      'このロールでのみ許可されていた操作は、すぐに使えなくなります。未保存の権限の変更には影響しません。',
    checkPermissions: '権限を確認',
    tab: 'メンバー',
    empty: 'このロールのメンバーはまだいません',
    member: 'メンバー',
    type: '種類',
    add: 'メンバーを追加',
    addTitle: 'メンバーを追加',
    addDescription: '追加したメンバーには、すぐにこのロールが適用されます。',
    search: '名前で検索',
    noMatches: '該当なし',
    alreadyMember: '追加済み',
    addOne: '追加',
    addMember: '{{name}}を追加',
    added: '{{name}}を追加しました',
    remove: '外す',
    removeMember: '{{name}}を外す',
    removed: '{{name}}を外しました',
    keepOne: 'このロールには1人以上のメンバーが必要です。',
    onlyTypes: 'このロールに追加できるのは{{types}}のみです。',
    typeNotAllowed: 'このロールには{{type}}を追加できません。',
    immediate:
      'メンバーの追加と解除はすぐに反映され、未保存の権限の変更には影響しません。',
  },
  keyPermissions: {
    missing: '自分にない権限：{{actions}}',
    quick: 'クイック設定',
    template: 'テンプレートから選択…',
    readOnly: '読み取り専用',
    everything: '自分ができるすべての操作',
    clear: 'クリア',
    hiddenSummary:
      'API キーには、ページアクセスと、{{count}}カテゴリにあるユーザー本人限定の操作を付与できないため、これらの権限は表示していません。',
    hiddenPagesOnly:
      'API キーにはページアクセスを付与できないため、ページの権限は表示していません。要注意や高リスクの操作は自動では選択されません。キーに必要なものを1つずつオンにしてください。',
    hiddenShow: '非表示の権限を見る',
    hiddenHide: '隠す',
    hiddenPages: 'すべてのページアクセス',
    selectedRecords: '指定したレコード',
    recordsChosen: '選択したレコード：{{count}}件',
  },
  permissionEditor: {
    savedScope: '保存済みの範囲',
    menusTab: 'ページアクセス',
    objectsTab: '業務操作',
    settingsTab: 'システム設定',
    noMenus: 'ページがありません',
    openView: '「{{action}}」をオンにする',
    opensWith: '「{{action}}」がオンのとき表示',
    objects: '操作',
    search: 'オブジェクトまたは操作を検索',
    clearSearch: '検索をクリア',
    noResults: '該当するオブジェクトまたは操作がありません',
    empty:
      'このアプリケーションには、まだ操作が定義されていません。「顧客の表示」などの操作は業務機能の開発時に定義され、ここに表示されます。表示された操作は、オンにしてデータ範囲を選べます。',
    objectColumn: 'モジュール',
    operationsColumn: '操作',
    otherGroup: 'その他',
    selectObject: '{{object}}のすべての操作',
    selectGroup: '{{group}}のすべての操作',
    selectAll: 'すべての操作',
    quickAllHint: '設定可能なすべての操作をオンまたはオフにします',
    sameAsViewShort: '「表示」と同じ',
    objectsHint:
      'ページにチェックを付けると、自動でオンにできる既定の操作にもチェックが付きます。権限の変更は、保存した後に反映されます。タグをクリックするとデータ範囲を調整できます。破線のタグは「表示」と同じ範囲で、「表示」を変更すると一緒に変わります。',
    onlyEnabled: 'オンの操作のみ表示',
    sameAsView: '「表示」と同じ（{{scope}}）',
    sameAsObjectView: '{{object}}の「表示」と同じ（{{scope}}）',
    needsView: '{{object}}の「表示」が必要',
    scopeFor: '{{action}}のデータ範囲',
    scopeForSlot: '{{action}}：{{scope}}',
    managed: 'アプリケーションが管理',
    unrestrictedTitle: 'すべての権限（制限なし）',
    unrestrictedDescription:
      'このロールには、今後追加される権限も含め、すべての権限があります。権限は読み取り専用です。',
    confirmDisable_one:
      '{{actions}}をオフにすると、これを必要とする{{dependents}}もオフになります。',
    confirmDisable_other:
      '{{actions}}をオフにすると、これを必要とする{{dependents}}もオフになります。',
    confirm: 'オフにする',
    confirmDisableTitle: '関連する操作もオフにしますか？',
    confirmRisky: '「{{action}}」は高リスクの操作です。',
    confirmRiskyMany:
      'これにより {{count}} 件の高リスクの操作がオンになります：{{actions}}。',
    confirmRiskyTitle: '高リスクの操作をオンにしますか？',
    confirmRiskyAction: 'オンにする',
    dismiss: '閉じる',
    noticeScopeReset_one:
      '{{actions}}の範囲を「表示」の範囲（{{view}}）までに制限しました。後で「表示」の範囲を広げても、この範囲は広がりません。',
    noticeScopeReset_other:
      '{{actions}}の範囲を「表示」の範囲（{{view}}）までに制限しました。後で「表示」の範囲を広げても、この範囲は広がりません。',
    noticeAutoEnabled: '必要な{{actions}}も同時にオンにしました。',
    noticeStaysOff_one: '{{actions}}はオフのままです。',
    noticeStaysOff_other: '{{actions}}はオフのままです。',
    noticeTurnOnFirst_one:
      '先に{{actions}}をオンにしてください。自動ではオンになりません。',
    noticeTurnOnFirst_other:
      '先に{{actions}}をオンにしてください。自動ではオンになりません。',
    noticeManagedRequirement_one:
      '{{actions}}はアプリケーションが管理しているため、ここではオンにできません。',
    noticeManagedRequirement_other:
      '{{actions}}はアプリケーションが管理しているため、ここではオンにできません。',
    noticeManagedDependent_one:
      'オフにできませんでした。アプリケーションが管理する{{actions}}で必要な操作です。',
    noticeManagedDependent_other:
      'オフにできませんでした。アプリケーションが管理する{{actions}}で必要な操作です。',
    opensEmpty: '開いても空',
    defaultsAdded: '{{actions}}も既定の範囲で許可しました。',
    adjustOperations: '操作を調整',
    usedOn: '使用ページ：{{pages}}',
    notOnPage: '使用するページなし',
    missingPage:
      'このロールは{{pages}}を開けません。これらの操作は、ほかのページまたは API からのみ使用できます。',
    sensitive: '要注意',
    highRisk: '高リスク',
    settingsPageColumn: 'モジュール',
    settingsEntryColumn: 'ページを開く',
    settingsActionsColumn: '操作',
    enterPage: 'ページを開く',
    searchSettings: '設定ページまたは操作を検索',
    settingsVisible: 'システム設定で表示されるページ：{{pages}}。',
    settingsNoneVisible:
      'このロールには、システム設定のページが表示されません。表示するには「ページを開く」をオンにしてください。',
    settingsPagesOpen: '公開中 {{visible}} / {{total}} ページ',
    publicPage: '全員',
    searchPages: 'ページを検索',
    onlyChecked: 'チェック済みのみ',
    noMatchingPages: '該当するページがありません',
    toggleGroup: '{{group}}の表示を切り替え',
    usedOnLabel: '使用ページ',
    pageOpens: 'このロールはこのページを開けます',
    pageClosed: 'このロールはこのページを開けません',
    humanOnly: '本人のみ',
    lapsed: '効力なし',
    quoted: '「{{text}}」',
    filterAll: 'すべて',
    filterEnabled: 'オン',
    filterRisky: '高リスク / 要注意',
    filterWarnings: '警告',
    searchTab: 'このタブ内を検索',
    undo: '元に戻す',
    showIds: '権限 ID を表示',
    noSettingsPageEntry: '専用ページなし',
    pageNotOpen: '操作はオンですが、このロールはページを開けません。',
    openPage: 'ページを許可',
    pageMissingView:
      'ページは開けますが、一覧のデータを表示する権限がないため、空のページになります。',
    noPageNeeded: 'ページの許可は不要',
    turnedOff: '{{actions}}をオフにしました。',
    turnedOffWith:
      '{{actions}}と、これを必要とする{{dependents}}をオフにしました。',
    lapsedHeading: '現在は使えない権限',
    lapsedHint:
      'アプリケーションで廃止された操作に対する権限です。効力はありません。不要な権限を整理するには、削除してください。',
    removeLapsed: '削除',
  },
};

export default settings;
