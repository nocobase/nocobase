import audit from '../../locales/pt-BR.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Manutenção de chaves de API',
      description:
        'Desativa as chaves inativas conforme as regras e envia avisos de inatividade e expiração.',
    },
  },
  reminders: {
    unnamedKey: 'Chave de API',
    expiry: {
      title: 'A chave de API “{{name}}” expira em breve',
      body: '“{{name}}” expira em {{date}}. Rotacione-a antes disso para que continue funcionando.',
    },
    idle: {
      title: 'A chave de API “{{name}}” será desativada',
      body: '“{{name}}” não é usada há algum tempo. Se continuar sem uso, será desativada em {{date}}.',
    },
  },
};

export default resource;
