import auditLabels from '../../locales/de-DE.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  ...auditLabels,
  invitationEmail: {
    subject: '{{inviter}} hat Sie zu {{app}} eingeladen',
    intro: '{{inviter}} hat Sie zu {{app}} eingeladen.',
    summary: 'Sie treten außerdem bei: {{items}}.',
    separator: ', ',
    action: 'Einladung annehmen',
    validity:
      'Öffnen Sie den Link, um Ihren Namen und Ihr Passwort festzulegen. Er kann einmal verwendet werden und ist bis {{date}} gültig.',
    fallback:
      'Wenn sich der Link nicht öffnet, kopieren Sie ihn in Ihren Browser:',
  },
};

export default deDE;
