import accessZhTW from '../../shared/locales/access.zh-TW.js';
import notificationsZhTW from '../../shared/locales/notifications.zh-TW.js';
import taskCenterUiZhTW from '../extensions/nocobase-task-center-ui/locales/zh-TW.js';
import adminZhTW from './admin.zh-TW.js';
import centerZhTW from './center.zh-TW.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const zhTW: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiZhTW, {
    label: '待辦來源',
    search: '搜尋簽核',
    noMatches: '沒有符合的簽核',
    subjects: '{{name}}中的簽核',
    summary: '第 {{page}} / {{pages}} 頁，共 {{total}} 件簽核',
  }),
  ...accessZhTW,
  ...notificationsZhTW,
  delivery: {
    pending: '從未啟用',
    unpublished: 'V{{no}} 未發布',
  },
  fileUsage: '簽核附件',
  nav: {
    center: '簽核',
    groupApprovals: '簽核',
    admin: '簽核',
    administration: '簽核管理',
    adminDescription: '檢視已提交的簽核並管理簽核流程。',
  },
  center: centerZhTW,
  admin: adminZhTW,
  timeControl: {
    hour: '小時',
    minute: '分鐘',
  },
  actions: {
    close: '關閉',
    done: '完成',
  },
  status: {
    loading: '載入中',
  },
};

export default zhTW;
