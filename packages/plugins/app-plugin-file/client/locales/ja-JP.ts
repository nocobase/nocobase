import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: 'フィルターをクリア',
    loading: '読み込み中',
    refreshFailed: '更新に失敗しました。以前のデータを表示しています',
    retry: '再試行',
    retrying: '再試行中…',
    signIn: 'サインイン',
    empty: 'データはまだありません',
    noResults: '結果がありません',
    forbidden: 'アクセスが拒否されました',
    unauthenticated: 'セッションの有効期限が切れました',
    failed: '一覧を読み込めません',
  },
  pendingFeedback: {
    longWait: '通常より時間がかかっています。そのままお待ちいただけます。',
    working: '処理中…',
  },
  status: {
    loading: '読み込み中',
    refreshing: '更新中',
  },
  storage: {
    title: 'ファイルストレージ',
    navDescription:
      'アップロードされたファイルの保存先と、ファイルを保存している機能',
    description: 'ストレージの設定と、各ディスクを使用する機能を確認できます。',
    checkAction: 'ストレージを確認',
    refresh: '更新',
    refreshing: '更新中…',
    refreshErrors: {
      failed: '更新できませんでした。前回読み込んだデータを表示しています。',
      forbidden:
        'ファイルストレージを表示する権限がなくなりました。前回読み込んだデータを表示しています。',
      unauthenticated:
        'セッションの有効期限が切れました。再度サインインしてから更新してください。前回読み込んだデータを表示しています。',
    },
    justNow: 'たった今',
    back: 'ファイルストレージに戻る',
    emptyDisks:
      'ディスクが設定されていません。`drive.disks`（`config.yml` 内）にディスクを追加して再デプロイしてください。',
    tabs: { disks: 'ストレージ', usages: '利用機能' },
    hints: {
      title_one: '{{count}} 件のお知らせ',
      title_other: '{{count}} 件のお知らせ',
      incomplete:
        'ディスク {{disk}} の設定が不完全です（{{problems}}）。使われていない間は影響ありませんが、選択されると失敗します。',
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
      setting: '設定',
      value: '現在の値',
      source: '設定元',
      actions: '操作',
    },
    default: '既定',
    usageCount_one: '{{count}} 個の機能',
    usageCount_other: '{{count}} 個の機能',
    drivers: {
      fs: 'ローカルディスク',
      s3: 'S3 互換ストレージ',
      oss: 'Alibaba Cloud OSS',
      custom: 'カスタムドライバー',
    },
    location: {
      inApp: '{{path}}（アプリケーションディレクトリ内）',
      outsideApp: 'アプリケーションディレクトリ外',
      bucketMissing: 'bucket 未設定',
      endpoint: 'エンドポイント {{host}}',
      domain: 'ドメイン {{host}}',
      unknown: 'コードで設定',
    },
    visibility: {
      private: '非公開',
      public: '公開',
      privateLong: '非公開：アプリケーション経由でのみダウンロード可能',
      publicLong: '公開：URL を知っていれば誰でもダウンロード可能',
      unknown: 'ドライバーが決定',
    },
    urls: {
      application: 'アプリケーションが配信（stream）',
      public: '公開 URL',
      signed: '有効期限付きの署名付き URL',
    },
    status: {
      ok: '読み書き可能',
      failed: '確認失敗',
      incomplete: '設定が不完全',
      unchecked: '未確認',
      checkedAgo: '最終確認: {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location が空です',
      BUCKET_MISSING: 'bucket が空です',
      REGION_MISSING: 'region が空です',
      CREDENTIALS_MISSING: '認証情報がありません',
      REGION_INVALID: 'region は oss-<region> の形式である必要があります',
      CREDENTIALS_INVALID: '認証情報が 2 種類混在しているか無効です',
      SETTINGS_INVALID: 'timeout または domain が無効です',
      NOT_LOADED: 'アプリケーションに読み込まれていません',
    },
    sources: { code: 'コード', config: '設定', default: '既定値' },
    settings: {
      driver: '種類',
      location: '場所',
      visibility: '公開範囲',
      maxFileSize: 'ファイルサイズ上限',
      urls: 'ダウンロードリンク',
    },
    backToList: 'ファイルストレージ',
    defaultSubtitle:
      '新しくアップロードされたファイルは既定でここに保存されます。',
    notDefaultSubtitle: 'これを指定した機能だけが使用します。',
    notFound: 'ディスク {{disk}} は設定されていません。',
    howToChange: '変更方法',
    howToChangeNote:
      'Alibaba Cloud OSS（`oss`）やカスタムドライバーも使用できます。変更後は再デプロイし、リバースプロキシのリクエストボディ上限をファイルサイズ上限以上に引き上げてください。',
    snippet: {
      copy: 'コピー',
      copied: 'コピーしました',
      copyFailed: 'コピーできませんでした',
      default: '新しいアップロードの保存先。既存のファイルは移動されません',
      location: 'ディレクトリ。アプリケーションディレクトリからの相対パス',
      endpoint: 'S3 互換サービスの場合のみ',
      ossRegion: '常に oss-<region> の形式',
      ossDomain: '任意のカスタム HTTPS ドメイン',
      custom: 'このディスクのドライバーはコードで定義されています',
      maxFileSize: '1 ファイルの最大サイズ（MB）',
      s3Credentials:
        '省略すると AWS SDK の既定の認証チェーン（IAM ロールなど）を使用します',
      ossCredentials:
        'キーの代わりに provider: aliyun-ecs-ram-role も使用可。併用不可',
    },
    check: {
      title: '確認',
      run: '確認',
      rerun: '再確認',
      all: 'すべてのディスクを確認',
      allRunning: 'ディスクを確認中…',
      runDisk: '{{disk}} を確認',
      announce: '{{disk}}：{{result}}',
      announceAll:
        'すべてのディスクを確認しました。正常: {{ok}}、失敗または未実行: {{failed}}。',
      leftBehind:
        '一時ファイル {{key}} がディスクに残っています。手動で削除してください。',
      stepStatus: {
        passed: '成功',
        failed: '失敗',
        skipped: 'スキップ',
      },
      running: '確認しています…',
      failed: '確認を実行できませんでした。',
      never:
        'このインスタンスの起動以降、このディスクはまだ確認されていません。',
      scope:
        'ディスクの `nocobase-check/` ディレクトリにある一時ファイルだけを書き込み、読み取り、削除します。業務ファイルには触れません。複数インスタンスの場合は、このインスタンスだけを確認します。',
      steps: {
        write: '一時ファイルを書き込む',
        read: '読み戻して内容を照合',
        url: 'ダウンロードリンクを作成',
        delete: '一時ファイルを削除',
      },
      details: {
        bytes: '{{bytes}} バイト一致',
        APPLICATION: 'アプリケーション経由で配信',
        PUBLIC: '公開 URL を作成しました',
        SIGNED: '署名付き URL を作成しました',
        deleted: '削除しました',
        skipped: 'スキップ',
      },
      reasons: {
        CONFIG_INCOMPLETE: '設定が不完全です：{{detail}}',
        DISK_UNAVAILABLE: 'ディスクを開けませんでした',
        WRITE_FAILED: '書き込みに失敗しました',
        READ_FAILED: '読み取りに失敗しました',
        CONTENT_MISMATCH: '読み戻した内容が一致しません',
        URL_FAILED: 'リンクを作成できませんでした',
        DELETE_FAILED: '削除に失敗しました',
        unknown: '失敗',
      },
    },
    usedBy: 'このディスクを使用している機能',
    noUsagesOnDisk: 'このディスクにファイルを保存している機能はありません。',
    download: {
      authenticated: 'ログインと権限が必要',
      public: '公開リンク',
    },
    diskDefault: '既定（{{disk}}）',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → 既定（{{disk}}）',
    plugin: '{{plugin}} プラグイン',
    application: 'アプリケーション',
    filesValue_one: '{{files}} 件のファイル · {{size}}',
    filesValue_other: '{{files}} 件のファイル · {{size}}',
    filesUnavailable: '集計できません',
    empty: {
      title: 'ファイルを保存している機能はまだありません',
      description:
        'ファイルテーブルはプラグインまたはアプリケーションコードが作成します。添付ファイルを持つプラグイン（プロジェクト、ナレッジベース、エージェントなど）をインストールすると、追加設定なしでここに表示されます。',
      defaultDisk:
        'ストレージ設定は引き続き適用されます。後から追加されるファイルテーブルは既定で {{disk}} にファイルを保存します。',
    },
    notes: {
      changeDefault:
        '既定のストレージの変更は、新しくアップロードするファイルにのみ適用されます。',
      deleteRecords:
        'レコードを削除しても、ディスク上のファイルは削除されません。',
      publicLinks:
        '公開リンクはログインせずに、リンクを知っている誰でも開けます。機密ファイルはプラグイン独自の認証付きルートで配信してください。',
      noBrowser:
        '全体のファイルブラウザーはありません。ファイルはそれぞれの機能に属し、各機能の権限に従って閲覧します。',
      readOnly:
        '利用機能はプラグインまたはアプリケーションコードで宣言されます（ファイルテーブル、ディスク、ダウンロード方法）。この一覧は読み取り専用で、ここでファイルテーブルを作成することはできません。',
    },
  },
  'files.ooxmlLoadFailed':
    'この Office Open XML ファイルをレンダリングできません。',
  'files.ooxmlLoadTimedOut':
    'プレビューのロードが {{minutes}} 分以内に完了しませんでした。',
  'files.previewRequestFailed':
    'プレビューリクエストが失敗しました（{{status}}）。',
  uploadFailed: 'ファイルのアップロードに失敗しました。',
  fileLimitReached: 'ファイル数が上限に達しました。',
  fileTooLarge: 'ファイルが最大サイズを超えています。',
  fileTypeNotAllowed: 'ファイルタイプは許可されていません。',
  removalFailed: 'ファイルの削除に失敗しました。',
  urlNotAllowed: 'ファイル URL は許可されません。',
  downloadFailed: 'ファイルのダウンロードに失敗しました。',
  invalidUrl: 'ファイル URL が見つからないか、許可されていません。',
  pdfPreviewFailed: 'PDF プレビューを読み込めません。',
  pdfPreviewMarkup:
    'ファイル URL は PDF ではなく HTML または XML を返しました。',
  previewFailed: 'ファイルプレビューを読み込めません。',
  'files.empty': 'ファイルがありません。',
  'files.preview': 'プレビュー',
  'files.download': 'ダウンロード',
  'files.remove': '削除',
  'files.chooseMany': 'ファイルを選択してください',
  'files.chooseOne': 'ファイルを選択してください',
  'files.retry': '再試行',
  'files.done': '完了',
  'files.uploading': 'アップロード中',
  'files.failed': '失敗しました',
  'files.pending': '保留中',
  'files.previous': '前のファイル',
  'files.next': '次のファイル',
  'files.loadingPreview': 'プレビューを読み込んでいます...',
  'files.downloadFile': 'ダウンロードファイル',
  'files.previewUnavailable':
    'このファイル形式ではプレビューを利用できません。',
  'files.imageFailed':
    'この画像は表示できませんでした。破損しているか、サポートされていない形式である可能性があります。',
  'files.officeFailed':
    'Office Online はこのファイルを読み込むことができませんでした。',
  'files.officeUrl':
    'Office Online には、インターネットからアクセスできる絶対ファイル URL が必要です。',
  'files.cancelFile': 'キャンセル {{filename}}',
  'files.status.uploading': 'アップロード中',
  'files.status.pending': '保留中',
  'files.status.error': '失敗しました',
  configForms: {
    section: {
      title: 'ファイルストレージ',
      description:
        'ファイルを保存するディスクと、新しいアップロードの既定ディスク',
      disks: 'ストレージディスク',
    },
    links: {
      configure: 'ディスクを設定',
    },
    setDefault: '既定にする',
    check: {
      run: '接続をテスト',
      pending:
        'このディスクはまだ動作していません。適用する再起動の後にテストしてください。',
      pendingNote:
        '再起動待ちのディスクは、再起動で適用された後にテストできます。',
    },
    variants: {
      fs: {
        title: 'ローカルディスク',
        description: 'アプリケーションサーバー上のディレクトリ',
        hint: 'ここで追加するディスクは storage/uploads/ の下にファイルを保存します。場所は storage/uploads/archive のような相対パスで指定します。ほかのディレクトリは config.yml でのみ設定できます。',
      },
      s3: {
        title: 'Amazon S3 または互換サービス',
        description: 'Amazon S3、MinIO、Cloudflare R2 などの S3 互換サービス',
        hint: 'アクセスキーを空にすると、サーバーの IAM ロールなど AWS SDK の既定の認証情報チェーンを使います。エンドポイントは S3 互換サービスの場合だけ設定します。',
      },
      oss: {
        title: 'Alibaba Cloud OSS',
        description: 'Alibaba Cloud オブジェクトストレージサービス',
        hint: 'AccessKey を使うか、認証情報プロバイダーを aliyun-ecs-ram-role にして ECS インスタンスの RAM ロールを使います。両方は使えません。リージョンは常に oss-cn-hangzhou のような oss-<region> 形式です。',
      },
    },
    fields: {
      default: {
        title: '既定のディスク',
        description:
          '新しくアップロードされたファイルの保存先。既存のファイルは移動しません。',
      },
      visibility: {
        title: '公開範囲',
        description:
          'private: ダウンロードにはサインインと権限が必要です。public: ファイルに公開リンクが付きます。',
      },
      maxFileSizeMb: {
        title: '最大ファイルサイズ（MB）',
        description: 'このディスクで受け付ける最大のファイル。',
      },
      location: {
        title: '場所',
        description:
          'storage/uploads/ の下の相対パス（例: storage/uploads/archive）。',
      },
      url: {
        title: '公開 URL',
        description:
          'Web サーバーがこのディレクトリを直接配信する場合の、公開ファイルの URL。',
      },
      bucket: {
        title: 'バケット',
      },
      region: {
        title: 'リージョン',
        description: '例: us-east-1。',
      },
      ossRegion: {
        title: 'リージョン',
        description: '常に oss-<region> 形式（例: oss-cn-hangzhou）。',
      },
      accessKeyId: {
        title: 'アクセスキー ID',
      },
      secretAccessKey: {
        title: 'シークレットアクセスキー',
        description:
          '暗号化して保存します。IAM ロールを使うなら両方のキーを空にします。',
      },
      accessKeySecret: {
        title: 'AccessKey シークレット',
        description:
          '暗号化して保存します。ECS RAM ロールを使うなら両方のキーを空にします。',
      },
      endpoint: {
        title: 'エンドポイント',
        description:
          'S3 互換サービスの場合のみ（例: https://minio.example.com）。',
      },
      cdnUrl: {
        title: 'CDN URL',
        description: '公開リンクに使う、バケットの前段の CDN。',
      },
      forcePathStyle: {
        title: 'パス形式の URL',
        description: 'MinIO など一部の S3 互換サービスで必要です。',
      },
      domain: {
        title: 'カスタムドメイン',
        description: 'バケットに割り当てた任意の HTTPS カスタムドメイン。',
      },
      internal: {
        title: '内部ネットワーク',
        description:
          '同じリージョンの ECS から Alibaba Cloud の内部ネットワーク経由で OSS に接続します。',
      },
      credentialsProvider: {
        title: '認証情報プロバイダー',
        description:
          'aliyun-ecs-ram-role は AccessKey の代わりに ECS インスタンスの RAM ロールを使います。',
      },
      roleName: {
        title: 'RAM ロール名',
        description:
          '使用する ECS RAM ロール。空ならインスタンスに割り当てられたロールを使います。',
      },
    },
  },
};

export default jaJP;
