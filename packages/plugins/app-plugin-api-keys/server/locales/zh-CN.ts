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
};

export default resource;
