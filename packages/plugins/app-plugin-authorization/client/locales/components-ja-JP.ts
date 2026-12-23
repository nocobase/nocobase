import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: '閉じる',
    done: '完了',
  },
  dataTable: {
    noResults: '結果がありません',
    sortAscending: '昇順',
    sortDescending: '降順',
    sort: '並べ替え',
    sortBy: '並べ替え基準',
    filters: 'フィルター',
    filtersApplied: 'フィルター ({{count}})',
    selectPage: 'このページをすべて選択',
    hideColumn: '非表示',
    view: '表示',
    toggleColumns: '列の表示切り替え',
    selectedCount: '{{total}} 行中 {{selected}} 行を選択中。',
    rowsPerPage: '1 ページの行数',
    pageOf: '{{page}} / {{pageCount}} ページ',
    firstPage: '最初のページへ',
    previousPage: '前のページへ',
    nextPage: '次のページへ',
    lastPage: '最後のページへ',
  },
  formFeedback: {
    required: 'この項目を入力してください。',
    invalidValue: 'この値を確認してください。',
    field: 'この値は受け付けられませんでした。確認して再試行してください。',
    invalid: '強調表示された項目を確認して再試行してください。',
    failed:
      '保存できませんでした。入力内容は保持されています。再試行してください。',
    network:
      '接続できません。接続を確認して再試行してください。入力内容は保持されています。',
    denied:
      '現在の権限ではこのフォームを送信できません。入力内容は保持されています。',
  },
  listFeedback: {
    loading: '読み込み中',
    empty: 'データはまだありません',
    noResults: '結果がありません',
    forbidden: 'アクセスが拒否されました',
    unauthenticated: 'セッションの有効期限が切れました',
    failed: '一覧を読み込めません',
    refreshFailed: '更新に失敗しました。以前のデータを表示しています',
    retry: '再試行',
    retrying: '再試行中…',
    clear: 'フィルターをクリア',
    signIn: 'サインイン',
  },
  status: {
    loading: '読み込み中',
    refreshing: '更新中',
  },
  pendingFeedback: {
    working: '処理中…',
    longWait: '通常より時間がかかっています。そのままお待ちいただけます。',
  },
};

export default components;
