import auditLabels from '../../locales/es-ES.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  ...auditLabels,
  invitationEmail: {
    subject: '{{inviter}} le ha invitado a {{app}}',
    intro: '{{inviter}} le ha invitado a {{app}}.',
    summary: 'También se unirá a: {{items}}.',
    separator: ', ',
    action: 'Aceptar la invitación',
    validity:
      'Abra el enlace para configurar su nombre y contraseña. Funciona una vez, hasta {{date}}.',
    fallback: 'Si el enlace no se abre, cópielo en su navegador:',
  },
};

export default esES;
