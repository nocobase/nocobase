import type { PartialLocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

// Text the application has not written in Japanese may be left out; the server answers it in the default language.
const jaJP: PartialLocaleResource<typeof enUS> = {
  scheduler: {
    prune: {
      title: '送信記録の整理',
      description:
        '重複送信を防ぐための記録のうち、有効期限が切れたものを削除します。',
    },
  },
};

export default jaJP;
