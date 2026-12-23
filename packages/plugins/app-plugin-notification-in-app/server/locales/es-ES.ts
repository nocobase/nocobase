import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  channels: {
    inApp: 'En la aplicación',
  },
  providers: {
    builtIn: 'Integrado',
  },
  errors: {
    authenticationRequired: 'Debes iniciar sesión.',
    invalidPageToken: 'pageToken no es un token devuelto por esta lista.',
    notFound: 'No se encontró la notificación.',
  },
};

export default esES;
