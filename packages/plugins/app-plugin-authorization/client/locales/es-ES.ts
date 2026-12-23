import optionMessages from '../../locales/es-ES.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-es-ES.js';
import settings from './settings-es-ES.js';

const esES: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: 'Administrador del sistema', member: 'Miembro' },
  },
};

export default esES;
