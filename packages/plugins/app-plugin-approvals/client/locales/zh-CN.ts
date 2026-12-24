import accessZhCN from '../../shared/locales/access.zh-CN.js';
import notificationsZhCN from '../../shared/locales/notifications.zh-CN.js';
import adminZhCN from './admin.zh-CN.js';
import centerZhCN from './center.zh-CN.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';
import taskCenterUiZhCN from '../extensions/nocobase-task-center-ui/locales/zh-CN.js';

const zhCN: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiZhCN, {
    label: '待办来源',
    search: '搜索审批',
    noMatches: '没有匹配的审批',
    subjects: '{{name}}中的审批',
    summary: '第 {{page}}/{{pages}} 页，共 {{total}} 个审批',
  }),
  ...accessZhCN,
  ...notificationsZhCN,
  delivery: {
    pending: '待首次启用',
    unpublished: 'V{{no}} 未发布',
  },
  fileUsage: '审批附件',
  nav: {
    center: '审批',
    groupApprovals: '审批',
    admin: '审批管理',
    administration: '审批管理',
    adminDescription: '查看审批单并管理审批流程。',
  },
  center: centerZhCN,
  admin: adminZhCN,
  timeControl: { hour: '小时', minute: '分钟' },
  actions: { close: '关闭', done: '完成' },
  status: { loading: '加载中' },
};

export default zhCN;
