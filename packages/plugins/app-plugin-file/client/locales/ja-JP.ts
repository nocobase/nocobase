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
    forbidden: 'アクセス権限がありません',
    unauthenticated: 'セッションが切れました',
  },
  pendingFeedback: {
    longWait: '通常より時間がかかっています。このままお待ちください。',
    working: '処理中…',
  },
  status: { loading: '読み込み中', refreshing: '再読み込み中' },
  storage: {
    title: 'ファイルストレージ',
    navDescription:
      'アップロードしたファイルの保存先と、ファイルを保存している機能を確認します。',
    description:
      'ファイルの保存先を管理し、各ディスクを使っている機能を確認できます。',
    checkAction: 'ストレージを確認',
    configureAction: 'ストレージを設定',
    separator: '、',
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
    tabs: { disks: 'ストレージ', usages: '利用機能' },
    hints: {
      title_one: '確認事項：{{count}}件',
      title_other: '確認事項：{{count}}件',
      incomplete:
        'ディスク「{{disk}}」の設定に不足があります（{{problems}}）。使っていない間は影響ありませんが、保存先に選ぶとエラーになります。',
    },
    columns: {
      name: '名前',
      type: '種類と場所',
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
    builtin: '組み込み',
    builtinHelp:
      'システムに組み込まれたストレージです。保護されているため削除できません。',
    usageCount_one: '{{count}}個の機能',
    usageCount_other: '{{count}}個の機能',
    drivers: { custom: 'カスタムドライバー' },
    location: {
      inApp: '{{path}}（アプリケーションディレクトリ内）',
      outsideApp: 'アプリケーションディレクトリの外',
      bucketMissing: 'bucket が未設定',
      endpoint: 'エンドポイント {{host}}',
      domain: 'ドメイン {{host}}',
      unknown: 'コードで設定',
      notDescribed: 'プラグインによる説明がありません',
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
      DRIVER_NOT_REGISTERED:
        'このストレージの種類を提供するプラグインがインストールされていないか、有効になっていません',
    },
    sources: {
      code: 'コード',
      config: '設定ファイル',
      default: '既定値',
      store: '設定画面',
    },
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
    unavailableActions: '現在使用できない操作',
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
      stepStatus: { passed: '成功', failed: '失敗', skipped: 'スキップ済み' },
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
        existing: '既存のファイルを読み取り',
      },
      details: {
        bytes: '{{bytes}}バイトが一致しました',
        APPLICATION: 'アプリケーション経由',
        PUBLIC: '公開 URL を作成しました',
        SIGNED: '署名付き URL を作成しました',
        deleted: '削除しました',
        skipped: 'スキップ済み',
        existing: '既存のファイルを読み取れます',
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
        EXISTING_FILE_UNREADABLE:
          'この設定では既存のファイルを読み取れませんでした',
        EXISTING_FILES_UNKNOWN:
          'このディスクにある既存のファイルを一覧できませんでした',
      },
    },
    usedBy: 'このディスクを使っている機能',
    noUsagesOnDisk: 'このディスクにファイルを保存している機能はありません',
    download: { authenticated: 'サインインと権限が必要', public: '公開リンク' },
    diskDefault: '既定（{{disk}}）',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → 既定（{{disk}}）',
    plugin: '「{{plugin}}」プラグイン',
    application: 'アプリケーション',
    filesValue_one: '{{files}}件のファイル（{{size}}）',
    filesValue_other: '{{files}}件のファイル（{{size}}）',
    filesUnavailable: '集計できませんでした',
    empty: {
      title: 'ファイルを保存している機能はまだありません',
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
    loadFailed: 'ファイルストレージを読み込めませんでした',
    noDisks: {
      title: 'ディスクが設定されていません',
      description:
        '`config.yml` の `drive.disks` に追加し、再デプロイしてください。',
    },
    filesOnDisk: '{{disk}}：{{files}}',
    actions: {
      add: 'ストレージを追加',
      edit: '編集',
      default: '既定に設定',
      restore: 'デプロイ時の設定に戻す',
      delete: '削除',
    },
    readonly: {
      storeDisabled:
        'このアプリケーションでは実行中の設定の保存が無効なため、ここではストレージを変更できません。`config.yml` を変更して再デプロイしてください。',
      locked:
        'デプロイ時の設定でロックされているため、ここではストレージを変更できません。',
      notWritable:
        'デプロイ時の設定で保存が許可されていないため、ここではストレージを変更できません。',
    },
    reasons: {
      builtin: 'アプリケーションに組み込まれたディスクです。',
      code: 'アプリケーションのコードで定義されたディスクです。',
      incomplete: '先にデプロイ時の設定の不足を補ってください。',
      driver:
        'このストレージの種類を提供するプラグインがインストールされていないか、有効になっていません。',
      locked: 'デプロイ時の設定でロックされています。',
      storeDisabled: '実行中の設定の保存が無効です。',
      notWritable: 'この設定はここでは保存できません。',
      deployment:
        'デプロイ時の設定で定義されたディスクです。そちらで削除してください。',
      readonly: 'このディスクはここでは変更できません。',
      default: '既定のディスクです。先に別のディスクを既定にしてください。',
      referenced:
        '設定 {{settings}} で使われています。先にその設定を変更してください。',
      written: '新しいファイルをこのディスクに保存している機能があります。',
      hasFiles: 'このディスクにはまだファイルがあります。',
      unknown: 'このディスクのファイルを集計できませんでした。',
      notPrivate: '既定にできるのは非公開のディスクだけです。',
      notConfigured: '先に設定の不足を補ってください。',
      checkFailed:
        '前回の確認に失敗しました。先にディスクをもう一度確認してください。',
      restorePublic:
        '既定のディスクのため、元に戻すと公開になります。先に別のディスクを既定にしてください。',
    },
    failures: {
      network:
        'サーバーに接続できませんでした。接続を確認して、もう一度お試しください。',
      conflict:
        'ほかのユーザーが設定を変更しました。最新の設定を読み込んだので、確認してからもう一度お試しください。',
      check: '保存していません。ストレージの確認で問題が見つかりました。',
      overlap:
        'このディレクトリはディスク「{{disk}}」のディレクトリと重なっています。別の名前にしてください。',
      notDeletable: 'ディスクを削除していません。{{reason}}',
      notFound: 'このディスクはもう存在しません。',
      notPrivate: '既定にできるのは非公開のディスクだけです。',
      readonly: 'このディスクはここでは変更できません。',
      busy: '別の変更を保存しています。しばらくしてからもう一度お試しください。',
      unsealed:
        '暗号化に使うキーがこのアプリケーションにないため、認証情報を保存できません。サーバーの管理者に設定を依頼してください。',
      forbidden: 'ファイルストレージを変更する権限がありません。',
      unauthenticated:
        'セッションが切れました。もう一度サインインしてください。',
      failed: 'エラーが発生しました。何も保存されていません。',
    },
    form: {
      addTitle: 'ストレージを追加',
      editTitle: 'ストレージを編集',
      addDescription: '保存する前に、この設定でストレージを実際に確認します。',
      type: 'ストレージの種類',
      name: '名前',
      namePlaceholder: '名前',
      nameHelp:
        '英字で始め、英数字、ハイフン、アンダースコアを使えます。後から変更できません。',
      advanced: '詳細設定',
      choose: '選択してください',
      fixed: 'ディスクの作成後は変更できません。',
      setByDeployment: 'この値はデプロイ時の設定で決まっています。',
      builtin:
        '組み込みのストレージのため、変更できるのはファイルサイズ上限だけです。',
      defaultPrivate:
        '既定のストレージは非公開である必要があります。公開に変更するには、先に別のストレージを既定にしてください。',
      addressChanged: 'アドレスが変更されました。キーを再入力してください。',
      secretSet: '設定済み。空のままにすると変更しません。',
      secretRemoved: '保存すると削除されます',
      removeSecret: '削除',
      removeSecretOf: '{{field}}を削除',
      keepSecret: '残す',
      keepSecretOf: '{{field}}を残す',
      test: '接続をテスト',
      testOk: '接続できました。',
      testFailed: '接続テストに失敗しました。',
      close: '閉じる',
      cancel: 'キャンセル',
      add: '追加',
      save: '保存',
      discardTitle: '保存していない変更を破棄しますか？',
      discardDescription:
        '変更はまだ保存されていません。破棄すると失われます。',
      discard: '変更を破棄',
      keepEditing: '編集を続ける',
      errors: {
        required: '値を入力してください。',
        name: '英字で始め、英数字、ハイフン、アンダースコアだけを使って、100文字以内で入力してください。',
        nameTaken: '同じ名前のディスクがすでにあります。',
        number: '数値を入力してください。',
        min: '{{min}}以上の値を入力してください。',
        max: '{{max}}以下の値を入力してください。',
      },
    },
    confirm: {
      visibility: {
        public: {
          title: '公開に変更しますか？',
          description:
            '公開範囲を変更しても、このストレージにある既存ファイルの権限は自動では一括変更されません。公開にすると、これまで非公開だったファイルが外部から見られるようになり、新しくアップロードするファイルも公開になります。',
          confirm: '公開にする',
        },
        private: {
          title: '非公開に変更しますか？',
          description:
            '公開範囲を変更しても、このストレージにある既存ファイルの権限は自動では一括変更されません。非公開にすると、これまでの公開直リンクは使えなくなります。',
          confirm: '非公開にする',
        },
      },
      default: {
        title: '「{{disk}}」を既定に設定しますか？',
        description:
          '既定のディスクを使う新しいアップロードは、「{{current}}」ではなく「{{disk}}」に保存されます。既存のファイルは移動しません。設定する前にディスクを確認します。',
      },
      restore: {
        title: '「{{disk}}」をデプロイ時の設定に戻しますか？',
        description:
          'この画面で保存した変更を破棄し、デプロイ時の設定を再び使います。戻す前にディスクを確認します。',
      },
      delete: {
        title: '「{{disk}}」を削除しますか？',
        description: '削除するのは設定だけです。ストレージの中身は残ります。',
      },
    },
    saved: {
      added: 'ストレージ「{{disk}}」を追加しました',
      updated: 'ストレージ「{{disk}}」を更新しました',
      default: '「{{disk}}」を既定のディスクに設定しました',
      restore: '「{{disk}}」をデプロイ時の設定に戻しました',
      delete: 'ストレージ「{{disk}}」を削除しました',
      later: 'アプリケーションの再起動後に反映されます。',
      shadowed: 'デプロイ時の設定に別の値があり、引き続きその値が使われます。',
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
