/**
 * The agents' settings pages: `agentsSettingsRoutes`, which the plugin registers as System settings › AI (Agent, Model
 * services, Runtimes, Skills, Usage, in that order), and the same pages as plain route definitions (`agentsRoute` and
 * the others) for an application that also routes one elsewhere. Each page renders its own page frame and heading,
 * and brings this plugin's translations and query cache, since it renders in the application's tree.
 *
 */
import { actionAccess, pageAccess } from '@nocobase/authorization/core';
import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  SYSTEM_SETTINGS_ROUTE_PATH,
  type AppClientRouteComponentLoader,
  type AppClientRouteDefinition,
  type AppClientRoutePageDefinition,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import {
  Bot,
  BrainCircuit,
  ChartColumn,
  Plug,
  Server,
  Sparkles,
} from 'lucide-react';
import { createElement } from 'react';

import { SETTINGS_PAGES, type SettingsItem } from '../shared/access.js';
import {
  AgentsMountContext,
  settingsMount,
  type AgentsMount,
} from './mount.js';

const page = (id: SettingsItem) => pageAccess(SETTINGS_PAGES[id]);

/** `loader` with the pages told where they are mounted (`client/mount.ts`), for their links to one another. */
function mountedAt(
  mount: AgentsMount,
  loader: AppClientRouteComponentLoader,
): AppClientRouteComponentLoader {
  return async () => {
    const { default: Page } = await loader();
    function Mounted(): ReturnType<typeof createElement> {
      return createElement(
        AgentsMountContext.Provider,
        { value: mount },
        createElement(Page),
      );
    }
    return { default: Mounted };
  };
}

/** `/agents`: the agents discovered from runners, which people enable and describe; `:agentId` opens its settings page. */
export const agentsRoute: AppClientRoutePageDefinition = {
  name: 'agents',
  path: '/agents',
  auth: 'required',
  authz: page('agents.agents'),
  componentLoader: () => import('./pages/agents/index.js'),
  children: [
    {
      name: 'agentsDetail',
      path: ':agentId',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/agents/detail/index.js'),
    },
  ],
};

/** `/runtimes`: the runtimes that run agents and the coding tools each reported; `connect` adds one. */
export const runtimesRoute: AppClientRoutePageDefinition = {
  name: 'runtimes',
  path: '/runtimes',
  auth: 'required',
  authz: page('agents.runners'),
  componentLoader: () => import('./pages/runtimes/index.js'),
  children: [
    {
      name: 'runtimesConnect',
      path: 'connect',
      presentation: {
        kind: 'dialog',
        title: 'connect.title',
        namespace: '@nocobase/app-plugin-agents',
      },
      componentLoader: () => import('./pages/runtimes/connect.js'),
    },
  ],
};

/** `/skills`: the skill library; `new` and `:skillId` (covering pages). */
export const skillsRoute: AppClientRoutePageDefinition = {
  name: 'skills',
  path: '/skills',
  auth: 'required',
  authz: page('agents.skills'),
  componentLoader: () => import('./pages/skills/index.js'),
  children: [
    {
      name: 'skillsNew',
      path: 'new',
      // Creating a skill needs managing skills, as its API does.
      authz: actionAccess('agents.skills', 'manage'),
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/skills/new.js'),
    },
    {
      name: 'skillsDetail',
      path: ':skillId',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/skills/detail/index.js'),
    },
  ],
};

/** `/usage`: what agent runs used and cost, grouped and filtered; its API checks the same grant. */
export const usageRoute: AppClientRoutePageDefinition = {
  name: 'usage',
  path: '/usage',
  auth: 'required',
  authz: page('agents.prices'),
  componentLoader: () => import('./pages/usage/index.js'),
};

/**
 * `/models`: the model services. It stands behind `agents.services` read rather than a page grant. The model prices are
 * the prices sheet of `/usage`, shown to who reads `agents.prices`.
 */
export const modelsRoute: AppClientRoutePageDefinition = {
  name: 'models',
  path: '/models',
  auth: 'required',
  authz: page('agents.services'),
  componentLoader: () => import('./pages/models/index.js'),
};

/**
 * `/mcp`: the MCP access settings — whether `/api/mcp` answers, whether it only reads, and which modules it exposes.
 * Who reads `agents.mcp` sees them; who manages it changes them.
 */
export const mcpRoute: AppClientRoutePageDefinition = {
  name: 'mcp',
  path: '/mcp',
  auth: 'required',
  authz: page('agents.mcp'),
  componentLoader: () => import('./pages/mcp/index.js'),
};

/** The System settings category of MCP access, `parent: 'mcp'` for another page that belongs beside it. */
export const MCP_SETTINGS_CATEGORY = 'mcp';

/** Where the settings pages link an agent: the agents page beside them (`/settings/agents`). */
const SETTINGS_MOUNT = settingsMount(`${SYSTEM_SETTINGS_ROUTE_PATH}/agents`);

/**
 * The agent management pages as System settings pages in the built-in AI category (`/settings/agents`,
 * `/settings/runtimes`, `/settings/skills`, `/settings/models`, `/settings/usage`) and MCP access (`/settings/mcp`) in
 * the `mcp` category after it, titled in this plugin's
 * namespace. The plugin registers them whatever its options; replace one with the application's
 * `routeComponentOverrides` (`@nocobase/app-plugin-agents:agents`, `:models`, `:runtimes`, `:skills`, `:usage`, `:mcp`).
 */
export const agentsSettingsRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    settingsPage(agentsRoute, 'agents', Bot, 100, 'agents.pageDescription'),
    settingsPage(modelsRoute, 'models', BrainCircuit, 200),
    settingsPage(runtimesRoute, 'runtimes', Server, 300),
    settingsPage(skillsRoute, 'skills', Sparkles, 400),
    settingsPage(usageRoute, 'usage', ChartColumn, 500),
    // A category of its own, after AI: the settings menu shows its page as a top-level "MCP" entry, and MCP servers the
    // application connects to can join it later.
    {
      name: MCP_SETTINGS_CATEGORY,
      category: true,
      navigation: { title: 'mcp.menu', icon: Plug, order: 450 },
      children: [],
    },
    {
      ...settingsPage(mcpRoute, 'mcp', Plug, 100),
      parent: MCP_SETTINGS_CATEGORY,
      // The menu says "MCP"; the page, its breadcrumb and permission say "MCP access".
      navigation: {
        title: 'mcp.menu',
        icon: Plug,
        order: 100,
        description: 'mcp.description',
      },
    },
  ]);

/**
 * One AI settings page, titled and described by the `<keys>.title` and `<keys>.description` translations. Its order
 * is explicit, spaced by a hundred, so an AI settings page another plugin adds (such as a knowledge base's index) can
 * take a place between them rather than land wherever it registers.
 */
function settingsPage(
  route: AppClientRoutePageDefinition,
  keys: string,
  icon: typeof Bot,
  order: number,
  description = `${keys}.description`,
): AppClientRoutePageDefinition {
  const title = `${keys}.title`;
  return {
    ...mounted(route),
    parent: SYSTEM_SETTINGS_CATEGORIES.ai,
    navigation: { title, icon, order, description },
    breadcrumb: { title },
  };
}

/** `route` and its children, each page given the settings mount. */
function mounted<T extends AppClientRouteDefinition>(route: T): T {
  const children = route.children?.map(mounted);
  if (!route.componentLoader) return children ? { ...route, children } : route;
  return {
    ...route,
    componentLoader: mountedAt(SETTINGS_MOUNT, route.componentLoader),
    ...(children ? { children } : {}),
  };
}
