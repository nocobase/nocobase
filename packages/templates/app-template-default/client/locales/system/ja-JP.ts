import databaseExplorer from '../../pages/settings/database-explorer/ja-JP.js';
import settings from './settings-ja-JP.js';
import type { SystemResource } from './en-US.js';
import deviceApprovalJaJP from '#extensions/nocobase-device-approval/locales/ja-JP';

/** The Japanese copy of what the template ships; see `./en-US.ts`. */
const systemJaJP: SystemResource = {
  databaseExplorer,
  pendingFeedback: {
    working: '処理中…',
    longWait: '通常より時間がかかっています。このままお待ちください。',
  },
  taskProgress: {
    queued: '開始待ち',
    running: '進行中',
    completed: '完了',
    failed: '失敗',
    canceled: 'キャンセル済み',
    count: '{{processed}} / {{total}}件',
    processed: '{{processed}}件を処理済み',
    background: 'このページを離れても、処理は続きます。',
  },
  listFeedback: {
    loading: '読み込み中',
    forbidden: 'アクセス権限がありません',
    unauthenticated: 'セッションが切れました',
    refreshFailed: '再読み込みできませんでした。前回のデータを表示しています。',
    retry: '再試行',
    retrying: '再試行中…',
    clear: '絞り込みを解除',
    signIn: 'サインイン',
  },
  flowDiagram: {
    controls: 'フロー図の操作',
    fitView: '全体を表示',
    fullscreen: '全画面表示',
    exitFullscreen: '全画面表示を終了',
    escapeHint: 'Escape キーで終了',
    leavesTo: '次の状態',
    arrivesFrom: '前の状態',
    otherRoutes: 'その他の経路',
    minimap: 'フロー図の全体像',

    configure: '設定',
    overview: 'フロー図の全体像',
    actualSize: '実際のサイズ',
    states: '状態',
    transitions: '遷移',
    configurable: 'パラメーター',
    current: '現在',
    visited: '通過済み',
    initial: '開始',
    final: '終了',
    state: '状態',
    zoomOut: '縮小',
    zoomIn: '拡大',
    fit: '全体を表示',

    empty: '表示できる状態はありません',
    loading: 'フロー図を配置中…',
    failed: 'フロー図を配置できませんでした。',
    nodeHelp: 'Enter キーまたはスペースキーで状態を選択します。',
    edgeHelp: 'Enter キーまたはスペースキーで遷移を選択します。',
  },
  settings,
  'network.offline': 'オフラインです。ネットワーク接続を確認してください。',
  'network.unstable':
    'ネットワーク接続が不安定なため、ページの自動更新を一時停止しています。再接続中…',
  'network.retry': '今すぐ再試行',
  'network.showMore': 'お知らせの全文を表示',
  'network.showLess': '折りたたむ',

  'auth.passwordResetSuccess':
    'パスワードを再設定しました。新しいパスワードでサインインしてください。',
  'auth.requestNewResetLink': '再設定用のリンクをもう一度送信',

  // The UI Library block of the `/device` page; the keys below may reword it.
  ...deviceApprovalJaJP,
  // Shared form wording overrides the defaults included by composed blocks.
  formFeedback: {
    required: 'この項目を入力してください。',
    invalidValue: 'この値を確認してください。',
    field: 'この値は使用できません。確認してもう一度お試しください。',
    invalid: '強調表示された項目を確認して、もう一度お試しください。',
    failed:
      '保存できませんでした。入力内容は残っています。もう一度お試しください。',
    network:
      '接続できませんでした。ネットワーク接続を確認して、もう一度お試しください。入力内容は残っています。',
    denied:
      '現在の権限ではこのフォームを送信できません。入力内容は残っています。',
  },
  'auth.welcome': 'おかえりなさい',
  'auth.loginDescription':
    'ユーザー名またはメールアドレスとパスワードでサインインしてください。',
  'auth.registerTitle': 'アカウントを作成',
  'auth.registerDescription': 'アカウントを作成して利用を始めましょう。',
  'auth.registrationAccepted': '登録を受け付けました',
  'auth.registrationGuidance':
    '入力したユーザー名とパスワードでサインインしてみてください。このメールアドレスのアカウントがすでにある場合、今回入力した内容は反映されません。元のアカウントでサインインするか、パスワードを再設定してください。アプリケーションから確認手順の案内がある場合は、サインインする前に済ませてください。',
  'auth.forgotTitle': 'パスワードを忘れた場合',
  'auth.forgotDescription':
    'メールアドレスを入力してください。アカウントがある場合は、再設定用のリンクを送信します。',
  'auth.passwordResetUnavailable':
    '自分でパスワードを再設定する機能は無効になっています。管理者にリセットを依頼してください。',
  'auth.capabilityLoadFailed':
    'パスワードを再設定できるかどうかを確認できませんでした。',
  'auth.retry': '再試行',
  'auth.loading': '読み込み中',
  'auth.resetDescription': 'アカウントの新しいパスワードを設定してください。',
  'auth.resetTitle': 'パスワードを再設定',
  'auth.identifier': 'ユーザー名またはメールアドレス',
  'auth.password': 'パスワード',
  'auth.signIn': 'サインイン',
  'auth.signingIn': 'サインイン中…',
  'auth.hidePassword': 'パスワードを隠す',
  'auth.showPassword': 'パスワードを表示',
  'auth.resendVerification': '確認メールを再送信',
  'auth.forgotLink': 'パスワードをお忘れですか？',
  'auth.noAccount': 'アカウントをお持ちでない場合',
  'auth.signUp': '登録',
  'auth.createAccount': 'アカウントを作成',
  'auth.creatingAccount': 'アカウントを作成中…',
  'auth.name': '氏名',
  'auth.username': 'ユーザー名',
  'auth.email': 'メールアドレス',
  'auth.confirmPassword': 'パスワード（確認）',
  'auth.existingAccount': 'すでにアカウントをお持ちの場合',
  'auth.passwordMismatch': 'パスワードが一致しません。',
  'auth.resetting': '再設定中…',
  'auth.newPassword': '新しいパスワード',
  'auth.confirmNewPassword': '新しいパスワード（確認）',
  'auth.invalidResetLink':
    'このパスワード再設定用リンクは正しくないか、有効期限が切れています。',
  'auth.backToSignIn': 'サインインに戻る',
  'auth.sendResetLink': '再設定用のリンクを送信',
  'auth.sending': '送信中…',
  'auth.resetSent': 'アカウントがある場合は、再設定用のリンクを送信しました。',
  'auth.rememberPassword': 'パスワードを思い出した場合',
  'auth.methods': 'サインイン方法',
  'auth.or': 'または次の方法で続ける',
  'auth.continueWith': '{provider} で続ける',
  'auth.about': 'このアプリケーションについて',
  'auth.platform': 'NocoBase 3',
  'auth.marketingTitleFirst': 'AI でつくる。',
  'auth.marketingTitleSecond': 'NocoBase から始める。',
  'auth.marketingDescription':
    'AI で業務システムを開発するための、オープンソースの基盤です。',
  'auth.frontend': 'すぐに使える',
  'auth.frontendDescription':
    '企業向けの機能一式と管理画面を、初日から利用できます。',
  'auth.foundation': 'エージェントが扱いやすい',
  'auth.foundationDescription':
    '統一されたプロジェクト構成、API 仕様、CLI、エージェント用スキルにより、コーディングエージェントが組み込み機能を確実に呼び出せます。',
  'auth.extensible': '拡張しやすい',
  'auth.extensibleDescription':
    '設定、拡張ポイント、プラグイン、必要な部分だけのソースコードの取り出しで、自由にカスタマイズできます。',
  'auth.marketingFooter':
    'AI はコードをすばやく書けます。それでも、信頼できる業務システムを毎回ゼロからつくる必要はありません。',
  'status.loading': '読み込み中',
  'status.refreshing': '再読み込み中',
  'status.loadingPage': 'ページを読み込み中',
  'status.denied': 'アクセス権限がありません',
  'status.pageFailed': 'ページを読み込めませんでした',
  'navigation.contentFailed': 'このナビゲーションを読み込めませんでした。',
  'status.retry': '再試行',
  'status.reloadPage': 'ページを再読み込み',
  'status.retryFailedDescription':
    'もう一度試しましたが、読み込めませんでした。ページ全体を再読み込みすると解決する場合がありますが、このページの保存していない変更は失われる可能性があります。',
  'navigation.brandHome': '{{title}} のホーム',
  'routeOverlay.close': '閉じる',
  'routeOverlay.discardTitle': '変更を破棄しますか？',
  'routeOverlay.discardDescription':
    '変更は保存されていません。このまま閉じると失われます。',
  'routeOverlay.keepEditing': '編集を続ける',
  'routeOverlay.discard': '破棄',
  'status.deniedDescription': '「{{label}}」を表示する権限がありません。',
  'status.deniedPage': 'このページを表示する権限がありません。',
  'status.routeFailedDescription':
    '{{packageName}} のルート「{{label}}」を読み込めませんでした。',
  shell: {
    basedOnTemplate: '{{name}} テンプレート v{{version}} を使用',
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'AI でつくる。NocoBase から始める。',
  },
  home: {
    platform: 'AI でつくる。NocoBase から始める。',
    title: '要望を伝えるだけで、開発はエージェントに',
    description:
      'このアプリケーションは、コーディングエージェントと会話しながら開発します。業務に必要なことを普段の言葉で伝えると、エージェントがこのプロジェクトにページ、データモデル、API、業務プロセスを実装します。',
    steps: {
      describe: {
        title: '要望を伝える',
        description:
          '誰が使うのか、どんなデータを記録するのか、何が起きてほしいのかを伝えます。',
      },
      build: {
        title: 'エージェントに任せる',
        description:
          'このプロジェクトと組み込み機能を読み取ってから、コードを書きます。',
      },
      review: {
        title: '確認して調整する',
        description:
          'ページを再読み込みして試し、直したいところがあれば同じように伝えます。',
      },
    },
    example: {
      title: 'たとえば、このように依頼します',
      text: '発注管理アプリケーションを作ってください。\n\n仕入先と発注書を管理します。発注書には番号、仕入先、発注日、ステータス（下書き、発注済み、入荷済み、完了）、備考を記録し、1件の発注書に複数の明細（品名、数量、単価。小計と合計金額を自動計算）を追加できるようにしてください。\n発注書ページの上部に総発注件数、進行中の件数、合計発注金額の概要カードを表示し、ステータスや仕入先での絞り込み、詳細ページでの明細確認とステータス更新ができるようにしてください。',
      hint: 'このプロジェクトを開いた Claude Code、Codex、Cursor などのコーディングエージェントに貼り付けてください。',
    },
    capabilitiesTitle: '組み込み機能',
    capabilitiesDescription:
      'これらの機能はすぐに使えます。エージェントが業務機能を開発するときにも利用します。',
    capabilitiesDescriptionWithNotEnabled:
      'これらの機能はアプリケーションに付属しており、エージェントが業務機能を開発するときにも利用します。「未有効化」と表示されている機能はインストール済みです。開くと、有効にする方法を確認できます。',
    notEnabled: '未有効化',
    notEnabledLabel: '{{title}}（未有効化）。有効にする方法を見る',
    prompt: {
      copy: 'コピー',
      copiedShort: 'コピーしました',
      copied: 'プロンプトをコピーしました',
      copyFailed:
        'コピーできませんでした。テキストを選択してコピーしてください。',
    },
    capabilities: {
      users: {
        title: 'ユーザー',
        description: 'メンバーを招待し、アカウントと部署を管理します。',
      },
      authorization: {
        title: 'ロールと権限',
        description:
          '誰がどのページを開き、どの操作を実行し、どのデータを閲覧できるかを管理します。',
      },
      auth: {
        title: '認証',
        description:
          'サインイン、登録、パスワードの再設定、2要素認証、企業のシングルサインオンに対応します。',
      },
      apiKeys: {
        title: 'API キー',
        description:
          '外部連携やスクリプト用のキーを発行し、いつでも確認、失効できます。',
      },
      agents: {
        title: 'AI',
        description:
          '会話できる組み込みの業務エージェントです。スキル、モデルの選択、使用量の確認に対応します。',
      },
      notification: {
        title: '通知',
        description:
          '業務イベントの発生時に、アプリ内通知、メール、チャットボットでメッセージを送ります。',
      },
      mail: {
        title: 'メールボックス',
        description:
          'Gmail、Microsoft 365、IMAP のメールボックスを接続し、業務メールの閲覧、返信、送信ができます。',
      },
      workflow: {
        title: 'ワークフロー',
        description:
          '業務レコードを段階的に進めます。待機、タイムアウト、再試行にも対応します。',
      },
      approvals: {
        title: '承認',
        description:
          '承認申請の提出と対応、承認記録の確認、バージョン付きの承認フローの管理ができます。',
      },
      scheduler: {
        title: 'スケジュールタスク',
        description:
          '業務処理を決まった時刻に実行し、次回の実行予定と結果を確認できます。',
      },
      file: {
        title: 'ファイルストレージ',
        description:
          '添付ファイルやアップロードしたファイルの保存先を選択します。',
      },
      databaseExplorer: {
        title: 'データベース',
        description:
          'アプリケーションのデータベースにあるテーブル、フィールド、インデックス、制約を閲覧します（読み取り専用）。',
      },
      appearance: {
        title: '外観',
        description:
          'アプリケーションの名前、ロゴ、既定の外観を設定します。自分のテーマ、配色、言語も切り替えられます。',
      },
      knowledge: {
        title: 'ナレッジベース',
        description:
          'ドキュメントやチームのガイドラインを整理し、意味で検索できます。AI エージェントのコンテキストとしても使えます。',
      },
    },
  },

  appearance: {
    title: 'テーマ',
    mode: '配色',
    preset: 'テーマ',
    light: 'ライト',
    dark: 'ダーク',
    system: 'システム',
    themes: { default: 'ゆったり', compact: 'コンパクト' },
    saveFailed: '設定を保存できませんでした。もう一度お試しください。',
  },
  app: {
    title: 'NocoBase',
  },
  actions: {
    close: '閉じる',
    done: '完了',
    save: '保存',
    cancel: 'キャンセル',
    confirm: '確認',
    language: '言語',
  },
  notices: {
    serverLocaleFallback:
      'サーバーがこの言語に対応していないため、サーバーからのメッセージは英語で表示されます。',
    languageChangeFailed:
      '言語を切り替えられませんでした。もう一度お試しください。',
  },
  account: {
    signOutFailed: 'サインアウトできませんでした。もう一度お試しください。',
    openMenu: 'アカウントメニューを開く',
    fallback: 'アカウント',
    signOut: 'サインアウト',
    signingOut: 'サインアウト中…',
  },
  navigation: {
    resources: '参考資料',
    home: 'ホーム',
    open: 'ナビゲーションを開く',
    close: 'ナビゲーションを閉じる',
    expand: 'ナビゲーションを展開',
    collapse: 'ナビゲーションを折りたたむ',
    toggle: 'ナビゲーションの展開と折りたたみを切り替え',
    label: 'アプリケーションのナビゲーション',
    description: 'このアプリケーションのページに移動します。',
    breadcrumb: 'パンくずリスト',
    breadcrumbMore: '途中の階層を表示',
    moreActions: 'その他の操作',
    back: '戻る',
    backTo: '「{{label}}」に戻る',
  },
  dataTable: {
    noResults: '条件に一致する結果はありません',
    sortAscending: '昇順',
    sortDescending: '降順',
    sort: '並べ替え',
    sortBy: '並べ替えの基準',
    filters: '絞り込み',
    filtersApplied: '絞り込み（{{count}}）',
    selectPage: 'このページをすべて選択',
    hideColumn: '列を隠す',
    view: '表示列',
    toggleColumns: '表示する列',
    selectedCount: '{{total}}行中{{selected}}行を選択中',
    rowsPerPage: '1ページの行数',
    pageOf: '{{page}} / {{pageCount}}ページ',
    firstPage: '最初のページへ',
    previousPage: '前のページへ',
    nextPage: '次のページへ',
    lastPage: '最後のページへ',
    filter: '絞り込み',
    conditionField: '項目',
    conditionOp: '条件',
    conditionValue: '値',
    addCondition: '条件を追加',
    removeCondition: '「{{condition}}」を外す',
    ops: {
      eq: '次と等しい',
      ne: '次と等しくない',
      contains: '次を含む',
      gte: '次以上',
      lte: '次以下',
      empty: '空',
      notEmpty: '空でない',
    },
    resizeColumn: 'ドラッグで幅を変更、ダブルクリックで内容に合わせて調整',
  },
  datePicker: {
    placeholder: '日付を選択',
    rangePlaceholder: '期間を選択',
    clear: 'クリア',
  },
};

export default systemJaJP;
