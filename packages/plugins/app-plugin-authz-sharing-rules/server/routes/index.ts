import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import sharingRulesListSharingRuleSubjects from './sharing-rules/list-sharing-rule-subjects.js';
import sharingRulesResolveSharingRuleSubjects from './sharing-rules/resolve-sharing-rule-subjects.js';
import sharingRulesListSharingRuleOptions from './sharing-rules/list-sharing-rule-options.js';
import sharingRulesListSharingRuleRecords from './sharing-rules/list-sharing-rule-records.js';
import sharingRulesListSharingRules from './sharing-rules/list-sharing-rules.js';
import sharingRulesCreateSharingRule from './sharing-rules/create-sharing-rule.js';
import sharingRulesUpdateSharingRule from './sharing-rules/update-sharing-rule.js';
import sharingRulesDeleteSharingRule from './sharing-rules/delete-sharing-rule.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  sharingRulesListSharingRuleSubjects,
  sharingRulesResolveSharingRuleSubjects,
  sharingRulesListSharingRuleOptions,
  sharingRulesListSharingRuleRecords,
  sharingRulesListSharingRules,
  sharingRulesCreateSharingRule,
  sharingRulesUpdateSharingRule,
  sharingRulesDeleteSharingRule,
];

export default routes;
