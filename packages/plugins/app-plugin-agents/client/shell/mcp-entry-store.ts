/**
 * The MCP Server on the client: its settings (`/api/agents/mcp/settings`), what the account menu shows
 * (`/api/agents/mcp/info`) and whether the "Use in MCP client" dialog is open.
 */
import { useApiClient } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import type {
  McpInfo,
  McpSettingsChange,
  McpSettingsView,
} from '../../shared/mcp.js';
import { agentsQueryClient } from '../query.js';

export const MCP_KEYS = {
  info: ['agents', 'mcp', 'info'] as const,
  settings: ['agents', 'mcp', 'settings'] as const,
};

let dialogOpen = false;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function setMcpDialogOpen(open: boolean): void {
  if (dialogOpen === open) return;
  dialogOpen = open;
  notify();
}

export function useMcpDialogOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => dialogOpen,
    () => false,
  );
}

/** The full URL of the endpoint path the server answers, at the origin the page was loaded from. */
export function mcpEndpointUrl(path: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:13000';
  return `${origin.replace(/\/+$/u, '')}${path}`;
}

/** Whether the signed-in person may use the MCP Server, and whether it is on; for the account menu. */
export function useMcpInfo(): {
  readonly info: McpInfo | undefined;
  readonly userId: string | null;
} {
  const api = useApiClient();
  const { session } = useAuthentication();
  const userId = session?.user?.id ?? null;
  const query = useQuery(
    {
      queryKey: [...MCP_KEYS.info, userId] as const,
      enabled: Boolean(userId),
      queryFn: async () =>
        (
          await api.request<{ readonly data: McpInfo }>({
            path: 'agents/mcp/info',
          })
        ).data,
      staleTime: 60_000,
      retry: false,
    },
    agentsQueryClient(),
  );
  return { info: query.data, userId };
}

export function useMcpSettings(): ReturnType<typeof useQuery<McpSettingsView>> {
  const api = useApiClient();
  return useQuery<McpSettingsView>(
    {
      queryKey: MCP_KEYS.settings,
      queryFn: async () =>
        (
          await api.request<{ readonly data: McpSettingsView }>({
            path: 'agents/mcp/settings',
          })
        ).data,
    },
    agentsQueryClient(),
  );
}

/** Saves a settings change, in the plugin's shared cache (the account menu's dialog renders outside the pages); the answer replaces the cached settings and the account menu reads again. */
export function useSaveMcpSettings(): ReturnType<
  typeof useMutation<McpSettingsView, Error, McpSettingsChange>
> {
  const api = useApiClient();
  const queryClient = agentsQueryClient();
  return useMutation<McpSettingsView, Error, McpSettingsChange>(
    {
      mutationFn: async (change) =>
        (
          await api.request<{
            readonly data: { readonly settings: McpSettingsView };
          }>({ path: 'agents/mcp/settings', method: 'PATCH', json: change })
        ).data.settings,
      onSuccess: (settings) => {
        queryClient.setQueryData(MCP_KEYS.settings, settings);
        void queryClient.invalidateQueries({ queryKey: MCP_KEYS.info });
      },
    },
    queryClient,
  );
}

/** Whether the account menu offers the dialog: to who may use a running MCP Server, and to who may turn it on. */
export function offersMcp(info: McpInfo | undefined): info is McpInfo {
  return Boolean(info && ((info.canUse && info.enabled) || info.canManage));
}
