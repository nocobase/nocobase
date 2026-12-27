import fileUi from '../extensions/nocobase-file-component-ui/locales/ru-RU.js';
import type { PartialLocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import systemRuRU from './system/ru-RU.js';

// Copy the application has not written in Russian may be left out: the browser shows it in the default language, then
// in English. A key `./en-US.ts` does not have is still an error.
const ruRU: PartialLocaleResource<typeof enUS> = {
  // The template's own copy; see `./en-US.ts`.
  ...systemRuRU,
  ...fileUi,
};

export default ruRU;
