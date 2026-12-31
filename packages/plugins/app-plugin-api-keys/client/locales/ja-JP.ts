import auditLabels from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...auditLabels,
  reminderTemplates: {
    expiry: '期限が近い API キー',
    idle: '未使用の API キー',
    expiring: 'キーの有効期限が近づいています。',
    disabling: '未使用のキーがまもなく無効になります。',
    owner: 'キーの所有者。',
    rule: '所有者には必ずアプリ内で通知します。',
    language: '所有者の優先言語を使用します。',
    name: 'キー名',
    date: '有効期限',
    disable: '無効化日',
  },
  navigation: {
    personal: '個人 API キー',
    system: 'API キー',
  },
  permissions: {
    apiKeys: 'API キー',
    personalApiKeys: '個人 API キー',
    read: 'キーを表示',
    readDescription: 'システムキー、メンバーのキー、キーのルールの表示',
    manage: 'キーを管理',
    manageDescription: 'システムキーの管理、メンバーのキーの失効、ルールの変更',
    create: '個人キーを作成',
    createDescription: 'メンバー自身の個人 API キーを作成できます',
  },
  templates: {
    readOnly: '読み取り専用',
  },
  common: {
    sameAsMe: '自分と同じ権限',
    custom: 'カスタム',
    never: '無期限',
    neverUsed: '未使用',
    expired: '期限切れ',
    disabled: '無効',
    daysLeft_one: '残り{{count}}日',
    daysLeft_other: '残り{{count}}日',
    expiresSoon_one: 'あと{{count}}日で期限切れ',
    expiresSoon_other: 'あと{{count}}日で期限切れ',
    createdOn: '作成日：{{date}}',
    permissionsCount_one: '権限{{count}}件',
    permissionsCount_other: '権限{{count}}件',
    objectsCount_one: '· 対象{{count}}個',
    objectsCount_other: '· 対象{{count}}個',
    recordsLimited_one: '指定レコード{{count}}件',
    recordsLimited_other: '指定レコード{{count}}件',
    cancel: 'キャンセル',
    done: '完了',
    copy: 'コピー',
    copied: 'コピーしました',
    copyFailed:
      'コピーできませんでした。テキストを選択して手動でコピーしてください。',
    loadFailed: '読み込めませんでした。もう一度お試しください。',
    retry: '再試行',
    notFound: 'このキーは存在しないか、自分のキーではありません。',
    signedOut: 'セッションの有効期限が切れました',
    signedOutHint: 'キーを表示するには、もう一度サインインしてください。',
    forbidden: 'アクセス権限がありません',
    forbiddenHint:
      'これらのキーを表示する権限がありません。管理者に連絡してください。',
  },
  personal: {
    title: '個人 API キー',
    description:
      '個人キーは本人として動作し、本人の権限を超えることはありません。チームを離れるか、アカウントが無効になると使えなくなります。長期間運用する連携には、システムキーを使用してください。',
    myKeys: '個人キー',
    count_one: '{{count}}個',
    count_other: '{{count}}個',
    newKey: '個人キーを作成',
    empty: 'API キーはまだありません',
    emptyCannotCreate: '現在のロールではキーを作成できません。',
    cannotCreate:
      '現在のロールではキーを作成できません。既存のキーの表示と失効はできます。',
    columns: {
      name: '名前',
      scope: '許可内容',
      expiry: '有効期限',
      lastUsed: '最終使用',
    },
    rotate: 'ローテーション',
    revoke: '失効させる',
    open: '開く',
    reminderSameAsMe:
      '“{{name}}”：このキーを持つ人は、今後付与される権限も含め、あなたのすべての権限で API を呼び出せます。キーを使ったサインインやアカウント管理はできません。不要になったら失効させてください。',
    reminderIdle:
      '「{{name}}」は{{days}}日間使用されていません。不要な場合は失効させてください。',
    revokeTitle: '「{{name}}」を失効させますか？',
    revokeDescription:
      'このキーを使っている連携はすぐに動作しなくなります。この操作は元に戻せません。',
    revoked: 'キーを失効させました',
    revokeFailed: 'キーを失効させられませんでした。',
    rotateTitle: '「{{name}}」をローテーションしますか？',
    rotateDescription:
      '新しい値が発行され、古い値はすぐに使えなくなります。名前と権限は変わりません。有効期間はこの時点から数え直され、現在の上限によって短くなる場合があります。',
    rotateFailed: 'キーをローテーションできませんでした。',
    rotated: '「{{name}}」の新しい値',
    emptyHint:
      '作成すると、スクリプトやツールから自分として API を呼び出せます。',
  },
  system: {
    title: 'API キー',
    refresh: '再読み込み',
    description:
      'システムキー、メンバーのキー、キーのルールを管理します。本人として API を呼び出す場合は、個人 API キーを使用してください。',
    descriptionWithLink:
      'システムキー、メンバーのキー、キーのルールを管理します。本人として API を呼び出す場合は、{{link}}を使用してください。',
    tabs: {
      system: 'システムキー',
    },
    personalKeys: '個人 API キー',
    more: 'その他の操作',
    memberReview: 'メンバーのキーを確認',
    keyRules: 'キーのルール',
    newKey: 'システムキーを作成',
    search: 'キーを検索',
    clearSearch: '検索をクリア',
    empty: 'システムキーはまだありません',
    columns: {
      status: '状態',
    },
    ownedBy: '担当者：{{name}}',
    noOwner: '担当者なし',
    managedTag: '外部管理 · {{title}}',
    statusEnabled: '有効',
    enable: '有効にする',
    disable: '無効にする',
    enabled: 'キーを有効にしました',
    disabled: 'キーを無効にしました',
    delete: '削除',
    deleted: 'キーを削除しました',
    failed: '変更を保存できませんでした。',
    disableTitle: '「{{name}}」を無効にしますか？',
    disableDescription:
      '再び有効にするまで、このキーでの呼び出しはすべて失敗します。権限と変更履歴は残ります。',
    disableManaged:
      'このキーでの呼び出しはすぐに失敗するようになり、無効にしたことが{{title}}に通知されます。',
    deleteTitle: '「{{name}}」を削除しますか？',
    deleteDescription:
      'キーとそのサービスアカウント、権限を削除します。このキーを使っている連携は動作しなくなります。この操作は元に戻せません。',
    deleteManaged:
      'キーとそのサービスアカウント、権限を削除し、{{title}}に通知します。この操作は元に戻せません。',
    create: {
      title: 'システムキーを作成',
      breadcrumb: 'システムキーを作成',
      namePlaceholder: '例：ERP 連携',
      descriptionPlaceholder: '任意：呼び出し元と用途',
      owner: '担当者',
      ownerHint:
        'キーの有効期限や状態に関する通知を受け取ります。キーは担当者として動作するわけではなく、担当者がチームを離れても引き続き使えます。',
      expiryHint:
        '有効期限が切れる前にローテーションしてください。サービスアカウントと権限はそのまま引き継がれます。',
      dataRules:
        '指定できるのは、すべてのレコードか、選んだレコードだけです。システムキーはメンバーではないため、「自分の」など本人を基準とする範囲は使えません。制限ルールは適用されます。',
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
        '変更は保存するとすぐに反映されます。変更前後の権限は「変更履歴」で確認できます。',
      managed:
        '{{title}}が管理しているため、権限の変更とローテーションは管理元で行います。ここでは表示、無効化、削除ができます。',
      rotateDescription:
        '新しい値が発行され、古い値はすぐに使えなくなります。サービスアカウント、名前、権限、変更履歴は変わりません。',
    },
    activity: {
      create: '作成',
      update: '編集',
      permissions: '権限を変更',
      rotate: 'ローテーション',
      disable: '無効化',
      enable: '有効化',
      delete: '削除',
      adopt: '取り込み',
      system: 'システム',
      before: '変更前',
      after: '変更後',
      nothing: 'なし',
      showAll: 'すべての変更を表示',
      collapse: '折りたたむ',
      more: 'ほか{{count}}件',
      summary: '変更前{{before}}件 · 変更後{{after}}件',
      addedCount: '追加{{count}}件',
      removedCount: '削除{{count}}件',
      changedCount: '変更{{count}}件',
      expiryDays_one: '有効期間：{{count}}日',
      expiryDays_other: '有効期間：{{count}}日',
      expiryNever: '無期限',
      initialPermissions: '初期の権限',
      nameChanged: '名前：{{before}} → {{after}}',
      descriptionChanged: '説明：{{before}} → {{after}}',
      ownerAssigned: '担当者を設定',
      ownerRemoved: '担当者を解除',
      ownerReassigned: '担当者を変更',
      rotatedPrefix: '新しいキーの先頭文字列：',
      disabledIdle: '{{days}}日間使用されなかったため自動的に無効化',
    },
    emptyHint:
      '作成すると、連携システムが個人アカウントを使わずに API を呼び出せます。',
  },
  members: {
    hint: '全メンバーの個人キーについて、権限の概要と最終使用日時を確認できます。管理権限があればキーを失効させることもできます。キーの値は表示されず、権限は変更できません。',
    inheritsMember: 'メンバーと同じ権限',
    search: 'キーまたはメンバーを検索',
    filter: '表示対象',
    filters: {
      all: 'すべて',
      sameAsMember: 'メンバーと同じ権限',
      idle: '{{count}}日間未使用',
    },
    reset: 'リセット',
    columns: {
      member: 'メンバー',
    },
    empty: 'メンバーのキーはまだありません',
    previous: '前へ',
    next: '次へ',
    revokeTitle: '{{member}}の「{{name}}」を失効させますか？',
    revokeDescription:
      'このキーを使っている連携はすぐに動作しなくなります。{{member}}も元に戻すことはできません。',
    revoked: 'キーを失効させました',
    emptyHint: 'メンバーが作成した個人キーがここに表示され、確認できます。',
  },
  rules: {
    newKeysOnly:
      'ルールは、今後作成またはローテーションするキーにのみ適用されます。既存のキーの有効期限は変わりません。',
    whoMay: '「ロールと権限」を開く',
    sameAsMe: {
      title: '個人キーの権限',
      description:
        'オンにすると、メンバーは「自分と同じ権限」の個人キーを作成できます。このキーを持つ人は所有者のすべての権限で API を呼び出せますが、キーを使ってサインインしたりアカウントを管理したりすることはできません。オフにすると、新しい個人キーには権限の選択が必要です。',
      allow: '本人の権限をすべて持つキーの作成をメンバーに許可する',
    },
    maxDays: {
      title: '個人キーの最長有効期間',
      description:
        '権限を選択して作成する個人キーは、この期間を超えられません。',
    },
    defaultDays: {
      title: '新しい個人キーの既定の有効期間',
      description: 'メンバーがキーを作成するときの初期値です。',
    },
    idle: {
      title: '未使用のキーを無効にするまでの期間',
      description:
        '今後作成またはローテーションする個人キーとシステムキーに適用されます。既存のキーには、以前のルールが適用されます。無効にする1週間前に所有者または担当者へ通知します。',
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
      locked: 'デプロイ設定で変更が禁止されています（config.locked）。',
      notWritable:
        'デプロイ時に設定されています。config.yml で変更してください。',
    },
    restoreConfig: 'config.yml の値に戻す（{{value}}）',
    restoreDefault: '既定値に戻す（{{value}}）',
    storeDisabled:
      'このアプリケーションでは、実行中に設定を保存できません（config.store.type: none）。config.yml または環境変数 API_KEYS_* でルールを変更し、再起動してください。',
    shadowed: '保存しましたが、環境変数の値が引き続き使われます：{{names}}。',
    errors: {
      conflict:
        '先にほかのユーザーが設定を変更しました。最新のルールを読み込んだので、確認してからもう一度保存してください。',
      conflictPending:
        '先にほかのユーザーが設定を変更しましたが、このサーバーにはまだ反映されていません。変更内容は残っています。しばらくしてからもう一度保存してください。',
      readOnly: 'このアプリケーションでは、実行中にルールを保存できません。',
      locked: '変更したルールは、デプロイ設定で変更が禁止されています。',
      invalid: '範囲外の値があります。値を確認して、もう一度保存してください。',
      forbidden: 'ルールを変更する権限がありません。',
      failed: 'ルールを保存できませんでした。',
    },
    leave: {
      title: '未保存の変更を破棄しますか？',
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
    none: '見つかりませんでした',
    loadMore: 'さらに読み込む（{{shown}} / {{total}}件）',
    loading: '読み込み中…',
  },
  create: {
    title: '個人キーを作成',
    breadcrumb: '個人キーを作成',
    name: '名前',
    namePlaceholder: '例：レポート連携',
    description: '説明',
    descriptionPlaceholder: '任意：使用するマシンやパイプライン',
    scope: '権限',
    custom: 'カスタム（推奨）',
    customHint:
      '自分の現在の権限から選びます。作成後は変更できません。要注意や高リスクの操作は、必要なものを自分で選択してください。',
    sameAsMe: '自分と同じ権限',
    highRisk: '高リスク',
    sameAsMeHint:
      '自分のロールで許可された操作を、API からすべて実行できます。ロールが変わると、キーの権限も変わります。',
    sameAsMeKeeps:
      '自分のロールで許可された API の操作は、要注意や高リスクのものも含めてすべて実行できます。データルールもすべて自分と同じように適用されます。',
    sameAsMeNever:
      'ページアクセスと、ブラウザーでのデバイスコードの承認は含まれません。',
    sameAsMeOff:
      '管理者がこの選択肢を無効にしているため、個人キーには権限の指定が必要です。使用したい場合は、管理者にお問い合わせください。',
    sameAsMeOffManager:
      '無効になっているため、個人キーには権限の指定が必要です。有効にするには、「システム設定 → API キー → キーのルール」で「本人の権限をすべて持つキーの作成をメンバーに許可する」をオンにしてください。',
    goToKeyRules: '「キーのルール」を開く',
    sameAsMeWarning:
      'このキーを持つ人は、今後付与される権限も含め、あなたのすべての権限で API を呼び出せます。キーを使ったサインインやアカウント管理はできません。自分の端末上の信頼できるスクリプトでのみ使用してください。',
    expiry: '有効期間',
    days_one: '{{count}}日',
    days_other: '{{count}}日',
    never: '無期限',
    neverDiscouraged: '無期限は推奨されません。',
    maxDays_one: '管理者が許可している期間は最長{{count}}日です。',
    maxDays_other: '管理者が許可している期間は最長{{count}}日です。',
    template: 'テンプレートから選択…',
    quick: 'クイック設定',
    everything: '自分ができるすべての操作',
    readOnly: '読み取り専用',
    clear: 'クリア',
    dataRules:
      'キーで実際に閲覧できるレコードには、本人と同じデータルール（既定のアクセス範囲、共有ルール、制限ルール）も適用されます。',
    records: 'レコード：',
    allRecords: 'すべて',
    selectedRecords_one: '{{count}}件を選択',
    selectedRecords_other: '{{count}}件を選択',
    noneSelected: '未選択',
    pickRecords: '一部のレコードに限定',
    moreRecords: 'さらに表示',
    searchRecords: '検索',
    noRecords: '選択できるレコードがありません',
    useAll: 'すべてのレコード',
    nothingSelected: '権限を1つ以上選択してください。',
    pickRequired: '「{{name}}」のレコードを選択してください。',
    submit: 'キーを作成',
    submitting: '作成中…',
    failed: 'キーを作成できませんでした。',
    errors: {
      API_KEY_CREATION_FORBIDDEN: '現在のロールではキーを作成できません。',
      SAME_AS_ME_DISABLED:
        '「自分と同じ権限」のキーは無効になっています。キーに許可する操作を選択してください。',
      KEY_SCOPE_EXCEEDS_YOURS:
        'キーの権限が、自分の現在の権限を超えています。再読み込みして選び直してください。',
      KEY_ACTION_HUMAN_ONLY:
        'API キーでは実行できない、ユーザー本人限定の操作が含まれています。',
      EXPIRY_REQUIRED: 'キーの有効期間を選択してください。',
      INVALID_EXPIRY: '管理者が許可している有効期間を選択してください。',
      NAME_REQUIRED: '名前を入力してください。',
      INVALID_NAME: 'キーの名前は100文字以内で入力してください。',
      EMPTY_SCOPE: '権限を1つ以上選択してください。',
      SYSTEM_KEY_SCOPE:
        'システムキーはメンバーとして動作しません。本人を基準とする範囲ではなく、すべてのレコードか、特定のレコードを選択してください。',
      INVALID_OWNER: '担当者には、有効なメンバーを選択してください。',
      SYSTEM_KEY_MANAGED:
        'このキーは別の場所で管理されています。権限の変更とローテーションは管理元で行ってください。',
    },
  },
  created: {
    title: 'キーを作成しました',
    onceOnly:
      'キーが表示されるのは今回だけです。今すぐコピーしてください。この画面を離れると再表示できず、新しい値が必要な場合はローテーションすることになります。',
    secret: 'キー',
    name: '名前',
    identity: '実行者',
    you: '自分（{{name}}）',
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
    what: '許可内容',
    sameAsMe:
      'このキーでは、自分のロールで許可された API の操作を、自分と同じデータルールのもとですべて実行できます。要注意や高リスクの操作、今後付与される権限も含まれます。ページアクセスと、ブラウザーでのデバイスコードの承認は含まれません。',
    lapsed_one:
      '{{count}}件の権限が使えなくなっています。本人が権限を失ったため、キーでも使えません。再び付与されると、キーでも使えるようになります。',
    lapsed_other:
      '{{count}}件の権限が使えなくなっています。本人が権限を失ったため、キーでも使えません。再び付与されると、キーでも使えるようになります。',
    fixed:
      '個人キーの権限は変更できません。権限を増やすには、新しいキーを作成してから、このキーを失効させてください。',
    records: 'レコード：{{records}}',
  },
};

export default jaJP;
