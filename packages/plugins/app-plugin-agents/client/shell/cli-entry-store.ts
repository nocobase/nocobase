import { useApiClient } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { agentsQueryClient } from '../query.js';

/** Runtime CLI onboarding metadata returned by `GET /api/agents/cli/info`. */
export interface AgentsCliInfo {
  readonly allowed: boolean;
  readonly available: boolean;
  readonly source: 'tarball' | 'npm' | null;
  readonly bin: string;
  readonly displayName: string;
  readonly envPrefix: string | null;
  readonly version: string | null;
  readonly hasSkills: boolean;
  readonly canManage: boolean;
}

export const CLI_INFO_KEY = ['agents', 'cli', 'info'] as const;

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
      queryKey: [...CLI_INFO_KEY, userId] as const,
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
