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
    administration: 'システムとツール',
    other: 'その他',
  },
  options: {
    roles: {
      title: 'ロールと権限',
      view: '表示',
      create: '作成',
      edit: '編集',
      delete: '削除',
      assign: 'メンバーの割り当て',
      humanOnly:
        'ロールを変更するとメンバーの権限も変わるため、サインインしているユーザー本人だけが変更できます。',
    },
    defaultAndSharing: '既定のデータ範囲を使用',
    actions: {
      assign: '割り当ての管理',
      configure: '設定',
      read: '閲覧',
      create: '作成',
      update: '更新',
      delete: '削除',
      access: 'アクセス',
    },
    settingsModules: {
      authorization: '権限管理',
    },
    pages: {
      all: 'すべてのページ',
      allDescription:
        '今後追加されるページも含め、すべてのページへのアクセスを許可します。',
    },
    settings: {
      'permission-sets': '権限セット',
      'authentication-settings': '認証',
    },
    subjectTypes: {
      authenticated: 'サインイン中のすべてのユーザー',
      authenticatedDescription:
        '有効なセッションでサインインしているすべてのユーザーに適用されます。',
      user: 'ユーザー',
    },
    recordAccessPolicies: {
      allRecords: 'すべてのレコード',
      recordsIOwn: '自分が所有するレコード',
      recordsICreated: '自分が作成したレコード',
      customFilter: 'カスタム条件',
      customFilterHint: '絞り込み条件を指定してレコードを選びます。',
    },
  },
};

export default jaJP;
