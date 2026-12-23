import auditLabels from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...auditLabels,
  invitationEmail: {
    subject: '{{inviter}}さんから {{app}} への招待が届いています',
    intro: '{{inviter}}さんから {{app}} に招待されました。',
    summary: 'あわせて以下にも追加されます：{{items}}',
    separator: '、',
    action: '招待を承諾',
    validity:
      'リンクを開いて、名前とパスワードを設定してください。リンクは1回だけ使用でき、有効期限は{{date}}です。',
    fallback:
      'リンクを開けない場合は、次の URL をブラウザーに貼り付けてください。',
  },
};

export default jaJP;
