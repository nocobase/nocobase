/** 内置设置分类与列表空态组件的默认中文文案。 */
export default {
  settings: {
    categories: {
      application: '应用与外观',
      account: '账号与权限',
      automation: '流程与自动化',
      messages: '通信',
      ai: 'AI',
      data: '数据与文件',
      system: '系统',
      other: '其他',
    },
    personal: {
      categories: {
        account: '账号',
        integrations: '集成',
      },
    },
  },
  list: {
    empty: { title: '暂无数据' },
    noResults: {
      title: '未找到匹配项',
      description: '请调整搜索或筛选条件后再试。',
    },
    error: {
      title: '数据加载失败',
      description: '请检查网络连接后重试。',
    },
    clearFilters: '清除筛选',
    retry: '重试',
    retrying: '正在重试…',
  },
};
