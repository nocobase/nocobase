import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';

import type { ConfigItem } from './api.js';
import { CONFIG_NAMESPACE } from './namespace.js';

export { CONFIG_NAMESPACE };

export type Translate = ReturnType<typeof useTranslation>['t'];

export function useConfigTranslation(): ReturnType<typeof useTranslation> {
  return useTranslation(CONFIG_NAMESPACE);
}

/** What the server sends in place of a secret. */
export const REDACTED = '[redacted]';

/** A value as the page shows it; a secret never shows what it is. */
export function formatValue(
  value: unknown,
  secret: boolean,
  t: Translate,
): string {
  if (secret || value === REDACTED) return '••••••••';
  if (value === undefined || value === null || value === '')
    return t('item.empty');
  if (typeof value === 'boolean') return value ? t('item.on') : t('item.off');
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

/** How the page names a setting: its registered title, otherwise its path, and its description when it has one. */
export interface Labels {
  title(path: string): string;
  description(path: string): string | undefined;
}

/** Labels that show only paths, for a dialog rendered without the page's registrations. */
export const PATH_LABELS: Labels = {
  title: (path) => path,
  description: () => undefined,
};

/** Where the value without the store comes from: the deployment file's name or the built-in default. */
export function baseSourceText(item: ConfigItem, t: Translate): string {
  return item.baseSource?.source === 'deployment'
    ? item.baseSource.sourceName
    : t('item.builtIn');
}

/**
 * The value a store write replaces, which an editor starts from: while an environment variable hides the store, the
 * stored value (or, with none stored, the value without the store); otherwise the value after a restart while one is
 * waiting, else the running one.
 */
export function currentValue(item: ConfigItem): unknown {
  if (item.shadowedBy !== undefined)
    return item.storeValue !== undefined ? item.storeValue : item.baseValue;
  return item.pendingValue !== undefined ? item.pendingValue : item.value;
}

/** The CLI command that does what the row shows: write the store, or explain where the value comes from. */
export function cliCommand(item: ConfigItem): string {
  return item.actions.includes('set')
    ? `nocobase config set ${item.path}=<value> --target store`
    : `nocobase config get ${item.path} --explain`;
}

export function formatTime(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
}

export interface Loaded<T> {
  readonly data: T | undefined;
  readonly error: unknown;
  readonly loading: boolean;
  /** The last answer was a failure: stays true through a retry until one succeeds, so stale data is never trusted. */
  readonly failed: boolean;
  readonly reload: () => void;
}

/** Loads with `load` on mount and on `reload`; a reload keeps the previous answer on screen until the new one arrives. */
export function useLoad<T>(load: () => Promise<T>): Loaded<T> {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{
    readonly tick: number;
    readonly data?: T;
    readonly error?: unknown;
  }>({ tick: -1 });
  const fetchLatest = useEffectEvent(() => load());
  useEffect(() => {
    let active = true;
    fetchLatest().then(
      (data) => {
        if (active) setState({ tick, data });
      },
      (error: unknown) => {
        if (active)
          setState((previous) => ({
            tick,
            data: previous.data,
            error: error ?? new Error('Request failed.'),
          }));
      },
    );
    return () => {
      active = false;
    };
  }, [tick]);
  const reload = useCallback(() => setTick((value) => value + 1), []);
  return {
    data: state.data,
    error: state.tick === tick ? state.error : undefined,
    loading: state.tick !== tick,
    failed: state.error !== undefined,
    reload,
  };
}
