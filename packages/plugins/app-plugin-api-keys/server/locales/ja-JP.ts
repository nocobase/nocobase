import audit from '../../locales/ja-JP.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'API キーの定期メンテナンス',
      description:
        'ルールに従って長期間使われていないキーを無効にし、未使用のキーと有効期限が近いキーについて通知します。',
    },
  },
  reminders: {
    unnamedKey: 'API キー',
    expiry: {
      title: 'API キー「{{name}}」の有効期限が近づいています',
      body: '「{{name}}」の有効期限は{{date}}です。引き続き使用するには、それまでにローテーションしてください。',
    },
    idle: {
      title: 'API キー「{{name}}」はまもなく無効になります',
      body: '「{{name}}」はしばらく使用されていません。このまま使用しない場合、{{date}}に無効になります。',
    },
  },
};

export default resource;
