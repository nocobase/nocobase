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
  reminders: {
    unnamedKey: 'API 金鑰',
    expiry: {
      title: 'API 金鑰「{{name}}」即將到期',
      body: '「{{name}}」將於 {{date}} 到期。請在到期前輪替，以免中斷使用。',
    },
    idle: {
      title: 'API 金鑰「{{name}}」即將停用',
      body: '「{{name}}」已有一段時間未使用。若持續未使用，將於 {{date}} 停用。',
    },
  },
};

export default resource;
