import audit from '../../locales/es-ES.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Mantener claves API',
      description:
        'Desactivar claves inactivas según las reglas y enviar avisos de inactividad y caducidad.',
    },
  },
};

export default resource;
