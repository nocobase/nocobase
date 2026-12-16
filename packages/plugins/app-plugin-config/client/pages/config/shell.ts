/**
 * What the page shares with every block it renders, built-in or a plugin's: the list, the drafts, the entry commit
 * and how paths are titled. The `ui` building blocks read it, so a custom form passes them no more than a group or
 * an item.
 */
import type {
  ConfigChangeInput,
  ConfigFieldRegistration,
  ConfigFormRegistry,
  ConfigFormText,
  ConfigUpdateResult,
} from '@nocobase/app-client/config';
import { createContext, useContext, type Provider } from 'react';

import type { ConfigItem, ConfigListMeta } from '../../lib/api.js';
import type { Labels, Translate } from '../../lib/format.js';
import type { Draft, DraftChange, StaleReason } from './item-row.js';
import type { RestartTarget } from './restart-targets.js';

export interface ConfigShell {
  readonly items: readonly ConfigItem[];
  readonly byPath: ReadonlyMap<string, ConfigItem>;
  readonly meta: ConfigListMeta;
  readonly registry: ConfigFormRegistry;
  readonly canEdit: boolean;
  readonly lockedReason: 'noPermission' | 'storeDisabled';
  readonly drafts: Readonly<Record<string, Draft>>;
  readonly onDraft: (path: string, change: DraftChange | undefined) => void;
  readonly stale: ReadonlyMap<string, StaleReason>;
  readonly pending: ReadonlyMap<string, RestartTarget>;
  readonly onCommit: (
    changes: readonly ConfigChangeInput[],
    options?: { readonly dryRun?: boolean },
  ) => Promise<ConfigUpdateResult>;
  readonly labels: Labels;
  /** The registration describing a path, if any. */
  readonly fieldOf: (path: string) => ConfigFieldRegistration | undefined;
  readonly text: (value: ConfigFormText | undefined) => string | undefined;
  readonly expanded: ReadonlySet<string>;
  readonly toggleExpanded: (path: string) => void;
  readonly t: Translate;
}

const ConfigShellContext = createContext<ConfigShell | undefined>(undefined);

export const ConfigShellProvider: Provider<ConfigShell | undefined> =
  ConfigShellContext.Provider;

export function useConfigShell(): ConfigShell {
  const shell = useContext(ConfigShellContext);
  if (!shell)
    throw new Error(
      'Application configuration blocks render only inside the configuration page.',
    );
  return shell;
}

/** Resolves registered display text: literal text as is, a key through the translations of its namespace. */
export function formText(
  value: ConfigFormText | undefined,
  t: Translate,
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return value;
  return t(value.key, {
    ns: value.ns,
    ...(value.defaultValue !== undefined
      ? { defaultValue: value.defaultValue }
      : {}),
  });
}
