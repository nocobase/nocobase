import access from '../../shared/locales/access.en-US.js';
import strings from './startup-strings.en-US.js';

const startup: typeof strings & typeof access = {
  ...strings,
  access: access.access,
};

export default startup;
