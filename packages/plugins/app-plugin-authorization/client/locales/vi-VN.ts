import optionMessages from '../../locales/vi-VN.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-vi-VN.js';
import settings from './settings-vi-VN.js';

const viVN: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: 'Quản trị viên hệ thống', member: 'Thành viên' },
  },
};

export default viVN;
