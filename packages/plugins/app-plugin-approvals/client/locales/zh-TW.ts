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
    search: '搜尋審批',
    noMatches: '沒有符合的審批',
    subjects: '{{name}}中的審批',
    summary: '第 {{page}} / {{pages}} 頁，共 {{total}} 件審批',
  }),
  ...accessZhTW,
  ...notificationsZhTW,
  delivery: {
    pending: '從未啟用',
    unpublished: 'V{{no}} 未發布',
  },
  nav: {
    center: '審批',
    groupApprovals: '審批',
    admin: '審批',
    administration: '審批管理',
    adminDescription: '檢視已提交的審批並管理審批流程。',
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
