import optionMessages from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import components from './components-ja-JP.js';
import settings from './settings-ja-JP.js';

const jaJP: LocaleResource<typeof enUS> = {
  ...components,
  settings,
  permissionSets: {
    builtIn: {
      root: 'システム管理者',
      member: 'メンバー',
    },
  },
  ...optionMessages,
};

export default jaJP;
