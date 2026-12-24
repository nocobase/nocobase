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
              '建立與設計簽核流程、撰寫程式碼、執行測試、匯入版本，以及選擇要使用的版本。擁有此權限的人或代其操作的 Agent 可以撰寫 Hook；Hook 會在簽核交易中以系統層級的資料庫權限執行，除簽核本身的資料表外，可讀寫任何資料表。此權限等同系統管理員，請只授予系統管理員。',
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
