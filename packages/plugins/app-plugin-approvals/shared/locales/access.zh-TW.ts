import type accessEnUS from './access.en-US.js';

const accessZhTW: typeof accessEnUS = {
  access: {
    retainedAction:
      '僅在安裝審批專業版後生效。保留它是為了讓安裝審批專業版期間授予過它的角色仍能正常載入；如果不再重新安裝審批專業版，可以將其關閉。',
    businesses: {
      flows: {
        title: '審批流程',
        description: '審批流程的定義及其草稿、版本和設定。',
        actions: {
          view: { title: '查看審批流程' },
          manage: {
            title: '管理審批流程',
            description:
              '新建和設計審批流程、撰寫程式碼、執行測試、匯入版本，以及決定使用哪個版本。持有人或代其操作的 Agent 可以撰寫鉤子，鉤子在審批交易內以系統級資料庫權限執行，可讀寫審批自有表以外的任意表。此權限相當於系統管理員，只應授予系統管理員。',
          },
          configure: {
            title: '設定審批人員',
          },
          delete: {
            title: '刪除審批流程',
          },
        },
      },
      documents: {
        title: '審批',
        description: '所有流程提交的全部審批，以及管理員對審批的操作。',
        actions: {
          view: { title: '查看全部審批' },
          manage: {
            title: '管理審批',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: '按人交接審批任務' },
        },
      },
    },
  },
};

export default accessZhTW;
