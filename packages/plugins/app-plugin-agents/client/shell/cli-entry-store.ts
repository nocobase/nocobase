/**
 * External CLI access on the client: its settings (`/api/agents/cli/settings`), what the account menu shows
 * (`/api/agents/cli/info`) and whether the "Use <App> in Agent" onboarding dialog is open.
 */
import { useApiClient } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import type {
  CliAccessInfo,
  CliSettingsChange,
  CliSettingsView,
} from '../../shared/cli-access.js';
import { agentsQueryClient } from '../query.js';

/** Runtime CLI onboarding metadata returned by `GET /api/agents/cli/info`. */
export type AgentsCliInfo = CliAccessInfo;

export const CLI_KEYS = {
  info: ['agents', 'cli', 'info'] as const,
  settings: ['agents', 'cli', 'settings'] as const,
};

export const CLI_INFO_KEY: readonly ['agents', 'cli', 'info'] = CLI_KEYS.info;

let dialogOpen = false;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function openCliDialog(): void {
  if (dialogOpen) return;
  dialogOpen = true;
  notify();
}

export function closeCliDialog(): void {
  if (!dialogOpen) return;
  dialogOpen = false;
  notify();
}

export function setCliDialogOpen(open: boolean): void {
  if (dialogOpen === open) return;
  dialogOpen = open;
  notify();
}

export function useCliDialogOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => dialogOpen,
    () => false,
  );
}

/** The full URL of the install script path the server answers, at the origin the page was loaded from. */
export function cliInstallScriptUrl(path: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:13000';
  return `${origin.replace(/\/+$/u, '')}${path}`;
}

/** Fetches whether the signed-in person can use the application CLI and its branding metadata. */
export function useCliInfo(): {
  readonly info: AgentsCliInfo | undefined;
  readonly isLoading: boolean;
  readonly userId: string | null;
} {
  const api = useApiClient();
  const { session } = useAuthentication();
  const userId = session?.user?.id ?? null;
  const query = useQuery(
    {
      queryKey: [...CLI_KEYS.info, userId] as const,
      enabled: Boolean(userId),
      queryFn: async () => {
        const response = await api.request<{ readonly data: AgentsCliInfo }>({
          path: 'agents/cli/info',
        });
        return response.data;
      },
      staleTime: 60_000,
      retry: false,
    },
    agentsQueryClient(),
  );
  return {
    info: userId ? query.data : undefined,
    isLoading: Boolean(userId) && query.isLoading,
    userId,
  };
}

export function useCliSettings(): ReturnType<typeof useQuery<CliSettingsView>> {
  const api = useApiClient();
  return useQuery<CliSettingsView>(
    {
      queryKey: CLI_KEYS.settings,
      queryFn: async () =>
        (
          await api.request<{ readonly data: CliSettingsView }>({
            path: 'agents/cli/settings',
          })
        ).data,
    },
    agentsQueryClient(),
  );
}

/** Saves CLI access settings in the plugin's shared cache and refreshes account menu metadata. */
export function useSaveCliSettings(): ReturnType<
  typeof useMutation<CliSettingsView, Error, CliSettingsChange>
> {
  const api = useApiClient();
  const queryClient = agentsQueryClient();
  return useMutation<CliSettingsView, Error, CliSettingsChange>(
    {
      mutationFn: async (change) =>
        (
          await api.request<{
            readonly data: { readonly settings: CliSettingsView };
          }>({ path: 'agents/cli/settings', method: 'PATCH', json: change })
        ).data.settings,
      onSuccess: (settings) => {
        queryClient.setQueryData(CLI_KEYS.settings, settings);
        void queryClient.invalidateQueries({ queryKey: CLI_KEYS.info });
      },
    },
    queryClient,
  );
}

/**
 * Whether the account menu offers the CLI dialog: to callers with `agents.cli/use` when CLI access is enabled (and a
 * package is available, or they can manage builds), or when CLI access is disabled and they can turn it on here.
 */
export function offersCli(
  info: AgentsCliInfo | undefined,
): info is AgentsCliInfo {
  if (!info?.allowed) return false;
  if (!info.enabled) return info.canManageAccess;
  return info.available || info.canManage;
}
