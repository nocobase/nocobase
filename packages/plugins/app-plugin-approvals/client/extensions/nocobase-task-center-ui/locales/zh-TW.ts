import type { TaskCenterUiLocale } from './en-US.js';

const zhTW: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: '待辦來源',
      search: '搜尋事項類型',
      noMatches: '沒有符合的事項類型',
      clearSearch: '清除搜尋',
      expand: '展開{{name}}',
      collapse: '收合{{name}}',
      subjects: '{{name}}的事項類型',
      pending: '{{count}} 件待辦',
    },
    tabs: {
      pending: '待辦',
      closed: '已結案',
      all: '全部',
    },
    groups: {
      today: '今天',
      yesterday: '昨天',
      earlier: '更早',
    },
    time: {
      received: '{{time}}送達',
      closed: '{{time}}結束',
    },
    selection: {
      select: '選取「{{name}}」',
      lockedTask:
        '無法選取「{{name}}」：目前已選取{{type}}，一次只能選取同一類事項',
      otherType: '目前已選取{{type}}，一次只能選取同一類事項',
      unsupportedTask: '「{{name}}」不支援批次處理',
      unsupported: '此類事項需逐件處理',
    },
    bulk: {
      label: '批次操作',
      selected: '已選取 {{count}} 件',
      clear: '清除選取',
      cancel: '取消',
      skipped: '另有 {{count}} 件已選取的事項不支援此操作，將維持不變。',
    },
    empty: {
      pending: {
        title: '待辦都處理完了',
        description: '目前沒有需要您處理的事項。',
      },
      closed: {
        title: '尚無已結案的事項',
        description: '您處理完成或已取消的事項會顯示在這裡。',
      },
      all: {
        title: '沒有事項',
        description: '此類事項送達後會顯示在這裡。',
      },
      showAll: '顯示全部',
    },
    loading: '正在載入事項',
    pagination: {
      label: '分頁',
      summary: '第 {{page}} / {{pages}} 頁，共 {{total}} 件',
      previous: '上一頁',
      next: '下一頁',
    },
  },
};

export default zhTW;
