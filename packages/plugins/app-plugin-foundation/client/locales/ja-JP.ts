import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'プラグイン',
    pluginsDescription:
      'このアプリが使っているプラグインとそのバージョン、ほかのプラグインを有効にする方法。',
  },
  access: {
    section: 'システム',
    settings: { plugins: 'プラグイン' },
    actions: { read: '表示' },
  },
  page: {
    title: 'プラグイン',
    description:
      'このアプリが使っているプラグインです。有効化や無効化はアプリのコードを変更し、再起動後に反映されるため、ここにはスイッチではなく実行するコマンドを表示します。',
    deployed:
      'プラグインを有効にするには、ソースプロジェクトで登録してからアプリケーションを再デプロイしてください。',
    attention_one:
      '{{count}} 件のプラグインに注意が必要です。先頭に表示しています。',
    attention_other:
      '{{count}} 件のプラグインに注意が必要です。先頭に表示しています。',
    search: '名前またはパッケージ名で検索',
    refresh: '更新',
    refreshing: '更新しています…',
    empty: '条件に合うプラグインはありません。',
  },
  filters: {
    label: '表示',
    all: 'すべて {{count}}',
    enabled: '有効 {{count}}',
    disabled: '未有効 {{count}}',
    attention: '要注意 {{count}}',
  },
  columns: {
    plugin: 'プラグイン',
    version: 'バージョン',
    status: '状態',
    actions: '操作',
  },
  groups: {
    enabled: '有効 {{count}}',
    disabled: '未有効 {{count}}',
  },
  status: {
    enabled: '有効',
    skillsOnly: '有効 · Skill のみ',
    enabledAttention: '有効 · 要注意',
    disabled: '未有効',
    preinstalled: '未有効 · プリインストール済み',
    disabledAttention: '未有効 · 要注意',
    unknown: '確認できません · 再ビルドが必要',
    loading: '読み込み中',
    refreshing: '更新中',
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
      '一部だけ有効になっています。データと API が登録されていないため、提供する内容が読み込まれません。修復コマンドを実行すると直ります。',
    partialPages:
      '一部だけ有効になっています。ページが登録されていないため表示されません。修復コマンドを実行すると直ります。',
    partialCli:
      '一部だけ有効になっています。pnpm nocobase のコマンドがありません。修復コマンドを実行すると直ります。',
    devDependency:
      '有効ですが、アプリのデプロイ時に含まれないため、本番のアプリではこのプラグインが欠けます。修復コマンドを実行すると直ります。',
    notDeclared:
      '有効ですが、アプリの package.json で宣言されていません。修復コマンドを実行すると再び宣言されます。',
    missingRequires_one:
      '「{{title}}」には {{names}} が必要ですが、有効になっていません。',
    missingRequires_other:
      '「{{title}}」には {{names}} が必要ですが、有効になっていません。',
    other:
      'このアプリで完全には組み込まれていません。有効化コマンドをもう一度実行すると直ります。',
    requiresFirst_one:
      '先に有効化が必要：{{names}}（有効化コマンドに含まれています）',
    requiresFirst_other:
      '先に有効化が必要：{{names}}（有効化コマンドに含まれています）',
    unknown:
      'このアプリはコマンドラインに登録されたプラグインを記録する前にビルドされたため、有効かどうかをここでは確認できません。pnpm build をもう一度実行してデプロイすると表示されます。',
  },
  actions: {
    commands: 'コマンド',
    commandsFor: '{{title}} のコマンド',
    enable: '有効化の方法',
    enableFor: '{{title}} を有効にする方法',
    close: '閉じる',
  },
  commands: {
    referencesUnknown:
      'このデプロイはアプリ自身のコードがどのプラグインを参照しているかを記録する前にビルドされたため、ここでは確認できません。ソースプロジェクトで plugin unregister が拒否された場合は、先に変更すべきファイルが表示されます。',
    title: '{{title}} のコマンド',
    description:
      'アプリのコードディレクトリでコマンドを 1 つずつ実行し、アプリを再起動してください。本番のアプリでは再ビルドしてデプロイします。',
    fixTitle: '修復',
    fix: '登録すべきすべての場所に登録し直し、要注意の問題を直します。',
    updateTitle: '更新',
    update: '最新バージョンに更新します。',
    disableTitle: '無効化',
    unregister:
      '無効にして、開発用の依存関係として残します。データは残ります。',
    noDependents:
      'これに依存する有効なプラグインはないため、単独で無効にできます。',
    blockedByDependents_one:
      '単独では無効にできません：{{names}} がこれに依存しています。次の順序で無効にしてください：{{order}}。',
    blockedByDependents_other:
      '単独では無効にできません：{{names}} がこれに依存しています。次の順序で無効にしてください：{{order}}。',
    blockedByCode_one:
      'まだ無効にできません：アプリ自身のコードが {{files}} でこれをインポートしています。先にそのインポートを削除してください。',
    blockedByCode_other:
      'まだ無効にできません：アプリ自身のコードが {{files}} でこれをインポートしています。先にそれらのインポートを削除してください。',
    restoreDependency:
      'アプリの package.json からこのプラグインの宣言が消えています。無効にする前に修復コマンドを実行するか、{{packageName}} を dependencies に戻してください。',
    optionalDependents_one:
      '{{names}} はこれを任意で使っています。無効にしても動作しますが、これを必要とする機能は使えなくなります。',
    optionalDependents_other:
      '{{names}} はこれを任意で使っています。無効にしても動作しますが、これを必要とする機能は使えなくなります。',
  },
  enable: {
    title: '{{title}} を有効にする',
    description: 'アプリのコードディレクトリで実行します：',
    requires_one:
      '{{title}} には {{names}} が必要ですが、まだ有効になっていません。コマンドで先に有効にします。',
    requires_other:
      '{{title}} には {{names}} が必要ですが、まだ有効になっていません。コマンドで先に有効にします。',
    optional_one:
      '{{names}} は任意です。{{title}} はなくても動作し、有効にするとより多くの機能で利用します。コマンドには含めていません。',
    optional_other:
      '{{names}} は任意です。{{title}} はなくても動作し、有効にするとより多くの機能で利用します。コマンドには含めていません。',
    development:
      'ローカル開発：実行後に pnpm dev を再起動し、このページを再読み込みすると有効になっています。',
    live: '本番のアプリ：変更をコミットし、pnpm build --tar を実行してからインストーラーでアップグレードします。',
    data: '初回起動時にテーブルが作成されます。後で plugin unregister で無効にしてもデータは残ります。',
  },
  dialog: {
    copy: 'コピー',
    copied: 'コピーしました',
    copyLine: '{{line}} をコピー',
    copiedLine: '{{line}} をコピーしました',
    copyFailed:
      'コピーできませんでした。コマンドを選択してコピーしてください。',
    close: 'OK',
  },
  listFeedback: {
    clear: 'フィルターをクリア',
    loading: 'プラグインを読み込んでいます',
    refreshFailed:
      '更新できませんでした。前回読み込んだプラグインを表示しています',
    retry: '再試行',
    retrying: '再試行しています…',
    signIn: 'サインイン',
    empty: 'プラグインはありません',
    noResults: '条件に合うプラグインはありません',
    forbidden: 'プラグインを表示する権限がありません',
    unauthenticated:
      'セッションの有効期限が切れました。もう一度サインインしてください',
    failed: 'プラグインを読み込めませんでした',
  },
  pendingFeedback: {
    longWait: '通常より時間がかかっています。このままお待ちいただけます。',
    working: '処理しています…',
  },
};

export default jaJP;
