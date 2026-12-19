import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import defaultAccessListDefaultAccessRuleOptions from './default-access/list-default-access-rule-options.js';
import defaultAccessListDefaultAccessRuleRecords from './default-access/list-default-access-rule-records.js';
import defaultAccessListDefaultAccessRules from './default-access/list-default-access-rules.js';
import defaultAccessCreateDefaultAccessRule from './default-access/create-default-access-rule.js';
import defaultAccessUpdateDefaultAccessRule from './default-access/update-default-access-rule.js';
import defaultAccessDeleteDefaultAccessRule from './default-access/delete-default-access-rule.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  defaultAccessListDefaultAccessRuleOptions,
  defaultAccessListDefaultAccessRuleRecords,
  defaultAccessListDefaultAccessRules,
  defaultAccessCreateDefaultAccessRule,
  defaultAccessUpdateDefaultAccessRule,
  defaultAccessDeleteDefaultAccessRule,
];

export default routes;
