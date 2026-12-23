import auditLabels from '../../locales/id-ID.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  ...auditLabels,
  resourceTitle: 'Akses bawaan',
};

export default idID;
