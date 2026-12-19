import type { TableViewsResource } from './en-US.js';

const jaJP: TableViewsResource = {
  tableViews: {
    permissions: {
      section: 'テーブル設定',
      title: 'テーブル設定',
      description:
        'テーブル設定に対応した一覧で、個人の列、並べ替え、既定のフィルター、エクスポートを使います。',
      customize: 'テーブル設定を使用',
      publish: '全員のテーブル既定を設定',
    },
    settings: 'テーブル設定',
    settingsCustomized: 'テーブル設定（個人設定を適用中）',
    search: '検索',
    export: 'エクスポート',
    exporting: 'エクスポート中…',
    exportFailed:
      'エクスポートを完了できませんでした。もう一度お試しください。',
    loadFailed: 'テーブル設定を読み込めませんでした。',
    retry: '再試行',
    defaultRange: '既定の範囲：{{conditions}}',
    and: '、',
    me: '自分',
    ops: {
      eq: 'が次と等しい',
      ne: 'が次と等しくない',
      contains: 'が次を含む',
      gte: 'が次以上',
      lte: 'が次以下',
      empty: 'が空',
      notEmpty: 'が空でない',
      within: 'が次の期間内',
    },
    ranges: {
      today: '今日',
      thisWeek: '今週',
      thisMonth: '今月',
      lastNDays: '過去 N 日間',
      lastDays_one: '過去 {{count}} 日間',
      lastDays_other: '過去 {{count}} 日間',
    },
    errors: {
      pending:
        '前回の保存が完了していない可能性があります。再試行するか、ページを再読み込みして確認してください。',
      forbidden: 'この変更を行う権限がありません。',
      notFound: 'このテーブルの設定は利用できなくなりました。',
      fieldNotAllowed:
        'このテーブルはその方法で絞り込みや並べ替えができません。',
      failed: '設定を保存できませんでした。もう一度お試しください。',
    },
    drawer: {
      title: 'テーブル設定',
      description:
        '自分にだけ適用されます。変更はすぐに反映され、自動的に保存されます。',
      saving: '保存中…',
      saved: '保存しました',
      tabs: {
        columns: '列',
        sort: '並べ替え',
        filters: '既定の絞り込み',
        display: '表示',
      },
      show: '{{name}}を表示',
      label: '{{name}}の表示名',
      rename: '{{name}}の名前を変更',
      confirmLabel: '名前を保存',
      originalName: '元の名前：{{name}}',
      drag: 'ドラッグまたは矢印キーで{{name}}の順序を変更',
      freeze: '先頭の列を固定',
      freezeNone: '固定しない',
      freezeCount_one: '先頭 {{count}} 列',
      freezeCount_other: '先頭 {{count}} 列',
      widthHint:
        '見出しの列の境界をドラッグすると幅を変更でき、ダブルクリックすると内容に合わせます。',
      addSort: '並べ替え項目を追加',
      noSort: '並べ替え項目がありません。テーブルの既定の順序で表示します。',
      sortField: '並べ替え項目',
      direction: '方向',
      ascending: '昇順',
      descending: '降順',
      remove: '削除',
      filtersHint:
        'テーブルを開いたときに表示する範囲です。すべての条件を満たす行が表示されます。テーブル上の絞り込みはこの範囲内でさらに絞り込みます。',
      addFilter: '条件を追加',
      noFilters: '条件がありません。すべての行を表示します。',
      filterField: '項目',
      operator: '条件',
      value: '値',
      days: '日数',
      density: '行の高さ',
      densities: {
        compact: '狭い',
        standard: '標準',
        comfortable: '広い',
      },
      pageSize: '1 ページの行数',
      reset: '既定に戻す',
      done: '完了',
      cancel: 'キャンセル',
      setEveryoneDefault: '全員の既定に設定',
      publishTitle: 'この設定を全員の既定にしますか？',
      publishDescription:
        '個人設定のない人は、この列、並べ替え、既定の絞り込み、表示でテーブルを見ます。個人設定のある人には影響しません。',
      publishConfirm: '既定に設定',
      restoreOwnDefault: 'テーブルの既定に戻す',
      restoreTitle: '全員に対してテーブル本来の既定に戻しますか？',
      restoreDescription:
        '個人設定のない人は、アプリケーションが定義したテーブルを再び見ます。個人設定のある人には影響しません。',
      restoreConfirm: '戻す',
    },
  },
};

export default jaJP;
