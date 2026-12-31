import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import demoModeStatus from './status/get.js';
import demoModeListAccounts from './accounts/list.js';
import demoModeSignInDefaultAccount from './accounts/sign-in-default.js';
import demoModeSignInAccount from './accounts/sign-in.js';
import demoModeGetConfiguration from './configuration/get.js';
import demoModeListCollections from './configuration/list-collections.js';
import demoModeConfigurecollections from './configuration/configure-collections.js';
import demoModeConfiguremocks from './configuration/configure-mocks.js';
import demoModeConfigurechat from './configuration/configure-chat.js';
import demoModeGetData from './data/get.js';
import demoModeImportData from './data/import.js';
import demoModeClearData from './data/clear.js';
import demoModeResetWithPassphrase from './data/reset-with-passphrase.js';
import demoModeResetData from './data/reset.js';
import demoModeListModels from './models/list.js';
import demoModeCreateChatCompletion from './models/create-chat-completion.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  demoModeStatus,
  demoModeListAccounts,
  demoModeSignInDefaultAccount,
  demoModeSignInAccount,
  demoModeGetConfiguration,
  demoModeListCollections,
  demoModeConfigurecollections,
  demoModeConfiguremocks,
  demoModeConfigurechat,
  demoModeGetData,
  demoModeImportData,
  demoModeClearData,
  demoModeResetWithPassphrase,
  demoModeResetData,
  demoModeListModels,
  demoModeCreateChatCompletion,
];
export default routes;
