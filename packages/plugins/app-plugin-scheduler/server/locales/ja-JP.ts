import type { SchedulerResource } from './en-US.js';

const jaJP: SchedulerResource = {
  nav: {
    automation: '自動化',
  },
  authorization: {
    title: 'スケジュールタスク',
    read: '閲覧',
    manage: '管理',
  },
  jobs: {
    pruneOccurrences: {
      title: 'スケジュールタスクの実行履歴を整理',
      description:
        '保持期間を過ぎた実行履歴を削除し、タスクごとの件数を上限以内に保ちます。失敗した実行は、保持期間が終わるまで残ります。',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'スケジュールタスクを有効化',
      disableSchedule: 'スケジュールタスクを無効化',
      runSchedule: 'スケジュールタスクを今すぐ実行',
      retryOccurrence: 'スケジュールタスクを再実行',
      updateConfig: 'スケジュールタスクの設定を変更',
    },
  },
};

export default jaJP;
