import type { TaskCenterUiLocale } from './en-US.js';

const jaJP: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: 'タスクの一覧',
      search: 'タスクの種類を検索',
      noMatches: '一致するタスクの種類はありません',
      clearSearch: '検索をクリア',
      expand: '{{name}}を展開',
      collapse: '{{name}}を折りたたむ',
      subjects: '{{name}}のタスクの種類',
      pending: '対応待ち{{count}}件',
    },
    tabs: {
      pending: '未対応',
      closed: '完了',
      all: 'すべて',
    },
    groups: {
      today: '今日',
      yesterday: '昨日',
      earlier: 'それ以前',
    },
    time: {
      received: '{{time}}に受信',
      closed: '{{time}}に終了',
    },
    selection: {
      select: '「{{name}}」を選択',
      lockedTask:
        '「{{type}}」を選択中のため、種類の異なる「{{name}}」は選択できません',
      otherType:
        '「{{type}}」を選択中のため、選択できるのは同じ種類のタスクだけです',
      unsupportedTask: '「{{name}}」は一括操作に対応していません',
      unsupported: 'この種類のタスクは1件ずつ対応してください',
    },
    bulk: {
      label: '一括操作',
      selected: '{{count}}件を選択中',
      clear: '選択を解除',
      cancel: 'キャンセル',
      skipped:
        '選択中のほかの{{count}}件はこの操作に対応していないため、変更されません。',
    },
    empty: {
      pending: {
        title: '対応待ちのタスクはありません',
        description: '新しいタスクが届くと、ここに表示されます。',
      },
      closed: {
        title: '完了したタスクはありません',
        description:
          '対応を終えたタスクや取り消されたタスクが、ここに表示されます。',
      },
      all: {
        title: 'タスクはありません',
        description: 'この種類のタスクが届くと、ここに表示されます。',
      },
      showAll: 'すべて表示',
    },
    loading: 'タスクを読み込み中',
    pagination: {
      label: 'ページ',
      summary: '{{page}}／{{pages}}ページ（全{{total}}件）',
      previous: '前へ',
      next: '次へ',
    },
  },
};

export default jaJP;
