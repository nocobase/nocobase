import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  channels: {
    inApp: 'Dans l’application',
  },
  providers: {
    builtIn: 'Intégré',
  },
  errors: {
    authenticationRequired: 'Connexion requise.',
    invalidPageToken: 'pageToken n’est pas un jeton renvoyé par cette liste.',
    notFound: 'La notification est introuvable.',
  },
};

export default frFR;
