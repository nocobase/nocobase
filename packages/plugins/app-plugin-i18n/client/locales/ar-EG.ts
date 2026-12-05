import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const arEG: LocaleResource<typeof enUS> = {
  language: {
    label: 'اللغة',
    switchError: 'تعذّر تغيير اللغة.',
  },
};

export default arEG;
