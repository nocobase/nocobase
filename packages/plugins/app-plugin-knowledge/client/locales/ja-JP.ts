import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  fileUsage: 'ナレッジベースのファイル',
  indexing: {
    failedDocumentCount: '失敗したドキュメント：{{count}}件',
    enabled: 'インデックスを有効にする',
    enabledHint:
      '無効にすると、テキスト検索だけを使います。変更は保存すると適用されます。',
    chooseInstance: 'インデックスインスタンスを選択',
    documentProgress: 'ドキュメントの処理状況',
    pendingDocuments: '処理待ちのドキュメント',
    failedDocuments: '失敗したドキュメント',
    preparedChunks: '分割済みのチャンク',
    committedChunks: '登録済みのチャンク',
    agentPrompt:
      'この NocoBase 3 アプリケーションのナレッジベースで、インデックスの設定を手伝ってください。\n\nまずアプリケーションの AGENTS.md を読み、実際に使えるインデックスの種類（type）を確認してください。現在選べるベクトルデータベースは、SQLite + sqlite-vec（type は sqlite-vec、ローカルファイル）と PostgreSQL + pgvector（type は pgvector、vector 拡張機能が必要）の2つです。このデプロイ環境で使える選択肢と、それぞれに必要な条件を説明してください。私が選ぶまでは先に進まず、代わりに決めないでください。\n\n選択したら、必要な情報を質問してください。SQLite の場合はインデックスファイルの保存場所、PostgreSQL の場合はデータベースの接続情報と vector 拡張機能の準備状況です。パスワードや API キーは表示しないでください。\n\n設定案を示して私の確認を得てから、アプリケーションの config.yaml の knowledge.indexing に書き込んでください。ほかの設定は変更しないでください。config.yml を使っているアプリケーションでは、新しいファイルを作らずに既存のファイルを編集してください。\n\n設定を安全に検証し、アプリケーションの再起動方法を説明してください。再起動や依存関係のインストールの前には、必ず私に確認してください。その後、インデックス設定に戻ってインデックスを有効にし、インスタンスと埋め込みモデルを選んで保存するまでを案内してください。有料モデルの呼び出しやインデックスの再構築の前にも確認してください。',
    databases: {
      sqlite: {
        name: 'SQLite ベクトルデータベース',
        description:
          'sqlite-vec 拡張機能を使い、アプリケーションサーバー上の SQLite ファイルにインデックスを保存します。別のデータベースサービスは不要です。1台のサーバーで運用する場合に適しています。',
      },
      pgvector: {
        name: 'PostgreSQL ベクトルデータベース',
        description:
          'pgvector 拡張機能を使い、PostgreSQL でベクトルを保存して検索します。データベースへの接続を用意し、vector 拡張機能を有効にしてください。既存の PostgreSQL を使う場合や、複数のアプリケーションサーバーでインデックスを共有する場合に適しています。',
      },
    },
    setupTitle: '設定手順',
    setup: {
      instance:
        'アプリケーションの config.yaml を開き、knowledge.indexing にインスタンスを追加します。名前、種類、ローカルファイルのパスまたはデータベースの接続情報を指定してください。',
      restart:
        'ファイルを保存し、アプリケーションを再起動して設定を読み込みます。',
      enable:
        'インデックス設定をもう一度開き、インデックスを有効にします。追加したインスタンスと埋め込みモデルを選んで保存してください。',
    },
    agentHandoff:
      '設定ファイルに慣れていない場合は、次のプロンプトをコピーして開発用エージェントに依頼してください。',
    global: 'すべてのナレッジスペース',
    back: 'ナレッジベースに戻る',
    configuration: 'インデックス設定',
    typeHint:
      'インスタンスは種類ごとにまとめて表示されます。設定項目は種類によって異なり、埋め込みモデルが不要なものもあります。',
    typeForm: 'この種類の設定項目',
    openPage: '設定ページを開く',
    emptyTitle: '先にベクトルデータベースを設定してください',
    emptyDescription:
      'ナレッジベースのインデックスには、ドキュメントのベクトルを保存して検索するベクトルデータベースが必要です。次のどちらかを選び、アプリケーションの config.yaml に追加してください：',
    agentTitle: '設定用プロンプト',
    copyPrompt: '設定用プロンプトをコピー',
    promptCopied:
      '設定用プロンプトをコピーしました。まだ何も実行されていません。',
    promptCopyFallback:
      '自動でコピーできませんでした。選択されているプロンプトを手動でコピーしてください。',
    promptLabel: '開発用エージェントへの設定プロンプト',
    rebuildHint: '変更するとインデックスの再構築が必要です',
    editHint: '設定を変更すると保存できます',
    confirmRetryEmbedding:
      'すべてのナレッジスペースで、失敗したドキュメントだけを再試行します。完了した分は再構築しません。埋め込みモデルの利用料金がかかることがあります。',
    confirmRetry:
      'すべてのナレッジスペースで、失敗したドキュメントだけを再試行します。完了した分は再構築しません。インデックスサービスのリソースを使用します。',
    confirmResources:
      'すべてのナレッジスペースのインデックスを再構築します。この種類は埋め込みモデルを呼び出しませんが、ストレージとサービスのリソースを使用します。新しいインデックスの準備ができるまでは、現在のインデックスを引き続き使えます。',
    deploymentPg:
      '接続、スキーマ、テーブルの接頭辞は、この画面ではなくデプロイ時の設定で管理します。',
    deploymentFile:
      'インデックスファイルのパスは、この画面ではなくデプロイ時の設定で管理します。',
    errors: {
      configurationChanged:
        'インデックスまたはモデルの設定が変更されたため、以前の処理は再試行できません。設定を確認し、必要に応じてすべてのスペースを再構築してください（埋め込みモデルの利用料金がかかることがあります）。',
      modelAuth:
        '埋め込みモデルの認証に失敗しました。モデルサービスの API キー、アクセス権、接続先のリージョンを確認してください。',
      modelQuota:
        '埋め込みモデルの利用枠または残高がなくなりました。モデルサービスのアカウントを確認してから再試行してください。',
      modelRateLimit:
        '埋め込みモデルへのリクエスト数が制限を超えました。しばらくしてから再試行してください。',
      modelConfig:
        '保存されている埋め込みモデルは、利用できない、変更された、または対応していないモデルです。モデルサービスと選択したモデルを確認してください。',
      modelInput:
        '埋め込みモデルへの入力が長すぎます。ドキュメントのチャンクサイズを確認してください。',
      modelPolicy:
        '埋め込みモデルのサービスが、コンテンツポリシーを理由に入力を拒否しました。該当する内容を確認してください。',
      modelResponse:
        '埋め込みモデルのサービスから正しくないベクトルが返されました。モデルの互換性とベクトルの次元数を確認してください。',
      modelUnavailable:
        '埋め込みモデルのサービスに接続できないか、一時的に利用できません。接続先とネットワークを確認してください。',
      storageAuth:
        'インデックスストレージの認証に失敗しました。データベースのユーザー、パスワード、接続設定を確認してください。',
      storagePermission:
        'インデックスストレージで操作が拒否されたか、ストレージが読み取り専用です。スキーマとテーブルの権限を確認してください。',
      storageSchema:
        'インデックスのデータベース、スキーマ、または必要なテーブルが使えません。デプロイの設定とスキーマを確認してください。',
      storageUnavailable:
        'インデックスストレージに接続できないか、接続が切断されました。アドレス、ポート、ネットワークを確認してください。',
      storageBusy:
        'インデックスストレージが使用中か、トランザクションが競合しました。自動で再試行されるまでお待ちください。',
      timeout:
        'インデックスの処理がタイムアウトしました。ストレージとモデルサービスが使えることを確認してから再試行してください。',
      vectorExtension:
        'PostgreSQL の vector 拡張機能がありません。データベース管理者にインストールを依頼してください。',
      ownership:
        'インデックスの保存先の所有者または構造が一致しません。インスタンスのリソースを確認してください。無関係なテーブルは削除しないでください。',
      dependencies:
        'インデックスのインスタンス、拡張機能、またはアプリケーションの jobs 設定が使えません。デプロイの設定を確認し、必要に応じて再起動してください。',
    },
    invalidValue: 'この値を確認してください。',
    title: 'ナレッジベースのインデックス設定',
    description: 'すべてのナレッジスペースの検索インデックスを設定します。',
    progress: 'インデックスの処理状況',
    instance: 'インデックスインスタンス',
    off: '無効（テキスト検索のみ）',
    missingForm:
      'このインスタンスの設定画面を表示できません。保存済みの設定は残っています。',
    statusFailed: 'インデックスの状態を再読み込みできませんでした。',
    loadFailed:
      'インデックス設定を読み込めませんでした。アクセス権を確認して、もう一度お試しください。',
    saveFailed:
      'リクエストを受け付けられませんでした。入力内容は残っています。',
    conflict:
      'インデックス設定がほかの場所で変更されました。最新の設定を読み込み、内容を確認してもう一度保存してください。入力内容は残ります。',
    saved:
      'リクエストを受け付けました。インデックスの処理はバックグラウンドで続きます。',
    workFailed:
      '一部のインデックス処理に失敗しました。インスタンスとモデルサービスを確認してから再試行してください。',
    rebuild: 'すべてのスペースを再構築',
    retry: '失敗した処理を再試行',
    confirmTitle: '全体のインデックス設定を変更しますか？',
    confirmRebuild:
      'すべてのナレッジスペースに影響します。すべてのドキュメントの埋め込みを作り直すことがあり、モデルの利用料金と追加のストレージが必要になる場合があります。新しいインデックスの準備ができるまでは、現在のインデックスを引き続き使えます。',
    confirmDisable:
      'すべてのナレッジスペースで、インデックスによる検索を無効にします。テキスト検索は引き続き使えます。データの整理はバックグラウンドで行われます。',
    discardTitle: '保存していない変更を破棄しますか？',
    discardDescription: '保存していないインデックス設定は失われます。',
    discard: '変更を破棄',
    confirm: '確定',
    documents:
      'ドキュメント：{{done}} / {{total}} · 待機中：{{pending}} · 失敗：{{failed}}',
    chunks: '分割済みのチャンク：{{prepared}} · 登録済み：{{committed}}',
    availability: {
      disabled: '無効（テキスト検索のみ）',
      unavailable: 'インデックスは利用できません（テキスト検索は利用できます）',
      building: 'インデックスを構築中',
      ready: 'インデックスは利用できます',
      degraded:
        'インデックスの一部に問題があります（テキスト検索は利用できます）',
    },
    table: 'テーブル名',
    modelService: 'モデルサービス',
    model: '埋め込みモデル',
    chooseService: 'モデルサービスを選択',
    chooseModel: 'モデルを選択またはモデル名を入力',
    loadingModels: '埋め込みモデルを読み込み中…',
    modelsUnavailable:
      '埋め込みモデルを利用できません。モデルサービスを確認して、もう一度お試しください。',
  },
  access: {
    businessSection: 'ナレッジベース',
    settingsSection: 'ナレッジベース',
    settings: {
      indexing: {
        title: 'ナレッジベースのインデックス',
        read: '閲覧',
        configure: '設定',
        rebuild: '再構築',
      },
    },
    businesses: {
      knowledge: {
        title: 'ナレッジベース',
        description: '各ナレッジスペースのドキュメント。',
        actions: {
          read: {
            title: 'ナレッジベースの閲覧',
            description:
              'システムのナレッジと、本人に関連するスペースのナレッジを閲覧できます',
            related: '閲覧（関連スペース）',
            allDescription:
              'システムナレッジを含むすべてのスペースのナレッジを読みます。',
            relatedLabel: '自分に関連するスペース',
            relatedHint:
              '誰にどのスペースが関連するかは、アプリケーションが決めます',
            all: '閲覧（すべて）',
          },
          propose: {
            title: '変更の提案',
            description:
              '編集できる人にレビューを求める変更案を提案できます。エージェントに与えられるのはこの権限までです。',
            related: '提案（関連スペース）',
            allDescription:
              'すべてのスペースで変更を提案し、編集者に審査を依頼します。',
            relatedLabel: '自分に関連するスペース',
            relatedHint:
              '誰にどのスペースが関連するかは、アプリケーションが決めます',
            all: '提案（すべて）',
          },
          edit: {
            title: 'ナレッジベースの編集',
            description:
              '編集、アーカイブ、確認済みの設定、提案の承認と却下ができます。システムのナレッジには「すべて」が必要です',
            related: '編集（関連スペース）',
            allDescription:
              'システムナレッジを含むすべてのスペースで編集、アーカイブ、確認済みの設定、提案の審査を行います。',
            relatedLabel: '自分に関連するスペース',
            relatedHint:
              '誰にどのスペースが関連するかは、アプリケーションが決めます',
            all: '編集（すべて）',
          },
          manage: {
            title: 'ナレッジベースのアクセス管理',
            description:
              'フォルダーと記事ごとに、アクセスできる人を変更できます。自分は常にすべてにアクセスできます。システムのナレッジには「すべて」が必要です',
            related: 'アクセス管理（関連スペース）',
            allDescription:
              'システムナレッジを含むすべてのスペースでフォルダーと記事のアクセス権を管理します。',
            relatedLabel: '自分に関連するスペース',
            relatedHint:
              '誰にどのスペースが関連するかは、アプリケーションが決めます',
            all: 'アクセス管理（すべて）',
          },
        },
      },
    },
  },
  knowledge: {
    directory: {
      title: 'ナレッジベース',
      system: 'システムのナレッジ',
      count_one: '{{count}}件のドキュメント',
      count_other: '{{count}}件のドキュメント',
      archivedCount_one: 'アーカイブ済みのドキュメント：{{count}}件',
      archivedCount_other: 'アーカイブ済みのドキュメント：{{count}}件',
      target: '作成先：{{title}}',
      chooseTarget:
        '作成先のプロジェクトまたはシステムのナレッジを選択してください',
      expandAll: 'すべて展開',
      collapseAll: 'すべて折りたたむ',
      retry: '再試行',
      allProposals: 'すべての提案',
      reviewPage: '{{page}} / {{pages}}ページ · 全{{total}}件',
      previous: '前へ',
      next: '次へ',
      empty: 'アクセスできるナレッジスペースはありません',
      emptyAccessHint:
        'プロジェクトまたはシステムのナレッジへのアクセス権を、管理者に依頼してください。',
      noAccess: 'このナレッジは存在しないか、アクセス権限がなくなりました。',
      emptyHint:
        'このスペースを開いてドキュメントを作成するか、編集できる人に追加を依頼してください。',
      createFailed:
        '作成できませんでした。作成先を確認して、もう一度お試しください。',
      showResults: '「{{q}}」の検索結果の上位を表示',
      topResults:
        'すべてのプロジェクトとシステムのナレッジから、関連性の高いセクションを表示しています。',
      welcome:
        'プロジェクトまたは共有のシステムナレッジを展開すると、ドキュメントを閲覧できます。スペースを選んで新規作成することも、アクセスできるすべてのナレッジを検索することもできます。',
    },
    title: 'ナレッジベース',
    someone: '不明なユーザー',
    loading: '読み込み中',
    index: {
      states: {
        pending: '待機中',
        done: 'インデックス済み',
        failed: '失敗',
      },
      done: 'インデックス済み',
      pending: 'インデックス作成中 {{indexed}} / {{total}}',
      failed: 'インデックスの作成に失敗',
      failedHint:
        '再試行を繰り返しましたが、一部のセクションの埋め込みを作成できませんでした。',
      reason: '理由：{{reason}}',
      retry: 'インデックスを作り直す',
      refreshFailed: 'インデックスの状態を再読み込みできませんでした',
      retryRefresh: 'もう一度読み込む',
      queued: 'インデックスの作成待ちに追加しました',
    },
    chunks: {
      open: 'セクションを表示',
      title: 'セクション',
      description:
        '「{{title}}」の現在のバージョンは{{count}}個のセクションに分かれています。検索と引用はセクション単位で行われます。セクションを選ぶと、ドキュメント内の該当箇所を表示します。',
      lead: '（最初の見出しより前）',
      lines: '{{start}}〜{{end}}行目',
      chars_one: '{{count}}文字',
      chars_other: '{{count}}文字',
      empty: 'このドキュメントにはまだセクションがありません',
      showing: '{{start}}〜{{end}}行目を強調表示しています。',
      clear: '強調表示を解除',
    },
    chunking: {
      title: 'セクションの設定',
      description:
        '「{{space}}」の記事とファイル（抽出したテキスト）は、検索と引用のために見出しごとのセクションに分割されます。Word は元の見出しを使い、PDF やスライドの各ページ、表計算ファイルの各シートはレベル2の見出しとして扱います。見出しのないテキストは長さで分割します。このスペースだけ、既定と異なる分割方法を設定できます。',
      own: 'このスペース専用の設定を使う',
      defaults:
        '既定：レベル{{depth}}までの見出しで分割、目安{{target}}文字、最大{{max}}文字。',
      depth: '分割する見出し',
      depths: {
        '1': 'レベル1のみ（#）',
        '2': 'レベル2まで（##）',
        '3': 'レベル3まで（###）',
      },
      depthHint:
        'より下のレベルの見出しは、同じセクションに含まれます。「レベル1のみ」では、ファイルはページやシートごとに分割されません。',
      target: '目安の長さ（文字数）',
      max: '最大の長さ（文字数）',
      sizesHint:
        '最大の長さを超えるセクションは、目安の長さに近くなるように段落の間で分割します。コードブロックと表は分割しません。',
      invalid:
        '長さは{{min}}〜{{max}}の範囲で、目安の長さは最大の長さ以下にしてください。',
      effect:
        '保存すると、バックグラウンドでドキュメントを分割し直します。意味検索が有効な場合は、セクションのインデックスも作り直します。',
      rechunking: 'バックグラウンドでドキュメントを分割し直しています…',
      save: '保存',
      saved: 'セクションの設定を保存しました',
    },
    loadFailed: 'ナレッジベースを読み込めませんでした',
    kinds: {
      folder: 'フォルダー',
      article: '記事',
      file: 'ファイル',
    },
    folder: {
      empty: 'このフォルダーは空です',
    },
    new: {
      label: '新規作成',
      article: '新しい記事',
      folder: '新しいフォルダー',
      childArticle: 'この中に記事を作成',
      childFolder: 'この中にフォルダーを作成',
    },
    files: {
      upload: 'ファイルをアップロード',
      uploadHere: 'ここにファイルをアップロード',
      dropHint:
        'ここまたはフォルダーの上にファイルをドロップすると、アップロードできます。',
      uploaded_one:
        '{{count}}件のファイルをアップロードしました。テキストを抽出しています。',
      uploaded_other:
        '{{count}}件のファイルをアップロードしました。テキストを抽出しています。',
      download: 'ダウンロード',
      fullscreen: '全画面表示',
      close: '閉じる',
      olderVersion: 'バージョン {{version}}（過去のバージョン）',
      textHint_one:
        'AI の検索と回答では、このテキストがそのまま使われます · {{count}}行',
      textHint_other:
        'AI の検索と回答では、このテキストがそのまま使われます · {{count}}行',
      copy: 'コピー',
      copied: 'コピーしました',
      copyFailed:
        'コピーできませんでした。テキストを選択して手動でコピーしてください。',
      version: 'バージョン{{version}}',
      statusHint: {
        parsing: 'テキストを抽出しています。終わると検索できるようになります。',
        ready: 'テキストを抽出済みです。検索とエージェントで利用できます。',
        failed: 'テキストを抽出できませんでした。',
        unsupported:
          'この形式のファイルからはテキストを抽出しません。ファイルはそのまま保存されます。',
      },
      replace: '差し替え',
      replaced: '差し替えました：バージョン{{version}}',
      reparse: 'もう一度抽出',
      file: 'ファイル',
      propose: '提案',
      proposeNew: 'ファイルを提案',
      proposeNewHint:
        'このナレッジを編集できる人がレビューします。承認されると、ファイルが追加されます。',
      proposeReplace: '差し替えを提案',
      proposeReplaceHint:
        'このナレッジを編集できる人がレビューします。承認されると、このファイルが「{{title}}」の次のバージョンになります。',
      proposeReasonHint:
        'レビュー担当者に向けて、追加が必要な理由を書いてください。',
      proposed: '提案しました。編集できる人がレビューします。',
      preview: 'プレビュー',
      text: '抽出したテキスト',
      failed: 'テキストを抽出できませんでした：{{reason}}',
      status: {
        parsing: 'テキストを抽出中',
        ready: 'テキスト抽出済み',
        failed: '抽出に失敗',
        unsupported: '保存のみ',
      },
      noText: {
        parsing: 'テキストを抽出しています。終わるとここに表示されます。',
        ready: 'このファイルにテキストはありません。',
        failed: 'テキストを抽出できませんでした。',
        unsupported:
          'この形式のファイルからはテキストを抽出しません。ファイルはそのまま保存されます。',
      },
    },
    spaces: {
      actions: 'スペースの操作',
      access: 'スペースのアクセス権',
      proposeOnly: '提案のみ',
      inherited: '継承',
      inheritedHint:
        '別のスペースから継承しています。ここでは閲覧のみ可能です。',
      default: 'ナレッジベース',
      readOnly: '閲覧のみ',
      empty: 'ドキュメントはまだありません',
    },
    tree: {
      actions: '操作',
      expand: '展開',
      collapse: '折りたたむ',
      label: 'ドキュメント',
      newDoc: '新しいドキュメント',
      archived: 'アーカイブ済みを表示',
      archivedBadge: 'アーカイブ済み',
      pending: 'レビュー待ち：{{count}}件',
      back: 'すべてのドキュメント',
      restricted:
        '制限あり：指定した人とスペースの管理者だけがアクセスできます',
    },
    doc: {
      permissions: 'アクセス権',
      restricted: '制限あり · {{count}}',
      restrictedHint: '指定した人とスペースの管理者だけがアクセスできます。',
      verifiedLabel: '確認済み',
      versionBy: 'v{{version}} · {{name}}',
      proposeChanges: '変更を提案',
      more: 'その他の操作',
      pending_one: 'レビュー待ち：{{count}}件',
      pending_other: 'レビュー待ち：{{count}}件',
      updatedAgo: '更新：{{time}}',
      updatedDetail: '{{name}} · v{{version}}',
      renameTitle: '「{{title}}」の名前を変更',
      renamedToast: '名前を変更しました',
      notFound: 'このドキュメントは存在しないか、閲覧する権限がありません。',
      notVerified: '未確認',
      contents: '目次',
      edit: '編集',
      rename: '名前を変更',
      properties: 'プロパティと概要',
      history: '変更履歴',
      verify: '確認済みにする',
      verifiedToast: '確認済みにしました',
      archive: 'アーカイブ',
      archiveTitle: '「{{title}}」をアーカイブしますか？',
      archiveDescription:
        'ツリーに表示されなくなり、エージェントからも参照できなくなります。あとで復元でき、バージョンも残ります。',
      archivedToast: 'アーカイブしました',
      restore: '復元',
      restoredToast: '復元しました',
      move: '移動',
      moveTitle: '「{{title}}」を移動',
      moveTo: '移動先',
      root: '最上位',
      movedToast: '移動しました',
      archivedNotice:
        'このドキュメントはアーカイブ済みのため、閲覧のみ可能です。',
      oldVersion: 'バージョン{{version}}を表示しています。',
      backToCurrent: '現在のバージョンに戻る',
      proposals: 'レビュー待ちの提案',
      empty: 'このドキュメントは空です',
    },
    editor: {
      editing: '編集中',
      proposing: '変更を提案中',
      properties: 'プロパティ',
      propertiesHint:
        'エージェントやリンクで、このドキュメントの情報として使われます。',
      nothingToPreview: 'プレビューする内容はまだありません',
      reasonPlaceholder: '変更が必要な理由（レビュー担当者に表示されます）',
      submitProposal: '提案を送信',
      proposed: '提案しました。編集できる人がレビューします。',
      title: 'タイトル',
      slug: 'スラッグ',
      slugHint:
        'エージェントやリンクで使う名前です。半角の英小文字、数字、ハイフンを使えます。空欄の場合はタイトルから自動で作成します。',
      summary: '概要',
      summaryHint: 'エージェントが一覧で読む1行の説明です。',
      content: '本文',
      contentPlaceholder: 'Markdown',
      write: '編集',
      preview: 'プレビュー',
      note: '変更メモ',
      notePlaceholder: '変更内容（任意、変更履歴に表示されます）',
      parent: '親ドキュメント',
      save: '保存',
      saved: 'バージョン{{version}}として保存しました',
      unchanged: '変更はありません',
      create: '作成',
      created: 'ドキュメントを作成しました',
      cancel: 'キャンセル',
      conflict:
        '編集中に、ほかの人がバージョン{{version}}を保存しました。入力したテキストをコピーし、再読み込みしてから変更をやり直してください。',
      reload: '再読み込み',
    },
    history: {
      by: '変更者：{{name}}',
      title: '変更履歴',
      current: '現在',
      fromProposal: '提案から反映',
      compare: '比較',
      with: '比較対象',
      previous: '1つ前のバージョン',
      noChanges: '違いはありません',
      view: '表示',
      unchangedLines: '変更のない行：{{count}}行',
      approvedBy: '承認者：{{name}}',
    },
    search: {
      description:
        'このスペースと、継承元のスペースのドキュメントを検索します。',
      hint: '入力するとタイトルと本文を検索します',
      emptyHint: '別のキーワードを試すか、キーワードを減らしてください。',
      all: '「{{q}}」のすべての結果を表示',
      resultsFor: '「{{q}}」の検索結果',
      placeholder: 'ナレッジを検索',
      label: 'ナレッジベースを検索',
      empty: '「{{q}}」に一致する結果はありません',
      results: '検索結果',
      inherited: '継承',
    },
    home: {
      emptyTitle: '「{{space}}」にドキュメントはまだありません',
      emptyEdit: '最初の記事を書くか、ファイルをアップロードして始めましょう。',
      emptyPropose:
        'ファイルを提案すると、編集できる人がレビューし、追加するかどうかを決めます。',
      emptyRead: 'ここにはまだ何もありません。',
      count_one: '{{count}}件のドキュメント',
      count_other: '{{count}}件のドキュメント',
      pending_one: 'レビュー待ち（{{count}}件）',
      pending_other: 'レビュー待ち（{{count}}件）',
      all: 'すべて表示',
      recent: '最近の更新',
      updated: '{{time}} · {{name}}',
      unindexed: 'インデックス未完了',
      unindexedFailed: '失敗：{{failed}} · 待機中：{{pending}}',
      unindexedPending_one: '待機中のセクション：{{count}}個',
      unindexedPending_other: '待機中のセクション：{{count}}個',
      unverified: '最近確認されていない',
      verifiedAgo: '確認：{{time}}',
    },
    diff: {
      changes_one: '変更：{{count}}件',
      changes_other: '変更：{{count}}件',
      previous: '前の変更',
      next: '次の変更',
      layout: '差分の表示方法',
      inline: '1列で表示',
      split: '左右に並べて表示',
    },
    access: {
      you: {
        manage: '管理できます',
        edit: '編集できます',
        propose: '提案できます',
        read: '閲覧できます',
        none: 'アクセス権なし',
      },
      title: 'スペースのアクセス権',
      description: '「{{space}}」にアクセスできる人です。',
      yours: '自分のアクセス権',
      actions: {
        read: 'ドキュメントの閲覧と検索',
        propose: '変更の提案（編集できる人がレビュー）',
        edit: 'ドキュメントの編集、整理、確認',
        manage: 'フォルダーと記事ごとのアクセス権の変更',
      },
      allowed: '可',
      notAllowed: '不可',
      matrix: 'ロール別',
      role: 'ロール',
      columns: {
        read: '閲覧',
        propose: '提案',
        edit: '編集',
        manage: '管理',
      },
      from: '適用元：{{source}}',
      source: {
        space: '「{{space}}」へのアクセス権',
        manager: '「{{space}}」の管理者',
        entry: '「{{title}}」で{{subject}}に設定',
      },
      restrictedAt:
        '「{{title}}」で制限されています。そこで指定した人とスペースの管理者だけがアクセスできます。',
      viewOnly: 'アクセス権を変更できるのは、管理者だけです。',
      mine: '（自分）',
      howTitle: 'アクセス権の仕組み',
      agents:
        '人に代わって動作するエージェントができるのは閲覧と提案までです。編集も、提案の承認や却下もできません。',
      manage: 'ロールで変更',
    },
    permissions: {
      title: '「{{title}}」のアクセス権',
      description: {
        folder:
          'このフォルダーと中の項目を閲覧、提案、編集、管理できる人です。',
        article: 'この記事を閲覧、提案、編集、管理できる人です。',
        file: 'このファイルを閲覧、提案、編集、管理できる人です。',
      },
      modeLabel: 'アクセス権',
      modes: {
        inherit: '親のアクセス権を継承',
        custom: '指定した人のみ',
      },
      inheritHint:
        '親にアクセスできる人は、ここにもアクセスできます。下で追加した人には、少なくとも指定したレベルが適用されます。',
      customHint:
        '親の設定にかかわらず、下で指定した人だけがアクセスできます。中の項目も、個別に制限していなければ同じ設定になります。',
      inherited: '継承',
      fromSpace: '「{{space}}」にアクセスできる人全員（ロールに応じて）',
      fromDoc: '「{{title}}」から継承',
      fromRestricted: '「{{title}}」から継承（指定した人だけがアクセス可）',
      added: '追加した人',
      listed: '指定した人',
      add: '人を追加',
      addPlaceholder: '人やロールを追加…',
      noMatches: '条件に一致する項目はありません',
      noneAdded: '継承した人以外は追加されていません',
      noneListed:
        '誰も指定されていません。スペースの管理者だけがアクセスできます。',
      managers:
        'スペースの管理者は常にアクセスできます。エージェントができるのは閲覧と提案までで、エージェントと依頼した人の両方に許可されている範囲に限られます。',
      levelOf: '{{subject}}のアクセスレベル',
      levels: {
        read: '閲覧可',
        propose: '提案可',
        edit: '編集可',
        manage: '管理可',
      },
      remove: '外す',
      removedSubject: '削除済み（{{id}}）',
      save: '保存',
      close: '閉じる',
      saved: 'アクセス権を保存しました',
      loadFailed: 'アクセス権を読み込めませんでした。',
    },
    searchTest: {
      title: '検索テスト',
      description:
        '自分のアクセス権で検索を実行し、結果の順位がどのように決まったかを表示します。関連性、キーワードと意味による順位、再ランク付けのスコア、ドキュメント内の位置を確認できます。',
      keyword: 'キーワード',
      semantic: '意味',
      relevance: '関連性 {{score}}',
      rank: '{{name}} #{{rank}} · {{score}}',
      unranked: '{{name}}：該当なし',
      lines: '{{start}}〜{{end}}行目',
      notExplained:
        '順位の詳細は、スペースまたは検索設定を管理できる人にだけ表示されます。',
      query: '検索するキーワード',
      run: '検索',
      fused: '統合スコア {{score}}',
      provider: '{{name}} #{{rank}} · {{score}}',
      reranked: '再ランク付け {{score}}',
      notReranked: '再ランク付けなし',
    },
    proposals: {
      listTitle: '提案',
      statuses: {
        pending: 'レビュー待ち',
        accepted: '承認済み',
        rejected: '却下',
        withdrawn: '取り下げ',
      },
      none: {
        pending: 'レビュー待ちの提案はありません',
        accepted: '承認された提案はまだありません',
        rejected: '却下された提案はありません',
      },
      about: '「{{title}}」への提案',
      clearAbout: 'すべての提案を表示',
      onBehalf: '{{proposer}}（{{person}}の代理）',
      overview: '概要',
      changes: '変更内容',
      staleTitle: '提案後にドキュメントが変更されています',
      decision: 'レビュー',
      commentLabel: 'コメント',
      pendingEntry: 'レビュー待ち · {{count}}',
      kinds: {
        update: '変更',
        create: '新しいドキュメント',
        verify: '内容は最新',
      },
      by: '{{proposer}}（{{person}}の代理）',
      from: '提案元：{{source}}',
      reason: '理由',
      summary: '概要',
      stale:
        'この提案の作成後に、ドキュメントが変更されました（v{{base}} → v{{current}}）。承認すると、現在のバージョンが提案の内容にすべて置き換わります。',
      diffProposed: '提案された変更（v{{base}} → 提案）',
      diffCurrent: '現在のバージョンとの差分（v{{current}} → 提案）',
      newContent: '提案された内容',
      newFile: '提案されたファイル',
      replacementFile: 'バージョン{{base}}の差し替えファイル',
      fileNote: '承認されると、テキストが抽出されます。',
      verifyNote:
        'ドキュメントの内容は変わりません。今日の日付で確認済みになります。',
      accept: '承認',
      acceptAnyway: 'このまま承認',
      reject: '却下',
      comment: 'コメント（任意）',
      accepted: '承認しました',
      rejected: '却下しました',
      decided: '{{outcome}}（{{name}}）',
      open: '開く',
      readOnly: 'この提案は、ナレッジを編集できる人がレビューします。',
    },
    breadcrumb: 'ドキュメントの場所',
  },
  errors: {
    DOC_NOT_FOUND: 'ドキュメントが見つかりません。',
    VERSION_NOT_FOUND: 'バージョンが見つかりません。',
    PROPOSAL_NOT_FOUND: '提案が見つかりません。',
    FILE_NOT_FOUND: 'ファイルが見つかりません。',
    SPACE_NOT_FOUND: 'スペースが見つかりません。',
    KNOWLEDGE_PROPOSAL_PENDING:
      'このドキュメントへの以前の提案が、まだレビュー待ちです。結果が出てから提案してください。',
    KNOWLEDGE_PROPOSAL_REJECTED:
      '同じ変更は以前に却下されています。別の内容で提案してください。',
    EMPTY_CONTENT: '提案する内容が空です。',
    INVALID_REASON: '変更が必要な理由を500文字以内で入力してください。',
    KNOWLEDGE_VERSION_CONFLICT:
      'ほかの人が新しいバージョンを保存しました。再読み込みしてから、変更をやり直してください。',
    KNOWLEDGE_SLUG_TAKEN:
      'このスラッグは、同じスペースの別のドキュメントで使われています。',
    KNOWLEDGE_HAS_CHILDREN:
      '先に下位のドキュメントをアーカイブするか、移動してください。',
    KNOWLEDGE_ARCHIVED:
      'このドキュメントはアーカイブされています。先に復元してください。',
    KNOWLEDGE_DEPTH_EXCEEDED: 'ドキュメントの階層は4段階までです。',
    KNOWLEDGE_INVALID_MOVE:
      'ドキュメント自身や下位のドキュメントの中には移動できません。',
    KNOWLEDGE_PROPOSAL_STALE: '提案の作成後にドキュメントが変更されました。',
    KNOWLEDGE_PROPOSAL_DECIDED: 'この提案はすでに処理されています。',
    INVALID_SLUG:
      'スラッグに使えるのは、半角の英小文字、数字、ハイフンだけです。',
    INVALID_TITLE: 'タイトルを200文字以内で入力してください。',
    FILE_TOO_LARGE: 'ファイルが大きすぎます。',
    FILES_UNAVAILABLE: 'このアプリケーションではファイルを保存できません。',
    INVALID_FILE: 'ファイルを1つだけ選択してください。',
    INVALID_PARENT: 'ファイルの下には何も追加できません。',
    KNOWLEDGE_NOT_FAILED:
      'もう一度抽出できるのは、テキストの抽出に失敗したファイルだけです。',
    INVALID_CONTENT: '本文が長すぎます（200,000文字以内）。',
    INVALID_SUMMARY: '概要が長すぎます（300文字以内）。',
    INVALID_NOTE: '変更メモが長すぎます（500文字以内）。',
    INVALID_COMMENT: 'コメントが長すぎます（1,000文字以内）。',
    INVALID_CHUNKING:
      '見出しレベルは1〜3、長さは200〜8,000文字で指定し、目安の長さは最大の長さ以下にしてください。',
    UNSUPPORTED_CONTENT_TYPE:
      'ファイルを読み取れませんでした。もう一度選択してやり直してください。',
    SEMANTIC_SEARCH_UNAVAILABLE:
      '意味検索を利用できません。インデックス設定を確認してください。',
    INDEXING_DISABLED: 'インデックス作成は無効です。',
    INDEXING_UNAVAILABLE:
      'インデックス作成を利用できません。インデックス設定を確認してください。',
    INDEXING_JOBS_UNAVAILABLE:
      'バックグラウンドジョブを利用できないため、インデックスを作成できません。',
  },
  ui: {
    nav: {
      knowledge: 'ナレッジベース',
    },
  },
  common: {
    forbidden: 'この操作を行う権限がありません。',
    requestFailed: '処理を完了できませんでした。もう一度お試しください。',
  },
};

export default jaJP;
