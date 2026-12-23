import optionMessages from '../../locales/ko-KR.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-ko-KR.js';
import settings from './settings-ko-KR.js';

const koKR: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: '시스템 관리자', member: '구성원' },
  },
};

export default koKR;
