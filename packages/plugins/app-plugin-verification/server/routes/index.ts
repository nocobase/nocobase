import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import verificationSendCode from './codes/send.js';
import verificationIssueStepUpToken from './step-up/issue-token.js';
import verificationGetMyPhone from './phone/get.js';
import verificationSetMyPhone from './phone/set.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  verificationSendCode,
  verificationIssueStepUpToken,
  verificationGetMyPhone,
  verificationSetMyPhone,
];
export default routes;
