import access from '../../shared/locales/access.zh-CN.js';
import strings from './startup-strings.zh-CN.js';

const startup: typeof strings & typeof access = {
  ...strings,
  access: access.access,
};

export default startup;
