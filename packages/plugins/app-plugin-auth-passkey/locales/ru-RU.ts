import type { PasskeyServerLocaleResource } from './en-US.js';

const ruRU: PasskeyServerLocaleResource = {
  type: 'Ключ доступа',
  signIn: 'Войти с ключом доступа',
  fields: {
    rpName: 'Имя, которое показывает браузер',
    rpNameHint:
      'Его видят при добавлении и использовании ключа доступа. Если пусто, используется имя приложения.',
    rpID: 'Домен',
    rpIDHint:
      'Домен, которому принадлежат ключи доступа, например example.com. Если пусто, используется домен публичного адреса. После изменения все уже добавленные ключи доступа перестанут работать.',
    origin: 'Адрес входа',
    originHint:
      'Адрес, по которому открывают приложение, например https://app.example.com. Если пусто, используется публичный адрес. Для ключей доступа нужен HTTPS, кроме localhost.',
  },
  problems: {
    rpID: 'Поле «{{label}}»: укажите домен, например example.com, без https:// и порта.',
    origin:
      'Поле «{{label}}»: укажите адрес https без пути, например https://app.example.com. http работает только на localhost.',
  },
};

export default ruRU;
