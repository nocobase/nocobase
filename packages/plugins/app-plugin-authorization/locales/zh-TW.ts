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
    pages: '頁面許可權',
    page: '頁數',
    business: '業務許可權',
    administration: '管理',
    other: '其他',
  },
  options: {
    roles: {
      title: '角色與權限',
      view: '檢視',
      create: '新增',
      edit: '編輯',
      delete: '刪除',
      assign: '指派成員',
      humanOnly: '修改角色會改變其成員能做的事，因此只能由登入的人操作。',
    },
    defaultAndSharing: '使用預設資料範圍',
    actions: {
      assign: '管理作業',
      configure: '配置',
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
      allDescription: '允許訪問每個頁面，包括後來新增的頁面。',
    },
    settings: {
      'permission-sets': '許可權集',
      'authentication-settings': '登入與認證',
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
      customFilter: '客製化過濾器',
      customFilterHint: '選擇具有自訂過濾條件的記錄。',
    },
  },
};

export default zhTW;
