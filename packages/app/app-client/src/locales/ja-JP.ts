export default {
  settings: {
    categories: {
      application: 'アプリケーションと外観',
      account: 'アカウントと権限',
      automation: 'ワークフローと自動化',
      messages: 'コミュニケーション',
      ai: 'AI',
      data: 'データとファイル',
      system: 'システム',
      other: 'その他',
    },
    personal: {
      categories: {
        account: 'アカウント',
        integrations: '外部連携',
      },
    },
  },
  list: {
    empty: { title: 'データはまだありません' },
    noResults: {
      title: '条件に一致する結果はありません',
      description: '検索や絞り込みの条件を変更してお試しください。',
    },
    error: {
      title: 'データを読み込めませんでした',
      description: 'ネットワーク接続を確認して、もう一度お試しください。',
    },
    clearFilters: '絞り込みを解除',
    retry: '再試行',
    retrying: '再試行中…',
  },
};
