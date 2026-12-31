import audit from '../../locales/ru-RU.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Обслуживание API-ключей',
      description:
        'Отключает неиспользуемые ключи по заданным правилам и напоминает о простое и скором истечении срока.',
    },
  },
  reminders: {
    unnamedKey: 'API-ключ',
    expiry: {
      title: 'Срок действия API-ключа «{{name}}» скоро истечёт',
      body: 'Срок действия ключа «{{name}}» истекает {{date}}. Перевыпустите его до этой даты, чтобы он продолжал работать.',
    },
    idle: {
      title: 'API-ключ «{{name}}» будет отключён',
      body: 'Ключ «{{name}}» давно не используется. Если им не воспользуются, он будет отключён {{date}}.',
    },
  },
};

export default resource;
