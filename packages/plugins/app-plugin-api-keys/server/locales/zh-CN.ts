import audit from '../../locales/zh-CN.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: '维护 API 密钥',
      description: '按密钥规则停用闲置密钥，发送闲置和到期提醒。',
    },
  },
  reminders: {
    unnamedKey: 'API 密钥',
    expiry: {
      title: 'API 密钥“{{name}}”即将过期',
      body: '“{{name}}”将于 {{date}} 过期。请在此之前轮换，以免影响使用。',
    },
    idle: {
      title: 'API 密钥“{{name}}”即将停用',
      body: '“{{name}}”已有一段时间未使用。如果继续闲置，将于 {{date}} 停用。',
    },
  },
};

export default resource;
