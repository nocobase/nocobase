/**
 * The plugin's client registration, `agents()` in an application's `client/plugins.ts`. Registered with no options, it
 * brings everything: the ✦ button in the header (`agent`, its badge the conversations waiting for the viewer), the
 * panel beside the content, the conversation page (`/chat/:conversationId`, route `agentChat`), the five System
 * settings pages under AI (Agent, Model services, Runtimes, Skills, Usage) and Personal settings › Preferences › Agent.
 * `chatRoutes: false` leaves the conversation pages to the application, and the settings pages follow the application's
 * `systemSettingsRoutes` and `personalSettingsRoutes`.
 *
 * Customizing, from least to most:
 *
 * 1. Options: `agents({ headerAction: false, panel: { width: 480, defaultOpen: true }, chatPath: '/assistant' })`.
 * 2. Extension points: `agents.toolRenderers`, `agents.slots`, `agents.preferenceSections` (`ui-registry.ts`), and
 *    `useAgentContext` / `AskAgentButton` on the application's pages.
 * 3. Replacing a part of the panel with `agents.components.replace(name, Component)`, a whole page with the
 *    application's `routeComponentOverrides` (`@nocobase/app-plugin-agents:agentChat`, `:agents`, `:models`,
 *    `:runtimes`, `:skills`, `:usage`, `:agentPreferences`), or the ✦ button with `headerActionOverrides` (`agent`).
 * 4. Copying the UI Library's `agent-chat` block into the application, with `agents({ headerAction: false, panel:
 *    false })` and only the plugin's hooks (`client/chat`).
 */
import {
  defineAppRoutes,
  defineClientPlugin,
  definePersonalSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
  type AppClientPluginDefinition,
  type AppClientRoutePageDefinition,
} from '@nocobase/app-client/plugins';
import { Bot } from 'lucide-react';

import { loadChatRuntime } from './chat/controller-context.js';
import { AgentHeaderButton } from './launchers/agent-header-button.js';
import locales, { startupLocales } from './locales/index.js';
import { agentsSettingsRoutes } from './routes.js';
import { useAgentAttention } from './shell/attention.js';
import { agentsLayoutExtension } from './shell/layout.js';
import {
  resolveAgentsOptions,
  type AgentsClientOptions,
} from './shell/options.js';
import { agentsUi, type AgentsUi } from './ui-registry.js';

export type { AgentsClientOptions } from './shell/options.js';

/** `/chat/:conversationId`: one conversation as a page; the API checks the owner (or a share) on every read. */
function chatRoute(chatPath: string): AppClientRoutePageDefinition {
  return {
    name: 'agentChat',
    path: `${chatPath}/:conversationId`,
    auth: 'required',
    authz: 'skip',
    componentLoader: async () => {
      const [page] = await Promise.all([
        import('./pages/chat/index.js'),
        loadChatRuntime(),
      ]);
      return page;
    },
  };
}

/** Personal settings › Account › Agent: open to every signed-in person, about themselves. */
const preferencesRoutes = definePersonalSettingsRoutes([
  {
    name: 'agentPreferences',
    path: '/agent',
    parent: PERSONAL_SETTINGS_CATEGORIES.account,
    navigation: { title: 'me.navigation', icon: Bot, order: 400 },
    breadcrumb: { title: 'me.navigation' },
    componentLoader: () => import('./pages/me/index.js'),
  },
]);

const definition: AppClientPluginDefinition<AgentsClientOptions> = {
  packageName: '@nocobase/app-plugin-agents',
  routes: (options) => {
    const { chatPath } = resolveAgentsOptions(options);
    return [
      agentsSettingsRoutes,
      preferencesRoutes,
      defineAppRoutes(
        [
          {
            name: 'agentConversations',
            path: chatPath,
            auth: 'required',
            authz: 'skip',
            breadcrumb: { title: 'myConversations' },
            componentLoader: async () => {
              const [page] = await Promise.all([
                import('./pages/chat/sessions.js'),
                loadChatRuntime(),
              ]);
              return page;
            },
          },
          chatRoute(chatPath),
        ],
        // Disabled like excludedRouteIds: the application may own these paths and still target the route IDs.
        { disabled: options.chatRoutes === false },
      ),
    ];
  },
  headerActions: (options) =>
    resolveAgentsOptions(options).headerAction
      ? [
          {
            name: 'agent',
            order: 900,
            component: AgentHeaderButton,
            badge: useAgentAttention,
          },
        ]
      : [],
  layoutExtensions: (options) => [
    agentsLayoutExtension(resolveAgentsOptions(options)),
  ],
};

const full = defineClientPlugin({ ...definition, locales });
const deferred = defineClientPlugin({ ...definition, locales: startupLocales });
const factory: AppClientPluginFactory<AgentsClientOptions> = (options) =>
  (options?.deferPageLocales ? deferred : full)(options);

/**
 * `agents(options)` registers the plugin; `agents.toolRenderers`, `agents.slots`, `agents.components` and
 * `agents.preferenceSections` add to or replace parts of its panel and pages.
 */
const agents: AppClientPluginFactory<AgentsClientOptions> & AgentsUi =
  Object.assign(factory, agentsUi);

export default agents;
