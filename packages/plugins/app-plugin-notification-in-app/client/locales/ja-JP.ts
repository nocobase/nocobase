import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  inbox: {
    title: '通知一覧',
    views: {
      all: 'すべて',
      unread: '未読',
      todo: '対応待ち',
    },
    categories: 'カテゴリ',
    readAll: 'すべて既読にする',
    readAllFailed:
      'すべて既読にできませんでした。しばらくしてからもう一度お試しください。',
    open: '開く',
    actions: {
      read: '既読にする',
      unread: '未読にする',
      delete: '削除',
    },
    tabs: {
      today: '今日',
      info: 'それ以前',
      decision: '対応待ち',
    },
    actionsFor: '「{{title}}」の操作',
    allRead: 'すべて既読にしました',
    back: '一覧に戻る',
    cancel: 'キャンセル',
    clearFilter: 'フィルターをクリア',
    count: '×{{count}}',
    deleted: '削除しました',
    description: '自分宛ての通知とリクエストです。',
    empty: {
      decision: '判断待ちのものはありません',
      info: '通知はありません',
      todo: '対応待ちのものはありません',
      unread: '未読はありません',
    },
    emptyAll: '表示する項目はありません',
    emptyDescription: '自分宛ての通知とリクエストがここに表示されます。',
    filters: '通知一覧のフィルター',
    forbidden: 'この操作を行う権限がありません。',
    keyMove: '移動',
    keyOpen: '開く',
    kinds: {
      all: 'すべての種類',
      decision: '判断',
      info: 'それ以前',
      label: '種類',
      today: '今日',
    },
    detailsUnavailable: '通知一覧の詳細を一部読み込めませんでした。',
    loadFailed: '通知一覧を読み込めませんでした',
    loadFailedDescription: '接続を確認して、もう一度お試しください。',
    loadMore: 'さらに読み込む',
    loading: '読み込み中',
    noMatchDescription: 'フィルターをクリアするとすべての種類が表示されます。',
    nothingSelected: '表示する項目を選んでください',
    notification: '通知',
    notificationCategories: '通知カテゴリ',
    outcomes: {
      approved: '承認済み',
      rejected: '却下',
      withdrawn: '取り下げ済み',
    },
    pendingDecisions: '対応待ち{{count}}件',
    request: {
      approve: '承認',
      commentFor: '{{action}}：{{title}}',
      commentPlaceholder: 'コメントを入力…',
      newLine: 'で改行',
      quickSend: 'で送信',
      reject: '却下',
    },
    requestFailed: 'リクエストに失敗しました。もう一度お試しください。',
    resolved: '対応済み',
    retry: '再試行',
    unread: '未読',
    unreadCount: '未読{{count}}件',
  },
  inboxButton: {
    title: '通知一覧',
    viewAll: '通知一覧を開く',
    empty: 'メッセージはまだありません',
    pending: '通知一覧、対応待ち{{count}}件',
    recent: '最近のメッセージ',
    unread: '通知一覧、未読{{count}}件',
  },
  nav: {
    inbox: '通知一覧',
  },
  common: { loading: '読み込み中' },
};

export default jaJP;
