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
  type AppClientRoutePageDefinition,
} from '@nocobase/app-client/plugins';
import { Bot } from 'lucide-react';

import { AgentHeaderButton } from './launchers/agent-header-button.js';
import {
  CliUserMenuItem,
  CliUserMenuOverlay,
} from './launchers/cli-user-menu-item.js';
import {
  McpUserMenuItem,
  McpUserMenuOverlay,
} from './launchers/mcp-user-menu-item.js';
import locales from './locales/index.js';
import { agentsSettingsRoutes } from './routes.js';
import { useAgentAttention } from './shell/attention.js';
import { agentsLayoutExtension } from './shell/layout.js';
import {
  resolveAgentsOptions,
  type AgentsClientOptions,
} from './shell/options.js';
import { UnsentMessagesCleanup } from './shell/unsent-cleanup.js';
import { agentsUi, type AgentsUi } from './ui-registry.js';

export type { AgentsClientOptions } from './shell/options.js';

/**
 * `/chat/:conversationId`: a conversation's own address, opened in the conversations workspace at `/chat`
 * (`?conversation=<id>`), so a link, a share and "Open full screen" all land on the same page with the list, the
 * conversation and its details. The API checks the owner (or a share) on every read.
 */
function chatRoute(chatPath: string): AppClientRoutePageDefinition {
  return {
    name: 'agentChat',
    path: `${chatPath}/:conversationId`,
    auth: 'required',
    authz: 'skip',
    layout: 'fullWidth',
    componentLoader: () => import('./pages/chat/index.js'),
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

const factory = defineClientPlugin<AgentsClientOptions>({
  packageName: '@nocobase/app-plugin-agents',
  locales,
  reactProviders: [
    // Under authentication's provider, because applications register that plugin first. No `after`: it would refuse an
    // application, or a test of one, that registers no authentication.
    { name: 'unsentMessages', component: UnsentMessagesCleanup },
  ],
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
            // The list, the conversation and its details use the whole content column.
            layout: 'fullWidth',
            navigation: {
              title: 'myConversations',
              icon: Bot,
              visibility: 'optional',
            },
            breadcrumb: { title: 'myConversations' },
            componentLoader: () => import('./pages/chat/sessions.js'),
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
  userMenuItems: (options) => [
    ...(resolveAgentsOptions(options).cliEntry
      ? [
          {
            name: 'agents.cli',
            order: 100,
            component: CliUserMenuItem,
            overlay: CliUserMenuOverlay,
          },
        ]
      : []),
    {
      name: 'agents.mcp',
      order: 110,
      component: McpUserMenuItem,
      overlay: McpUserMenuOverlay,
    },
  ],
  layoutExtensions: (options) => [
    agentsLayoutExtension(resolveAgentsOptions(options)),
  ],
});

/**
 * `agents(options)` registers the plugin; `agents.toolRenderers`, `agents.slots`, `agents.components` and
 * `agents.preferenceSections` add to or replace parts of its panel and pages.
 */
const agents: AppClientPluginFactory<AgentsClientOptions> & AgentsUi =
  Object.assign(factory, agentsUi);

export default agents;
