import type { PasskeyServerLocaleResource } from './en-US.js';

const ruRU: PasskeyServerLocaleResource = {
  type: 'Ключ доступа',
  fields: {
    rpName: 'Имя, которое показывает браузер',
    rpNameHint:
      'Его видят при добавлении и использовании ключа доступа. Если пусто, используется имя приложения.',
    rpID: 'Домен',
    rpIDHint:
      'Домен, которому принадлежат ключи доступа. Если пусто, используется домен адреса входа. После изменения все уже добавленные ключи доступа перестанут работать.',
    origin: 'Адрес входа',
    originHint:
      'Адрес, по которому открывают приложение. Если пусто, используется публичный адрес. Для ключей доступа нужен HTTPS, кроме localhost.',
  },
  problems: {
    rpID: 'Поле «{{label}}»: укажите домен, например example.com, без https:// и порта.',
    origin:
      'Поле «{{label}}»: укажите адрес https без пути, например https://app.example.com. http работает только на localhost.',
  },
};

export default ruRU;
