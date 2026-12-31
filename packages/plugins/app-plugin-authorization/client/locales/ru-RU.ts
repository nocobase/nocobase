import optionMessages from '../../locales/ru-RU.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-ru-RU.js';
import settings from './settings-ru-RU.js';

const ruRU: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: 'Системный администратор', member: 'Участник' },
  },
};

export default ruRU;
