import optionMessages from '../../locales/id-ID.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-id-ID.js';
import settings from './settings-id-ID.js';

const idID: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: 'Administrator sistem', member: 'Anggota' },
  },
};

export default idID;
