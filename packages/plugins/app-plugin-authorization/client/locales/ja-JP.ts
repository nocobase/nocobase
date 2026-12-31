import optionMessages from '../../locales/ja-JP.js';
import components from './components-ja-JP.js';
import type { AuthorizationResource } from './en-US.js';
import settings from './settings-ja-JP.js';

const jaJP: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: 'システム管理者', member: 'メンバー' },
  },
};

export default jaJP;
