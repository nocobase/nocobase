import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: '建立權限集',
      assignPermissionSet: '指派權限集',
      unassignPermissionSet: '取消指派權限集',
      updatePermissionSet: '編輯權限集',
      deletePermissionSet: '刪除權限集',
    },
  },
  sections: {
    pages: '頁面存取',
    page: '頁面',
    business: '業務操作',
    administration: '系統與工具',
    other: '其他',
  },
  options: {
    roles: {
      title: '角色與權限',
      view: '檢視',
      create: '建立',
      edit: '編輯',
      delete: '刪除',
      assign: '指派成員',
      humanOnly: '修改角色會改變其成員能做的事，因此只能由登入的人操作。',
    },
    defaultAndSharing: '使用預設資料範圍',
    actions: {
      assign: '管理指派',
      configure: '設定',
      read: '讀取',
      create: '建立',
      update: '更新',
      delete: '刪除',
      access: '存取',
    },
    settingsModules: {
      authorization: '授權',
    },
    pages: {
      all: '所有頁面',
      allDescription: '允許存取所有頁面，包括日後新增的頁面。',
    },
    settings: {
      'permission-sets': '權限集',
      'authentication-settings': '登入與驗證',
    },
    subjectTypes: {
      authenticated: '所有登入使用者',
      authenticatedDescription: '適用於每個具有有效登入工作階段的使用者。',
      user: '使用者',
    },
    recordAccessPolicies: {
      allRecords: '所有記錄',
      recordsIOwn: '我擁有的記錄',
      recordsICreated: '我建立的記錄',
      customFilter: '自訂篩選',
      customFilterHint: '以自訂篩選條件選取記錄。',
    },
  },
};

export default zhTW;
