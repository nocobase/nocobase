import auditLabels from '../../locales/zh-TW.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import components from './components-en-US.js';
import settings from './settings-en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  audit: auditLabels.audit,
  // The Roles and permissions pages are not translated into this language yet and show in English.
  ...components,
  formFeedback: {
    ...components.formFeedback,
    required: '請填寫此欄位。',
    invalidValue: '請檢查此值。',
  },
  settings: {
    ...settings,
    members: {
      ...settings.members,
      onlyTypes: '此角色只能新增{{types}}。',
      typeNotAllowed: '此角色不能新增{{type}}。',
    },
  },
  permissionSets: {
    builtIn: {
      root: '系統管理員',
      member: '成員',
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
    roles: auditLabels.options.roles,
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
