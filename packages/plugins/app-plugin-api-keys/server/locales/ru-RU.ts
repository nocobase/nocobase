import audit from '../../locales/ru-RU.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Обслуживание ключей API',
      description:
        'Отключать неактивные ключи по правилам и отправлять напоминания о простое и истечении срока действия.',
    },
  },
};

export default resource;
