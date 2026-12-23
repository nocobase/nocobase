import optionMessages from '../../locales/de-DE.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-de-DE.js';
import settings from './settings-de-DE.js';

const deDE: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: 'Systemadministrator', member: 'Mitglied' },
  },
};

export default deDE;
