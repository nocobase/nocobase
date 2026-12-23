import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: '権限セットを作成',
      assignPermissionSet: '権限セットを割り当て',
      unassignPermissionSet: '権限セットの割り当てを解除',
      updatePermissionSet: '権限セットを編集',
      deletePermissionSet: '権限セットを削除',
    },
  },
  sections: {
    pages: 'ページアクセス',
    page: 'ページ',
    business: '業務操作',
    administration: '管理',
    other: 'その他',
  },
  options: {
    roles: {
      title: 'ロールと権限',
      view: '表示',
      create: '作成',
      edit: '編集',
      delete: '削除',
      assign: 'メンバーを割り当て',
    },
    defaultAndSharing: '既定のデータスコープを使用',
    actions: {
      assign: '割り当ての管理',
      configure: '設定',
      read: '読み取り',
      create: '作成',
      update: '更新',
      delete: '削除',
      access: 'アクセス',
    },
    settingsModules: {
      authorization: '認可',
    },
    pages: {
      all: 'すべてのページ',
      allDescription:
        '後で追加されたページも含め、すべてのページへのアクセスを許可します。',
    },
    settings: {
      'permission-sets': '権限セット',
      'authentication-settings': 'サインインと認証',
    },
    subjectTypes: {
      authenticated: 'サインインしているすべてのユーザー',
      authenticatedDescription:
        '有効なサインイン セッションを持つすべてのユーザーに適用されます。',
      user: 'ユーザー',
    },
    recordAccessPolicies: {
      allRecords: 'すべてのレコード',
      recordsIOwn: '自分が所有するレコード',
      recordsICreated: '自分が作成したレコード',
      customFilter: 'カスタムフィルター',
      customFilterHint: 'カスタムフィルター条件でレコードを選択します。',
    },
  },
};

export default jaJP;
