import audit from '../../locales/pt-BR.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Manutenção de chaves de API',
      description:
        'Desativar chaves inativas conforme as regras e enviar avisos de inatividade e expiração.',
    },
  },
};

export default resource;
