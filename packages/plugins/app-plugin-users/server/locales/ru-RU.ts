import auditLabels from '../../locales/ru-RU.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  ...auditLabels,
  invitationEmail: {
    subject: 'Приглашение в {{app}} — {{inviter}}',
    intro: 'Вас приглашают в {{app}}. Кто пригласил: {{inviter}}.',
    summary: 'Вы также станете участником: {{items}}.',
    separator: ', ',
    action: 'Принять приглашение',
    validity:
      'Перейдите по ссылке, чтобы указать имя и пароль. Она сработает один раз и действует до {{date}}.',
    fallback:
      'Если ссылка не открывается, скопируйте её в адресную строку браузера:',
  },
};

export default ruRU;
