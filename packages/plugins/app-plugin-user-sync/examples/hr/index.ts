import type { Application } from '@nocobase/app-server/application';

import demoHr from './demo-hr.js';
import { HR_NAMESPACE } from './hr-source.js';
import locales from './locales/index.js';
import { HrSyncProvider } from './provider.js';

/** Adds the example to an application, after its plugins: the source, its texts and the stand-in HR system. */
export function addHrExample(app: Application): void {
  app.addServiceProvider(HrSyncProvider);
  app.addLocaleNamespace(HR_NAMESPACE, locales);
  app.addRoutes(demoHr, { owner: HR_NAMESPACE });
}
