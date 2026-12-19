import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AuthorizationRequirement } from './authorization-client.js';
import { useAuthorizationClient } from './use-authorization-client.js';
import { useAuthorizationRevision } from './use-authorization-revision.js';

export interface UseCanOptions {
  readonly enabled?: boolean;
}

export interface UseCanResult {
  readonly can: boolean;
  readonly isPending: boolean;
  readonly error: unknown;
  readonly retry: () => void;
}

/**
 * Checks feature visibility against the current session's permission snapshot.
 * `'unrestricted'` passes only for identities with unrestricted access, such as root.
 */
export function useCan(
  check: AuthorizationRequirement | undefined,
  { enabled = true }: UseCanOptions = {},
): UseCanResult {
  const client = useAuthorizationClient();
  const revision = useAuthorizationRevision();
  // Inline arrays and checks can be recreated on every render. Compare their values.
  const key =
    enabled && check !== undefined ? JSON.stringify(check) : undefined;
  const active = key !== undefined;
  const request = useMemo(
    () => ({ client, revision, key }),
    [client, revision, key],
  );
  const [result, setResult] = useState<{
    request: typeof request;
    can: boolean;
    error?: unknown;
  }>();
  useEffect(() => {
    const { client, key } = request;
    if (key === undefined) return;
    const requirement = JSON.parse(key) as AuthorizationRequirement;
    let current = true;
    const finish = (can: boolean, error?: unknown) => {
      if (current) setResult({ request, can, error });
    };
    void client.can(requirement).then(
      (can) => finish(can),
      (error: unknown) => finish(false, error),
    );
    return () => {
      current = false;
    };
  }, [request]);
  const fresh = result?.request === request;
  const retry = useCallback(() => client.invalidate(), [client]);
  return {
    can: active && fresh && result.can,
    isPending: active && !fresh,
    error: active && fresh ? result.error : undefined,
    retry,
  };
}
