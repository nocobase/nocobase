import type { LocaleResource } from '@nocobase/i18n';

import type settingsEnUS from './settings-en-US.js';

const settings: LocaleResource<typeof settingsEnUS> = {
  listChanged: '一覧の内容が変わりました。もう一度お試しください。',
  setup: {
    title: '機能の利用に必要な設定',
    checking: '現在の設定を確認中…',
    checkAgain: 'もう一度確認',
    ready: '確認した項目はすべて設定済みです。',
    missing: '次の設定項目を確認してください。',
    manageMembers: 'メンバーを管理',
    manageMembersFor: '「{{role}}」のメンバーを管理',
    unavailable: '現在は確認できません。もう一度お試しください。',
    signIn:
      'セッションが切れました。設定を確認するには、もう一度サインインしてください。',
    forbidden: 'この設定を確認する権限がありません。管理者に連絡してください。',
    invalid:
      'この項目の設定状況を確認できませんでした。アプリケーションの保守担当者に設定の確認を依頼してください。',
  },

  permissionManagement: 'ロールと権限',
  defaultAccess: {
    title: '既定のデータ範囲',
  },

  identityConflict:
    'このメールアドレスまたはユーザー名はすでに使用されています。',
  signInAgain: 'もう一度サインイン',
  title: 'システム設定',
  back: '戻る',
  navigation: '設定のナビゲーション',
  open: 'システム設定を開く',
  leave: 'システム設定を終了',
  search: '設定を検索',
  clearSearch: '検索をクリア',
  noMatches: '一致する設定はありません',
  personal: {
    title: '個人設定',
    navigation: '個人設定のナビゲーション',
    empty: '個人設定の項目はまだありません',
    appearance: {
      title: '表示と言語',
      description: '画面の表示言語、配色、テーマを選択します。',
      pageDescription:
        '自分が使う表示言語、配色、テーマを選択します。変更は自分のアカウントにだけ適用されます。',
      languageSection: '言語',
      language: '表示言語',
      appearanceSection: '配色とテーマ',
      preset: 'テーマ',
    },
  },
  home: {
    empty: '利用できる設定はまだありません',
  },
  permissionManagementDescription:
    'ロールごとに、開けるページ、実行できる操作、閲覧できるデータを設定します。',
  roles: 'ロール',
  newRole: 'ロールを作成',
  editRole: 'ロールを編集',
  users: 'ユーザー',
  newUser: 'ユーザーを作成',
  name: '名前',
  enabled: '有効',
  disabled: '無効',
  cancel: 'キャンセル',
  saving: '保存中…',
  confirm: '確認',
  discardTitle: '変更を破棄しますか？',
  discardHint: '保存していない変更は失われます。',
  failed: 'リクエストを完了できませんでした。もう一度お試しください。',
  invalidRequest:
    '正しくない値があります。入力内容または絞り込みの条件を確認して、もう一度お試しください。',
  retry: '再試行',
  loading: '読み込み中',
  denied: 'アクセス権限がありません。管理者に連絡してください。',
  missing: 'このレコードは存在しないか、すでに削除されています。',
  conflict:
    '現在のデータと競合しています。最新のレコードを確認してから、もう一度お試しください。',
  sessionEnded: 'セッションが終了しました。もう一度サインインしてください。',
  access: 'アクセス',
};
export default settings;
