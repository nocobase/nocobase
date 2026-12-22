import optionMessages from '../../locales/zh-TW.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-zh-TW.js';
import settings from './settings-zh-TW.js';

const zhTW: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: '系統管理員', member: '成員' },
  },
};

export default zhTW;
