import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessZhTW: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      '僅在安裝簽核專業版時生效。保留此權限，是為了讓先前安裝簽核專業版時獲授此權限的角色仍可正常載入；若不再重新安裝，請將其關閉。',
    businesses: {
      flows: {
        title: '簽核流程',
        description: '簽核流程的定義、草稿、版本與設定。',
        actions: {
          view: {
            title: '檢視簽核流程',
          },
          manage: {
            title: '管理簽核流程',
            description:
              '建立和設計簽核流程、執行測試、匯入不含程式碼的候選版本。',
          },
          code: {
            title: '編輯簽核程式碼',
            description: '撰寫或匯入自訂頁面和具有系統層級資料庫權限的掛鉤。',
          },
          publish: {
            title: '發佈簽核流程',
            description: '切換版本、啟停簽核流程，並允許直接修改生效版本。',
          },
          configure: {
            title: '設定簽核參與人員',
          },
          delete: {
            title: '刪除簽核流程',
          },
        },
      },
      documents: {
        title: '簽核',
        description: '從所有流程提交的每一筆簽核，以及管理員對其執行的操作。',
        actions: {
          view: {
            title: '檢視所有簽核',
          },
          manage: {
            title: '管理簽核',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: '按人交接簽核任務' },
        },
      },
    },
  },
};

export default accessZhTW;
