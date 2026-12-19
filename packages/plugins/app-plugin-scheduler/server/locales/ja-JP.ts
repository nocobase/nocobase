import type { SchedulerResource } from './en-US.js';

const jaJP: SchedulerResource = {
  nav: {
    automation: '自動化',
  },
  authorization: {
    title: 'スケジュール',
    read: '読み取り',
    manage: '管理',
  },
  jobs: {
    pruneOccurrences: {
      title: 'スケジュールの実行履歴を整理',
      description:
        '保存日数を過ぎた実行履歴を削除し、各スケジュールの件数を上限内に保ちます。失敗した実行は保存期間中ずっと残ります。',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'スケジュールを有効にする',
      disableSchedule: 'スケジュールを無効にする',
      runSchedule: 'スケジュールを今すぐ実行',
      retryOccurrence: 'スケジュールの実行を再試行',
      updateConfig: 'スケジューラーの設定を変更',
    },
  },
};

export default jaJP;
