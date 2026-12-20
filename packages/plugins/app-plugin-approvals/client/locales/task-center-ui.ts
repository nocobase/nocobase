/**
 * The task-center-ui block's wording (`client/extensions/nocobase-task-center-ui/locales`), reworded where the todo
 * center's navigation lists approvals rather than task types and its pages hold documents.
 */
import taskCenterUiEnUS, {
  type TaskCenterUiLocale,
} from '../extensions/nocobase-task-center-ui/locales/en-US.js';
import taskCenterUiZhCN from '../extensions/nocobase-task-center-ui/locales/zh-CN.js';

const en = taskCenterUiEnUS.taskCenterUi;
const zh = taskCenterUiZhCN.taskCenterUi;

export const taskCenterUiEn: TaskCenterUiLocale = {
  taskCenterUi: {
    ...en,
    nav: {
      ...en.nav,
      label: 'Todo sources',
      search: 'Search approvals',
      noMatches: 'No approval matches',
      subjects: 'Approvals in {{name}}',
    },
    pagination: {
      ...en.pagination,
      summary: 'Page {{page}} of {{pages}}, {{total}} approvals',
    },
  },
};

export const taskCenterUiZh: TaskCenterUiLocale = {
  taskCenterUi: {
    ...zh,
    nav: {
      ...zh.nav,
      label: '待办来源',
      search: '搜索审批',
      noMatches: '没有匹配的审批',
      subjects: '{{name}}中的审批',
    },
    pagination: {
      ...zh.pagination,
      summary: '第 {{page}}/{{pages}} 页，共 {{total}} 个审批',
    },
  },
};
