import type { PartialLocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

// Text the application has not written in Russian may be left out; the server answers it in the default language.
const ruRU: PartialLocaleResource<typeof enUS> = {
  scheduler: {
    prune: {
      title: 'Очистка квитанций об отправке',
      description:
        'Удаляет просроченные квитанции, которые защищают от повторной отправки.',
    },
  },
};

export default ruRU;
