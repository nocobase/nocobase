import type { PricesLocale } from './prices.en-US.js';

/** The prices sheet of the Usage page (`client/pages/usage/prices/`). */
const pricesZhCN: PricesLocale = {
  prices: {
    kinds: {
      chat: '对话',
      embedding: 'Embedding',
      rerank: 'Rerank',
    },
    service: {
      disabled: '已停用',
      deleted: '已删除',
      priced: '已定价 {{priced}}/{{total}}',
    },
    loadFailed: '无法加载模型价格',
    section: {
      noModels: '此服务没有可定价的模型。',
      inactive: '已停用或已删除的服务',
      onlineHint:
        '按模型服务定价：对话模型供 Chat Agent 使用，Embedding 与 Rerank 模型供知识库使用。',
      title: '模型价格',
      description: '按每百万 token 计。报表据此计算费用。',
      online: '模型服务',
      noOnline: '还没有可定价的模型。请先添加模型服务及其模型。',
      runner: 'Coding Agent（编码工具）',
    },
    price: {
      reload: '载入最新价格',
      changed: '你编辑期间，其他人保存了这条价格。请载入最新价格后再修改。',
      changedTitle: '这条价格已被修改',
      conflict: '价格已被他人修改，已显示最新价格，请重新修改。',
      unpriceDescription:
        '取消后，它的用量在报表中的费用显示为“—”，直到重新定价。',
      unpriceTitle: '取消 {{model}} 的定价？',
      unprice: '取消定价',
      dialogDescription: '{{source}}，按每百万 token 计。',
      dialogTitle: '{{model}} 的价格',
      modelRequired: '请输入模型或匹配规则。',
      required: '请输入价格。',
      notePlaceholder: '价格来源或调整原因',
      note: '备注',
      currency: '币种',
      edit: '编辑 {{model}} 的价格',
      cacheWrite: '缓存写入 / 百万',
      cacheRead: '缓存读取 / 百万',
      model: '模型',
      state: '价格来源与操作',
      input: '输入 / 百万',
      output: '输出 / 百万',
      saved: '已保存 {{model}} 的价格。',
      remove: '删除 {{model}} 的价格',
      removed: '已删除 {{model}} 的价格。',
      unpriced: '未定价',
      unpricedHint: '设置价格前，报表中它的费用显示为“—”。',
      via: '按 {{pattern}}',
      viaHint: '按规则 {{pattern}} 计价。在这里保存会给这个模型单独定价。',
      invalid: '价格必须是非负数。',
      readOnly: '只有可以管理模型价格的人能修改。',
    },
    tool: {
      description: '{{tool}} 运行的费用，按每次运行上报的模型计价。',
      subscription: '包月/订阅（不计费）',
      subscriptionTag: '订阅',
      subscriptionHint: '按月付费：报表中它的运行不计费用。',
      subscribed: '{{tool}} 已改为订阅计费。',
      unsubscribed: '{{tool}} 已改为按价格计费。',
      seen: '运行中出现的模型',
      noneSeen: '{{tool}} 的运行还没有上报过模型。',
      rules: '价格规则（{{count}}）',
      rulesHint:
        '规则是模型 ID 或 claude-sonnet-4* 这样的通配；最具体的匹配优先。',
      ruleModel: '模型或通配',
      addRule: '添加价格',
      ruleAdded: '已添加 {{model}} 的价格。',
    },
  },
};

export default pricesZhCN;
