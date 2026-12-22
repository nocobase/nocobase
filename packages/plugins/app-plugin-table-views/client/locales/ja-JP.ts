import type { TableViewsResource } from './en-US.js';

const jaJP: TableViewsResource = {
  tableViews: {
    permissions: {
      section: 'テーブル設定',
      title: 'テーブル設定',
      description:
        'テーブル設定のある一覧で、列、並べ替え、既定の絞り込みを自分用に設定し、エクスポートできます。',
      customize: 'テーブル設定を使用',
      publish: '全員のテーブル既定値を設定',
    },
    settings: 'テーブル設定',
    settingsCustomized: 'テーブル設定（個人設定を適用中）',
    search: '検索',
    export: 'エクスポート',
    exporting: 'エクスポート中…',
    exportFailed: 'エクスポートできませんでした。もう一度お試しください。',
    loadFailed: 'テーブル設定を読み込めませんでした。',
    retry: '再試行',
    defaultRange: '既定の絞り込み：{{conditions}}',
    and: '、',
    me: '自分',
    ops: {
      eq: '次と等しい',
      ne: '次と等しくない',
      contains: '次を含む',
      gte: '次以上',
      lte: '次以下',
      empty: '空',
      notEmpty: '空でない',
      within: '次の期間内',
    },
    ranges: {
      today: '今日',
      thisWeek: '今週',
      thisMonth: '今月',
      lastNDays: '過去N日間',
      lastDays_one: '過去 {{count}} 日間',
      lastDays_other: '過去{{count}}日間',
    },
    errors: {
      pending:
        '前回の保存が完了していない可能性があります。再試行するか、ページを再読み込みして確認してください。',
      forbidden: 'この変更を行う権限がありません。',
      notFound: 'このテーブルでは設定を利用できなくなりました。',
      fieldNotAllowed:
        'このテーブルでは、その条件での絞り込みや並べ替えはできません。',
      failed: '設定を保存できませんでした。もう一度お試しください。',
    },
    drawer: {
      title: 'テーブル設定',
      description:
        'この設定は自分にだけ適用されます。変更はすぐに反映され、自動で保存されます。',
      saving: '保存中…',
      saved: '保存しました',
      tabs: {
        columns: '列',
        sort: '並べ替え',
        filters: '既定の絞り込み',
        display: '表示',
      },
      show: '「{{name}}」を表示',
      label: '「{{name}}」の表示名',
      rename: '「{{name}}」の名前を変更',
      confirmLabel: '名前を保存',
      originalName: '元の名前：{{name}}',
      drag: 'ドラッグまたは矢印キーで「{{name}}」を並べ替え',
      freeze: '先頭の列を固定',
      freezeNone: '固定しない',
      freezeCount_one: '先頭 {{count}} 列',
      freezeCount_other: '先頭の{{count}}列',
      widthHint:
        '見出し行で列の境界をドラッグすると幅を変更できます。ダブルクリックすると内容に合わせて調整します。',
      addSort: '並べ替え項目を追加',
      noSort: '並べ替えの指定がないため、テーブルの既定の順序で表示します。',
      sortField: '並べ替え項目',
      direction: '順序',
      ascending: '昇順',
      descending: '降順',
      remove: '外す',
      filtersHint:
        'テーブルを開いたときに、すべての条件を満たす行だけを表示します。テーブル上の絞り込みは、この範囲の中でさらに絞り込みます。',
      addFilter: '条件を追加',
      noFilters: '条件がないため、すべての行を表示します。',
      filterField: '項目',
      operator: '条件',
      value: '値',
      days: '日数',
      density: '行の高さ',
      densities: {
        compact: 'コンパクト',
        standard: '標準',
        comfortable: 'ゆったり',
      },
      pageSize: '1ページの行数',
      reset: '既定値に戻す',
      done: '完了',
      cancel: 'キャンセル',
      setEveryoneDefault: '全員の既定値に設定',
      publishTitle: 'この設定を全員の既定値にしますか？',
      publishDescription:
        '自分用の設定をしていないユーザーには、この列、並べ替え、既定の絞り込み、表示方法が適用されます。すでに自分用の設定があるユーザーには影響しません。',
      publishConfirm: '既定値に設定',
      restoreOwnDefault: 'テーブル本来の既定値に戻す',
      restoreTitle: '全員の設定をテーブル本来の既定値に戻しますか？',
      restoreDescription:
        '自分用の設定をしていないユーザーには、アプリケーションで定義された元のテーブルが表示されます。自分用の設定があるユーザーには影響しません。',
      restoreConfirm: '元に戻す',
    },
  },
};

export default jaJP;
