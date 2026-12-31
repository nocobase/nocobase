import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  channels: {
    inApp: 'In-App',
  },
  providers: {
    builtIn: 'Integriert',
  },
  errors: {
    authenticationRequired: 'Anmeldung erforderlich.',
    invalidPageToken:
      'pageToken ist kein von dieser Liste zurückgegebenes Token.',
    notFound: 'Die Benachrichtigung wurde nicht gefunden.',
  },
};

export default deDE;
