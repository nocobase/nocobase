import optionMessages from '../../locales/fr-FR.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-fr-FR.js';
import settings from './settings-fr-FR.js';

const frFR: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: 'Administrateur système', member: 'Membre' },
  },
};

export default frFR;
