import auditLabels from '../../locales/pt-BR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  invitationEmail: {
    subject: '{{inviter}} convidou você para {{app}}',
    intro: '{{inviter}} convidou você para {{app}}.',
    summary: 'Você também ingressará em: {{items}}.',
    separator: ', ',
    action: 'Aceitar o convite',
    validity:
      'Abra o link para definir seu nome e sua senha. Ele pode ser usado uma vez, até {{date}}.',
    fallback: 'Se o link não abrir, copie-o e cole-o no seu navegador:',
  },
};

export default ptBR;
