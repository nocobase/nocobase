import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: '關閉',
    done: '完成',
  },
  dataTable: {
    noResults: '沒有結果',
    sortAscending: '遞增',
    sortDescending: '遞減',
    sort: '排序',
    sortBy: '排序依據',
    filters: '篩選',
    filtersApplied: '篩選 ({{count}})',
    selectPage: '選取本頁全部',
    hideColumn: '隱藏',
    view: '檢視',
    toggleColumns: '顯示或隱藏欄位',
    selectedCount: '已選取 {{selected}} / {{total}} 列',
    rowsPerPage: '每頁列數',
    pageOf: '第 {{page}} 頁，共 {{pageCount}} 頁',
    firstPage: '前往第一頁',
    previousPage: '前往上一頁',
    nextPage: '前往下一頁',
    lastPage: '前往最後一頁',
  },
  formFeedback: {
    required: '請填寫此欄位。',
    invalidValue: '請檢查此值。',
    field: '系統不接受這個值，請檢查後再試一次。',
    invalid: '請檢查標示的欄位後再試一次。',
    failed: '無法儲存。您輸入的內容已保留，請再試一次。',
    network: '無法連線。請檢查網路連線後再試一次，您輸入的內容已保留。',
    denied: '您目前的權限無法送出此表單。您輸入的內容已保留。',
  },
  listFeedback: {
    loading: '載入中',
    empty: '尚無資料',
    noResults: '沒有結果',
    forbidden: '沒有存取權限',
    unauthenticated: '登入已過期',
    failed: '無法載入清單',
    refreshFailed: '重新整理失敗，目前顯示先前的資料',
    retry: '重試',
    retrying: '重試中…',
    clear: '清除篩選',
    signIn: '登入',
  },
  status: {
    loading: '載入中',
    refreshing: '重新整理中',
  },
  pendingFeedback: {
    working: '處理中…',
    longWait: '這次花的時間比平常久，您可以繼續等候。',
  },
};

export default components;
