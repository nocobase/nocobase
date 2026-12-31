import audit from '../../locales/es-ES.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Mantenimiento de claves de API',
      description:
        'Desactiva las claves inactivas según las reglas y envía avisos de inactividad y caducidad.',
    },
  },
  reminders: {
    unnamedKey: 'Clave de API',
    expiry: {
      title: 'La clave de API «{{name}}» caduca pronto',
      body: '«{{name}}» caduca el {{date}}. Rótala antes de esa fecha para que siga funcionando.',
    },
    idle: {
      title: 'La clave de API «{{name}}» se desactivará',
      body: '«{{name}}» lleva tiempo sin usarse. Si no se usa, se desactivará el {{date}}.',
    },
  },
};

export default resource;
