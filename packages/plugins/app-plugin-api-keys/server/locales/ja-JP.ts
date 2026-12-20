import audit from '../../locales/ja-JP.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'API キーの保守',
      description:
        'ルールに従って未使用のキーを無効にし、未使用と期限切れの予告を送信します。',
    },
  },
};

export default resource;
