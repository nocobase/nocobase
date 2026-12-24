import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: '絞り込みを解除',
    loading: '読み込み中',
    refreshFailed: '再読み込みできませんでした。前回のデータを表示しています。',
    retry: '再試行',
    retrying: '再試行中…',
    signIn: 'サインイン',
    empty: 'データはまだありません',
    noResults: '条件に一致する結果はありません',
    forbidden: 'アクセス権限がありません',
    unauthenticated: 'セッションが切れました',
    failed: '一覧を読み込めませんでした',
  },
  pendingFeedback: {
    longWait: '通常より時間がかかっています。このままお待ちください。',
    working: '処理中…',
  },
  status: {
    loading: '読み込み中',
    refreshing: '再読み込み中',
  },
  storage: {
    title: 'ファイルストレージ',
    navDescription:
      'アップロードしたファイルの保存先と、ファイルを保存している機能を確認します。',
    description:
      'ストレージの設定と、各ディスクを使っている機能を確認できます。',
    checkAction: 'ストレージを確認',
    refresh: '再読み込み',
    refreshErrors: {
      failed:
        '再読み込みできませんでした。前回読み込んだデータを表示しています。',
      forbidden:
        'ファイルストレージを表示する権限がなくなりました。前回読み込んだデータを表示しています。',
      unauthenticated:
        'セッションが切れました。最新の内容を表示するには、もう一度サインインしてください。前回読み込んだデータを表示しています。',
    },
    justNow: 'たった今',
    back: 'ファイルストレージに戻る',
    emptyDisks:
      'ディスクが設定されていません。`config.yml` の `drive.disks` に追加し、再デプロイしてください。',
    tabs: { disks: 'ストレージ', usages: '利用機能' },
    hints: {
      title_one: '確認事項：{{count}}件',
      title_other: '確認事項：{{count}}件',
      incomplete:
        'ディスク「{{disk}}」の設定に不足があります（{{problems}}）。使っていない間は影響ありませんが、保存先に選ぶとエラーになります。',
    },
    columns: {
      name: '名前',
      type: '種類 · 場所',
      visibility: '公開範囲',
      maxFileSize: 'ファイルサイズ上限',
      usages: '利用機能',
      status: '状態',
      feature: '機能',
      collection: 'ファイルテーブル',
      disk: '保存先',
      download: 'ダウンロード',
      files: 'ファイル',
      actions: '操作',
    },
    default: '既定',
    usageCount_one: '{{count}}個の機能',
    usageCount_other: '{{count}}個の機能',
    drivers: {
      fs: 'ローカルディスク',
      s3: 'S3 互換ストレージ',
      oss: 'Alibaba Cloud OSS',
      custom: 'カスタムドライバー',
    },
    location: {
      inApp: '{{path}}（アプリケーションディレクトリ内）',
      outsideApp: 'アプリケーションディレクトリの外',
      bucketMissing: 'bucket が未設定',
      endpoint: 'エンドポイント {{host}}',
      domain: 'ドメイン {{host}}',
      unknown: 'コードで設定',
    },
    visibility: {
      private: '非公開',
      public: '公開',
      privateLong: '非公開：アプリケーション経由でのみダウンロードできます',
      publicLong: '公開：URL を知っている人は誰でもダウンロードできます',
      unknown: 'ドライバーに依存',
    },
    urls: {
      application: 'アプリケーション経由（stream）',
      public: '公開 URL',
      signed: '有効期限のある署名付き URL',
    },
    status: {
      ok: '読み書き正常',
      failed: '確認でエラー',
      incomplete: '設定に不足あり',
      unchecked: '未確認',
      checkedAgo: '最終確認：{{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location が未設定',
      BUCKET_MISSING: 'bucket が未設定',
      REGION_MISSING: 'region が未設定',
      CREDENTIALS_MISSING: '認証情報が未設定',
      REGION_INVALID: 'region の形式が不正（oss-<region> 形式で指定）',
      CREDENTIALS_INVALID: '認証情報の指定が不正、または2種類が混在',
      SETTINGS_INVALID: 'timeout または domain の値が不正',
      NOT_LOADED: 'アプリケーションに未読み込み',
    },
    sources: { code: 'コード', config: '設定ファイル', default: '既定値' },
    settings: {
      driver: '種類',
      location: '場所',
      visibility: '公開範囲',
      maxFileSize: 'ファイルサイズ上限',
      urls: 'ダウンロードリンク',
    },
    backToList: 'ファイルストレージ',
    defaultSubtitle:
      '新しくアップロードしたファイルは、特に指定がなければここに保存されます。',
    notDefaultSubtitle: 'このディスクを指定した機能だけが使います。',
    notFound: 'ディスク「{{disk}}」は設定されていません。',
    configuration: '基本設定',
    rowActions: '「{{disk}}」の操作',
    viewDetails: '設定と診断を表示',
    howToChange: '変更方法',
    howToChangeIntro:
      '`config.yml` の `drive.disks.{{disk}}` を設定し、アプリケーションを再デプロイしてください。',
    howToChangeNote:
      'Alibaba Cloud OSS（`oss`）やカスタムドライバーも使えます。変更したら再デプロイし、リバースプロキシのリクエスト本文の上限も、ファイルサイズの上限以上に設定してください。',
    snippet: {
      copy: 'コピー',
      copied: 'コピーしました',
      copyFailed: 'コピーできませんでした',
      default: '新しいファイルの保存先。既存のファイルは移動しません',
      location: 'ディレクトリ（アプリケーションディレクトリからの相対パス）',
      endpoint: 'S3 互換サービスを使う場合のみ',
      ossRegion: '必ず oss-<region> の形式で指定',
      ossDomain: '独自の HTTPS ドメイン（任意）',
      custom: 'ドライバーはコードで定義されています',
      maxFileSize: '1ファイルの最大サイズ（MB）',
      s3Credentials:
        '省略すると、AWS SDK 標準の認証方法（IAM ロールなど）を使います',
      ossCredentials:
        'キーの代わりに provider: aliyun-ecs-ram-role も指定可（併用は不可）',
    },
    check: {
      title: '読み書きの確認',
      run: 'ディスクを確認',
      all: 'すべてのディスクを確認',
      announce: '{{disk}}：{{result}}',
      announceAll:
        'すべてのディスクを確認しました。正常：{{ok}}件、失敗または未実行：{{failed}}件。',
      leftBehind:
        '一時ファイル「{{key}}」がディスクに残っています。手動で削除してください。',
      stepStatus: {
        passed: '成功',
        failed: '失敗',
        skipped: 'スキップ済み',
      },
      running: '確認中…',
      failed: '確認を実行できませんでした。',
      never:
        'このインスタンスが起動してから、このディスクはまだ確認されていません。',
      scope:
        '書き込み、読み取り、削除を行うのは `nocobase-check/` ディレクトリ内の一時ファイルだけで、業務のファイルには触れません。複数のインスタンスがある場合、確認するのはこのインスタンスだけです。',
      steps: {
        write: '一時ファイルを書き込み',
        read: '読み取って内容を照合',
        url: 'ダウンロードリンクを作成',
        delete: '一時ファイルを削除',
      },
      details: {
        bytes: '{{bytes}}バイトが一致しました',
        APPLICATION: 'アプリケーション経由',
        PUBLIC: '公開 URL を作成しました',
        SIGNED: '署名付き URL を作成しました',
        deleted: '削除しました',
        skipped: 'スキップ済み',
      },
      reasons: {
        CONFIG_INCOMPLETE: '設定に不足があります：{{detail}}',
        DISK_UNAVAILABLE: 'ディスクに接続できませんでした',
        WRITE_FAILED: '書き込めませんでした',
        READ_FAILED: '読み取れませんでした',
        CONTENT_MISMATCH: '読み取った内容が書き込んだ内容と一致しません',
        URL_FAILED: 'リンクを作成できませんでした',
        DELETE_FAILED: '削除できませんでした',
        unknown: '失敗',
      },
    },
    usedBy: 'このディスクを使っている機能',
    noUsagesOnDisk: 'このディスクにファイルを保存している機能はありません',
    download: {
      authenticated: 'サインインと権限が必要',
      public: '公開リンク',
    },
    diskDefault: '既定（{{disk}}）',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → 既定（{{disk}}）',
    plugin: '「{{plugin}}」プラグイン',
    application: 'アプリケーション',
    filesValue_one: '{{files}}件のファイル · {{size}}',
    filesValue_other: '{{files}}件のファイル · {{size}}',
    filesUnavailable: '集計できませんでした',
    empty: {
      title: 'ファイルを保存している機能はまだありません',
      description:
        'ファイルテーブルは、プラグインやアプリケーションのコードで作成します。プロジェクト、ナレッジベース、エージェントなど、添付ファイルを扱うプラグインをインストールすると、特別な設定をしなくてもここに表示されます。',
      defaultDisk:
        'ストレージの設定はすでに有効です。今後追加されるファイルテーブルは、既定で「{{disk}}」にファイルを保存します。',
    },
    notes: {
      changeDefault:
        '既定のディスクを変更しても、影響するのは新しくアップロードするファイルだけです。',
      deleteRecords:
        'レコードを削除しても、ディスク上のファイルは削除されません。',
      publicLinks:
        '公開リンクは、リンクを知っている人なら誰でもサインインせずに開けます。機密ファイルは、認証を行うプラグイン独自のルートで提供してください。',
      noBrowser:
        'すべてのファイルを一覧できる画面はありません。ファイルは各機能に属しており、その機能の権限に従って表示されます。',
      readOnly:
        '利用機能（ファイルテーブル、ディスク、ダウンロード方法）は、プラグインやアプリケーションのコードで定義されます。この一覧は読み取り専用で、ここからファイルテーブルを作成することはできません。',
    },
  },
  'files.ooxmlLoadFailed':
    'この Office ファイル（Office Open XML）を表示できませんでした。',
  'files.ooxmlLoadTimedOut':
    '{{minutes}}分以内にプレビューを読み込めませんでした。',
  'files.previewRequestFailed':
    'プレビューを取得できませんでした（{{status}}）。',
  uploadFailed: 'ファイルをアップロードできませんでした。',
  fileLimitReached: 'ファイル数の上限に達しています。',
  fileTooLarge: 'ファイルサイズが上限を超えています。',
  fileTypeNotAllowed: 'この形式のファイルはアップロードできません。',
  removalFailed: 'ファイルを削除できませんでした。',
  urlNotAllowed: 'このファイル URL は使用できません。',
  downloadFailed: 'ファイルをダウンロードできませんでした。',
  invalidUrl: 'ファイルの URL がないか、使用できない URL です。',
  pdfPreviewFailed: 'PDF のプレビューを読み込めませんでした。',
  pdfPreviewMarkup:
    'ファイルの URL から PDF ではなく HTML または XML が返されました。',
  previewFailed: 'ファイルのプレビューを読み込めませんでした。',
  'files.empty': 'ファイルはありません',
  'files.preview': 'プレビュー',
  'files.download': 'ダウンロード',
  'files.remove': '削除',
  'files.chooseMany': 'ファイルを選択',
  'files.chooseOne': 'ファイルを選択',
  'files.retry': '再試行',
  'files.done': '完了',
  'files.uploading': 'アップロード中',
  'files.failed': '失敗',
  'files.pending': '待機中',
  'files.previous': '前のファイル',
  'files.next': '次のファイル',
  'files.loadingPreview': 'プレビューを読み込み中…',
  'files.downloadFile': 'ファイルをダウンロード',
  'files.previewUnavailable': 'この形式のファイルはプレビューできません。',
  'files.imageFailed':
    '画像を表示できませんでした。破損しているか、対応していない形式の可能性があります。',
  'files.officeFailed': 'Office Online でこのファイルを読み込めませんでした。',
  'files.officeUrl':
    'Office Online で表示するには、インターネットからアクセスできるファイルの絶対 URL が必要です。',
  'files.cancelFile': '「{{filename}}」のアップロードをキャンセル',
  'files.status.uploading': 'アップロード中',
  'files.status.pending': '待機中',
  'files.status.error': '失敗',
};

export default jaJP;
