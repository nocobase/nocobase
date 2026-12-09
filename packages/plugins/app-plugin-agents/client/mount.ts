/**
 * Where the agent management pages are mounted, for the links one page makes to another that are not under its own
 * route: the business mount (`/agents`, `/usage`, as the application routes `client/routes.ts`) by default, or the
 * System settings mount (`agentsSettingsRoutes`). A page's links to its own children and parent resolve relative to
 * its route instead, so they follow any mount.
 */
import { SYSTEM_SETTINGS_ROUTE_PATH } from '@nocobase/app-client/plugins';
import { createContext, useContext, type Context } from 'react';
import { UNSAFE_LocationContext } from 'react-router';

export interface AgentsMount {
  /** Where a usage row of one agent links to, or null when that mount has no page for it. */
  readonly agentRouteId?: string;
  readonly agentLink: (key: string) => string | null;
}

/** The application routes the pages itself: an agent's own page is `/agents/<key>`. */
export const BUSINESS_MOUNT: AgentsMount = {
  agentLink: (key) => `/agents/${encodeURIComponent(key)}`,
};

/** The System settings mount has no page per agent, so an agent's row opens the agents list. */
export function settingsMount(agentsPath: string): AgentsMount {
  return {
    agentRouteId: '@nocobase/app-plugin-agents:agents',
    agentLink: () => agentsPath,
  };
}

const SETTINGS_MOUNT = settingsMount(`${SYSTEM_SETTINGS_ROUTE_PATH}/agents`);

export const AgentsMountContext: Context<AgentsMount | null> =
  createContext<AgentsMount | null>(null);

export function useAgentsMount(): AgentsMount {
  const mount = useContext(AgentsMountContext);
  const pathname = useContext(UNSAFE_LocationContext)?.location.pathname;
  return (
    mount ??
    (pathname?.startsWith(`${SYSTEM_SETTINGS_ROUTE_PATH}/`)
      ? SETTINGS_MOUNT
      : BUSINESS_MOUNT)
  );
}
