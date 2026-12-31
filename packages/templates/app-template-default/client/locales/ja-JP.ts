import fileUi from '../extensions/nocobase-file-component-ui/locales/ja-JP.js';
import type { PartialLocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import systemJaJP from './system/ja-JP.js';

// Copy the application has not written in Japanese may be left out: the browser shows it in the default language, then
// in English. A key `./en-US.ts` does not have is still an error.
const jaJP: PartialLocaleResource<typeof enUS> = {
  // The template's own copy; see `./en-US.ts`.
  ...systemJaJP,
  ...fileUi,
};

export default jaJP;
