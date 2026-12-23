import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'プラグイン',
    pluginsDescription:
      'アプリケーションのプラグインとバージョンを確認し、有効にする方法を調べます。',
  },
  access: {
    section: 'システム',
    settings: { plugins: 'プラグイン' },
    actions: { read: '閲覧' },
  },
  page: {
    title: 'プラグイン',
    description:
      'アプリケーションのプラグインと、有効かどうかを確認できます。有効または無効にするには、表示されるコマンドを実行してアプリケーションを再起動してください。',
    deployed:
      'プラグインを有効にするには、ソースプロジェクトに登録し、アプリケーションを再デプロイしてください。',
    attention_one:
      '確認が必要なプラグインが{{count}}件あります。一覧の先頭に表示しています。',
    attention_other:
      '確認が必要なプラグインが{{count}}件あります。一覧の先頭に表示しています。',
    search: '名前またはパッケージ名で検索',
    refresh: '再読み込み',
    empty: '条件に一致するプラグインはありません',
  },
  filters: {
    label: '表示',
    all: 'すべて',
    enabled: '有効',
    disabled: '未有効化',
    attention: '要確認',
    reset: 'リセット',
  },
  source: {
    label: '提供元',
    all: 'すべての提供元',
    official: '公式',
    custom: 'カスタム',
    'third-party': 'サードパーティ',
  },
  columns: {
    plugin: 'プラグイン',
    version: 'バージョン',
    status: '状態',
    actions: '操作',
  },
  groups: {
    enabled: '有効（{{count}}件）',
    disabled: '未有効化（{{count}}件）',
  },
  status: {
    enabled: '有効',
    skillsOnly: '有効 · スキルのみ',
    enabledAttention: '有効 · 要確認',
    disabled: '未有効化',
    preinstalled: '未有効化 · インストール済み',
    disabledAttention: '未有効化 · 要確認',
    unknown: '判定不可 · 再ビルドが必要',
    loading: '読み込み中',
    refreshing: '再読み込み中',
  },
  edition: {
    pro: 'プロフェッショナル版',
    enterprise: 'エンタープライズ版',
  },
  policy: {
    deprecated: '非推奨',
  },
  reasons: {
    partialData:
      '一部しか有効になっていません。データと API が登録されていないため、このプラグインの機能は読み込まれません。修復コマンドを実行してください。',
    partialPages:
      '一部しか有効になっていません。ページが登録されていないため、画面に表示されません。修復コマンドを実行してください。',
    partialCli:
      '一部しか有効になっていません。このプラグインの pnpm nocobase コマンドが登録されていません。修復コマンドを実行してください。',
    devDependency:
      '有効ですが、デプロイするアプリケーションには含まれないため、本番環境では使えません。修復コマンドを実行してください。',
    notDeclared:
      '有効ですが、アプリケーションの package.json に記載されていません。修復コマンドを実行すると、もう一度記載されます。',
    missingRequires_one:
      '「{{title}}」に必要なプラグインが有効になっていません：{{names}}',
    missingRequires_other:
      '「{{title}}」に必要なプラグインが有効になっていません：{{names}}',
    other:
      'このアプリケーションでの設定が完了していません。有効化コマンドをもう一度実行してください。',
    requiresFirst_one:
      '先に有効にするプラグイン：{{names}}（有効化コマンドに含まれています）',
    requiresFirst_other:
      '先に有効にするプラグイン：{{names}}（有効化コマンドに含まれています）',
    unknown:
      '古い形式でビルドされたアプリケーションのため、このコマンドライン用プラグインが有効かどうかを確認できません。pnpm build を実行し直し、再デプロイすると確認できます。',
  },
  actions: {
    commands: 'コマンド',
    commandsFor: '「{{title}}」のコマンド',
    enable: '有効にする方法',
    enableFor: '「{{title}}」を有効にする方法',
    close: '閉じる',
    done: '完了',
  },
  commands: {
    title: '「{{title}}」のコマンド',
    description:
      'アプリケーションのコードディレクトリでコマンドを1つずつ実行し、アプリケーションを再起動してください。本番環境では、ビルドとデプロイをやり直してください。',
    fixTitle: '修復',
    fix: '必要な場所すべてに登録し直して、問題を解消します。',
    updateTitle: 'アップデート',
    update: '最新バージョンにアップデートします。',
    disableTitle: '無効化',
    unregister:
      '無効にし、開発用の依存関係として残します。データは削除されません。',
    blockedByDependents_one:
      '次のプラグインがこのプラグインを必要としているため、単独では無効にできません：{{names}}。この順序で無効にしてください：{{order}}。',
    blockedByDependents_other:
      '次のプラグインがこのプラグインを必要としているため、単独では無効にできません：{{names}}。この順序で無効にしてください：{{order}}。',
    blockedByCode_one:
      'アプリケーションのコードで使用しているため、まだ無効にできません：{{files}}。先に該当する import を削除してください。',
    blockedByCode_other:
      'アプリケーションのコードで使用しているため、まだ無効にできません：{{files}}。先に該当する import をすべて削除してください。',
    restoreDependency:
      'アプリケーションの package.json に記載がありません。無効にする前に、修復コマンドを実行するか、{{packageName}} を dependencies に戻してください。',
    optionalDependents_one:
      '次のプラグインは、このプラグインがなくても動作しますが、関連する機能は使えなくなります：{{names}}。',
    optionalDependents_other:
      '次のプラグインは、このプラグインがなくても動作しますが、関連する機能は使えなくなります：{{names}}。',
  },
  enable: {
    title: '「{{title}}」を有効にする',
    description:
      'アプリケーションのコードディレクトリで、次のコマンドを実行します：',
    requires_one:
      '「{{title}}」に必要なプラグインも、まだ有効になっていません：{{names}}。このコマンドで先に有効にします。',
    requires_other:
      '「{{title}}」に必要なプラグインも、まだ有効になっていません：{{names}}。このコマンドで先に有効にします。',
    optional_one:
      'オプションのプラグイン：{{names}}。「{{title}}」はこれがなくても動作しますが、有効にすると使える機能が増えます。このコマンドには含まれていません。',
    optional_other:
      'オプションのプラグイン：{{names}}。「{{title}}」はこれらがなくても動作しますが、有効にすると使える機能が増えます。このコマンドには含まれていません。',
    development:
      'ローカル開発：実行後に pnpm dev を再起動し、このページを再読み込みしてください。プラグインが有効になります。',
    live: '本番環境：変更をコミットして pnpm build --tar を実行し、インストーラーでアップグレードしてください。',
    data: '初回起動時にプラグインのテーブルが作成されます。あとで plugin unregister を使って無効にしても、データは残ります。',
  },
  dialog: {
    copy: 'コピー',
    copied: 'コピーしました',
    copyLine: 'コピー：{{line}}',
    copiedLine: 'コピーしました：{{line}}',
    copyFailed:
      'コピーできませんでした。コマンドを選択してコピーしてください。',
    close: '閉じる',
  },
  listFeedback: {
    clear: '絞り込みを解除',
    loading: 'プラグインを読み込み中',
    refreshFailed:
      '再読み込みできませんでした。前回読み込んだプラグインを表示しています。',
    retry: '再試行',
    retrying: '再試行中…',
    signIn: 'サインイン',
    empty: 'プラグインはありません',
    noResults: '条件に一致するプラグインはありません',
    forbidden: 'プラグインを表示する権限がありません',
    unauthenticated: 'セッションが切れました。もう一度サインインしてください。',
    failed: 'プラグインを読み込めませんでした',
  },
  pendingFeedback: {
    longWait: '通常より時間がかかっています。このままお待ちください。',
    working: '処理中…',
  },
};

export default jaJP;
