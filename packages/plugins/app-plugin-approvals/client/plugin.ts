import {
  defineClientPlugin,
  defineHeaderActions,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import { ApprovalTodoHeaderAction } from './components/header-action.js';
import { useApprovalTodoBadge } from './hooks/use-task-counts.js';
import { InboxHost } from './extensions/inbox.js';
import locales from './locales/index.js';
import { CENTER_ROUTE_ID } from './paths.js';
import routes from './routes.js';

/** The header button's name: the application hides or replaces it by this name (`headerActionOverrides`). */
export const APPROVAL_TODO_HEADER_ACTION = 'approval-flows-todo';

/**
 * Registers the community plugin's locales, its pages (`client/routes.ts`) and the todo center's header button.
 * Does not depend on `@nocobase/app-plugin-agents`.
 */
const approvals: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-approvals',
  locales,
  routes,
  reactProviders: [
    { name: 'approvalInbox', component: InboxHost, layer: 'extension' },
  ],
  headerActions: defineHeaderActions([
    {
      name: APPROVAL_TODO_HEADER_ACTION,
      order: 90,
      placement: 'beforeAccount',
      routeId: CENTER_ROUTE_ID,
      component: ApprovalTodoHeaderAction,
      badge: useApprovalTodoBadge,
    },
  ]),
});

export default approvals;
