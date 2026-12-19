import type { SchedulerResource } from './en-US.js';

const zhCN: SchedulerResource = {
  nav: {
    automation: '自动化',
  },
  authorization: {
    title: '定时任务',
    read: '查看',
    manage: '管理',
  },
  jobs: {
    pruneOccurrences: {
      title: '清理定时任务执行记录',
      description:
        '删除超过保留天数的执行记录，并把每个任务的记录数控制在上限内；失败记录会保留满整个保留期。',
    },
  },
  audit: {
    operations: {
      enableSchedule: '启用定时任务',
      disableSchedule: '停用定时任务',
      runSchedule: '立即执行定时任务',
      retryOccurrence: '重跑定时任务',
      updateConfig: '修改定时任务设置',
    },
  },
};

export default zhCN;
