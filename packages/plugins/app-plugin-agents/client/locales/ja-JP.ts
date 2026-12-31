import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  openAgentSettings: 'エージェント設定を開く',
  actionEditor: {
    title: '操作権限',
    scopeTitle: '権限の範囲',
    hint: 'エージェントが実行できるのは、この範囲に含まれ、かつ起動したユーザーにも権限がある操作だけです。',
    app: '業務操作',
    portals: 'マルチポータル',
    settings: 'システム設定（運用）',
    optIn:
      '初期状態では、システム設定の操作は許可されていません。プリセットを使うと、このタブの選択内容が読み取り専用の確認操作に置き換わります。',
    preset: 'プリセット：トラブル調査（読み取り専用）',
    clear: '選択を解除',
    all: 'すべて',
    granted: '許可済み',
    risk: 'リスク',
    search: '操作を検索',
    default: '既定',
    empty: '一致する操作はありません',
    scopes: {
      callerBusiness: {
        title: '起動ユーザーの権限に従う（業務操作のみ）',
        description:
          '起動したユーザーの業務権限がそのまま適用されます。システム設定と高リスクの操作は含まれません。業務モジュールを追加しても、設定を変える必要はありません。',
      },
      custom: {
        title: '範囲を指定',
        description:
          'エージェントに許可する操作を個別に選択します。その場合も、起動したユーザーに権限のない操作は実行できません。システム設定の操作が必要な場合は、ここで選択してください。',
      },
    },
    templates: {
      businessReadOnly: '業務操作（読み取り専用）',
      opsReadOnly: 'トラブル調査（システム設定、読み取り専用）',
    },
    hidden: 'ユーザー本人だけが実行できる操作（非表示）',
  },
  myConversations: '自分の会話',
  fileUsage: 'チャットの添付ファイル',
  skillFileUsage: 'スキルのファイル',
  modelSuggestions: {
    design:
      '推論力が最も高いモデルです。方針の検討、アーキテクチャ設計、難しい問題の調査、重要な変更のレビューに向いています。通常の実装、複数パッケージにまたがる変更、提案書の作成もできます。',
    large:
      '比較的大きな実装、複数パッケージにまたがる変更、リファクタリング、通常の実装に向いています。提案書の作成、コードレビュー、小さな変更もできます。',
    review:
      'コードレビューと CI の失敗原因の分析に向いています。方針の検討や難しい問題の調査もできます。',
    routine:
      '通常の実装、小さな修正、テストの追加、文言の変更に向いています。CI の失敗原因の分析もできます。',
    small:
      '小さな変更、機械的な修正、テストの追加を安く速くこなします。CI の失敗原因の分析もできます。',
    explanation: '要件の整理、内容の説明、提案書の作成に向いています。',
  },
  goodAtTemplates: {
    fill: 'テンプレートから入力',
    design: '設計とレビュー',
    large: '大きめの実装',
    review: 'コードレビューと CI',
    routine: '通常の実装',
    small: '小さな変更',
    explanation: '説明と提案',
    undo: '元に戻す',
  },
  actions: {
    back: '戻る',
    cancel: 'キャンセル',
    close: '閉じる',
    done: '完了',
    delete: '削除',
    edit: '編集',
    save: '保存',
  },
  common: {
    filters: '絞り込み',
    refresh: '再読み込み',
    cancel: 'キャンセル',
    copy: 'コピー',
    copied: 'コピーしました',
    save: '保存',
    close: '閉じる',
    create: '作成',
    createNamed: '「{{name}}」を作成',
    creating: '作成中…',
    noOptions: '選択肢がありません',
    forbidden: 'この操作を行う権限がありません。',
    loading: '読み込み中',
    notFound: '存在しないか、すでに削除されています。',
    requestFailed: 'リクエストを処理できませんでした。もう一度お試しください。',
    retry: '再試行',
    secretKept: '設定済み（変更しない場合は空欄のまま）',
  },
  status: { loading: '読み込み中' },
  unsavedChanges: {
    description: '入力した内容はまだ送信されていません。閉じると失われます。',
    discard: '破棄',
    keepEditing: '編集を続ける',
    title: '保存していない変更を破棄しますか？',
  },
  errors: {
    boundRunnerIncompatible:
      'この実行環境では、選択したエージェントを実行できません。続けるには実行環境を切り替えてください。',
    CONFLICT:
      '編集中に内容が変更されました。ページを再読み込みして、もう一度お試しください。',
    REVISION_CONFLICT:
      '編集中に内容が変更されました。ページを再読み込みして、もう一度お試しください。',
    FORBIDDEN: 'この操作を行う権限がありません。',
    AGENT_NOT_FOUND: 'エージェントは存在しないか、すでに削除されています。',
    RUN_NOT_FOUND: 'この実行は存在しないか、すでに削除されています。',
    SKILL_NOT_FOUND: 'スキルは存在しないか、すでに削除されています。',
    SKILL_VERSION_NOT_FOUND:
      'スキルのこのバージョンは存在しないか、すでに削除されています。',
    CONVERSATION_NOT_FOUND: '会話は存在しないか、すでに削除されています。',
    RUNNER_NOT_FOUND: '実行環境は存在しないか、すでに削除されています。',
    VARIABLE_NOT_FOUND: '変数は存在しないか、すでに削除されています。',
    MODEL_SERVICE_NOT_FOUND:
      'モデルサービスは存在しないか、すでに削除されています。',
    SCOPE_NOT_FOUND: '対象は存在しないか、すでに削除されています。',
    INVALID_INPUT: '入力内容に正しくない値があります。',
    SECRETS_KEY_MISSING:
      'サーバーにシークレット暗号化キーがないため、変数を保存または表示できません。アプリケーションの設定で secrets.keys を設定するよう、管理者に依頼してください。',
    details: {
      AGENT_EXISTS: 'このモデルのエージェントはすでにあります。',
      AGENT_CHAT_LIMITED:
        'チームの既定エージェントには、すべてのユーザーが利用できるエージェントを選択してください。',
      AGENT_MANAGED: 'このエージェントでは、この操作を行えません。',
      CHAT_AGENT_UNAVAILABLE: 'この Chat Agent は利用できません。',
      EFFORT_UNSUPPORTED:
        'このエージェントは選択した推論レベルに対応していません。別のレベルを選択してください。',
      MODEL_KEY_REQUIRED:
        'プロバイダー、プロトコル、ホスト、ポートのいずれかを変更した場合は、API キーを再入力してください。',
      MODEL_UNAVAILABLE: 'このモデルは利用できません。',
      NO_CHAT_AGENT: '利用できる Chat Agent がありません。',
      SERVICE_UNAVAILABLE:
        'このモデルサービスは存在しないか、無効になっています。',
      NO_CHAT_MODEL: '有効なチャットモデルが設定されていません。',
      SKILL_ARCHIVE_INVALID:
        'このファイルは読み取り可能な ZIP アーカイブではありません。',
      SKILL_FILE_MISSING:
        'アーカイブのルート、または唯一の最上位フォルダーに SKILL.md がありません。',
      SKILL_TOO_LARGE: 'スキルの合計サイズが上限を超えています。',
      SKILL_TOO_MANY_FILES: 'スキルのファイル数が上限を超えています。',
      tooLarge: 'スキルに、サイズの上限を超えるファイルがあります。',
    },
    AGENT_TEAM_DEFAULT:
      'このエージェントはチームの既定エージェントです。先に上の欄で別のエージェントを選択してください。',
  },
  modelChecks: {
    timeout: '応答がタイムアウトしました',
    unreachable: 'プロバイダーに接続できません',
    httpStatus: 'プロバイダーが HTTP {{status}} を返しました',
    noApiKey: 'モデルサービスに API キーが設定されていません',
    baseUrlRequired: 'ベース URL を入力してください',
    invalidModelList: 'プロバイダーのモデル一覧が JSON 形式ではありません',
    badResponse: 'プロバイダーの応答を読み取れませんでした',
    noVector: 'モデルからベクトルが返されませんでした',
    wrongDimensions:
      'モデルが返したベクトルは{{size}}次元で、指定の{{dimensions}}次元と一致しません',
    providerUnavailable:
      'プロバイダー「{{provider}}」は利用できません（提供元のプラグインが未導入または無効です）',
    kindUnsupported: '{{provider}} はこの種類のモデルを提供していません',
    unexpected: '原因不明',
  },
  command: {
    copy: 'コピー',
    copied: 'コピーしました',
    copyFailed:
      'コピーできませんでした。テキストを選択してコピーしてください。',
  },
  tools: {
    claude: 'Claude Code',
    codex: 'Codex',
    opencode: 'OpenCode',
    pi: 'Pi',
    antigravity: 'Antigravity CLI',
    'command-code': 'Command Code',
    trae: 'TRAE CLI',
    gemini: 'Gemini CLI',
    copilot: 'GitHub Copilot',
    cursor: 'Cursor',
    qwen: 'Qwen Code',
    kimi: 'Kimi CLI',
    codebuddy: 'CodeBuddy Code',
    qoder: 'Qoder CLI',
    goose: 'Goose',
    auggie: 'Auggie',
    droid: 'Factory Droid',
    kilo: 'Kilo Code',
    cline: 'Cline',
    amp: 'Amp',
    vibe: 'Mistral Vibe',
    dsh: 'DeepSeek Harness',
  },
  agents: {
    unavailableNow: '現在は利用できません',
    title: 'エージェント',
    display: {
      search: 'モデルまたはプロバイダーを検索',
      select: '「{{name}}」を選択',
      showDisabled: '無効なものも表示',
      hideDisabled: '無効なものを隠す',
    },
    filterLabel: '状態で絞り込む',
    filters: {
      all: 'すべて {{count}}',
      enabled: '有効 {{count}}',
      unreported: '実行環境なし {{count}}',
      disabled: '無効',
      enabledOnly: '有効',
    },
    loadFailed: 'エージェントを読み込めませんでした',
    loadMore: 'さらに読み込む',
    emptyTitle: 'エージェントはまだありません',
    noneEnabled: '有効なエージェントはありません',
    noneEnabledHint:
      'すべてのエージェントが無効です。状態フィルターを切り替えると表示できます。',
    columns: {
      agent: 'エージェント',
      goodAt: '得意なこと',
      where: '実行場所',
      effort: '推論レベル',
      state: '状態',
      chatRoles: '会話できるユーザー',
    },
    where: {
      none: '実行環境なし',
      team_one: '共有の実行環境 {{count}}台',
      team_other: '共有の実行環境 {{count}}台',
      personal_one: 'オンラインの個人用実行環境 {{count}}台',
      personal_other: 'オンラインの個人用実行環境 {{count}}台',
      both: '共有 {{team}}台・個人用 {{personal}}台',
      names: '{{names}}',
      noneOnline: 'オンラインの実行環境はありません',
      personalOnly: '個人用の実行環境のみ',
      lastReported: '最終報告：{{when}}',
    },
    state: { enabled: '有効', disabled: '無効', unreported: '実行環境なし' },
    effort: {
      default: 'ツールの既定',
      off: 'オフ',
      none: 'オフ',
      minimal: '最小',
      low: '低',
      medium: '中',
      high: '高',
      xhigh: '非常に高い',
      max: '最高',
      ultra: 'Ultra',
    },
    enable: {
      reportedBy_one: 'オンラインの実行環境{{count}}台で検出：{{names}}。',
      reportedBy_other: 'オンラインの実行環境{{count}}台で検出：{{names}}。',
      noRunnerNow:
        'このモデルを利用できる実行環境は、現在オンラインではありません。',
      effortHint: 'エージェントが作業するときの推論レベルです。',
      personalOnly:
        '個人用の実行環境でしか利用できません。その所有者が開始した作業だけを実行します。',
    },
    edit: {
      title: '「{{name}}」を編集',
      enabled: '有効にする',
      done: '「{{name}}」を保存しました',
      model: 'モデル',
    },
    available: {
      open: 'エージェントを追加',
      status: {
        available: '利用可能',
        needsSetup: '設定が必要',
        versionTooOld: 'バージョンが古い',
        failed: '検出できませんでした',
      },
      setupUnknown:
        'このツールは設定が必要ですが、設定用のコマンドが不明です。',
      upgradeAdvice:
        '実行環境でツールとその ACP アダプターを最新版に更新してから、もう一度検出してください。',
      noDetail: 'ツールから詳しい情報は返されませんでした。',
      runners_one: '実行環境 {{count}}台',
      runners_other: '実行環境 {{count}}台',
    },
    chatRoles: {
      label: '会話できるユーザー',
      everyone: 'すべてのメンバー',
      roles: '特定のロール',
      placeholder: 'ロールを選択',
      hint: 'これらのロールを持たないメンバーには、このエージェントがチャットパネルに表示されず、会話も始められません。エージェントの管理権限があっても同じです。すべてのエージェントと会話できるのは root だけです。',
      required: 'ロールを1つ以上選択してください。',
    },
    detail: {
      view: '表示',
      viewFor: '「{{name}}」を表示',
      readOnly:
        'このエージェントは閲覧のみ可能です。変更するにはエージェントの管理権限が必要です。',
      unsaved: '保存していない変更があります',
      unsavedRisky:
        '保存していない変更があります（高リスクの操作またはシステム設定の操作を含む）',
      discard: '変更を破棄',
      tabs: {
        basic: '基本設定',
        permissions: '操作権限',
        settings: '設定',
        actions: '業務操作',
        skills: '既定のスキル',
        runs: '実行履歴',
      },
      actionsHint:
        '業務操作はすべてのエージェントで共通で、アプリケーションのプラグインによって決まります。エージェントは、起動したユーザーにも権限がある操作だけを実行します。エージェント経由の操作を許可するには、ユーザーのロールに権限を付与してください：',
      actionsRoles: 'ロールと権限',
      actionsHumanOnly: 'ユーザー本人のみ',
      actionsNone: 'このエージェントで使える業務操作はありません。',
      reachTitle: 'ユーザー別のプレビュー',
      reachPick: 'ユーザーを選択',
      reachHint:
        'ユーザーを選択すると、そのユーザーがこのエージェントを通じて実行できる操作を確認できます。',
      reachUnavailable: 'プレビューを表示できません。',
      reachAll:
        '「{{name}}」は、このエージェントを通じてこれらの操作をすべて実行できます。',
      reachNone:
        '「{{name}}」のロールにはこれらの操作の権限がないため、このエージェントが代わりに実行できることはありません。',
      reachSome:
        '取り消し線の付いた操作は、「{{name}}」のロールに権限がありません。権限の付与先：',
      skillsHint:
        'チームの既定スキルは、どのエージェントの実行でも使えます。変更は「スキル」ページで行います。',
      skillsNone: 'チームの既定スキルはまだありません',
      skillsUnavailable: 'スキルの内容を見るには、スキルの表示権限が必要です。',
    },
    kinds: {
      all: 'すべて',
      chat: 'Chat Agent',
      coding: 'Coding Agent',
      filterLabel: '種類で絞り込む',
      badgeChat: 'Chat',
      badgeCoding: 'Coding',
      chatHint:
        '質問への回答、データの検索、権限内での業務処理に適しています。実行環境は不要です。',
      codingHint:
        'コーディングツールでプロジェクトのファイルの読み書き、コマンドやテストの実行を行います。先に実行環境の接続が必要です。',
    },
    search: 'エージェントを検索',
    pageDescription:
      'Chat Agent はユーザーの権限内で回答や業務処理を行い、Coding Agent はコードの変更やテストを行います。',
    goodAtHint:
      '向いている作業と向いていない作業を書いてください。エージェントを選ぶときの判断材料になります。',
    unusable: {
      modelUnavailable:
        'モデルサービス「{{service}}」で、{{model}} がチャットモデルとして選択されていません。「モデルサービス」で選択してください。',
      serviceOff:
        'モデルサービス「{{service}}」が無効になっています。「モデルサービス」で有効にしてください。',
      serviceNoKey:
        'モデルサービス「{{service}}」には API キーがまだ設定されていません。',
      serviceGone:
        'モデルサービスは削除されました。このエージェントを削除するか、別のモデルでエージェントを追加してください。',
    },
    source: {
      label: 'モデルの提供元',
      gone: 'モデルサービスは削除されました',
      serviceUnavailable: '{{service}} · 利用不可',
      serviceOff: '{{service}} · 無効',
      serviceNoKey: '{{service}} · API キー未設定',
      modelUnavailable: '{{service}} · チャットモデルとして未選択',
      coding: '{{tool}} · {{where}}',
      service: 'モデルサービス',
      tool: 'コーディングツール',
      keySet: 'API キー設定済み',
      keyMissing: 'API キー未設定',
      test: '接続をテスト',
      testOk: '接続できました',
      testFailed: '接続できませんでした：{{message}}',
      readOnly:
        '提供元は変更できません。別のモデルを使うには、新しいエージェントを追加してください。',
      runners: '実行環境',
      chatSubtitle: 'モデルの提供元：{{service}}（実行環境は不要）',
      codingSubtitle: 'モデルの提供元：実行環境上の {{tool}}',
    },
    effortModelDefault: 'モデルの既定',
    add: {
      title: 'エージェントを追加',
      type: '種類',
      models: 'モデル',
      search: '追加できるモデル{{count}}件から検索',
      clearSearch: '検索をクリア',
      noMatch: '「{{query}}」に一致するモデルはありません。',
      connected: '接続済み',
      ready: '利用可能',
      new: '新規',
      chosen: '{{count}}件選択中',
      total_one: '全{{count}}件',
      total_other: '全{{count}}件',
      addedCount_one: '追加済み {{count}}件',
      addedCount_other: '追加済み {{count}}件',
      allAdded: 'すべて追加済み',
      allAddedService:
        'このサービスのモデルにはすべて有効なエージェントがあります',
      allAddedTool: 'このツールのモデルにはすべて有効なエージェントがあります',
      addedAs: '追加済み：',
      addedTag: '追加済み',
      addedCountDisabled: '追加済み {{count}}件（うち無効 {{disabled}}件）',
      disabledTag: '無効',
      existingAgent: '既存のエージェント：',
      existingDisabled: '（無効）',
      willEnable: '有効にするエージェント：',
      keepSettings: '（設定は維持）',
      autoAdded: '自動で追加',
      lockedHint: '追加済みのため、ここでは外せません。',
      matches_one: '{{count}}件一致',
      matches_other: '{{count}}件一致',
      fromService: 'このサービスのモデル',
      fromTool: 'このツールのモデル（実行環境で検出）',
      testConnection: '接続をテスト',
      connectionOk: '接続できました。',
      connectionFailed: '接続できませんでした：{{message}}',
      editService: '「モデルサービス」で編集',
      viewRuntimes: '実行環境を表示',
      selectAll: '追加できるものをすべて選択',
      selectNone: '選択を解除',
      goodAt: '得意なこと：{{text}}',
      tags: { webSearch: 'Web 検索' },
      showMore: 'さらに{{count}}件表示',
      orSearch: 'または上で検索',
      notOfferedNow:
        'このモデルを提供する実行環境がなくなったため、変更していません。',
      noMatchAsk:
        '「{{query}}」に一致するモデルはありません。一覧にないモデルを使うには、「モデルサービス」での追加を管理者に依頼してください。',
      noModels:
        'モデルを取得できませんでした。このプロバイダーはモデル一覧を提供していない可能性があります。モデル ID で追加してください。',
      byId: {
        open: '+ モデル ID で追加',
        openHint:
          '一覧にないモデル（公開されたばかりのもの、プロキシやプライベート環境のものなど）を追加します',
        title: '「{{title}}」にモデル ID で追加',
        placeholder: '例：deepseek-r2-preview',
        add: '追加',
        hint: 'プロバイダーの API で使うモデル ID を入力します（大文字と小文字を区別）。チェックを入れておくと、エージェントを追加するときに、このサービスのモデル一覧にも登録されます。',
        empty: 'モデル ID を入力してください。',
        added:
          'このモデルは「{{title}}」にあり、「{{agent}}」として追加済みです。',
        listed: 'このモデルは「{{title}}」にあります。一覧で選択しました。',
        done: '「{{title}}」で {{id}} を選択しました。エージェントを追加すると、モデルもサービスに追加されます。',
        tag: 'ID で追加',
        remove: '外す',
        onSubmit:
          'エージェントの追加時に「{{title}}」のモデルにも登録され、エージェントが作成されます',
        off: '選択しない限り、このサービスには追加されません',
        noMatch:
          '「{{query}}」に一致するモデルはありません。モデル ID で追加できます：',
        addTo: '+ {{id}} を「{{title}}」に追加',
        count: '（うち ID で追加 {{n}}件）',
      },
      unavailable: { keyMissing: 'API キー未設定', disabled: '無効' },
      why: {
        keyMissing:
          'API キーが未設定です。接続すると、下のモデルを追加できます。',
        disabled:
          'このサービスは無効です。有効にすると、下のモデルを追加できます。',
        signIn:
          'このツールにはまだサインインしていません。サインインすると、下のモデルを追加できます。',
        setup:
          'このツールはまだ設定されていません。設定すると、下のモデルを追加できます。',
        tooOld:
          'このツールのバージョンが古すぎます。更新すると、下のモデルを追加できます。',
        failed:
          'このツールを検出できませんでした。下に示す問題を解決してから、もう一度検出してください。',
      },
      fix: {
        checkingOn: '{{names}} で再検出しています…',
        detected: '「{{title}}」を再検出しました。',
        stillUnavailable: '「{{title}}」はまだ利用できません：{{reason}}。',
        askOwner: '実行環境の所有者に再検出を依頼してください。',
        keyPlaceholder: '「{{title}}」の API キーを貼り付け',
        saveKey: '保存して接続',
        connectFailed:
          '接続できませんでした：{{message}}。内容は保存されていません。',
        enable: 'このサービスを有効にする',
        runOnRuntime:
          '実行環境で次のコマンドを実行してから、もう一度検出してください：',
        recheck: '再検出',
      },
      fixed: {
        ready: '「{{title}}」を利用できるようになりました。',
        connected:
          '「{{title}}」に接続しました。チャットモデルが{{count}}件見つかりました。',
        enabled: '「{{title}}」を有効にしました。',
      },
      askAdminFix: '管理者に対応を依頼してください。',
      addService: '+ モデルサービスを追加',
      addServiceHint: '使いたいモデルが見つからない場合',
      addRuntime: '+ 実行環境を追加',
      addRuntimeHint: '別のコーディングツールやマシンを使う場合',
      firstStep: '最初に行うこと',
      askAdminService:
        '利用できるモデルサービスがまだありません。管理者に追加を依頼してください。',
      askAdminRuntime:
        '利用できる実行環境がまだありません。管理者に追加を依頼してください。',
      unreachable: {
        title: '「{{title}}」に接続できませんでした',
        hint: 'アプリケーションサーバーが応答を受け取れなかったため、API キーは確認されていません。サーバーのネットワーク、プロキシ、またはベース URL を確認して、もう一度お試しください。内容は保存されていません。',
        detail: '詳細：{{message}}',
      },
      serviceForm: {
        addedById:
          'モデルサービス「{{title}}」を {{id}} で接続して追加しました。モデルは下で選択済みです。',
        byIdLabel:
          'プロバイダーがモデル一覧を提供していない場合は、モデル ID で接続',
        connectById: 'このモデルで接続',
        byIdHint:
          'このキーでモデルに短い質問を送り、応答があった場合だけ保存します。',
        addedNoModels:
          'モデルサービス「{{title}}」を追加しました。チャットモデルが見つかりませんでした。ID で追加してください。',
        intro:
          'モデルサービスはまだありません。プロバイダーを選択して API キーを入力してください。接続すると、チャットモデルが下に表示されます。',
        provider: 'プロバイダー',
        apiKey: 'API キー',
        keyPlaceholder: 'API キーを貼り付け',
        baseUrl: 'ベース URL',
        baseUrlHint:
          '空欄の場合は {{url}} を使用します。プロキシやプライベート環境を使う場合に入力してください。',
        baseUrlRequired:
          'プロバイダーの API アドレスを、http:// または https:// から入力してください。',
        customUrl: 'ベース URL を指定（プロキシまたはプライベート環境）',
        connect: '接続してモデルを取得',
        connecting: '接続してモデルを取得しています…',
        savedAs:
          '「{{title}}」として保存され、有効になります。名前などの設定は「モデルサービス」で変更できます。',
        failed: '接続できませんでした：{{message}}。内容は保存されていません。',
        added:
          'モデルサービス「{{title}}」を追加しました。チャットモデルが{{count}}件見つかりました。',
      },
      runtime: {
        fixHint: '問題を解決すると、モデルが一覧に表示されます。',
        joinedNoneFix:
          '「{{name}}」を接続しました。{{needs}} の問題を解決するとモデルを追加できます。',
        signIn: 'サインインが必要',
        intro:
          '実行環境はまだありません。実行環境とは、コーディングツールをインストールしたパソコンやサーバーのことです。Coding Agent はそこでコードを変更し、コマンドを実行します。',
        chooseTitle: 'コーディングツールと利用範囲',
        slotsSummary: '同時実行は最大{{slots}}件',
        moreTools: '他{{count}}件…',
        change: '変更',
        installTitle: '対象のマシンにインストール',
        installLocked: 'コマンドを生成すると表示されます',
        installDone: 'インストールコマンドを実行しました',
        orRun: 'または、対象のマシンで次を実行：',
        waitTitle: '接続を待機中',
        resultTitle: '接続結果',
        waiting: '実行環境の接続を待っています…',
        checking:
          '「{{name}}」が接続しました。コーディングツールを検出しています…',
        closeHint:
          'このウィンドウは閉じてもかまいません。実行環境が接続すると「実行環境」ページに表示され、次にここを開いたときにはモデルが一覧に入っています。',
        found_one:
          '「{{name}}」が接続しました。コーディングツールが{{count}}件見つかりました。',
        found_other:
          '「{{name}}」が接続しました。コーディングツールが{{count}}件見つかりました。',
        newTool_one: '新しいツール（モデル{{count}}件）',
        newTool_other: '新しいツール（モデル{{count}}件）',
        known: '一覧にあり・実行環境 {{from}}台 → {{to}}台',
        othersWork: '他の実行環境は引き続き利用できます',
        runOn: '「{{name}}」で次を実行：',
        readyHint: 'モデルを追加できるようになりました。',
        loginHint: 'サインインすると、そのモデルが一覧に表示されます。',
        goToModels: 'モデルを選ぶ →',
        later: '後で',
        noneFound:
          '「{{name}}」は接続しましたが、{{tools}} は見つかりませんでした。',
        noneHint:
          '対象のマシンで、ツールがインストールされ、ターミナルから直接実行できること（PATH に含まれていること）を確認してから、再検出してください。前に戻って別のツールを選ぶこともできます。',
        chooseAgain: '別のツールを選ぶ',
        joined: '「{{name}}」を接続しました（追加可能：{{ready}}）',
        joinedSome:
          '「{{name}}」を接続しました（追加可能：{{ready}}、対応が必要：{{needs}}）',
        joinedNone:
          '「{{name}}」を接続しました。サインインするとモデルを追加できます。',
      },
      defaults: {
        title: '既定の設定で追加',
        later: 'エージェントの設定で後から変更できます',
        labels: {
          name: '名前',
          goodAt: '得意なこと',
          effort: '推論レベル',
          audience: '会話できるユーザー',
          actionScope: '操作権限',
          webSearch: 'Web 検索',
          permission: 'コーディングツールの実行モード',
          where: '実行場所',
          state: '状態',
        },
        chat: {
          name: '「サービス · モデル」（例：DeepSeek · DeepSeek V4 Pro）',
          goodAt: '推奨の説明を使用（ない場合は空欄）',
          effort: 'モデルの既定',
          audience: 'すべてのメンバー',
          actionScope: '起動ユーザーの権限に従う（業務操作のみ）',
          webSearch: 'Web 検索対応モデルでは有効',
          state: 'すぐに有効',
        },
        coding: {
          name: '「ツール · モデル」（例：Claude · Sonnet 5.5）',
          goodAt: '推奨の説明を使用（ない場合は空欄）',
          permission: 'コードの編集を許可',
          effort: 'モデルの既定',
          where: '利用可能な実行環境のいずれか',
          audience: 'すべてのメンバー',
          actionScope: '起動ユーザーの権限に従う（業務操作のみ）',
          state: 'すぐに有効',
        },
      },
      hint: 'モデルを選択すると、1件につき1つのエージェントが作成されます。',
      hintNoService: '先にモデルサービスを追加してください',
      hintNoRuntime: '先に実行環境を接続してください',
      selected_one: '{{count}}件選択中',
      selected_other: '{{count}}件選択中',
      submit: '追加',
      submitCount_one: '{{count}}件を追加',
      submitCount_other: '{{count}}件を追加',
      done_one: 'エージェントを{{count}}件追加しました。',
      done_other: 'エージェントを{{count}}件追加しました。',
      goChat: '会話を始める',
      partial:
        '{{succeeded}}件を追加しました。{{failed}}件は追加できませんでした。',
      selectedEnable:
        '{{count}}件選択中：無効なエージェント{{enable}}件を有効化',
      selectedMixed:
        '{{count}}件選択中：新規{{create}}件、無効なエージェント{{enable}}件を有効化',
      submitEnable: '{{count}}件を有効にする',
      submitMixed: '{{create}}件を追加、{{enable}}件を有効にする',
      doneEnable_one: 'エージェントを{{count}}件有効にしました。',
      doneEnable_other: 'エージェントを{{count}}件有効にしました。',
      doneMixed:
        'エージェントを{{create}}件追加し、{{enable}}件を有効にしました。',
      serviceManageRequired:
        'サービスにまだ登録されていないモデルを追加するには、モデルサービスの管理権限が必要です。',
    },
    menu: {
      label: '操作',
      actionsFor: '「{{name}}」の操作',
      enable: '有効にする',
      disable: '無効にする',
      enabled: '「{{name}}」を有効にしました',
      disabled: '「{{name}}」を無効にしました',
      statusHint:
        'エージェント一覧のメニューからも、有効と無効を切り替えられます。',
    },
    settings: {
      name: '名前',
      capabilities: '機能',
      webSearch: 'Web 検索',
      webSearchHint: '回答時に Web を検索することがあります',
      webSearchUnsupported: 'このモデルは Web 検索に対応していません',
      sandbox: 'サンドボックス',
      sandboxHint:
        '常に有効です。隔離された環境でスクリプトを実行し、ファイルを処理します。既定のスキルも使えます。',
      permission: 'コーディングツールの実行モード',
      permissions: {
        plan: '読み取りと計画のみ',
        acceptEdits: 'コードの編集を許可',
        bypass: '制限なし',
      },
      permissionHints: {
        plan: '「読み取りと計画のみ」：コードを読んで計画を立てます。ファイルは変更しません。',
        acceptEdits:
          '「コードの編集を許可」：作業ディレクトリのファイルを変更します。コマンドの実行は、実行環境のローカルポリシーに従います。',
        bypass:
          '「制限なし」：実行環境のローカルポリシーの範囲内で、確認を求めずにすべてのコマンドを実行します。',
      },
      actionsNote: '業務操作は、会話しているユーザーの',
      rolesLink: '「ロールと権限」',
      skillsNote: 'の設定に従います。スキルは全体の',
      skillsLink: '「既定のスキル」',
      delete: '削除',
      deleteTitle: '「{{name}}」を削除しますか？',
      deleteDescription:
        'この操作は元に戻せません。モデルは「エージェントを追加」から、もう一度追加できます。一時的に使わないだけなら、無効にしてください。',
      deleted: '「{{name}}」を削除しました',
      nameRequired: '名前を入力してください。',
    },
    teamDefault: {
      label: 'チームの既定エージェント',
      none: '指定なし（利用可能な最初の Chat Agent）',
      hint: '新しい会話で今回も前回も選択がなく、個人の既定も未設定の場合に使います。有効で全員が会話できるエージェントだけを指定できます。',
      saved: 'チームの既定エージェントを保存しました',
      badge: 'チームの既定',
      stale: '条件を満たさなくなりました',
      loadFailed: 'チームの既定エージェントを読み込めませんでした',
    },
    clearFilters: '絞り込みを解除',
    emptyDescription:
      'モデルサービスから Chat Agent を追加するか、実行環境で検出されたコーディングツールから Coding Agent を追加してください。',
    emptyReadOnly:
      'エージェントはまだ追加されていません。管理者に追加を依頼してください。',
    noMatch: '検索や絞り込みの条件に一致するエージェントはありません',
  },
  agentSkills: {
    title: 'スキル',
    description:
      'タスクの内容がスキルの説明に合うときに、エージェントが参照する手順書です。実行のたびに作業ディレクトリへ配置されます。',
    manage: 'スキルを管理',
    placeholder: 'スキルを選択',
    empty: 'スキルはまだありません',
    save: 'スキルを保存',
    descriptionOnline:
      'タスクの内容がスキルの説明に合うときに、エージェントが参照する手順書です。サーバー上の読み取り専用サンドボックスで開きます。',
  },
  brief: {
    preview: 'プロンプト全体をプレビュー',
    previewTitle: 'プロンプト全体のプレビュー',
    previewDescription:
      'このエージェントを今実行した場合に送信される内容を、架空の対象で示しています。実行は作成されません。',
    scenario: 'シナリオ',
    sample: '架空の対象：{{subject}}。[sample] の付いた値はサンプルです。',
    previewFailed: 'プロンプト全体を生成できませんでした。',
    system: 'システムプロンプト',
    showAs: '表示形式',
    rendered: '整形表示',
    raw: '元のテキスト',
    platform: 'プラットフォームのルールとタスク・約{{size}}文字（英語）',
    platformNote:
      'プラットフォームのルールは英語で送信されますが、エージェントはユーザーの言語で回答します。',
    agentPrompt: 'エージェントのプロンプト（自分で作成）',
    noAgentPrompt: 'このエージェント独自のプロンプトはありません。',
    firstMessage: '最初のメッセージ',
    empty: '空',
    previewPlaceholders:
      '角括弧内の実行環境に関する説明には、実行時に、作業ディレクトリの情報と、準備したばかりのディレクトリの初期化プロンプトが入ります。',
    placeholders:
      '{{runner.…}} プレースホルダーには、実行時に、作業ディレクトリの情報と、準備したばかりのディレクトリの初期化プロンプトが入ります。',
    layers: {
      system: 'ルール',
      task: 'タスク',
      context: 'コンテキスト',
      agent: 'エージェントのプロンプト',
      turn: '最初の入力',
    },
  },
  envVars: {
    title: '環境変数',
    description:
      '実行のたびにコーディングツールへ渡され、実行の記録では伏せ字になります。保存後に値が再表示されることはありません。共有エージェントを使えるユーザーは、これらの値を自身の個人用実行環境で受け取れます。重要なシークレットは「共有の実行環境のみ」にしてください。',
    add: '変数を追加',
    addTitle: '環境変数を追加',
    editTitle: '「{{name}}」の値を変更',
    writeOnly: '値は暗号化して保存され、以前の値は上書きされます。',
    name: '名前',
    nameHint: '英大文字、数字、アンダースコアが使えます。',
    value: '値',
    valueTooLong: '値が 8 KB を超えています。',
    keepValueHint: '現在の値を変更しない場合は、空欄のままにしてください。',
    teamRunnersOnly: '共有の実行環境のみ',
    teamRunnersOnlyHint:
      'オフの場合、値は処理を行う実行環境に送られます。エージェントを使えるユーザーの個人用の実行環境も含まれます。オンにすると、この変数を使う実行は共有の実行環境だけで処理されます。',
    teamRunnersOnlyBadge: '共有の実行環境のみ',
    fromRunner: '実行環境から取得',
    fromRunnerHint:
      '値はここには保存されません。処理を行う実行環境が、そのマシンで {{command}} を使って設定した値、または `--pass-env` で渡した値を使います。値を用意していない実行環境では、開始前に失敗します。',
    fromRunnerBadge: '実行環境から取得',
    valueRequired:
      '値を入力するか、実行環境から取得する設定のままにしてください。',
    empty: '環境変数はありません',
    scope: '適用範囲',
    updated: '更新',
    actionsHead: '操作',
    edit: '値を変更',
    actions: '「{{name}}」の操作',
    accessLog: 'アクセスログ',
    accessLogAll: 'すべてのアクセスログを表示',
    accessLogOf: '「{{name}}」のアクセスログ',
    accessLogDescription:
      '誰がいつ変数を表示、設定、削除したか、どの実行に渡されたかを確認できます。',
    delete: '削除',
    deleteTitle: '「{{name}}」を削除しますか？',
    deleteDescription: '今後の実行には、この変数が渡されなくなります。',
    deleteConfirm: '削除',
    deleted: '「{{name}}」を削除しました。',
    saved: '「{{name}}」を保存しました。',
    updatedBy: '{{name}}・{{time}}',
    reveal: '値を表示',
    revealTitle: '値を表示しますか？',
    revealAudit:
      '値を表示すると、ユーザー名と日時がアクセスログに記録されます。',
    revealedTitle: '変数の値',
    revealedNote:
      '値の表示はログに記録されました。確認が終わったら閉じてください。',
    runner: '実行環境 {{id}}',
    auditsEmpty: '記録はまだありません',
    auditAction: {
      reveal: '表示',
      set: '設定',
      delete: '削除',
      deliver: '実行への受け渡し',
    },
    nameProblems: {
      required: '名前を入力してください。',
      pattern:
        '使える文字は英大文字、数字、アンダースコアだけです。先頭に数字は使えません。',
      reserved: 'この名前はシステムで予約されているため使えません。',
      duplicate: '同じ名前の変数があります。その変数を編集してください。',
    },
  },
  scopeVariables: {
    title: '変数とシークレット',
    description:
      'ここで作業するすべてのエージェントに渡されます。作業ディレクトリの変数、エージェントの変数の順に優先されます（エージェントの変数が最優先）。',
  },
  scopes: { workdir: '作業ディレクトリ' },
  subjects: { conversation: '会話', consultation: '相談' },
  usage: {
    refreshFailed:
      '使用量を再読み込みできませんでした。以下は前回読み込んだデータです。',
    legacyChat: {
      title: 'アップグレード前のチャット会話',
      description:
        'Chat Agent の会話が上の実行に集計されるようになる前の記録です。日付とモデル別にのみ確認でき、エージェント、ユーザー、会話ごとの内訳はありません。',
      turns: 'ターン',
      origins: {
        panel: 'チャットパネル',
        scope: 'アプリケーションアシスタント',
        entry: 'その他',
      },
    },
    export: {
      label: 'エクスポート',
      csv: 'CSV',
      json: 'JSON',
      durationMs: '時間（ミリ秒）',
      reasoning: '推論',
    },
    kpi: {
      label: '主な指標',
      cost: '推定コスト',
      coverage: '{{total}}件中{{priced}}件の実行に価格あり',
      runs: '実行と会話のターン',
      duration: '作業時間：{{duration}}',
      tokens: 'トークン',
      cacheHit: 'キャッシュヒット率：{{rate}}',
      other: 'その他のモデル利用',
      calls: '呼び出し {{count}}回',
    },
    agentDeleted: '削除済み',
    builtinChat: 'エージェントなしのチャット',
    otherUse: {
      refreshFailed:
        'その他のモデル利用を再読み込みできませんでした。以下は前回読み込んだデータです。',
      sources: {
        knowledgeIndexing: 'ナレッジベースのインデックス作成',
        knowledgeSearch: 'ナレッジベース検索',
        webSearch: 'Web 検索',
      },
      unpricedNote:
        '価格が未設定のモデルがあるため、コストが「—」と表示されています。',
      loadFailed: 'その他のモデル利用を読み込めませんでした',
      title: 'その他のモデル利用',
      description:
        'ナレッジベースのインデックス作成や検索など、エージェントを介さず、アプリケーション自体がモデルを呼び出したものです。',
      purpose: '用途',
      source: '呼び出し元',
      model: 'モデル',
      calls: '呼び出し回数',
      units: '件数',
      purposes: {
        embedding: '埋め込み',
        rerank: '再ランキング',
        text: 'テキスト生成',
      },
    },
    title: '使用量',
    description:
      'Chat Agent の会話と Coding Agent の実行の使用量と、現在のモデル価格で計算した推定コストです。',
    loadFailed: '使用量を読み込めませんでした',
    groupBy: '集計単位',
    groupByValue: '集計単位：{{group}}',
    empty: 'この期間の使用量はありません',
    emptyHint: '期間を長くすると、以前の使用量を表示できます。',
    noMatch: 'この期間にフィルターと一致する使用量はありません。',
    total: '合計',
    noGroup: 'なし',
    unknown: '不明',
    onlineTool: 'Chat Agent（モデルサービス）',
    setPrices: '価格を設定',
    chart: {
      title: '日別の推移',
      loadFailed: 'グラフを読み込めませんでした',
      metric: '表示項目',
      cost: 'コスト',
      tokens: 'トークン',
      total: '合計',
      other: 'その他',
    },
    pricedNote:
      'コストは{{total}}件中{{priced}}件の実行を対象に計算しています。価格が未設定のモデル：{{models}}。',
    filters: {
      reset: '絞り込みを解除',
      allTypes: 'すべての種類',
      agentType: 'エージェントの種類',
      allGroups: 'すべて：{{group}}',
      agent: 'エージェント',
      allAgents: 'すべてのエージェント',
      person: '起動ユーザー',
      allPeople: '全員',
      range: '期間',
      presets: '期間を選択',
    },
    presets: {
      last7: '過去7日間',
      last30: '過去30日間',
      thisMonth: '今月',
      lastMonth: '先月',
      last90: '過去90日間',
    },
    groups: {
      agent: 'エージェント',
      person: '起動ユーザー',
      group: 'グループ',
      subject: '対象',
      day: '日付',
      model: 'モデル',
      tool: '提供元',
      type: 'エージェントの種類',
    },
    columns: {
      runs: '実行回数',
      duration: '所要時間',
      input: '入力',
      output: '出力',
      cacheRead: 'キャッシュ読み取り',
      cacheWrite: 'キャッシュ書き込み',
      cost: '推定コスト',
    },
    tabs: { usage: '使用量', prices: '価格' },
  },
  defaultSkills: {
    title: '既定のスキル',
    description:
      'ここで作業するすべてのエージェントに、これらのスキルも適用されます。',
    save: 'スキルを保存',
    saved: '既定のスキルを保存しました。',
  },
  runs: {
    title: '実行履歴',
    empty: '実行はまだありません',
    loadFailed: '実行履歴を読み込めませんでした',
    unknownAgent: 'エージェント',
    attempt: '全{{max}}回中{{attempt}}回目',
    viewTranscript: '実行内容を表示',
    transcriptTitle: '実行内容',
    viewAll: '{{count}}件をすべて表示',
    allTitle: 'すべての実行（{{count}}）',
    filters: {
      agent: 'エージェント',
      status: '状態',
      allAgents: 'すべてのエージェント',
      allStatuses: 'すべての状態',
    },
    noMatch: '条件に一致する実行はありません',
    cancel: '停止',
    stopping: '停止しています…',
    cancelTitle: 'この実行を停止しますか？',
    cancelDescription:
      '「{{name}}」を停止します。すでに行われた変更はそのまま残ります。',
    cancelRequested: '停止をリクエストしました',
    retry: '再試行',
    retried: 'もう一度実行待ちに追加しました',
    viewBrief: 'プロンプト全体を表示',
    briefTitle: 'プロンプト全体',
    briefDescription:
      '実行環境がこの処理を最後に受け取ったときに、エージェントへ送信された内容です。',
    briefOf: '{{attempt}}回目（受け取り：{{time}}）',
    briefUnavailable: 'この実行のプロンプト全体は表示できません。',
    processDataCleared:
      '保存期間を過ぎたため、この実行の処理データは削除されました。',
    briefFailed: 'プロンプト全体を読み込めませんでした',
    workspaceReset: {
      button: '作業ディレクトリを初期化',
      title: '作業ディレクトリを初期化しますか？',
      description:
        '次回は新しくチェックアウトした状態で実行され、初期化プロンプトも再度送信されます。その実行環境でプッシュしていない変更は失われます。既存のディレクトリを直接使用している場合、そのディレクトリは削除されません。',
      confirm: '初期化',
      done: '次回は新しくチェックアウトした状態で実行されます。',
    },
    stateChanged: '実行の状態が変わったため、履歴を再読み込みしました。',
    status: {
      queued: '待機中',
      dispatched: '割り当て済み',
      running: '実行中',
      completed: 'ターン終了',
      failed: '失敗',
      cancelled: 'キャンセル済み',
      cancelling: '停止中',
    },
    trigger: { retry: '再試行', message: 'メッセージ', consultation: '相談' },
    activity: {
      queued: '「{{name}}」が実行待ちになりました',
      dispatched: '「{{name}}」を起動しています',
      running: '「{{name}}」が作業を開始しました',
      completed: '「{{name}}」のターンが終了しました',
      failed: '「{{name}}」の実行に失敗しました',
      cancelled: '「{{name}}」を停止しました',
    },
    live: {
      working: '「{{name}}」が作業中',
      workingFor: '「{{name}}」が作業中・{{minutes}}分',
      queued: '「{{name}}」は待機中',
    },
  },
  transcript: {
    title: '実行内容',
    notFound: 'この実行は存在しません。',
    waiting: 'エージェントが起動するのを待っています…',
    empty: 'この実行で記録されたイベントはありません。',
    fetchFailed: '新しいイベントを取得できません。再試行中…',
    expand: 'すべて表示',
    truncated: '全文が長すぎて保存できないため、途中までの表示です。',
    summary_one: '作成：{{created}}・イベント{{count}}件',
    summary_other: '作成：{{created}}・イベント{{count}}件',
    took: '所要時間：{{duration}}',
    pendingInputs_one: 'エージェントの対応を待っているコメント：{{count}}件',
    pendingInputs_other: 'エージェントの対応を待っているコメント：{{count}}件',
    inputDelivered_one: 'エージェントに{{count}}件の入力が届きました',
    inputDelivered_other: 'エージェントに{{count}}件の入力が届きました',
    tokens: '入力 {{input}} トークン、出力 {{output}} トークン',
    kinds: {
      text: 'エージェント',
      thinking: '思考',
      toolUse: 'ツール',
      toolResult: '結果',
      allowed: '許可済み',
      denied: '拒否済み',
      input: '入力',
      checkout: 'チェックアウト',
      status: '状態',
      error: 'エラー',
      usage: '使用量',
    },
  },
  failures: {
    runnerUpgrade:
      '実行環境の更新のため中断されました。実行は自動的に再開されます。',
    runnerDiskFull: '実行環境のディスク容量が不足しています。',
    runnerOfflineBeforeStart:
      '実行を開始する前に、実行環境がオフラインになりました。',
    runnerOffline: '実行環境がオフラインになりました。',
    leaseExpired: '実行環境からの報告が途絶えました。',
    startTimeout: '実行環境が制限時間内に実行を開始しませんでした。',
    cancelled: 'キャンセルしました。',
    idleTimeout: 'エージェントの作業が長時間進んでいません。',
    setupFailed: '実行を準備できませんでした。',
    cliUnavailable:
      '実行環境にアプリケーション CLI をインストールできませんでした。',
    workspaceBusy: '作業ディレクトリが使用中です。空いてから再試行します。',
    checkoutFailed: 'リポジトリをチェックアウトできませんでした。',
    toolAuth: '実行環境のコーディングツールにサインインしていません。',
    toolQuota: 'コーディングツールの利用枠を使い切りました。',
    sessionUnavailable:
      'コーディングツールの元のセッションを再開できませんでした。',
    toolRateLimit: 'コーディングツールの呼び出し回数が制限に達しました。',
    toolNetwork: 'コーディングツールが提供元のサービスに接続できませんでした。',
    toolProcess: 'コーディングツールが予期せず終了しました。',
    contextOverflow: '会話が長くなり、モデルが扱える長さを超えました。',
    delegatedQueueTimeout:
      '委任の待機時間が上限を超えたため、取り下げられました。',
    queuedExpired: '制限時間内に実行を引き受けた実行環境はありませんでした。',
    modelUnavailable: 'エージェントのモデルを利用できません。',
    stepLimit:
      'エージェントは、ツールの呼び出し回数が上限に達しても回答できませんでした。',
    policyRefused:
      'ローカルポリシーでこの作業が許可されている実行環境がありません。',
    prepareNetwork:
      '実行の準備中に、実行環境からリポジトリのサーバーに接続できませんでした。',
    repoAccessUnavailable: '現在、一時的にリポジトリにアクセスできません。',
    repoAccessDenied:
      'この実行で使うリポジトリの認証情報を、アプリケーションが発行しませんでした。',
    unknown: '実行に失敗しました。',
  },
  runtimes: {
    pathHint:
      '実行環境は、自身の PATH からコーディングツールを探します。which codex / which claude が動作するターミナルで nocobase-runner service install をもう一度実行し、サービスを再起動してください（nocobase-runner start の再実行でもかまいません）。これで正しい PATH が使われます。',
    quota: {
      ceilingReached: '利用枠のしきい値に達しました',
      ceilingLabel: '停止するしきい値',
      ceilingInput: '{{tool}} の新しい実行を停止する使用率（%）',
      ceilingSave: '適用',
      ceilingInvalid: '1～100の整数を入力するか、空欄にしてください。',
      ceilingPaused:
        '利用枠の一部がしきい値に達しました。対象の新しい作業は、利用枠がリセットされるか、しきい値を変更するまで待機します。',
      workspaceStatus: {
        active: '作業中',
        ended: '終了・削除可能',
        checks: '終了・確認待ち',
        inUse: '保持：使用中',
        changed: '保持：再使用されています',
        trackedChanges: '保持：コミットしていないファイルあり',
        unpushed: '保持：プッシュしていない作業あり',
        missingEvidence: '保持：確認が必要',
        gitFailed: '保持：Git の確認に失敗',
        runNotFound: '保持：実行が見つかりません',
        ownershipUnknown: '保持：所有者を確認できません',
        ambiguousSubject: '保持：タスクを特定できません',
        bindingUnavailable: '保持：関連付けを利用できません',
        subjectUnknown: '保持：タスクが不明',
        unknown: '保持：未確認',
      },
      usageLimit: '利用上限',
      shortReset: '{{time}} にリセット',
      shortUnknown: 'リセット日時は不明',
      automatic: 'リセット時に自動的に解除されます。',
      since: '{{time}} から',
      marks_one: '利用枠切れ {{count}}件',
      marks_other: '利用枠切れ {{count}}件',
      queueHint:
        '利用枠を使い切ったエージェントも選択できます。作業は待機状態になり、待機期限はこれまでと変わりません。',
      partial: '{{available}} で実行可能・{{blocked}} は利用枠切れ',
      workspaceSize: '作業ディレクトリの合計サイズ：{{value}}',
      providers_one: '利用枠切れのプロバイダー {{count}}件',
      providers_other: '利用枠切れのプロバイダー {{count}}件',
      models_one: '利用枠切れのモデル {{count}}件',
      models_other: '利用枠切れのモデル {{count}}件',
      percent: '{{percent}}%',
      runColumns: {
        issue: 'タスク / 会話',
        agent: 'エージェント',
        status: '状態',
        started: '開始日時',
        duration: '所要時間',
      },
      filter: {
        all: 'すべて',
        active: '使用中',
        retained: '保持',
        ended: '終了',
      },
      columns: {
        directory: 'ディレクトリ / タスク',
        type: '種類',
        size: 'サイズ',
        push: 'プッシュの状態',
        status: '状態',
        lastUsed: '最終使用',
      },
      previous: '前へ',
      next: '次へ',
      working: '作業用',
      readOnly: '読み取り専用のコピー',
      clean: 'プッシュ済み',
      unpushed: '未確認',
      overview: '概要',
      workspaces: '作業ディレクトリ',
      runs: '実行履歴',
      title: '利用枠',
      reached: '利用枠切れ',
      unknown: 'リセット日時は不明',
      resets: '{{time}} にリセット',
      near: '上限間近',
      clear: '解除',
      clearMark: '記録を解除',
      confirmTitle: '「{{target}}」の古い利用枠の記録を解除しますか？',
      confirm:
        '利用枠が回復したことを確認してから解除してください。解除すると、「{{target}}」はすぐに作業を受け取れるようになり、次の実行で実際の使用量が改めて報告されます。',
      observed: '最終報告：{{time}}',
      usedPercent: '{{percent}}% 使用済み',
      noUsage: '利用枠のデータはまだありません',
      hint: 'リセット日時になるか、ツールが利用枠の回復を報告すると、自動的に解除されます。手動での解除は、回復を確認してから行ってください。解除できるのは、実行環境の所有者と管理者だけです。',
      ceilingSaved:
        '使用率が {{value}}% になると、{{tool}} は新しい実行を停止します',
      ceilingRemoved: '{{tool}} の使用率による停止を解除しました',
    },
    workspaces: {
      paused:
        'ディスクの空き容量が回復するまで、新しい作業の受け付けを停止しています。実行中の作業は続行します。',
      working: '種類：作業ディレクトリ',
      readOnly: '種類：読み取り専用のコピー',
      size: 'サイズ：{{value}}',
      pushed: 'プッシュの状態：未プッシュの作業なし',
      unpushed:
        'プッシュの状態：未コミット、未プッシュ、または未確認の作業あり',
      notApplicable: 'プッシュの状態：対象外',
      title: '作業ディレクトリの診断',
      low: 'ディスク容量不足',
      previousLow: '前回の報告：ディスク容量不足',
      notReported: '作業ディレクトリの報告はまだありません',
      diskUnknown: 'ディスク容量を取得できませんでした',
      thresholdOff: '空き容量の警告は設定されていません',
      free: '空き容量：{{value}}',
      threshold: '最小空き容量：{{value}}',
      reportedAt: '最終報告：{{time}}',
      stale: '前回報告された値です。現在のディスク容量は未確認です。',
      empty: '最新の報告に作業ディレクトリはありません',
      ended: '終了',
      active: '作業中',
      unknown: '作業が終了したか確認できません',
      oldRunner: 'この実行環境からは、まだ理由が報告されていません',
      noCleanup: 'ローカルでの削除結果はまだ届いていません',
      discardsUntracked: '削除すると、Git で追跡していないファイルも失われます',
      decision: {
        settled: '作業は終了しました。削除前にローカルでの確認が必要です。',
        active: '作業中',
        runNotFound: '確認できません：実行が見つかりません',
        ownershipUnknown:
          '確認できません：実行環境の所有者を確認できませんでした',
        ambiguousSubject: '確認できません：対象を特定できません',
        bindingUnavailable:
          '確認できません：アプリケーションに作業ディレクトリとの関連付けがありません',
        subjectUnknown:
          '確認できません：アプリケーションが対象を特定できませんでした',
      },
      cleanup: {
        allowed: '終了。削除できます。',
        inUse: '保持：ディレクトリを使用中',
        changed: '保持：ディレクトリが再使用されています',
        trackedChanges:
          '保持：追跡中のファイルにコミットしていない変更があります',
        unpushed:
          '保持：プッシュしていないコミットがあるか、ローカルのコミットデータが不足しています',
        missingEvidence: '保持：コミットを確認するための情報が足りません',
        gitFailed: '保持：Git の確認に失敗しました',
      },
    },
    title: '実行環境',
    description:
      'エージェントの実行環境を管理し、利用できるコーディングツールを確認します。',
    add: '実行環境を追加',
    loadFailed: '実行環境を読み込めませんでした',
    emptyTitle: '接続済みの実行環境はまだありません',
    emptyDescription:
      '実行環境を接続すると、Coding Agent がそこでコーディングツールを使って作業できます。',
    noneConnected: '接続済みの実行環境はありません',
    revokedList_one: '失効した実行環境 {{count}}台',
    revokedList_other: '失効した実行環境 {{count}}台',
    lastSeen: '最終通信：{{time}}',
    activity: {
      online: 'オンライン {{active}}/{{slots}}',
      busy: '使用中 {{active}}/{{slots}}',
      low_disk: 'ディスク容量不足 {{active}}/{{slots}}',
      offline: 'オフライン・{{time}}',
      offlineNever: 'オフライン',
    },
    toolUsage: {
      short: '同時 {{used}}/{{limit}}',
      hint: '{{tool}} の同時実行は最大{{limit}}件、現在{{used}}件を実行中',
    },
    toolSlots: {
      label: 'コーディングツールごとの上限',
      hint: 'コーディングツールごとの同時実行数の上限です。契約で使えるセッション数が少ないツールは、小さめに設定してください。空欄の場合は、実行環境全体の上限だけが適用されます。',
      none: 'なし',
      invalid: '1～64の整数を入力するか、空欄にしてください。',
      inputLabel: '{{tool}} の同時実行数',
      overTotal:
        '{{tools}} の上限が、最大同時実行数（{{slots}}）を超えています。同時に実行されるのは最大{{slots}}件です。',
      noneChecked:
        '上限を設定するには、先に上でコーディングツールを選択してください。',
    },
    modelDetection: {
      failed: 'モデルを検出できませんでした',
      timedOut: 'モデルの検出がタイムアウトしました',
      commandFailed: 'モデル一覧の取得コマンドが失敗しました',
      invalidResponse: 'モデル一覧の応答が正しくありません',
    },
    toolTable: {
      tool: 'ツール',
      enabled: '有効',
      state: '状態',
      limit: '同時実行数',
      active: '実行中',
    },
    policy: {
      title: 'ローカルポリシー',
      description:
        '所有者がこの実行環境に許可している作業の範囲です（実行環境からの報告による）。ここでは変更できません。そのマシンで設定してください。',
      none: 'ローカルポリシーはありません。登録された範囲の作業をすべて受け付けます。',
      any: 'すべて',
      nothing: 'なし',
      agents: 'エージェント',
      subjects: '対象',
      repos: 'リポジトリ',
    },
    variables: {
      title: 'このマシンの変数',
      description:
        '値を実行環境から取得する設定の変数に対して、このマシンが提供できる変数の一覧です。表示されるのは名前だけで、値はマシンに残ります。マシン上で `nocobase-runner env set NAME` を実行して設定するか、`--pass-env NAME` で渡してください。',
      none: 'ありません。実行環境から変数を取得する実行は、ここでは開始前に失敗します。',
      unknown:
        '報告されていません。実行環境のバージョンが古く、この機能に対応していません。更新すると表示されます。',
    },
    jobs: {
      allow: 'ビルドジョブを許可',
      hint: 'このアプリケーションで設定したビルドなどの処理を、モデルを使わずに実行します。この実行環境が対応しているもの：{{kinds}}。',
      unsupported:
        'この実行環境はジョブに対応していません。有効にするには、実行環境を更新してください。',
    },
    noTools: 'コーディングツールが見つかりません',
    actionsFor: '「{{name}}」の操作',
    columns: {
      name: '名前',
      status: '状態',
      tools: 'ツール',
      sharing: '利用範囲',
      version: '実行環境',
      lastSeen: '最終通信',
      slots: '最大同時実行数',
    },
    detail: {
      general: '一般',
      tools: 'ツール',
      toolsDescription:
        '選択したツールだけを検出し、そのツールの作業を受け付けます。オン・オフと上限は「保存」を押すと反映されます。',
      version: '実行環境 {{version}}',
      runs: '最近の実行',
      runsEmpty: '実行はまだありません',
      runsTotal: '全{{count}}件',
      runsPagination: '実行履歴のページ切り替え',
      runsPrevious: '前へ',
      runsNext: '次へ',
      runsPage: '{{page}} / {{pageCount}} ページ',
      runsFailed: '実行の一覧を読み込めませんでした。',
      readOnly: '変更できるのは所有者だけです。',
      owner: '所有者：{{name}}',
    },
    status: {
      updatePending: '実行環境の更新待ち',
      pruning: '実行環境の共有キャッシュを整理中',
      online: 'オンライン',
      offline: 'オフライン',
      revoked: '失効',
      upgrade_required: '更新が必要',
    },
    upgradeRequired: {
      title: 'この実行環境は更新が必要です',
      older:
        'この実行環境（{{version}}）が使用しているエージェントプロトコルは {{protocol}} ですが、このアプリケーションには {{required}} が必要です。接続は維持されますが、更新するまで作業は実行されません。',
      newer:
        'この実行環境（{{version}}）が使用しているエージェントプロトコル {{protocol}} は、このアプリケーション（プロトコル {{required}}）より新しいものです。接続は維持されますが、このアプリケーションが配布する版に入れ替えるまで作業は実行されません。',
      latest:
        'このアプリケーションが配布している実行環境は {{latest}} です。更新するには、対象のマシンで次を実行してください：',
      noLatest:
        'プロトコル {{required}} に対応した実行環境をインストールするか、対象のマシンで次を実行して更新してください：',
      reinstall:
        '実行環境のインストール方法が報告されていません。「実行環境を追加」のコマンドを使って、対象のマシンに再インストールしてください。',
    },
    tool: {
      checking: '検出待ち',
      failed: '検出できませんでした',
      redetect: '再検出',
      notProvided: '未提供',
      signedIn: 'サインイン済み',
      signedOut: 'サインインが必要',
      notInstalled: '未インストール',
      off: 'オフ',
      offHint: 'オフ：このツールの作業は、この実行環境に割り当てられません。',
      enableLabel: '「{{name}}」で {{tool}} を実行',
      version: 'バージョン {{version}}',
      redetectRequested:
        '「{{name}}」にコーディングツールの再検出をリクエストしました',
    },
    trust: {
      isolationHint:
        '個人用か共有かにかかわらず、実行環境は VM などの隔離された環境で動かしてください。エージェントにはすべての操作権限があり、実行環境はサンドボックスではありません。',
      label: '利用範囲',
      team: '共有',
      teamHint:
        'すべてのユーザーが開始したタスクを実行し、そのユーザーの変数とシークレットを受け取ります。',
      ownerOnly: '個人用',
      ownerOnlyHint:
        '所有者が開始したタスクだけを実行します。自分で追加した実行環境は、初期設定では個人用です。',
      personalOnly:
        'この実行環境は個人用になり、所有者が開始したタスクだけを実行します。後からすべてのユーザーと共有できます。',
    },
    share: {
      title: '「{{name}}」をすべてのユーザーと共有しますか？',
      description:
        '他のユーザーの実行も、そのユーザーの変数やシークレットとともにこの実行環境で処理され、環境内のデータを読み取れるようになります。問題がない場合だけ共有してください。',
      confirm: 'すべてのユーザーと共有',
    },
    edit: {
      button: '編集',
      title: '「{{name}}」を編集',
      name: '名前',
      nameRequired: '名前を入力してください。',
      slotsHint: 'この実行環境で同時に処理できる実行の数です。',
      slotsInvalid: '1～64の整数を入力してください。',
      saved: '「{{name}}」を保存しました',
    },
    upgrade: {
      show: 'バージョン {{version}}：新しいバージョンがあります',
      available: '更新あり',
      badge: '更新可能',
      latest: '最新',
      installed: 'バージョン {{version}}',
      title: '「{{name}}」に新しいバージョンがあります',
      description:
        'インストール済み：{{version}}、配布中の最新版：{{latest}}。',
      hint: 'エージェントが動作していないときに自動で更新されます。今すぐ更新するには、対象のマシンで次を実行してください。',
    },
    revoke: {
      title: '「{{name}}」の認証情報を失効させますか？',
      description:
        '実行環境は次回の通信時に停止し、処理中の実行は待機状態に戻ります。再び接続するには、実行環境をもう一度追加してください。',
      confirm: '失効させる',
      done: '「{{name}}」の認証情報を失効させました',
    },
    delete: {
      title: '「{{name}}」を削除しますか？',
      description:
        '失効した実行環境が一覧から削除されます。過去の実行履歴は残ります。',
      confirm: '削除',
      done: '「{{name}}」を削除しました',
    },
    filters: {
      allSharing: 'すべての利用範囲',
      allStatuses: 'すべての状態',
      allTools: 'すべてのコーディングツール',
      clear: '絞り込みを解除',
      sharing: '利用範囲',
      status: '状態',
      tool: 'コーディングツール',
    },
    noMatch: '検索や絞り込みの条件に一致する実行環境はありません',
    search: '名前、マシン、所有者で検索',
  },
  connect: {
    manual: '手動でインストール',
    promptTitle: 'エージェントに設定を任せる',
    promptCopy: 'エージェント用のプロンプトをコピー',
    promptShow: 'プロンプトを表示',
    promptHide: 'プロンプトを隠す',
    promptHint:
      '対象のマシンで動作するエージェント（Claude Code、Codex など）にこのプロンプトを渡すと、以下の手順を代わりに実行します。1回限りの認証情報が含まれるため、そのエージェント以外には渡さないでください。',
    windowsPowerShell:
      '1. WSL をインストールします。PowerShell で次を実行し、Windows を再起動してください：',
    windowsUbuntu:
      '2. Ubuntu を開き、下の Linux 用コマンドを実行します。Node.js とコーディングツールは、WSL の Ubuntu 内にインストールしてください。',
    windowsNetwork:
      'WSL からインターネットに接続できない場合は、WSL のミラーモードネットワークを有効にしてください。',
    promptWindows:
      'まず、自分が WSL の Ubuntu 内で動作しているかを確認してください。WSL の Ubuntu でない場合は、そこで中止し、インストールや登録のコマンドは実行しないでください。その場合はユーザーに、PowerShell で wsl --install を実行して Windows を再起動し、WSL の Ubuntu でエージェントを開いて、このプロンプトをもう一度実行するよう伝えてください。以下の手順は、WSL の Ubuntu 内でのみ進めてください。Node.js とコーディングツールは、どちらも WSL 内にインストールしてください。WSL からインターネットに接続できない場合は、ミラーモードネットワークを有効にしてください。\n\n',
    promptBody:
      'このマシンを NocoBase の実行環境として設定してください。VM などの隔離された環境を使ってください。エージェントにはすべての操作権限があり、実行環境はサンドボックスではありません。\n\nNode.js 24 以降がインストールされていること、次のコーディングツールがインストール済みかつサインイン済みであることを確認してください：{{tools}}。ツールは snap パッケージではなく、公式の方法でインストールしてください。\n\n次の1回限りの登録コマンドを実行してください。実行環境とアプリケーション CLI をインストールし、実行環境を登録して、バックグラウンドサービスを設定します：\n{{command}}\n\nよくある問題に対処してください。サービスの PATH にコーディングツールが含まれるようにします（インストールしたターミナルで which codex / which claude を確認し、nocobase-runner service install を再実行してサービスを再起動します）。必要に応じて、ダウンロード用とサービス用のプロキシを設定します。npm のグローバルインストールで権限が不足する場合は、sudo npm install を使わず、ユーザーが所有する prefix または Node のバージョン管理ツールで解決します。\n\n最後に nocobase-runner status を実行し、接続とコーディングツールを確認してください。サインインやネットワークの設定など、私が行う手順が残っていれば報告してください。登録用の認証情報はシークレットとして扱い、報告に含めないでください。',
    title: '実行環境を追加',
    description:
      'コーディングツールと利用範囲を選択してから、対象のマシンに実行環境をセットアップします。',
    createCredential: 'インストールコマンドを生成',
    advanced: '詳細設定：コーディングツールごとの上限',
    run: '対象のマシンで次を実行してください。このアプリケーションから実行環境（nocobase-runner）とアプリケーション CLI をダウンロードし、実行環境を登録して、ログイン時に自動で起動するよう設定します。',
    nodeRequired:
      '対象のマシンには Node.js 24 以降が必要です（node --version で確認できます）。見つからない場合、コマンドは停止し、インストール方法を表示します。',
    installed:
      'nocobase-runner がインストール済みの場合は、登録だけを行ってください：',
    tokenOnce:
      'このコマンドには、「{{trust}}」の実行環境を追加するための1回限りの認証情報が含まれています。使用できるのは1回だけで、有効期限は {{time}} です。',
    after:
      '数秒後に、検出されたコーディングツールとともに実行環境が一覧に表示されます…',
    tokenTools: 'コーディングツール：{{tools}}。',
    tools: 'コーディングツール',
    toolsHint:
      '選択したツールだけを検出し、そのツールの作業を割り当てます。「実行環境」ページでいつでも変更できます。',
    toolsRequired: 'コーディングツールを1つ以上選択してください。',
    slots: '最大同時実行数',
    slotsHint:
      'この実行環境で同時に処理できる実行の数です。「実行環境」ページでいつでも変更できます。',
    tokenSlots: '最大同時実行数：{{slots}}。',
    tokenToolSlots: 'コーディングツールごと：{{limits}}。',
    connected: '「{{name}}」が接続しました。',
    done: '完了',
    system: { macos: 'macOS', linux: 'Linux', windows: 'Windows' },
  },
  chat: {
    clamp: { more: 'もっと見る', less: '折りたたむ' },
    options: {
      title: '会話の設定',
      summary: '会話の設定：{{summary}}',
      effort: '推論レベル',
      effortValue: '推論レベル：{{level}}',
      providerDefault: 'プロバイダーの既定',
      agentDefault: '既定',
      defaultEffort: '既定',
      runner: '実行環境',
      runnerValue: '実行環境：{{name}}',
      chooseRunner: '実行環境を選択',
      online: '{{n}}台がオンライン',
      auto: '自動',
      autoHint: '個人設定に従う',
      team: '共有',
      personal: '個人用',
      noOtherRunner: 'ほかに利用できる実行環境はありません',
      switchTitle: '実行環境を「{{name}}」に切り替えますか？',
      switchDescription:
        '現在実行中の処理は中断されません。次のメッセージからこの会話は「{{name}}」で処理され、新しいツールコンテキストが始まります。「{{current}}」にある一時的な状態は引き継がれません。',
      switchConfirm: '切り替える',
      cancel: 'キャンセル',
      pending:
        '次のメッセージから実行環境「{{name}}」に切り替わります（コンテキストは新規）',
      pendingShort: '次のメッセージから「{{name}}」',
      pendingUnavailable:
        '「{{name}}」は利用できなくなりました。切り替えを取り消すか、別の実行環境を選択してください。',
      runnerUnavailable:
        '「{{name}}」は現在利用できません。別の実行環境を選択するか、「自動」に切り替えてください。',
      useAuto: '「自動」を使用',
      undo: '元に戻す',
      efforts: {
        off: 'オフ',
        minimal: '最小',
        low: '低',
        medium: '中',
        high: '高',
        xhigh: '非常に高い',
        max: '最高',
        ultra: 'Ultra',
      },
    },
    process: {
      separator: ' · ',
      plan: '計画 {{done}}/{{total}}',
      inProgress: '進行中…',
      thinking: '考えています…',
      failed_one: '{{count}}件失敗',
      failed_other: '{{count}}件失敗',
      counts: {
        think_one: '{{count}}回思考',
        think_other: '{{count}}回思考',
        execute_one: 'コマンドを{{count}}件実行',
        execute_other: 'コマンドを{{count}}件実行',
        read_one: 'ファイルを{{count}}件読み取り',
        read_other: 'ファイルを{{count}}件読み取り',
        skill_one: 'スキルを{{count}}件読み取り',
        skill_other: 'スキルを{{count}}件読み取り',
        edit_one: 'ファイルを{{count}}件編集',
        edit_other: 'ファイルを{{count}}件編集',
        search_one: '{{count}}回検索',
        search_other: '{{count}}回検索',
        fetch_one: 'ページを{{count}}件取得',
        fetch_other: 'ページを{{count}}件取得',
        other_one: 'ツールを{{count}}件使用',
        other_other: 'ツールを{{count}}件使用',
      },
      kinds: {
        think: '思考',
        execute: '実行',
        read: '読み取り',
        skill: 'スキル',
        edit: '編集',
        search: '検索',
        fetch: '取得',
        other: 'ツール',
      },
      actions: {
        write: '書き込み',
        create: '作成',
        delete: '削除',
        move: '移動',
      },
      status: {
        running: '実行中',
        stopped: '停止',
        interrupted: '中断',
        noOutput: '出力なし',
        exitCode: '終了コード {{code}}',
      },
      meta: {
        lines_one: '{{count}}行',
        lines_other: '{{count}}行',
        results_one: '{{count}}件の結果',
        results_other: '{{count}}件の結果',
      },
      output: {
        full: '出力をすべて表示',
        hideFull: '出力を折りたたむ',
        truncated: '出力が64 KBを超えたため、超過分は省略されました。',
        unavailable: '保存済みの出力を読み込めませんでした。',
        loading: '保存済みの出力を読み込み中…',
        omitted: '… 前の{{count}}行を省略',
        tail: '全{{total}}行 · 最後の{{shown}}行を表示',
      },
      input: '入力',
      result: '結果',
      subAgent: {
        title: 'サブエージェント · {{task}}',
        untitled: 'サブエージェント',
        running: '実行中…',
        done: '完了',
        failed: '失敗',
        interrupted: '中断',
        steps_one: '{{count}}ステップ',
        steps_other: '{{count}}ステップ',
      },
      turn: {
        cancelled: '停止しました',
        failed: '失敗しました',
        seconds_one: '所要時間 {{count}}秒',
        seconds_other: '所要時間 {{count}}秒',
        minutes: '所要時間 {{minutes}}分{{seconds}}秒',
        input: '入力 {{count}}',
        cached: 'キャッシュ {{count}}',
        output: '出力 {{count}}',
      },
      phase: {
        waiting: '実行環境が作業を受け取るのを待っています…',
        preparing: 'ワークスペースを準備中…',
        starting: 'エージェントを起動中…',
        thinking: '考えています…',
      },
      stages: {
        waiting: '実行環境が受け取り',
        preparing: 'ワークスペースを準備',
        starting: 'エージェントを起動',
        thinking: '思考',
      },
    },
    review: {
      waiting: '承認待ち · {{action}}',
      actions: {
        execute: 'コマンドを実行',
        edit: 'ファイルを変更',
        read: 'ファイルを読み取り',
        other: '{{tool}} を使用',
      },
      approved: '承認しました',
      denied: '拒否しました',
      reason: '理由：{{reason}}',
    },
    queue: {
      queued: '待機中 · このターンの終了後に処理',
      withdrawn: '取り消し済み',
      unanswered: '未回答：先にターンが終了しました',
      withdraw: '取り消す',
      taken: 'エージェントがすでに受け取っています',
    },
    code: { copy: 'コピー', copied: 'コピーしました' },
    failure: {
      stepLimit:
        'ステップ数が上限の{{limit}}に達したため、このターンを一時停止しました。会話とツールの結果は残っています。',
      detailsUnavailable: 'モデルのエラーの詳細を読み込めませんでした。',
      detailsLoading: '詳細を読み込み中…',
      providerCode: 'プロバイダーのエラーコード：{{code}}',
      providerStatus: 'プロバイダーの HTTP ステータス：{{status}}',
      model: {
        quota:
          'モデルサービスの利用枠を使い切りました。アカウントの利用枠または利用上限金額を確認してください。',
        rateLimit:
          'モデルサービスへのリクエストが多すぎます。しばらくしてからもう一度お試しください。',
        authentication:
          'モデルサービスの認証に失敗しました。管理者に設定の確認を依頼してください。',
        timeout: 'リクエストがタイムアウトしました。もう一度お試しください。',
        contextOverflow:
          '会話の長さがモデルのコンテキスト上限を超えました。新しい会話を始めてください。',
        unavailable:
          'モデルサービスは一時的に利用できません。しばらくしてからもう一度お試しください。',
      },
      failed: '回答できませんでした',
      unknown: '結果を確認できません',
      cancelled: 'キャンセルしました',
      paused: '一時停止しました',
      continue: '続ける',
      check:
        '一部の操作がすでに完了している可能性があります。確認してから再送信してください。',
      disconnected:
        '接続が中断されました。この回答はすでに完了している可能性があります。履歴を更新して確認してから、再送信するか決めてください。',
      unconfirmed:
        '一部の操作がすでに完了している可能性があります。履歴を更新して確認してから、再送信するか決めてください。',
      resend: '再送信',
      details: '詳細を表示',
      hideDetails: '詳細を隠す',
      retry: '再試行',
      log: '実行履歴を表示',
      hideLog: '実行履歴を隠す',
      retryFailed:
        'もう一度実行できませんでした。すでに再試行されている可能性があります。会話を更新してください。',
      sendAgain:
        '再試行しても、エージェントにメッセージが再度渡されるとは限りません。続けるにはもう一度送信するか、実行履歴を確認してください。',
    },
    thinking: {
      levels: {
        'provider-default': '既定',
        none: 'オフ',
        minimal: '最小',
        low: '低',
        medium: '中',
        high: '高',
        xhigh: '非常に高い',
      },
      adjusted:
        'このモデルは思考レベル「{{requested}}」に対応していないため、この回答では「{{used}}」を使用しました。',
      adjustedToDefault:
        'このモデルは思考レベル「{{requested}}」に対応していないため、この回答ではプロバイダーの既定値を使用しました。',
      warning:
        'この回答には、思考レベル「{{level}}」が適用されていない可能性があります。',
      title: '思考レベル',
      choose: '思考レベル：{{level}}',
      useDefault: 'プロバイダーの既定値を使用',
    },
    fileInputFailures: {
      imageCapability:
        'このモデルは画像入力に対応していません。画像入力に対応したモデルに切り替えてください。',
      unsupportedFormat:
        '選択中のモデルはこの形式の添付ファイルに対応しておらず、テキストを抽出することもできません。対応している文書形式か、ファイル入力に対応したモデルを使ってください。',
      formatMismatch:
        '添付ファイルの名前とファイルの種類が一致しません。形式を確認して、もう一度アップロードしてください。',
      invalidInline:
        '添付ファイルのデータが正しくないか、サイズが大きすぎます。もう一度アップロードするか、小さいファイルを使ってください。',
      fileTooLarge:
        '添付ファイルのサイズが上限を超えています。小さいファイルを使ってください。',
      inputTooLarge:
        'この会話の添付ファイルの合計サイズが上限を超えています。小さいファイルを使うか、新しい会話を始めてください。',
      documentTooLarge:
        '添付ファイルから抽出したテキストが長すぎます。小さいファイルを使ってください。',
      contextTooLarge:
        'この会話の添付ファイルから抽出したテキストの合計が長すぎます。小さいファイルを使うか、新しい会話を始めてください。',
      fileCount:
        'この会話のファイル数が上限の100件を超えました。新しい会話を始めてください。',
      nativeFileCount:
        'モデルに直接渡せるファイルの数を超えました。添付ファイルを減らすか、テキストを抽出できる文書に変換してください。',
      unreadable:
        '添付ファイルに読み取れるテキストがありません。スキャンした文書は、先に OCR で文字認識してください。',
      extractionFailed:
        '添付ファイルからテキストを抽出できませんでした。文書を開けることを確認して、もう一度アップロードしてください。',
      extractionTimeout:
        '添付ファイルのテキスト抽出が時間内に終わりませんでした。小さいファイルを使うか、もう一度お試しください。',
      preparationFailed:
        '添付ファイルを処理できませんでした。アクセス権限とファイル形式を確認して、もう一度お試しください。',
    },
    untitled: '無題の会話',
    renamed: '名前を変更しました',
    archivedNamed: '「{{title}}」をアーカイブしました',
    unarchived: '会話を復元しました',
    undo: '元に戻す',
    sendFailed: 'メッセージを送信できませんでした。もう一度お試しください。',
    availability: {
      online: 'オンライン',
      agentMissing: '削除済み',
      agentArchived: '無効',
      forbidden: '利用権限なし',
      noModel: '先にチャットモデルを設定してください',
      noRunner: 'オンラインの実行環境がないため選択できません',
      othersPersonal: '他のユーザーの個人用実行環境でのみ利用可能',
      modelUnavailable: 'モデルを利用できません',
    },
    offline: {
      fallbackDone: 'この会話で使うエージェントを切り替えました',
      restoreDone: '元のエージェントに戻しました',
      newSession:
        'エージェントは新しいセッションを開始し、この会話を読み直します。',
      agentMissing: '「{{name}}」は存在しないか、すでに削除されています',
      agentArchived: '「{{name}}」は無効になっています',
      forbidden: '「{{name}}」を利用する権限がなくなりました',
      noModel: '先にチャットモデルを設定してください',
      noRunner:
        '現在、「{{name}}」を実行できるオンラインの実行環境がありません',
      othersPersonal:
        '「{{name}}」は他のユーザーの個人用実行環境でしか利用できません。自分の実行環境を接続してください。',
      modelUnavailable:
        '「{{name}}」のモデルを利用できません。管理者に確認してください。',
      kept: 'メッセージは保存されています。応答できるようになりしだい回答します。',
      fallback: 'この会話で別のエージェントを使う',
      usingDefault:
        'この会話では、一時的に「{{own}}」の代わりに「{{name}}」が回答しています。',
      restore: '「{{own}}」に戻す',
    },
    notice: {
      switchedToDefault:
        '「{{own}}」が利用できるようになるまで、システムの既定である「{{name}}」に切り替えました。',
      switchedToOnline:
        '現在、「{{own}}」で利用できる実行環境がありません。利用できるようになるまで「{{name}}」が回答します。',
      onlineFallbackUnavailable:
        '代わりの Chat Agent が回答できません（{{reason}}）。「{{own}}」のまま、実行環境が利用できるようになるのを待ちます。',
      switchedAgent: '会話の履歴を引き継いで「{{name}}」に切り替えました。',
      switchedBack: '「{{name}}」に戻しました。',
      runFailed: 'エージェントが回答する前に停止しました。',
      runFailedReason: 'エージェントが回答する前に停止しました：{{reason}}',
      runCancelled: 'キャンセルをリクエストしました。',
    },
    consultation: {
      unavailableTitle: '相談先のエージェントは表示できません',
      snapshotTitle: '当時の相談先：{{name}}',
      title: '「{{name}}」に相談しました',
      question: '質問',
      answer: '回答',
      steps: '相談先の手順',
      usage:
        '入力 {{input}} トークン、出力 {{output}} トークンを使用しました。',
      state: {
        running: '回答中…',
        completed: '回答済み',
        failed: '失敗',
        refused: '拒否',
      },
    },
    steps: {
      thinking: '考えています…',
      reading: '{{subject}}を確認中',
      working: '{{subject}}を処理中',
      count_one: '{{count}}ステップ',
      count_other: '{{count}}ステップ',
      title: '手順',
      waiting: '実行環境が作業を受け取るのを待っています…',
      starting: '開始しています…',
      started: 'エージェントが回答しています。',
      finished: 'エージェントの回答が完了しました。',
    },
    agents: {
      personalOnly: '個人用の実行環境のみ',
      hint: '有効なエージェントの一覧です。現在回答できないものには理由が表示されます。回答は実行環境で処理されるため、最初の返信までに通常は数秒かかります。',
      chooseFor: 'エージェントを選択',
      empty: '選択できるエージェントはありません',
      none: 'エージェントなし',
      unknown: '不明なエージェント',
      placeholder: 'エージェントを選択',
      myDefault: '自分の既定',
      systemDefault: 'システムの既定',
      models: 'モデル',
      defaultModel: '既定のモデル',
      runnerAgents: 'エージェント',
      modelPlaceholder: 'モデルを選択',
      modelSwitch:
        'モデル：{{name}} · {{service}}。モデルまたはエージェントを選択',
      modelOnlySwitch: 'モデル：{{name}} · {{service}}。モデルを選択',
      modelLoadFailed: 'チャットモデルを読み込めませんでした',
      modelChangeFailed: 'モデルを変更できたか確認できませんでした',
      modelHint: '会話に使うオンラインモデルを選択してください。',
      mixedHint:
        '会話に使うオンラインモデル、または実行環境上のエージェントを選択してください。',
      search: 'モデルまたはエージェントを検索',
      noResults: '一致するモデルやエージェントはありません',
      switch: 'エージェント：{{name}}。別のエージェントを選択',
      withStatus: '{{name}}、{{status}}',
      chatWith: 'チャット相手',
      startWith: '新しい会話の相手',
      boundHint:
        '会話ごとにエージェントは固定されています。別のエージェントを選ぶと、新しい会話が始まります。',
      noneToChat: '会話できるエージェントはありません',
      field: 'エージェント：{{name}}',
      personal: '個人用の実行環境のみ',
      temporary: '一時的',
      chatHint:
        '有効なエージェントの一覧です。現在回答できないものには理由が表示されます。Chat Agent はモデルサービスを使って回答し、Coding Agent は利用できる実行環境が見つかるまで待機します。',
    },
    sharing: {
      related: '関連レコード',
      title: 'スナップショットを共有',
      description:
        '相手に表示されるのは、共有した時点までの内容です。進行中のターンは含まれません。内容を更新するには、もう一度共有してください。',
      sensitive:
        'この会話には機密情報が含まれている可能性があります。内容を見る必要がある人とだけ共有してください。',
      asOf: '{{time}} 時点の内容を共有中',
      agentUnavailable: '「{{name}}」は利用できなくなりました。',
      recipient: 'アプリケーションのユーザーを選択',
      share: '共有',
      update: '更新',
      revoke: '共有を取り消す',
      copy: 'リンクをコピー',
      copied: 'リンクをコピーしました',
      copyFailed: 'リンクをコピーできませんでした',
      none: 'まだ誰とも共有していません',
      failed:
        '共有情報を読み込めなかったか、更新できませんでした。もう一度お試しください。',
      failedRecipients:
        '{{names}} とは共有できませんでした。選択はそのまま残っているので、もう一度お試しください。',
      older: '以前のメッセージを読み込む',
      empty: '共有された内容には、完了したターンがありません。',
    },
    webSearch: {
      title: 'Web 検索',
      queryCount: '検索キーワード：{{count}}件',
      expand: '展開',
      collapse: '折りたたむ',
      toggle: 'Web を検索',
      unsupported: 'Web 検索を使うには、対応しているモデルを選択してください。',
      searching: '検索中…',
      completed: '情報源を取得しました',
      unverified: '検索の実行は未確認',
      unverifiedNotice:
        '回答に検索の根拠が含まれていません。実際に検索したか、情報が新しいか、情報源は何かを確認できませんでした。',
      partial: '一部の検索に失敗しました',
      failed: '検索を利用できません',
      cancelled: '検索をキャンセルしました',
      interrupted: '検索が中断されました',
      timeout: '検索がタイムアウトしました。',
      unavailable: '現在、検索は一時的に利用できません。',
      noEvidence: '確認できる Web 上の根拠は得られませんでした。',
      sources: '情報源',
    },
    cancel: 'キャンセル',
    editMessage: '編集',
    copyMessage: 'コピー',
    refreshReply: '再生成',
    copyFailed: 'メッセージをコピーできませんでした。',
    resend: {
      rejected:
        'メッセージは再送信されませんでした。編集した内容は残っています。',
      unknown:
        '再送信できたか確認できません。メッセージがすでに届いている可能性があります。履歴を更新し、しばらく待ってから再試行してください。',
      needsSync:
        'メッセージは受け付けられましたが、履歴にまだ反映されていません。再送信せず、履歴を更新してください。',
    },
    contextFailed:
      '選択したコンテキストを読み込めなかったか、メッセージを送信できませんでした。現在のページを確認して、もう一度お試しください。',
    approval: {
      denyReason: '理由（任意）',
      confirmDeny: '拒否する',
      cancelDeny: 'キャンセル',
      request: 'このツールを実行するには承認が必要です。',
      approve: '承認',
      deny: '拒否',
      denied: 'ツールの実行を拒否しました。',
      failed:
        '承認の結果を確認できませんでした。保存済みのメッセージを更新してから、もう一度お試しください。',
    },
    feedback: {
      sending: '送信中…',
      waiting: 'エージェントの応答を待っています…',
      thinking: '考えています…',
      stopping:
        '停止をリクエストしました。エージェントが終了するのを待っています…',
    },
    historicalReadOnly:
      'この過去の会話は閲覧のみ可能です。続けるには、新しいチャットを始めてください。',
    connectionUnknown:
      '接続が中断され、結果を確認できません。保存済みの履歴を更新してから、再送信するか決めてください。',
    allowAnother: '再送信を許可（重複する可能性あり）',
    refreshHistory: '履歴を更新',
    title: 'エージェントチャット',
    ask: 'エージェントに質問',
    launcher: 'チャットを開く',
    closeLauncher: 'チャットを閉じる',
    close: '閉じる',
    expand: '全幅',
    restoreSize: 'サイドパネルに戻す',
    openPage: '全画面で開く',
    openInPanel: 'サイドパネルで開く',
    openInPanelSending: 'メッセージの送信が終わるとサイドパネルで開けます',
    openPageSending: 'メッセージの送信が終わると全画面で開きます',
    focusPageComposer: '入力欄へ移動',
    pageReadOnly: '共有された会話は閲覧のみ可能です',
    resizePanel: 'パネルの幅を変更',
    emptyDescriptionPage:
      '何でも質問できます。依頼したい作業を説明することもできます。',
    more: 'その他',
    newConversation: '新しい会話',
    rename: '名前を変更',
    renameHint: '{{title}}（クリックして名前を変更）',
    archive: 'アーカイブ',
    unarchive: 'アーカイブを解除',
    you: 'あなた',
    agentGone: '削除されたエージェント',
    chatAgentGone:
      'この会話のエージェントは利用できなくなりました。会話の閲覧はできますが、続けることはできません。別のエージェントで新しい会話を始めてください。',
    anyAgent: 'エージェント',
    loadFailed: '会話を読み込めませんでした',
    notFound: 'この会話は開けません',
    notFoundDescription:
      '削除されたか、他のユーザーの会話である可能性があります。',
    emptyTitle: '「{{name}}」に何を頼みますか？',
    emptyDescription:
      '何でも質問できます。依頼したい作業を説明することもできます。このページの内容もコンテキストとして一緒に送信されます。',
    noAgent:
      'チャットできるエージェントがありません。エージェントを有効にするよう管理者に依頼するか、実行環境を接続してください。',
    chooseAgent:
      '下からチャットする相手を選択してください。いつも同じエージェントで始めるには、プロフィールで既定のエージェントを設定します。',
    messages: 'メッセージ',
    olderMessages: '以前のメッセージ',
    sources: { panel: 'チャットパネル' },
    reasoning: { title: '推論', thinking: '考えています…' },
    reply: { writing: '入力中…', interrupted: '回答はここで中断しました。' },
    pending: {
      sending: '送信中…',
      failed: '送信できませんでした',
      retry: 'もう一度送信',
      discard: '破棄',
      attachmentsGone:
        '一部の添付ファイルは利用できなくなりました。未送信のファイルの保存期間は 1 日です。必要なテキストをコピーし、このメッセージを破棄してから、ファイルを追加し直してください。',
    },
    composer: {
      label: 'エージェントへのメッセージ',
      placeholder: '質問、または依頼したい作業を入力…',
      hint: 'Enter で送信、Shift+Enter で改行',
      runningHint: '実行中（停止可）',
      tooLong: '{{max}}文字以内で入力してください。',
      send: '送信',
      stop: '停止',
      stopping: '停止中…',
    },
    attachments: {
      attach: 'ファイルを添付',
      label: '次のメッセージに添付されるファイル',
      sent: 'このメッセージに添付されたファイル',
      images: '画像',
      files: 'ファイル',
      remove: '「{{name}}」を削除',
      uploading: 'アップロード中…',
      tooLarge: '{{max}}を超えています',
      failed: 'アップロードできませんでした',
      tooMany: '添付できるファイルは1件のメッセージにつき{{max}}個までです。',
      blocked:
        '送信するには、アップロードに失敗したファイルを取り除いてください。',
      waiting: 'ファイルのアップロードが終わりしだい送信します…',
      drop: 'ここにドロップしてファイルを添付',
      preview: '「{{name}}」をプレビュー',
      download: '「{{name}}」をダウンロード',
      previous: '前の画像',
      next: '次の画像',
    },
    context: {
      label: '次のメッセージに含まれるコンテキスト',
      sent: 'このメッセージに含まれたコンテキスト',
      filter: 'フィルター：{{filter}}',
      selection: '選択したテキスト：「{{text}}」',
      remove: 'コンテキストから削除：{{label}}',
      inspect: 'コンテキストを表示：{{label}}',
      preview: 'コンテキスト：{{label}}',
    },
    history: {
      title: '会話',
      fold: '会話一覧を折りたたむ',
      unfold: '会話一覧を展開',
      search: '会話を検索',
      show: '表示',
      active: '進行中',
      archived: 'アーカイブ済み',
      agent: 'エージェント',
      allAgents: 'すべてのエージェント',
      source: '開始した場所',
      allSources: 'すべての場所',
      loadFailed: '会話を読み込めませんでした',
      noMatch: '条件に一致する会話はありません',
      noArchived: 'アーカイブ済みの会話はありません',
      empty: '会話はありません',
      more: 'さらに読み込む',
      unread: '新しい回答',
      actions: '「{{title}}」の操作',
      waiting: '対応待ち',
      running: '進行中',
      recent: '最近の会話',
      ownOnly:
        '自分の会話だけが表示されます。会話を共有した相手は、閲覧だけできます。',
    },
    list: {
      waiting_one: '要対応 {{count}}',
      waiting_other: '要対応 {{count}}',
      active_one: '進行中 {{count}}',
      active_other: '進行中 {{count}}',
      label: '会話',
      archivedTitle: 'アーカイブ済み',
      back: '会話一覧に戻る',
      all: 'すべて',
      filters: '表示',
      today: '今日',
      yesterday: '昨日',
      week: '今週',
      earlier: 'それ以前',
      restore: '復元',
      offline: '実行環境がオフライン',
      needsMe: '要対応',
      working: '進行中',
      failed: '失敗',
      confirm: 'エージェントからの質問',
    },
    loading: '読み込み中',
    retry: '再試行',
    errors: {
      forbidden: 'この操作を行う権限がありません。',
      notFound: '存在しないか、すでに削除されています。',
      requestFailed: 'リクエストに失敗しました。もう一度お試しください。',
    },
    transcript: {
      waiting: 'エージェントが起動するのを待っています…',
      empty: 'この実行で記録されたイベントはありません。',
      fetchFailed: '新しいイベントを取得できません。再試行中…',
      expand: 'すべて表示',
      truncated: '全文が長すぎて保存できないため、途中までの表示です。',
      events: '実行内容',
      inputDelivered: 'エージェントに{{count}}件の入力を渡しました',
      tokens: '入力 {{input}} トークン、出力 {{output}} トークン',
      kinds: {
        text: 'エージェント',
        thinking: '思考',
        toolUse: 'ツール',
        toolResult: '結果',
        allowed: '許可済み',
        denied: '拒否済み',
        input: '入力',
        checkout: 'チェックアウト',
        status: '状態',
        error: 'エラー',
        usage: '使用量',
      },
    },
    backToList: '一覧に戻る',
    backToConversation: '会話に戻る',
    showDetails: '詳細を表示',
    hideDetails: '詳細を隠す',
    detailsTitle: '会話の詳細',
    sessionDetails: '会話',
    runtime: '実行環境',
    agent: 'エージェント',
    started: '開始日時',
    usageTitle: '使用量',
    relatedWork: '関連する作業',
    unlink: '関連付けを解除',
    unlinkFailed: '関連付けを解除できませんでした。',
    expandPanel: '全幅',
    restorePanel: 'パネルを元に戻す',
    delete: '削除',
    deleteDialog: {
      menu: '削除',
      title: '「{{title}}」を削除しますか？',
      description:
        'メッセージ、ファイル、関連付けは完全に削除され、実行中の処理は停止します。関連レコードは残ります。この操作は元に戻せません。',
      cancel: 'キャンセル',
      confirm: '削除',
      done: '「{{title}}」を削除しました',
      body: 'メッセージ、ファイル、関連付けは完全に削除され、実行中の処理は停止します。関連レコードは残ります。この操作は元に戻せません。',
    },
    usage: {
      title: '使用量',
      context: 'コンテキスト {{used}} / {{size}} トークン（{{percent}}%）',
      window: 'コンテキストウィンドウ',
      input: '入力',
      cached: 'キャッシュ',
      output: '出力',
      cost: 'コスト',
    },
  },
  chatProfile: {
    loadFailed: 'エージェントの設定を読み込めませんでした',
    defaultAgent: 'チャットで使う既定のエージェント',
    systemDefault: 'システムの既定',
    systemDefaultNamed: 'システムの既定（{{name}}）',
    noDefault: 'システムの既定は設定されていません。',
    saved: 'チャットで使う既定のエージェントを保存しました',
  },
  models: {
    title: 'モデルサービス',
    description:
      'チャット、埋め込み、リランクの各モデルと、それらを提供するサービスを管理します。',
  },
  defaultModel: {
    title: '既定のチャットモデル',
    description:
      'モデルが指定されていないチャットで回答に使います。新しいチャットはこのモデルの Chat Agent で始まり、アプリケーション自体の AI 機能もこのモデルを使います。',
    none: '有効なチャットモデルがまだありません。モデルサービスを追加してチャットモデルを有効にすると、最初のモデルが既定になります。',
    saved: '既定のチャットモデルを {{model}} に変更しました。',
  },
  services: {
    agents: {
      option: '新しく選択したチャットモデルのエージェントを追加（{{count}}件）',
      optionHint:
        'モデルごとに Chat Agent が1つ作成されます。後からエージェント一覧で変更したり、無効にしたりできます。',
      has: 'エージェントあり',
      hasOff: 'エージェントあり（無効）',
      saved_one:
        '「{{title}}」を保存し、エージェントを{{count}}件追加しました。',
      saved_other:
        '「{{title}}」を保存し、エージェントを{{count}}件追加しました。',
      added_one: 'エージェントを{{count}}件追加しました。',
      added_other: 'エージェントを{{count}}件追加しました。',
      failed_one: 'エージェントを{{count}}件追加できませんでした：',
      failed_other: 'エージェントを{{count}}件追加できませんでした：',
      failedModel: '{{model}}（{{reason}}）',
      retry: '再試行',
      view: '表示',
      viewAgents: 'エージェントを表示',
      existing: 'すでにエージェントがあるモデル：',
      checking: 'すでにエージェントがあるモデルを確認中…',
      checkFailed:
        'すでにエージェントがあるモデルを確認できませんでした。該当するモデルは保存時にスキップされます。',
    },
    list: 'モデルサービス',
    columns: { name: '名前', provider: 'プロバイダーの種類', status: '状態' },
    loadFailed: 'モデルサービスを読み込めませんでした',
    empty: {
      title: 'モデルサービスはまだありません',
      description:
        'モデルサービスを追加すると、Chat Agent が回答できるようになります。',
      readOnly: 'モデルサービスの追加を管理者に依頼してください。',
    },
    add: {
      open: 'サービスを追加',
      title: 'モデルサービスを追加',
      provider: 'プロバイダーの種類',
      created: '「{{title}}」を追加しました。',
    },
    status: {
      on: '有効',
      off: '無効',
      noKey: 'API キー未設定',
      noModels: '有効なモデルなし',
    },
    service: {
      edit: '「{{title}}」を編集',
      defaultHost: 'プロバイダーの既定',
      actions: '「{{title}}」のその他の操作',
      turnOn: '有効にする',
      turnOff: '無効にする',
      turnedOn: '「{{title}}」を有効にしました。',
      turnedOff: '「{{title}}」を無効にしました。',
      name: '名前',
      enabled: '有効',
      enabledHint:
        '有効な間だけ、Chat Agent がこのサービスのモデルを使えます。',
      saved: '「{{title}}」を保存しました。',
      delete: '削除',
      deleteTitle: '「{{title}}」を削除しますか？',
      deleteDescription:
        'このサービスのモデルを使うエージェントは、別のモデルを設定するまで回答できなくなります。使用量とモデルの価格は、レポート用に残ります。',
      deleted: '「{{title}}」を削除しました。',
    },
    connection: {
      apiKey: 'API キー',
      keyPlaceholder: 'API キーを貼り付け',
      baseUrl: 'ベース URL',
      baseUrlHint:
        '空欄の場合は、プロバイダーの既定である {{url}} を使います。',
      baseUrlRequired: 'プロバイダーの API のアドレスです。',
      baseUrlInvalid:
        'ベース URL は http:// または https:// で始めてください。',
      test: '接続をテスト',
      testing: 'テスト中…',
      testOk: '接続できました：{{model}} が応答しました。',
      testFailed: '{{model}} が応答しませんでした：{{message}}',
      testNeedsModel: '接続をテストするには、モデルを選択してください。',
      openCodeHint:
        'OpenCode は、すべてのリクエストに x-opencode-session を付けて送信します（会話ごとに1つのセッション ID）。モデルの系列によって使う API が異なり、「DeepSeek」または「OpenAI-compatible」（DeepSeek、GLM、Kimi、MiMo）、「Anthropic」（Claude、MiniMax、Qwen）、「OpenAI」（GPT、Grok）に分かれます。必要な種類ごとにサービスを追加し、すべてにこのベース URL を設定してください。',
      baseUrlMissing: 'プロバイダーの API のアドレスを入力してください。',
    },
    models: {
      title: 'モデル',
      description:
        'このサービスが提供するモデルを選択し、それぞれの用途を指定します。チャットモデルはエージェントの回答、埋め込みモデルは検索用テキストのインデックス作成、リランクモデルは検索結果の並べ替えに使います。埋め込みモデルでは、ベクトルの次元数を指定できます。',
      fetching: 'プロバイダーのモデルを取得中…',
      fetchFailed:
        'プロバイダーからモデルの一覧を取得できませんでした：{{message}}',
      fetch: 'モデルを取得',
      search: 'モデルを検索',
      noMatch: '条件に一致するモデルはありません。',
      empty:
        'モデルはまだありません。プロバイダーから取得するか、ID を指定して追加してください。',
      add: 'モデルを追加',
      addPlaceholder: 'モデル ID',
      kind: '{{model}} の用途',
      kinds: { chat: 'チャット', embedding: '埋め込み', rerank: 'リランク' },
      test: '{{model}} をテスト',
      testOk: '{{kind}}として応答しました。',
      testFailed: '応答しませんでした：{{message}}',
      notKind: {
        chat: 'このモデルはチャットモデルではないようです',
        embedding: 'このモデルは埋め込みモデルではないようです',
        rerank: 'このモデルはリランクモデルではないようです',
      },
      looksLike: '{{notKind}}。{{kind}}として応答します。',
      kindNouns: {
        chat: 'チャットモデル',
        embedding: '埋め込みモデル',
        rerank: 'リランクモデル',
      },
      dimensions: '{{model}} のベクトルの次元数',
      dimensionsPlaceholder: '既定',
      counts: {
        chat: 'チャット {{count}}',
        embedding: '埋め込み {{count}}',
        rerank: 'リランク {{count}}',
      },
      dimensionsInvalid: '1～8192の整数を入力するか、空欄にしてください。',
    },
    filters: {
      allProviders: 'すべてのプロバイダー',
      allStatuses: 'すべての状態',
      clear: '絞り込みを解除',
      provider: 'プロバイダー',
      status: '状態',
    },
    noMatch: '検索や絞り込みの条件に一致するモデルサービスはありません。',
    search: '名前、ホスト、プロバイダーで検索',
  },
  prices: {
    kinds: { chat: 'チャット', embedding: '埋め込み', rerank: 'リランク' },
    service: {
      disabled: '無効',
      deleted: '削除済み',
      priced: '{{total}}件中{{priced}}件に価格あり',
    },
    loadFailed: 'モデルの価格を読み込めませんでした',
    section: {
      noModels: 'このサービスには、価格を設定できるモデルがありません。',
      inactive: 'オフまたは削除済みのサービス',
      onlineHint:
        '価格はモデルサービスごとに設定します。チャットモデルは Chat Agent、埋め込みモデルとリランクモデルはナレッジベースで使います。',
      title: 'モデルの価格',
      description:
        '100万トークンあたりの価格です。レポートのコストはこの価格から計算されます。',
      online: 'モデルサービス',
      noOnline:
        '価格を設定できるモデルがまだありません。先にモデルサービスとモデルを追加してください。',
      runner: 'Coding Agent（コーディングツール）',
    },
    price: {
      reload: '最新の価格を読み込む',
      changed:
        '編集中に他のユーザーがこの価格を保存しました。最新の価格を読み込んでから、もう一度変更してください。',
      changedTitle: 'この価格は変更されました',
      conflict:
        '他のユーザーが価格を変更しました。最新の価格を表示しているので、もう一度変更してください。',
      unpriceDescription:
        'もう一度価格を設定するまで、レポートのコストは「—」と表示されます。',
      unpriceTitle: '{{model}} の価格を削除しますか？',
      unprice: '価格を削除',
      dialogDescription: '{{source}}、100万トークンあたりの価格です。',
      dialogTitle: '{{model}} の価格',
      modelRequired: 'モデルまたはパターンを入力してください。',
      required: '価格を入力してください。',
      notePlaceholder: '価格の根拠や変更の理由',
      note: 'メモ',
      currency: '通貨',
      edit: '{{model}} の価格を編集',
      cacheWrite: 'キャッシュ書き込み / 100万',
      cacheRead: 'キャッシュ読み取り / 100万',
      model: 'モデル',
      state: '価格の設定元と操作',
      input: '入力 / 100万',
      output: '出力 / 100万',
      saved: '{{model}} の価格を保存しました。',
      remove: '{{model}} の価格を削除',
      removed: '{{model}} の価格を削除しました。',
      unpriced: '価格未設定',
      unpricedHint:
        '価格を設定するまで、レポートのコストは「—」と表示されます。',
      via: '{{pattern}} を適用',
      viaHint:
        'ルール {{pattern}} の価格が適用されています。ここで保存すると、このモデル専用の価格になります。',
      invalid: '価格は0以上の数値で入力してください。',
      readOnly:
        '変更できるのは、モデルの価格を管理する権限があるユーザーだけです。',
    },
    tool: {
      description:
        '{{tool}} の実行コストです。各実行が報告したモデルの価格で計算します。',
      subscription: 'サブスクリプション（コスト計上対象外）',
      subscriptionTag: 'サブスクリプション',
      subscriptionHint:
        '月額プランで支払うため、レポートでは実行コストを計上しません。',
      subscribed: '{{tool}} をサブスクリプションに変更しました。',
      unsubscribed: '{{tool}} を価格に基づく計算に変更しました。',
      seen: '実行で使われたモデル',
      noneSeen: '{{tool}} の実行で報告されたモデルはまだありません。',
      rules: '価格ルール（{{count}}）',
      rulesHint:
        'ルールには、モデル ID か claude-sonnet-4* のようなパターンを指定します。複数が一致する場合は、最も具体的なものが適用されます。',
      ruleModel: 'モデルまたはパターン',
      addRule: '価格を追加',
      ruleAdded: '{{model}} の価格を追加しました。',
    },
  },
  skills: {
    attachments: '適用先',
    globalMount: '全体に適用',
    globalMountDescription:
      'すぐに保存されます。今後のすべての実行でこのスキルが使えるようになります。',
    mountSaved: '適用先の設定を保存しました。',
    mountRetry: '設定を読み込めませんでした。再試行',
    unavailableTarget: '利用できない適用先',
    noAttachments: 'どこにも適用されていません。',
    title: 'スキル',
    description:
      'スキルを管理し、全体、プロジェクト、作業ディレクトリごとの既定のスキルを設定します。',
    new: 'スキルを作成',
    newTitle: 'スキルを作成',
    newDescription:
      'SKILL.md の先頭（front matter）に名前と説明を記入します。ファイルは後からでも追加できます。',
    breadcrumb: 'スキル',
    loadFailed: 'スキルを読み込めませんでした',
    backToList: 'スキル一覧に戻る',
    emptyTitle: 'スキルはまだありません',
    emptyDescription:
      'スキルを追加すると、エージェントがタスクで必要になったときに SKILL.md を読み取ります。',
    emptyReadOnly: 'スキルの追加を管理者に依頼してください。',
    content: 'SKILL.md',
    contentHint:
      'front matter の name はスキルのフォルダー名でもあり、変更するとスキルの名前も変わります。description は、エージェントがスキルを読み込むタイミングを判断するために使われます。',
    contentTooLarge: 'SKILL.md が {{max}} を超えています。',
    emptyContent: 'このスキルにはまだ内容がありません。',
    created: 'スキル「{{name}}」を作成しました',
    saved: 'バージョン {{version}} として保存しました。',
    saveVersion: '新しいバージョンを保存',
    editing: '編集中',
    note: 'メモ',
    notePlaceholder: 'このバージョンでの変更点（任意）',
    deleted: 'スキル「{{name}}」を削除しました。',
    edit: '編集',
    delete: 'スキルを削除',
    deleteTitle: 'スキル「{{name}}」を削除しますか？',
    deleteDescription:
      'このスキルを使っているすべてのエージェントと、既定のスキルに設定しているすべての場所から取り除かれます。',
    readOnly:
      'このスキルを変更できるのは、作成者とワークスペースの管理者だけです。',
    conflict:
      '他のユーザーがこのスキルを変更しました。最新バージョンを読み込んだので、もう一度お試しください。',
    conflictTitle: '他のユーザーがこのスキルを変更しました',
    conflictDraft:
      '編集を始めた後に他のユーザーが新しいバージョンを保存したため、変更は保存されていません。残しておきたい内容をコピーしてから、最新バージョンを読み込んで編集し直してください。',
    loadLatest: '最新バージョンを読み込む',
    mountedAgents: '適用中のエージェント',
    noAgents: 'このスキルを使うエージェントはまだありません。',
    defaults: '既定のスキルとして使用：{{places}}',
    defaultsSeparator: '、',
    files: 'ファイル',
    usage: 'ファイル {{files}}/{{maxFiles}} · {{size}}/{{maxSize}}',
    uploadTooLarge: '「{{name}}」は {{max}} を超えています。',
    uploadInvalidName:
      '「{{name}}」はこの名前では追加できません。先に名前を変更してください。',
    skillTooLarge: '1つのスキルに保存できるのは合計 {{max}} までです。',
    tooManyFiles: '1つのスキルに保存できるファイルは{{max}}個までです。',
    filesTooLarge: '{{max}} を超えるファイル：{{paths}}',
    binaryFile: 'バイナリファイル（{{size}}）です。ここでは編集できません。',
    executable: '実行可能',
    scriptBadge: 'スクリプト',
    compatibility: '互換性：{{value}}',
    fileContent: '{{path}} の内容',
    export: 'エクスポート',
    exportVersion: 'バージョン {{version}} を zip でエクスポート',
    import: 'インポート',
    importVersion: '新しいバージョンをインポート',
    imported: 'スキル「{{name}}」をインポートしました。',
    importInvalid: 'アーカイブ内の SKILL.md を使用できません：{{problem}}',
    tree: {
      label: 'スキルのファイル',
      newFile: '新しいファイル',
      newFolder: '新しいフォルダー',
      upload: 'ファイルをアップロード',
      actionsFor: '「{{name}}」の操作',
      rename: '名前を変更',
      delete: '削除',
      download: 'ダウンロード',
      replace: '置き換え',
      markExecutable: '実行権限を付与',
      unmarkExecutable: '実行権限を解除',
      dropHint:
        'ファイルをフォルダーにドロップすると、そこにアップロードされます。',
    },
    entry: {
      description: '同じ名前のファイルがないか確認します。',
      folderHint:
        '空のフォルダーは保存されません。保存する前にファイルを追加してください。',
      location: '場所',
      root: 'スキルのフォルダー（/）',
      name: '名前',
      renameTitle: '「{{name}}」の名前を変更',
      conventional: {
        scripts: 'エージェントが実行できるコードです。',
        references: 'エージェントが必要に応じて読み取る文書です。',
        assets: 'テンプレート、画像などのリソースです。',
      },
      problems: {
        required: '名前を入力してください。',
        invalid: '名前に「/」は使えません。「.」と「..」も使えません。',
        taken: '同じ名前のファイルまたはフォルダーがすでにあります。',
        reserved:
          'SKILL.md はスキル本体のファイルです。別の名前を入力してください。',
      },
      deleteFileTitle: 'ファイル「{{name}}」を削除しますか？',
      deleteFolderTitle:
        'フォルダー「{{name}}」とその中身をすべて削除しますか？',
      deleteDescription:
        'この下書きから削除されます。保存済みのバージョンには残ります。',
    },
    editor: {
      write: '編集',
      preview: 'プレビュー',
      nothingToPreview: 'プレビューできる内容がまだありません。',
      noPreview: 'この種類のファイルはプレビューできません。',
    },
    frontMatter: {
      title: 'SKILL.md の front matter を修正してください',
      reasons: {
        missing:
          'SKILL.md の先頭に、2つの「---」の行で囲んだ front matter を置き、name と description を記入してください。',
        yaml: 'front matter が正しい YAML ではありません。',
        notMapping:
          'front matter は「name: my-skill」のように、キーと値で記入してください。',
        required: '{{field}} を追加してください。',
        empty: '{{field}} を入力してください。',
        type: '{{field}} の値の型が正しくありません。',
        tooLong: '{{field}} が {{max}} 文字を超えています。',
        pattern:
          'name に使えるのは、英小文字、数字、連続しないハイフンだけです。先頭と末尾にハイフンは使えません。',
        mismatch:
          'name は、SKILL.md があるフォルダーの名前と同じにしてください。',
        taken:
          'この名前は別のスキルで使われています。別の名前を入力してください。',
      },
    },
    template: {
      description:
        'このスキルでできることと、エージェントがどのようなときに使うかを書きます。',
      title: '新しいスキル',
      whenToUse: '使うタイミング',
      whenToUseHint: 'このスキルが必要になるタスクを説明します。',
      steps: '手順',
      stepsHint: '1. 最初に行うこと。\n2. 次に行うこと。',
      examples: '例',
      examplesHint: '入力と、望ましい結果の例を示します。',
    },
    columns: {
      name: '名前',
      description: '説明',
      files: 'ファイル',
      version: 'バージョン',
      agents: 'エージェント',
      updated: '更新日時',
      global: '全体',
    },
    shipped: {
      tag: 'アプリ付属',
      available: '新しいバージョンがあります',
      follows: '{{app}} {{version}} に付属し、アプリと一緒に更新されます。',
      changed:
        '{{app}} に付属するスキルです。ここで変更されたため、自動では更新されません。',
      offerTitle:
        '{{app}} {{version}} にこのスキルの新しいバージョンがあります',
      offerDescription:
        'このスキルはここで変更されているため、自動更新されませんでした。比較してから、更新するか現在のバージョンを維持するかを選べます。',
      offerRestored:
        'このスキルは {{app}} 付属のバージョンに戻っているため、次に {{app}} が起動したときに自動更新されます。比較して今すぐ更新することもできます。',
      nameTaken:
        '更新すると名前が {{name}} に戻りますが、別のスキルがすでにこの名前を使っています。そのスキルの名前を変更するか削除してから更新するか、自分のバージョンを維持してください。',
      compare: '比較',
      keep: '自分のバージョンを維持',
      update: '{{version}} に更新',
      compareTitle: '現在のバージョン → {{app}} {{version}}',
      compareDescription:
        '更新で削除される行は赤、追加される行は緑で表示します。現在のバージョンは履歴に残ります。',
      updated: '{{app}} {{version}} 付属のバージョンに更新しました。',
      kept: '自分のバージョンを維持しました。{{app}} に新しいバージョンが出ると、ここに表示されます。',
      stale:
        'スキルまたは新しいバージョンが変更されました。もう一度比較してください。',
      added: '{{app}} {{version}} で追加',
      updatedNote: '{{app}} {{version}} で更新',
      deleteHint:
        '{{app}} に付属するスキルで、削除後はアプリを更新しても再追加されません。',
    },
    versions: {
      title: 'バージョン',
      description:
        '保存するたびに新しいバージョンが作成されます。エージェントは常に最新バージョンを使います。',
      current: '現在',
      compare: '比較',
      compareTitle: 'バージョン {{version}} → バージョン {{current}}',
      compareDescription:
        'このバージョン以降に削除された行は赤、追加された行は緑で表示されます。',
      unchanged: '変更なし',
      restore: '復元',
      restoreTitle: 'バージョン {{version}} を復元しますか？',
      restoreDescription:
        '最新バージョンとして保存し直され、エージェントは次回の実行から使います。現在のバージョンも履歴に残るため、内容が失われることはありません。',
      restored:
        'バージョン {{version}} をバージョン {{current}} として復元しました。',
      binaryFile: '［バイナリ · {{size}} · {{hash}}］',
      executableFile: '［実行可能］',
      loadFailed: 'バージョンを読み込めませんでした',
      compareFailed: '比較するバージョンを読み込めませんでした',
    },
    filters: {
      all: 'すべてのスキル',
      global: '全体に適用済み',
      notGlobal: '全体に未適用',
      label: '全体への適用',
      clear: '絞り込みを解除',
    },
    globalMounted: '全体',
    newForbidden: 'スキルを作成する権限がありません',
    newForbiddenHint:
      'スキルを作成するには、スキルの管理権限が必要です。管理者に依頼してください。',
    noMatch: '検索や絞り込みの条件に一致するスキルはありません。',
    search: '名前または説明で検索',
    globalLoadFailed: '全体に適用されているスキルを読み込めませんでした',
    globalUnknown: '不明',
  },
  runWait: {
    capacity:
      'このアプリケーションの使用枠 {{used}}/{{limit}}、{{detail}}、全アプリケーションでの空き枠（報告値）{{reportedFree}}',
    reasons: {
      updatePending: '実行環境の更新待ちのため、新しい作業の受け付けを停止中',
      pruning:
        '実行環境が共有キャッシュを整理中のため、新しい作業の受け付けを停止中',
      toolNotInstalled:
        '接続済みの実行環境に、このツールがインストールされていません',
      incompatible:
        '接続済みの実行環境はこの作業に対応していません。更新が必要です。',
      restricted: '実行環境のポリシー、ディレクトリ、変数による制限',
      unknown: 'この作業を実行できるか確認できていません',
      agentArchived: 'エージェントはアーカイブされています',
      delayed: '{{until}} に開始予定',
      noRunnerOnline: 'オンラインの実行環境がありません',
      runnersOffline: '使用する実行環境がオフラインです',
      toolQuota: 'ツールの利用枠を使い切りました。リセット日時：{{until}}',
      toolUnavailable:
        'ツールに未サインインか、ツールが無効、または指定したモデルを利用できません（{{tool}}）',
      noSharedRunner: 'オンラインなのは他のユーザーの個人用実行環境だけです',
      missingFeatures: '{{features}} に対応する実行環境はありません',
      secretsNotAllowed:
        '共有の実行環境が必要です：{{variables}} は共有の実行環境でのみ使えます',
      sameWorkActive: '同じ作業の実行が終わるのを待っています',
      concurrencyFull: '同時実行数の上限に達しています（{{active}}/{{limit}}）',
      runnersBusy: '対応する実行環境に空きがありません',
      toolSlotsFull:
        '{{tool}} の実行枠に空きがありません（{{used}}/{{limit}}）',
      setupRetrying: '準備に失敗しました。再試行中：{{detail}}',
      next: '次の順番です。実行環境が空くのを待っています。',
    },
    unknown: '待機中（{{reason}}）',
    quotaResetUnknown: '不明',
    unknownValue: '—',
  },
  access: {
    section: 'AI',
    businessSection: 'AI',
    businesses: {
      agents: {
        title: 'エージェントとスキル',
        description: 'エージェントと、エージェントが使うスキルです。',
        actions: {
          edit: {
            title: 'エージェントとスキルを管理',
            description:
              'エージェントの設定・スキル・変数の変更、アーカイブ・復元・削除と、スキルの編集ができます。編集するユーザーが持っていない権限をエージェントに付与することはできません。',
            related: '管理（所有と作成分）',
            relatedDescription:
              '所有するエージェントと作成したスキルが対象です。エージェントの設定、スキル、変数の変更、アーカイブ、復元、削除と、スキルの編集ができます。編集するユーザーが持っていない権限をエージェントに付与することはできません。',
            relatedLabel: '自分が所有するエージェントと作成したスキル',
            relatedHint: '自分が所有者のエージェントと、自分が作成したスキル',
            all: '管理（すべて）',
          },
        },
      },
      cli: {
        title: 'アプリケーション CLI',
        description:
          '外部のコーディングエージェントにアプリケーション CLI をインストールして使います。',
        actions: {
          use: {
            title: '外部エージェントで使用',
            description:
              'アプリケーション CLI をダウンロードし、外部のコーディングエージェントからサインインできます。',
            all: '外部エージェントで使用',
          },
        },
      },
      mcpClient: {
        title: 'MCP クライアント',
        description: 'API キーで外部の AI クライアントを接続します。',
        actions: {
          use: {
            title: 'MCP を使用',
            description:
              'MCP アクセスを使って、外部の AI クライアントをアプリケーションに接続できます。使えるのは、呼び出すユーザー本人の権限の範囲だけです。',
            all: 'MCP を使用',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'エージェント',
        runners: '実行環境',
        prices: '使用量',
        services: 'モデルサービス',
        skills: 'スキル',
        mcp: 'MCP アクセス',
        cliAccess: 'CLI アクセス',
      },
    },
    mcpSettings: { read: '設定を表示', manage: '設定を管理' },
    cliSettings: { read: '設定を表示', manage: '設定を管理' },
    actions: { read: '表示', manage: '管理' },
    keyScopes: {
      agents: {
        title: 'エージェント',
        description:
          'エージェント、スキル、実行の表示。エージェントとスキルの変更、実行のキャンセルと再試行。',
      },
      runners: {
        title: '実行環境',
        description: '実行環境と登録トークンの表示。実行環境の管理。',
      },
      prices: {
        title: '使用量',
        description:
          'すべての実行の使用量と、コストの推定に使うモデルの価格の表示。価格の変更。',
      },
      services: {
        title: 'モデルサービス',
        description:
          'モデルサービスと提供されるモデルの表示。キーは表示されません。',
      },
    },
  },
  me: {
    navigation: 'エージェント',
    title: 'エージェント',
    description:
      'チャットで使う既定のエージェントと実行の設定、自分の実行環境、使用量を管理します。',
    refreshFailed: '更新できませんでした。前回読み込んだ内容を表示しています。',
    preferences: { title: '設定' },
    defaultAgent: {
      title: '自分の既定のエージェント',
      description: '自分が始める新しい会話は、このエージェントが担当します。',
      none: '利用できるエージェントがまだありません。エージェントの追加、またはエージェントとの会話の許可を管理者に依頼してください。',
    },
    effort: {
      title: '推論レベル',
      description:
        '既定の推論レベルです。会話ごとに変更できます。ツールが対応していない場合は、エージェントの既定値が使われます。',
      label: '自分の推論レベル',
      default: '各エージェントの既定',
      saved: '推論レベルを保存しました',
    },
    runner: {
      label: '優先する実行環境',
      description:
        '新しい実行で最初に使う実行環境の種類です。混雑しているか利用できない場合は、もう一方の種類を使います。',
      auto: '自動',
      personal: '自分の実行環境を優先',
      team: '共有の実行環境を優先',
      saved: '優先する実行環境を保存しました',
    },
    runtimes: {
      title: '自分が追加した実行環境',
      description:
        '個人用の実行環境は、自分の作業だけを実行します。チームと共有した実行環境は、チームの作業も実行します。',
      askAdmin: '実行環境の追加については、管理者に依頼してください。',
      add: '実行環境を追加',
      shared: 'チームと共有',
      none: '実行環境はまだ追加していません',
      noneHint:
        '実行環境を追加すると、エージェントが自分のデバイスで作業できます。',
      loadFailed: '実行環境を読み込めませんでした',
      status: {
        online: 'オンライン',
        busy: '混雑中',
        low_disk: 'ディスク容量不足',
        offline: 'オフライン',
        revoked: '失効',
        upgrade_required: '更新が必要',
        updatePending: '更新待ち',
        pruning: '整理中',
      },
    },
    usage: {
      title: '自分の使用量',
      description: '過去30日間の自分の実行による使用量です。',
      runs: '実行回数',
      tokens: 'トークン',
      cost: '推定コスト',
      agent: 'エージェント',
      unknownAgent: '削除されたエージェント',
      unpriced:
        '推定コストの対象は、{{total}}件の実行のうち{{priced}}件です。残りの実行では、価格が未設定のモデルを使っています。',
      none: '過去30日間の実行はありません',
      noneHint: 'エージェントを使うと、実行の使用量がここに表示されます。',
      loadFailed: '使用量を読み込めませんでした',
    },
  },
  format: {
    accountWindow: 'アカウント',
    days: '{{count}}日',
    hours: '{{count}}時間',
    minutes: '{{count}}分',
    seconds: '{{count}}秒',
    hoursMinutes: '{{hours}}時間{{minutes}}分',
    minutesSeconds: '{{minutes}}分{{seconds}}秒',
  },
  pagination: {
    previous: '前へ',
    next: '次へ',
    page: '{{page}} / {{pages}} ページ',
    total: '全{{count}}件',
  },
  cli: {
    menuLabel: '{{appName}} エージェント連携',
    dialogTitle: 'エージェントで {{appName}} を使用',
    dialogDescription:
      '{{bin}} CLI をインストールすると、お使いのマシンのコーディングエージェント（Claude Code、Codex、T3 Code など）が、ご自身の権限の範囲で {{appName}} にアクセスできます。',
    readOnlyBadge: '読み取り操作のみ許可',
    disabledTitle: 'CLI アクセスが有効になっていません',
    disabledDescription:
      'このアプリケーションでは、外部 CLI アクセスがまだ有効になっていません。有効にすると、メンバーは外部のコーディングエージェントから CLI をインストールしてサインインできます。',
    later: '後で',
    enableNow: 'CLI アクセスを有効にする',
    enabledToast: 'CLI アクセスを有効にしました',
    usePermissionHint:
      'お使いのロールには「外部エージェントで使用」権限がないため、一時ダウンロードトークンは生成されません。ブラウザーでサインインするには権限を付与してもらうか、下の API キー方式で接続してください。',
    unavailableDescription:
      'このインスタンスには、配布できる {{bin}} CLI のパッケージがまだありません。',
    unavailableTitle: 'アプリケーション CLI のパッケージが未作成です',
    unavailableHint:
      '下のビルドコマンドを実行すると、共通の {{bin}} CLI パッケージが storage/runners/dist に作成されます（開発中はローカルでリンクすることもできます）。本番ビルドでは自動で実行されます。',
    buildUniversalLabel: '配布用の CLI パッケージをローカルで作成',
    linkLocalLabel: 'または、開発用に CLI をローカルでリンク',
    prerequisites:
      'Node.js 24 以降が必要です。一時ダウンロードトークンの有効期間は30分です（ダウンロードは{{maxDownloads}}回まで）。',
    regenerateToken: 'トークンを再生成',
    mintingToken: '一時ダウンロードトークンを生成中…',
    tokenError: 'CLI のダウンロードトークンを生成できませんでした。',
    tabs: {
      agent: 'エージェント用プロンプト',
      manual: '手動セットアップ',
      apiKey: 'API キー方式',
    },
    agentTabHint:
      '次のプロンプトを Claude Code、Codex、T3 Code に貼り付けると、インストール、スキルの追加、サインインまで行えます：',
    apiKeyTabHint:
      'ヘッドレスサーバー、CI パイプライン、範囲を制限した自動化では、環境変数 {{prefix}}_SERVER と {{prefix}}_API_KEY を使って API キーで認証します。',
    manageKeys: 'API キーを管理',
    promptIntro:
      'このマシンに {{appName}} の CLI（`{{bin}}`）をセットアップし、{{serverUrl}} の {{appName}} を操作できるようにしてください。',
    promptSteps: {
      checkNode:
        'Node.js 24 以降がインストールされているか確認してください（Windows では WSL 内で実行します）。',
      install:
        '次の短時間だけ有効なダウンロードトークンを使って CLI をインストールしてください（トークンはシークレットとして扱い、返信に含めないでください）：\n{{installCommand}}',
      skills:
        '`{{bin}} skills install` を実行して、同梱の CLI スキルをインストールしてください。',
      login:
        '`{{loginCommand}}` を実行し、ブラウザーで承認するための確認用リンクとコードを私に伝えてください。',
      verify:
        '最後に `{{bin}} whoami` と `{{bin}} --help` を実行し、接続できていることを確認してください。',
    },
    platforms: { unix: 'macOS / Linux', windows: 'Windows (WSL)' },
    wslNote: 'Windows では、WSL の Ubuntu 内で次のコマンドを実行してください。',
    steps: {
      install: 'CLI をインストール',
      login: 'ブラウザーでサインイン',
      skills: '同梱のエージェントスキルをインストール',
      verify: 'サインインを確認し、コマンドの一覧を表示',
    },
  },
  mcp: {
    title: 'MCP アクセス',
    menu: 'MCP',
    description:
      '業務 API を標準の MCP で外部の AI に公開します。認証、ロールの権限、行レベルのルールが適用されます。',
    status: { enabled: '有効', disabled: '無効', readOnly: '読み取り専用' },
    readOnlyAccess:
      'MCP の設定を表示できます。変更するには「設定を管理」権限を申請してください。',
    storeDisabled:
      '設定ストアがオフのため、この設定はデプロイ時の構成から読み込まれています。ここでは変更できません。',
    loadFailed: 'MCP アクセスの設定を読み込めませんでした',
    enable: {
      title: 'MCP アクセスを有効にする',
      description:
        'オフの間、エンドポイント {{path}} は404を返します。有効にする前に、公開するモジュールを下で選択できます。',
    },
    readOnly: {
      title: '読み取り操作のみ許可',
      description:
        'オンにすると、MCP クライアントはデータの読み取りだけが可能になり、書き込みや状態の変更はできません。',
    },
    endpoint: {
      title: 'MCP エンドポイント',
      description:
        'API キーで接続します。メンバーと、範囲を制限したキーの両方に、「業務操作」の「MCP を使用」権限が必要です。',
      copy: 'エンドポイントをコピー',
      copied: 'エンドポイントをコピーしました',
      guide: '接続方法',
    },
    metaTools: '組み込みのメタツール：',
    excludedNote:
      'コマンドラインから呼び出せない操作は、MCP では公開されません。高リスクの操作は、その操作を個別に選択したキーでのみ使用できます。',
    modules: {
      title: '公開するモジュール',
      description:
        '公開するモジュールを設定します。呼び出し元と API キーの両方に権限がある操作だけが使えます。',
      open: '{{total}}件中{{open}}件のモジュールを公開中',
      readOnlyBanner:
        '「読み取り操作のみ許可」がオンです。下の各モジュールの操作数に、書き込み操作は含まれていません。',
      search: 'モジュールの名前または ID で検索…',
      clearSearch: '検索をクリア',
      business: '業務モジュール',
      system: 'システム・管理モジュール',
      groupOpen: '{{total}}件中{{open}}件を公開中',
      blocked: 'ブロック中',
      actionCount: '{{count}}件の操作が利用可能',
      viewActions: '操作を表示',
      hideActions: '操作を隠す',
      noMatch: '条件に一致するモジュールはありません。',
      empty: '操作を提供しているモジュールはまだありません',
      emptyHint:
        'インストール済みのプラグインが操作を提供すると、モジュールがここに表示されます。',
      read: '読み取り',
      write: '書き込み',
    },
    securityHint:
      'セキュリティのヒント：特定の外部クライアントをさらに制限したい場合（チケットの閲覧は許可し、変更は許可しないなど）は、「API キー」で必要最小限の権限だけを持つキーを発行してください。',
    unsaved: {
      badge: '未保存',
      message: 'MCP アクセスの設定に未保存の変更があります',
      reset: '元に戻す',
      save: '保存',
      saved: '保存しました。変更はすぐに反映されます。',
      conflict:
        '他のユーザーが設定を変更しました。最新の設定を表示しているので、もう一度変更してください。',
    },
    dialog: {
      menuLabel: 'MCP クライアントで使用',
      title: 'MCP クライアントで {{appName}} を使用',
      description:
        'API キーを使って、このアプリケーションを外部の AI クライアントに接続します。アクセスできるのは、ご自身のロールの権限と API キーの範囲で許可された内容だけです。',
      disabledTitle: 'MCP アクセスが有効になっていません',
      disabledDescription:
        'このアプリケーションでは、MCP アクセスがまだ有効になっていません。有効にすると、外部クライアントは標準の Streamable HTTP エンドポイントから接続できます。',
      later: '後で',
      enableNow: 'MCP アクセスを有効にする',
      enabled: 'MCP アクセスを有効にしました',
      step1: 'MCP エンドポイント',
      readOnlyBadge: '読み取り操作のみ許可',
      step2: 'API キーを準備',
      step2Hint:
        '「MCP を使用」と、クライアントに必要な操作だけを許可した API キーを作成します。',
      manageKeys: 'API キーを管理',
      step3: 'クライアントの設定',
      copySnippet: '設定をコピー',
      snippetCopied: '設定をコピーしました',
      copyPrompt: 'プロンプトをコピー',
      promptCopied: 'プロンプトをコピーしました',
      tools: '接続後に使えるツール：',
      tabs: {
        claudeCode: 'Claude Code',
        cursor: 'Cursor',
        codex: 'Codex',
        opencode: 'OpenCode',
        prompt: '汎用プロンプト',
      },
      snippets: {
        claudeCodeCli: '# 方法1：コマンドラインで追加（推奨）',
        claudeCodeFile: '# 方法2：プロジェクトの .mcp.json に記述',
        cursor:
          '// .cursor/mcp.json（プロジェクト用）または ~/.cursor/mcp.json（全体用）に記述',
        keyEnv: '# API キーは環境変数 {{env}} に設定してください',
        codexCli: '# 方法1：コマンドラインで追加',
        codexFile: '# 方法2：~/.codex/config.toml に記述',
        opencodeFile:
          '# opencode.json（プロジェクト用）または ~/.config/opencode/opencode.json（全体用）に記述',
        prompt:
          'この NocoBase アプリケーションを、ユーザーレベル（個人用）の設定に MCP サーバーとして追加し、そのツールを使えるようにしてください。\n\n- 名前：{{name}}\n- 通信方式：Streamable HTTP（リモート、ステートレス、OAuth は不使用）\n- URL：{{url}}\n- 認証：すべてのリクエストにヘッダー "Authorization: Bearer {{key}}" を付ける\n\n手順：\n1. リモート MCP サーバーの追加方法は、お使いのクライアントの公式ドキュメントに従ってください。上記の設定はユーザーレベルの設定ファイルに書き込み、共有のプロジェクトやリポジトリ内のファイルには書き込まないでください。{{key}} は書き換えずにそのまま残してください。\n2. 変更したファイルのフルパスと、ヘッダーを設定した項目を示し、該当箇所の {{key}} を私の API キーに置き換えるよう案内してください。\n3. チャットで API キーを尋ねないでください。表示したり再出力したりしないでください。\n4. 私が入力を終えたと伝えるまで待ってください。その後、クライアントで必要な場合は設定を再読み込みし、接続してサーバーのツール一覧を取得し、動作を確認してください。list_modules、list_actions、invoke_action が表示されるはずです。',
      },
    },
  },
  cliSettings: {
    title: 'CLI アクセス',
    menu: 'CLI',
    description:
      'メンバーが外部のコーディングエージェントやターミナルからアプリケーション CLI をインストールして使用できるようにします。アカウント認証、ロールの権限、行レベルのルールが適用されます。',
    status: { enabled: '有効', disabled: '無効', readOnly: '読み取り専用' },
    readOnlyAccess:
      'CLI アクセスの設定を表示できます。変更するには「設定を管理」権限を申請してください。',
    storeDisabled:
      '設定ストアがオフのため、この設定はデプロイ時の構成から読み込まれています。ここでは変更できません。',
    loadFailed: 'CLI アクセスの設定を読み込めませんでした',
    enable: {
      title: '外部 CLI アクセスを有効にする',
      description:
        'オフの間、外部 CLI のインストール、コマンド一覧の取得、直接呼び出しは拒否されます。ホストされた実行環境やオンラインエージェントには影響しません。有効にする前に、コマンド名や公開モジュールを下で設定できます。',
    },
    readOnly: {
      title: '読み取り操作のみ許可',
      description:
        'オンにすると、外部 CLI クライアントは読み取りコマンドだけを実行でき、書き込みコマンドは非表示になり拒否されます。',
    },
    brand: {
      binLabel: 'CLI コマンド名',
      binFormatError:
        '小文字の英字で始まる、2〜32文字の小文字英数字またはハイフンを指定してください。',
      binReservedError:
        '「{{bin}}」は一般的なシステムコマンドとの競合を避けるため予約されています。別の名前を選んでください。',
      binNotEditable:
        'このアプリケーションは外部の npm パッケージで CLI を配布しているため、コマンド名はパッケージ側で固定されています。',
      envPrefixHint:
        '環境変数には {{prefix}}_SERVER と {{prefix}}_API_KEY が使われます。',
      displayNameLabel: 'CLI 表示名',
      displayNameHint:
        'インストール画面、ヘルプ、エージェントスキルに表示されます。空のままにすると「{{fallback}}」が使われます。',
      renameWarning:
        'コマンド名を {{from}} から {{to}} に変更すると、新規インストールと更新に反映されます。すでにインストール済みのユーザーは「{{from}} update」を実行して「{{to}}」へ切り替えられます。',
    },
    install: {
      title: 'インストールスクリプト',
      description:
        '一時ダウンロードトークンの発行とサインインには、「業務操作」の「外部エージェントで使用」権限が必要です。',
      notBuilt: '未ビルド',
      copy: 'コマンドをコピー',
      copied: 'コマンドをコピーしました',
      guide: 'セットアップ手順',
    },
    builtInCommands: '組み込みコマンド：',
    excludedNote:
      'CLI マニフェストから除外されたルートは公開されません。高リスクの操作には明示的な権限付与が必要です。',
    modules: {
      title: '公開するモジュール',
      description:
        '外部 CLI クライアントが一覧取得・実行できるモジュールを設定します。コマンドは呼び出し元にも権限がある場合のみ実行できます。',
      open: '{{total}}件中{{open}}件のモジュールを公開中',
      readOnlyBanner:
        '「読み取り操作のみ許可」がオンです。下の各モジュールのコマンド数に、書き込みコマンドは含まれていません。',
      search: 'モジュールまたはコマンドを検索…',
      clearSearch: '検索をクリア',
      business: '業務モジュール',
      system: 'システム・管理モジュール',
      groupOpen: '{{total}}件中{{open}}件を公開中',
      blocked: 'ブロック中',
      commandCount: '{{count}}件のコマンド',
      viewCommands: 'コマンドを表示',
      hideCommands: 'コマンドを隠す',
      noMatch: '一致するモジュールまたはコマンドはありません。',
      empty: 'CLI コマンドを提供しているモジュールはまだありません',
      emptyHint:
        'インストール済みのプラグインが CLI コマンドを提供すると、モジュールがここに表示されます。',
      read: '読み取り',
      write: '書き込み',
    },
    securityHint:
      'セキュリティのヒント：外部スクリプトやエージェントをさらに制限したい場合（レコードの閲覧は許可し、変更は許可しないなど）は、「API キー」で必要最小限の権限だけを持つキーを発行してください。',
    unsaved: {
      badge: '未保存',
      message: 'CLI アクセスの設定に未保存の変更があります',
      reset: '元に戻す',
      save: '保存',
      saved: '保存しました。変更はすぐに反映されます。',
      conflict:
        '他のユーザーが設定を変更しました。最新の設定を表示しているので、もう一度変更してください。',
    },
  },
};

export default jaJP;
