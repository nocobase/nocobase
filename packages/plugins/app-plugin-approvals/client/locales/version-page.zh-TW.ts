import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: '流程',
  },
  enable: '啟用',
  flowSwitch: '啟用簽核流程',
  invalidVersion: '版本「{{version}}」不存在',
  versionFailed: '無法載入此版本',
  noVersion: '此簽核尚無版本',
  noVersionHint: '從儲存庫匯入定義，以建立第一個版本。',
  versions: {
    activate: '使用此版本',
    activated: 'V{{no}} 現在是目前版本',
    history: '版本記錄',
    viewing: '檢視中',
    view: '檢視',
    actionsOf: 'V{{no}} 的操作',
    remove: '刪除版本',
    deleteCurrent: '請先啟用其他版本，再刪除此版本。',
  },
};

export default versionPage;
