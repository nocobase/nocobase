import type { SchedulerResource } from './en-US.js';

const zhTW: SchedulerResource = {
  nav: {
    automation: '自動化',
  },
  authorization: {
    title: '排程',
    read: '讀取',
    manage: '管理',
  },
  jobs: {
    pruneOccurrences: {
      title: '清理排程任務執行紀錄',
      description:
        '刪除超過保留天數的執行紀錄，並將每個任務的紀錄數控制在上限內；失敗紀錄會保留滿整個保留期。',
    },
  },
  audit: {
    operations: {
      enableSchedule: '啟用排程任務',
      disableSchedule: '停用排程任務',
      runSchedule: '立即執行排程任務',
      retryOccurrence: '重新執行排程任務',
      updateConfig: '修改排程任務設定',
    },
  },
};

export default zhTW;
