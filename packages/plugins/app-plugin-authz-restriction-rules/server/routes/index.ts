import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import restrictionRulesListRestrictionRuleSubjects from './restriction-rules/list-restriction-rule-subjects.js';
import restrictionRulesResolveRestrictionRuleSubjects from './restriction-rules/resolve-restriction-rule-subjects.js';
import restrictionRulesListRestrictionRuleOptions from './restriction-rules/list-restriction-rule-options.js';
import restrictionRulesListRestrictionRuleRecords from './restriction-rules/list-restriction-rule-records.js';
import restrictionRulesListRestrictionRules from './restriction-rules/list-restriction-rules.js';
import restrictionRulesCreateRestrictionRule from './restriction-rules/create-restriction-rule.js';
import restrictionRulesUpdateRestrictionRule from './restriction-rules/update-restriction-rule.js';
import restrictionRulesDeleteRestrictionRule from './restriction-rules/delete-restriction-rule.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  restrictionRulesListRestrictionRuleSubjects,
  restrictionRulesResolveRestrictionRuleSubjects,
  restrictionRulesListRestrictionRuleOptions,
  restrictionRulesListRestrictionRuleRecords,
  restrictionRulesListRestrictionRules,
  restrictionRulesCreateRestrictionRule,
  restrictionRulesUpdateRestrictionRule,
  restrictionRulesDeleteRestrictionRule,
];

export default routes;
