import { useOutletContext } from 'react-router';

import type { ConnectionMode } from '../../../shared/contracts.js';

/** What the list hands its drawer through `<Outlet context>`. */
export interface SourcesOutletContext {
  readonly reload: () => void;
  /** Whether the application can save settings; true until the list has answered. */
  readonly storeWritable: boolean;
}

export function useSourcesContext(): SourcesOutletContext {
  return (
    useOutletContext<SourcesOutletContext | undefined>() ?? {
      reload: () => {},
      storeWritable: true,
    }
  );
}

type Translate = (key: string, values?: Record<string, unknown>) => string;

/** "Linked authenticator - Company AD" or "Standalone". */
export function connectionModeText(
  t: Translate,
  source: {
    readonly connectionMode: ConnectionMode;
    readonly authenticatorLabel: string | null;
  },
): string {
  return source.connectionMode === 'standalone'
    ? t('mode.standalone')
    : t('mode.linkedTo', { name: source.authenticatorLabel ?? '' });
}

export function scopeText(
  t: Translate,
  source: { readonly syncUsers: boolean; readonly syncDepartments: boolean },
): string {
  if (source.syncUsers && source.syncDepartments) return t('scope.both');
  return t(source.syncUsers ? 'scope.users' : 'scope.departments');
}
