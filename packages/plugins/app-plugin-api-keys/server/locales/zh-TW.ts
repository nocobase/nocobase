import audit from '../../locales/zh-TW.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: '維護 API 金鑰',
      description: '依金鑰規則停用閒置金鑰，傳送閒置和到期提醒。',
    },
  },
};

export default resource;
