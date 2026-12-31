import { useTranslation } from '@nocobase/i18n/client';
import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  usePlugins,
  type FoundationPlugins,
  type UsePluginsOptions,
} from '../api.js';
import { FOUNDATION_PACKAGE } from '../../shared/access.js';
import type { FoundationPackageManager } from '../../shared/plugins.js';
import { pluginRows, type PluginRow } from '../model.js';

export interface UsePluginRowsOptions extends UsePluginsOptions {
  /** The language titles and descriptions are picked in; defaults to the interface language. */
  readonly locale?: string;
}

export interface PluginRowsState {
  readonly query: UseQueryResult<FoundationPlugins>;
  /** The plugins in display order, as the plugins page lists them; empty until the list is read. */
  readonly rows: readonly PluginRow[];
  /** The package manager the application's commands start with, once the list is read. */
  readonly packageManager?: FoundationPackageManager;
  /** Whether the application runs from a build, where a plugin is enabled in the source project and redeployed. */
  readonly deployed: boolean;
}

const NO_ROWS: readonly PluginRow[] = [];

/**
 * The plugins page's rows without the page: what another page needs to show a plugin's state or open its
 * `CommandDialog`. It reads the same list as the plugins page and leaves the address alone.
 */
export function usePluginRows(
  options: UsePluginRowsOptions = {},
): PluginRowsState {
  const { i18n } = useTranslation(FOUNDATION_PACKAGE);
  const locale = options.locale ?? i18n.language;
  const query = usePlugins(options);
  const rows = useMemo(
    () => (query.data ? pluginRows(query.data.data, locale) : NO_ROWS),
    [query.data, locale],
  );
  return {
    query,
    rows,
    ...(query.data ? { packageManager: query.data.meta.packageManager } : {}),
    deployed: query.data?.meta.deployed ?? false,
  };
}
