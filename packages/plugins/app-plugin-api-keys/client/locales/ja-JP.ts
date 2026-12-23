import auditLabels from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...auditLabels,
  navigation: {
    personal: '個人 API キー',
    system: 'API キー',
  },
  permissions: {
    apiKeys: 'API キー',
    personalApiKeys: '個人 API キー',
    read: 'システムキー、メンバーのキー、キーのルールを表示',
    manage: 'システムキーの管理、メンバーのキーの失効、ルールの編集',
    create: '個人 API キーを作成',
  },
  templates: {
    readOnly: '読み取り専用',
  },
  common: {
    sameAsMe: '自分と同じ',
    custom: 'カスタム',
    never: '無期限',
    neverUsed: '未使用',
    expired: '期限切れ',
    disabled: '無効',
    daysLeft_one: '残り {{count}} 日',
    daysLeft_other: '残り {{count}} 日',
    expiresSoon_one: 'あと {{count}} 日で期限切れ',
    expiresSoon_other: 'あと {{count}} 日で期限切れ',
    createdOn: '{{date}} に作成',
    permissionsCount_one: '権限 {{count}} 件',
    permissionsCount_other: '権限 {{count}} 件',
    objectsCount_one: '/ オブジェクト {{count}} 件',
    objectsCount_other: '/ オブジェクト {{count}} 件',
    recordsLimited_one: '選択したレコード {{count}} 件',
    recordsLimited_other: '選択したレコード {{count}} 件',
    cancel: 'キャンセル',
    done: '完了',
    copy: 'コピー',
    copied: 'コピーしました',
    copyFailed:
      'コピーできませんでした。テキストを選択して手動でコピーしてください。',
    loadFailed: '読み込めませんでした。もう一度お試しください。',
    retry: '再試行',
    notFound: 'このキーは存在しないか、あなたのものではありません。',
  },
  personal: {
    title: '個人 API キー',
    description:
      '個人キーはあなた本人として動作し、あなたの権限を超えることはありません。チームを離れるか、アカウントが無効になると使えなくなります。長期間の連携にはシステムキーを使用してください。',
    myKeys: '個人キー',
    count_one: '{{count}} 件',
    count_other: '{{count}} 件',
    newKey: '新しい個人キー',
    empty: 'API キーはまだありません。',
    emptyCannotCreate:
      'API キーはありません。あなたのロールではキーを作成できません。',
    cannotCreate:
      'あなたのロールではキーを作成できません。既存のキーの表示と失効は引き続き行えます。',
    columns: {
      name: '名前',
      scope: '実行できる操作',
      expiry: '有効期限',
      lastUsed: '最終使用',
    },
    rotate: 'ローテーション',
    revoke: '失効',
    open: '開く',
    reminderSameAsMe:
      '「{{name}}」の権限はあなたと同じです。漏えいすると、アカウントを含めて第三者があなたとして操作できます。信頼できるローカルスクリプトで必要な場合を除き、失効させてください。',
    reminderIdle:
      '「{{name}}」は {{days}} 日間使用されていません。不要な場合は失効させてください。',
    revokeTitle: '「{{name}}」を失効させますか？',
    revokeDescription:
      'このキーを使用しているものはすぐに動作しなくなります。この操作は元に戻せません。',
    revoked: 'キーを失効させました',
    revokeFailed: 'キーを失効できませんでした。',
    rotateTitle: '「{{name}}」をローテーションしますか？',
    rotateDescription:
      'キーに新しい値が発行され、古い値はすぐに使えなくなります。名前、権限、有効期間は変わりません。',
    rotateFailed: 'キーをローテーションできませんでした。',
    rotated: '「{{name}}」の新しい値',
  },
  system: {
    title: 'API キー',
    refresh: '更新',
    description:
      'システムキー、メンバーのキーの確認、キーのルールを管理します。自分として API を呼び出す場合は「個人 API キー」を使用してください。',
    descriptionWithLink:
      'システムキー、メンバーのキーの確認、キーのルールを管理します。自分として API を呼び出す場合は{{link}}を使用してください。',
    tabs: {
      system: 'システムキー',
    },
    personalKeys: '個人 API キー',
    more: 'その他の操作',
    memberReview: 'メンバーのキーの確認',
    keyRules: 'キーのルール',
    newKey: '新しいシステムキー',
    search: 'キーを検索',
    clearSearch: '検索をクリア',
    empty: 'システムキーはまだありません。',
    columns: {
      status: 'ステータス',
    },
    ownedBy: '担当者：{{name}}',
    noOwner: '担当者なし',
    managedTag: '管理対象 · {{title}}',
    statusEnabled: '有効',
    enable: '有効化',
    disable: '無効化',
    enabled: 'キーを有効にしました',
    disabled: 'キーを無効にしました',
    delete: '削除',
    deleted: 'キーを削除しました',
    failed: '変更を保存できませんでした。',
    disableTitle: '「{{name}}」を無効にしますか？',
    disableDescription:
      '再び有効にするまで、このキーによる呼び出しはすぐに失敗するようになります。権限と変更履歴は残ります。',
    disableManaged:
      'このキーによる呼び出しはすぐに失敗するようになり、無効にしたことが {{title}} に通知されます。',
    deleteTitle: '「{{name}}」を削除しますか？',
    deleteDescription:
      'キーと、そのサービスアカウントおよび権限が削除されます。このキーを使用しているものは動作しなくなります。この操作は元に戻せません。',
    deleteManaged:
      'キーと、そのサービスアカウントおよび権限が削除され、{{title}} に通知されます。この操作は元に戻せません。',
    create: {
      title: '新しいシステムキー',
      breadcrumb: '新しいシステムキー',
      namePlaceholder: '例：ERP 同期',
      descriptionPlaceholder: '任意：呼び出し元と用途',
      owner: '担当者',
      ownerHint:
        '期限切れのリマインダーとキーに関する通知を受け取ります。キーは担当者として動作するわけではなく、担当者が離れても引き続き使えます。',
      expiryHint:
        '期限が切れる前にローテーションしてください。ローテーションしても識別情報と権限は変わりません。',
      dataRules:
        'レコードは「すべて」または「選択したレコード」のみ指定できます。システムキーはメンバーではないため、「自分の」など本人を基準とするレコードは対象外です。制限ルールは適用されます。',
    },
    created: {
      title: 'システムキーを作成しました',
      identity: '専用のサービスアカウント',
    },
    detail: {
      breadcrumb: 'システムキー',
      edit: '編集',
      check: '権限チェック',
      permissions: '権限',
      activity: '変更履歴',
      save: '保存',
      saved: '権限を保存しました',
      discard: '変更を破棄',
      saveHint:
        '変更は保存後すぐに反映されます。変更前後の権限は「変更履歴」で確認できます。',
      managed:
        '{{title}} が管理しています。権限の変更とローテーションは管理元で行います。ここでは表示、無効化、削除ができます。',
      rotateDescription:
        'キーに新しい値が発行され、古い値はすぐに使えなくなります。識別情報、名前、権限、変更履歴は変わりません。',
    },
    activity: {
      create: '作成',
      update: '編集',
      permissions: '権限を変更',
      rotate: 'ローテーション',
      disable: '無効化',
      enable: '有効化',
      delete: '削除',
      adopt: 'インポート',
      system: 'システム',
      before: '変更前',
      after: '変更後',
      nothing: 'なし',
      showAll: 'すべての変更を表示',
      collapse: '折りたたむ',
      more: 'ほか {{count}} 件',
      summary: '変更前 {{before}} 件 · 変更後 {{after}} 件',
      addedCount: '追加 {{count}} 件',
      removedCount: '削除 {{count}} 件',
      changedCount: '変更 {{count}} 件',
      expiryDays_one: '有効期間 {{count}} 日',
      expiryDays_other: '有効期間 {{count}} 日',
      expiryNever: '無期限',
      initialPermissions: '初期権限',
      nameChanged: '名前：{{before}} → {{after}}',
      descriptionChanged: '説明：{{before}} → {{after}}',
      ownerAssigned: '担当者を設定',
      ownerRemoved: '担当者を削除',
      ownerReassigned: '担当者を変更',
      rotatedPrefix: '新しいキーのプレフィックス：',
      disabledIdle: '{{days}} 日間使用されなかったため自動的に無効化',
    },
  },
  members: {
    hint: '全メンバーの個人キーについて、権限の概要と最終使用日時を確認できます。管理権限を持つユーザーはキーを失効できます。キーの値は表示されず、権限は変更できません。',
    inheritsMember: 'メンバーの権限を継承',
    search: 'キーまたはメンバーを検索',
    filter: '表示',
    filters: {
      all: 'すべて',
      sameAsMember: 'メンバーの権限を継承',
      idle: '{{count}} 日間未使用',
    },
    reset: 'リセット',
    columns: {
      member: 'メンバー',
    },
    empty: '該当するキーがありません。',
    previous: '前へ',
    next: '次へ',
    revokeTitle: '{{member}} の「{{name}}」を失効させますか？',
    revokeDescription:
      'このキーを使用しているものはすぐに動作しなくなり、{{member}} も復元できません。この操作は元に戻せません。',
    revoked: 'キーを失効させました',
  },
  rules: {
    newKeysOnly:
      'ルールは今後作成またはローテーションするキーにのみ適用されます。既存のキーの有効期限は変わりません。',
    whoMay: 'ロールと権限へ移動',
    sameAsMe: {
      title: '個人キーの権限',
      description:
        'オンにすると、メンバーは「自分と同じ」個人キーを作成でき、そのキーを持つ人は所有者としてサインインできる可能性があります。オフにすると、新しい個人キーごとに権限を選択する必要があります。',
      allow: '自分のすべての権限を持つキーの作成をメンバーに許可する',
    },
    maxDays: {
      title: '個人キーの最長有効期間',
      description:
        '権限を選択した個人キーは、この期間を超えて有効にできません。',
    },
    defaultDays: {
      title: '新しい個人キーの既定の有効期間',
      description: 'メンバーがキーを作成するときの有効期限の初期値です。',
    },
    idle: {
      title: '未使用のキーを無効にするまでの期間',
      description:
        '今後作成またはローテーションする個人キーとシステムキーに適用されます。既存のキーには以前のルールが引き続き適用されます。無効にする 1 週間前に所有者または担当者に通知されます。',
      off: 'オフ',
    },
    noLimit: '制限なし',
    readOnly:
      'ルールを変更できるのは、システムキーを管理できるユーザーだけです。',
    saved: 'ルールを保存しました',
    restored: 'ルールを元に戻しました',
    failed: 'ルールを保存できませんでした。',
    allowed: '許可',
    notAllowed: '許可しない',
    sourceLabel: '設定元：',
    source: {
      default: '既定値',
      config: 'config.yml',
      environment: '環境変数',
      store: 'この画面で保存',
      code: 'アプリケーションコード',
    },
    reason: {
      environment: 'このルールを変更するには {{name}} を変更してください。',
      locked: 'デプロイでロックされています（config.locked）。',
      notWritable:
        'デプロイで設定されています。config.yml で変更してください。',
    },
    restoreConfig: 'config.yml の値に戻す（{{value}}）',
    restoreDefault: '既定値に戻す（{{value}}）',
    storeDisabled:
      'このアプリケーションは実行中に設定を保存しません（config.store.type: none）。config.yml または API_KEYS_* 環境変数でルールを変更し、再起動してください。',
    shadowed: '保存しましたが、環境変数の値が引き続き使われます：{{names}}。',
    errors: {
      conflict:
        '他のユーザーが先に設定を変更しました。最新のルールを読み込みました。確認してからもう一度保存してください。',
      conflictPending:
        '他のユーザーが先に設定を変更しましたが、このサーバーはまだその変更を読み込んでいません。変更内容は保持されています。しばらくしてからもう一度保存してください。',
      readOnly: 'このアプリケーションは実行中にルールを保存できません。',
      locked: '変更したルールはデプロイでロックされています。',
      invalid:
        '範囲外のルールがあります。値を確認してもう一度保存してください。',
      forbidden: 'ルールを変更する権限がありません。',
      failed: 'ルールを保存できませんでした。',
    },
    leave: {
      title: '保存していない変更を破棄しますか？',
      description: 'キーのルールへの変更は保存されていません。',
      keep: '編集を続ける',
      discard: '変更を破棄',
    },
  },
  check: {
    systemKey: 'システムキー',
    personalKey: '個人キー',
    systemIdentity: 'システムキー',
    search: '検索',
    change: '変更',
    none: '見つかりませんでした。',
    loadMore: 'さらに読み込む（{{shown}} / {{total}}）',
    loading: '読み込み中…',
  },
  create: {
    title: '新しい個人キー',
    breadcrumb: '新しい個人キー',
    name: '名前',
    namePlaceholder: '例：レポート同期',
    description: '説明',
    descriptionPlaceholder: '任意：使用するマシンやパイプライン',
    scope: '権限',
    custom: 'カスタム（推奨）',
    customHint:
      '現在の権限から選択します。作成後は変更できません。機密および高リスクの操作は個別に選択してください。',
    sameAsMe: '自分と同じ',
    highRisk: '高リスク',
    sameAsMeHint:
      'あなたのロールが API で許可するすべての操作を実行でき、ロールの変更にも追従します。',
    sameAsMeKeeps:
      '機密および高リスクの操作を含め、あなたのロールが許可するすべての API 操作が含まれます。データルールもすべて適用されます。',
    sameAsMeNever:
      'ページアクセスと、ブラウザーでのデバイスコードの承認は含まれません。',
    sameAsMeOff:
      '管理者が無効にしています。個人キーには権限を明示的に指定する必要があります。このオプションが必要な場合は管理者に連絡してください。',
    sameAsMeOffManager:
      '無効になっています。個人キーには権限を明示的に指定する必要があります。有効にするには、「システム設定 → API キー → キーのルール」で「自分のすべての権限を持つキーの作成をメンバーに許可する」をオンにしてください。',
    goToKeyRules: 'キーのルールへ移動',
    sameAsMeWarning:
      '自分と同じ権限を持つキーからはサインイン状態を取得できます。漏えいするとアカウントが乗っ取られ、今後あなたに付与される権限もキーに追加されます。自分のマシンにある信頼できるスクリプトでのみ使用してください。',
    expiry: '有効期限',
    days: '{{count}} 日',
    never: '無期限',
    neverDiscouraged: '無期限は推奨されません。',
    maxDays: '管理者が許可する最長期間は {{count}} 日です。',
    template: 'テンプレートから開始…',
    quick: 'クイック設定',
    everything: '自分が実行できるすべて',
    readOnly: '読み取り専用',
    clear: '選択を解除',
    dataRules:
      'キーが最終的に表示できるレコードは、あなた本人と同じように、データルール（既定のアクセス、共有ルール、制限ルール）にも左右されます。',
    records: 'レコード：',
    allRecords: 'すべて',
    selectedRecords_one: '{{count}} 件選択済み',
    selectedRecords_other: '{{count}} 件選択済み',
    noneSelected: '未選択',
    pickRecords: '一部のレコードに限定',
    moreRecords: 'さらに表示',
    searchRecords: '検索',
    noRecords: '選択できるレコードがありません。',
    useAll: 'すべてのレコード',
    nothingSelected: '権限を 1 つ以上選択してください。',
    pickRequired: '「{{name}}」のレコードを選択してください。',
    submit: 'キーを作成',
    submitting: '作成中…',
    failed: 'キーを作成できませんでした。',
    errors: {
      API_KEY_CREATION_FORBIDDEN: 'あなたのロールではキーを作成できません。',
      SAME_AS_ME_DISABLED:
        '自分と同じ権限を持つキーは無効になっています。キーが実行できる操作を選択してください。',
      KEY_SCOPE_EXCEEDS_YOURS:
        'キーの権限が現在のあなたの権限を超えています。再読み込みして選択し直してください。',
      KEY_ACTION_HUMAN_ONLY: '人だけが実行できる操作が含まれています。',
      EXPIRY_REQUIRED: 'キーの有効期限を選択してください。',
      INVALID_EXPIRY: '管理者が許可する有効期限を選択してください。',
      NAME_REQUIRED: '名前を入力してください。',
      INVALID_NAME: 'キーの名前は 100 文字以内で入力してください。',
      EMPTY_SCOPE: '権限を 1 つ以上選択してください。',
      SYSTEM_KEY_SCOPE:
        'システムキーは特定のメンバーとして動作しません。本人を基準とするレコードではなく、すべてのレコードまたは選択したレコードを指定してください。',
      INVALID_OWNER: '担当者には有効なメンバーを選択してください。',
      SYSTEM_KEY_MANAGED:
        'このキーは別の場所で管理されています。権限の変更とローテーションは管理元で行ってください。',
    },
  },
  created: {
    title: 'キーを作成しました',
    onceOnly:
      'キーが表示されるのは今回だけです。今すぐコピーしてください。この画面を離れると再表示できず、ローテーションのみ可能です。',
    secret: 'キー',
    name: '名前',
    identity: '動作主体',
    you: 'あなた（{{name}}）',
    expires: '有効期限',
    example: '試してみる',
    done: '保存しました',
  },
  detail: {
    breadcrumb: 'キー',
    key: 'キー',
    expires: '有効期限',
    lastUsed: '最終使用',
    description: '説明',
    what: '実行できる操作',
    sameAsMe:
      'このキーは、機密および高リスクの操作を含め、あなたのロールが許可するすべての API 操作を実行できます。今後付与される権限も含まれ、あなたと同じデータルールが適用されます。ページアクセスと、ブラウザーでのデバイスコードの承認は含まれません。',
    lapsed_one:
      '{{count}} 件の権限が使えなくなりました。あなたがその権限を失ったため、キーからも失われています。再び付与されると元に戻ります。',
    lapsed_other:
      '{{count}} 件の権限が使えなくなりました。あなたがその権限を失ったため、キーからも失われています。再び付与されると元に戻ります。',
    fixed:
      '個人キーの権限は変更できません。権限を増やすには、新しいキーを作成してこのキーを失効させてください。',
    records: 'レコード：{{records}}',
  },
};

export default jaJP;
