import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: '閉じる',
    done: '完了',
  },
  dataTable: {
    noResults: '該当するデータがありません',
    sortAscending: '昇順',
    sortDescending: '降順',
    sort: '並べ替え',
    sortBy: '並べ替えの基準',
    filters: '絞り込み',
    filtersApplied: '絞り込み ({{count}})',
    selectPage: 'このページをすべて選択',
    hideColumn: '列を隠す',
    view: '表示列',
    toggleColumns: '表示する列',
    selectedCount: '{{total}}行中{{selected}}行を選択中',
    rowsPerPage: '1ページの行数',
    pageOf: '{{page}} / {{pageCount}}ページ',
    firstPage: '最初のページへ',
    previousPage: '前のページへ',
    nextPage: '次のページへ',
    lastPage: '最後のページへ',
  },
  formFeedback: {
    required: 'この項目を入力してください。',
    invalidValue: 'この値を確認してください。',
    field: 'この値は受け付けられませんでした。確認してもう一度お試しください。',
    invalid: '強調表示された項目を確認して、もう一度お試しください。',
    failed:
      '保存できませんでした。入力内容は残っています。もう一度お試しください。',
    network:
      '接続できませんでした。接続を確認して、もう一度お試しください。入力内容は残っています。',
    denied:
      '現在の権限ではこのフォームを送信できません。入力内容は残っています。',
  },
  listFeedback: {
    loading: '読み込み中',
    empty: 'データはまだありません',
    noResults: '該当するデータがありません',
    forbidden: 'アクセス権限がありません',
    unauthenticated: 'セッションの有効期限が切れました',
    failed: '一覧を読み込めませんでした',
    refreshFailed: '再読み込みできなかったため、前回のデータを表示しています',
    retry: '再試行',
    retrying: '再試行中…',
    clear: '絞り込みを解除',
    signIn: 'サインイン',
  },
  status: {
    loading: '読み込み中',
    refreshing: '再読み込み中',
  },
  pendingFeedback: {
    working: '処理中…',
    longWait: '通常より時間がかかっています。このままお待ちいただけます。',
  },
};

export default components;
