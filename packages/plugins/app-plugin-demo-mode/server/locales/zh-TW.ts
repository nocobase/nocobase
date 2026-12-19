import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: '重設示範資料',
      description: '檢查是否到了每日重設時間，按時還原示範資料。',
    },
  },
  authorization: {
    title: '示範資料',
    read: '檢視',
    manage: '產生與清空',
    configuration: '示範設定',
    configure: '設定',
  },
  errors: {
    readOnly: '示範模式無法儲存變更。',
  },
};
export default resource;
