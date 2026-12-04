import mail from '@nocobase/app-plugin-mail/client';
import mailExample from '@nocobase/app-plugin-mail-example/client';
import defaultAccess from '@nocobase/app-plugin-authz-default-access/client';
import sharingRules from '@nocobase/app-plugin-authz-sharing-rules/client';
import restrictionRules from '@nocobase/app-plugin-authz-restriction-rules/client';
import {
  defineClientPlugin,
  defineClientPlugins,
  type AppClientPlugins,
} from '@nocobase/app-client/plugins';
import auditLocales from '@nocobase/audit/locales';
import authentication from '@nocobase/app-plugin-authentication/client';
import authorization from '@nocobase/app-plugin-authorization/client';
import { pagePermissionTitles } from './pages/settings/page-permission-titles.js';
import { permissionPageCatalog } from './pages/settings/permission-catalog.js';
import { permissionWorkspaceSelection } from './pages/settings/permission-workspace.js';
import authorizationExample from '@nocobase/app-plugin-authorization-example/client';
import templatePrintExample from '@nocobase/app-plugin-template-print-example/client';
import users from '@nocobase/app-plugin-users/client';
import databaseExplorer from '@nocobase/app-plugin-database-explorer/client';
import notificationInApp from '@nocobase/app-plugin-notification-in-app/client';
import notificationExample from '@nocobase/app-plugin-notification-example/client';
import jobsExample from '@nocobase/app-plugin-jobs-example/client';
import realtimeExample from '@nocobase/app-plugin-realtime-example/client';
import lifecycleExample from '@nocobase/app-plugin-lifecycle-example/client';
import officeFlowsExample from '@nocobase/app-plugin-office-flows-example/client';
import routesExample from '@nocobase/app-plugin-routes-example/client';
import i18n from '@nocobase/app-plugin-i18n/client';
import notification from '@nocobase/app-plugin-notification/client';
import notificationWebPush from '@nocobase/app-plugin-notification-web-push/client';
import repositoryExample from '@nocobase/app-plugin-repository-example/client';
import scheduler from '@nocobase/app-plugin-scheduler/client';
import file from '@nocobase/app-plugin-file/client';
import fileExample from '@nocobase/app-plugin-file-example/client';
import apiKeys from '@nocobase/app-plugin-api-keys/client';
import agents from '@nocobase/app-plugin-agents/client';
import foundation from '@nocobase/app-plugin-foundation/client';
import knowledge from '@nocobase/app-plugin-knowledge/client';
import { FormProposalRenderer } from '#components/online-agent/form-proposal-card';
import {
  EXAMPLES_FORM_TOOL,
  formProposalSchema,
} from '../shared/ai-form-fill.js';

const auditLabels = defineClientPlugin({
  packageName: '@nocobase/audit',
  locales: auditLocales,
});

// The AI form demonstration's proposal card, shown in the Agent panel wherever the agent calls its tool. `label` and
// `summary` name its calls wherever the panel names the tool rather than showing the card, such as an approval.
agents.toolRenderers.add({
  name: EXAMPLES_FORM_TOOL,
  component: FormProposalRenderer,
  label: 'Form proposal',
  summary: (input) => {
    const proposal = formProposalSchema.safeParse(input);
    return proposal.success
      ? `${proposal.data.formId} · ${Object.keys(proposal.data.values).join(', ')}`
      : null;
  },
});

// Array order is contribution order. A plugin is enabled by appearing in this
// list; removing its entry and its import disables it.
const clientPlugins: AppClientPlugins = defineClientPlugins([
  authentication(),
  // The Roles and permissions pages list this application's pages and business objects.
  authorization({
    pageCatalog: permissionPageCatalog,
    workspace: permissionWorkspaceSelection,
    pageTitles: pagePermissionTitles,
  }),
  defaultAccess(),
  sharingRules(),
  restrictionRules(),
  authorizationExample(),
  templatePrintExample(),
  users(),
  databaseExplorer(),
  apiKeys(),
  i18n(),
  auditLabels(),
  notificationInApp(),
  notificationExample(),
  jobsExample(),
  realtimeExample(),
  lifecycleExample(),
  officeFlowsExample(),
  routesExample(),
  notification(),
  notificationWebPush(),
  repositoryExample(),
  file(),
  fileExample(),
  scheduler(),
  mail(),
  mailExample(),
  // The Agent panel and ✦ in the header, the conversation page, System settings › AI and Personal settings › Agent.
  agents(),
  foundation(),
  knowledge({ routes: false }),
]);

export default clientPlugins;
