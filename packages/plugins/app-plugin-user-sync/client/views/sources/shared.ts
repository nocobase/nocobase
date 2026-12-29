import { useOutletContext } from 'react-router';

import type {
  ConnectionMode,
  SourceSummary,
  WritingRun,
} from '../../../shared/contracts.js';

/** What the list hands its drawer through `<Outlet context>`. */
export interface SourcesOutletContext {
  readonly reload: () => void;
  /** Whether the application can save settings; true until the list has answered. */
  readonly storeWritable: boolean;
  /** The sync being written, which keeps every other one from starting. */
  readonly writing: WritingRun | undefined;
}

export function useSourcesContext(): SourcesOutletContext {
  return (
    useOutletContext<SourcesOutletContext | undefined>() ?? {
      reload: () => {},
      storeWritable: true,
      writing: undefined,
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

/** Why a source cannot be synced now, or `undefined` when it can. */
export function startBlocked(
  t: Translate,
  source: Pick<SourceSummary, 'id' | 'problems' | 'syncUsers'>,
  writing: Pick<WritingRun, 'sourceId' | 'sourceName'> | undefined,
): string | undefined {
  const [problem] = source.problems;
  if (problem) return t(`problem.${problem}`);
  if (!source.syncUsers) return t('sources.usersOff');
  if (!writing) return undefined;
  return writing.sourceId === source.id
    ? t('sources.writing')
    : t('sources.writingElsewhere', { name: writing.sourceName });
}
