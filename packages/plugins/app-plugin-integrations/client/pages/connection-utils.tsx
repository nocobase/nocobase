import { ApiClientError, usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { INTEGRATIONS_NS } from '../constants.js';
import type { IntegrationFormDefinition } from '../registry.js';
import type {
  ConnectionCapabilityView,
  ConnectionView,
  IntegrationView,
} from '../types.js';

// What the integrations pages share beside their components.

export type T = (key: string, options?: Record<string, unknown>) => string;

export function reasonOf(error: unknown): string | undefined {
  return error instanceof ApiClientError ? error.reason : undefined;
}

export function statusOf(error: unknown): number | undefined {
  return error instanceof ApiClientError ? error.status : undefined;
}

/** A time in the interface's language, not the browser's. */
export function formatTime(value: string | null, locale: string): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
}

/**
 * What the list shows of a connection's state: one never checked is not called working, and one of an integration with
 * nothing to test is configured once it is saved and enabled.
 */
export type DisplayState =
  'disabled' | 'unchecked' | 'configured' | 'ok' | 'error';

export function displayStateOf(
  connection: Pick<ConnectionView, 'enabled' | 'state' | 'checkedAt'>,
  testable = true,
): DisplayState {
  if (!connection.enabled) return 'disabled';
  if (!testable) return 'configured';
  if (connection.state === 'error') return 'error';
  if (connection.state === 'ok' && connection.checkedAt) return 'ok';
  return 'unchecked';
}

/**
 * The account a connection is signed in as, from the identity its last successful test returned: the bot's or user's
 * name or login, and the workspace it belongs to when the integration has one.
 */
export function accountOf(
  connection: ConnectionView,
  form: IntegrationFormDefinition | undefined,
  t: T,
): string | null {
  // The integration knows best what its identity is and where it lives; the guess below is for one that does not say.
  if (form?.describeIdentity)
    return form.describeIdentity(connection, (key, options) =>
      t(key, {
        ...options,
        ns: form.title?.ns ?? form.account?.ns ?? INTEGRATIONS_NS,
      }),
    );
  const identity = connection.identity ?? {};
  const pick = (...keys: string[]) => {
    for (const key of keys) {
      const value = identity[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
    return null;
  };
  const parts = [
    pick('name', 'login', 'email', 'userId'),
    pick('teamName', 'workspace', 'tenantName'),
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(' · ') : null;
}

/** What an integration calls the identity its connections sign in as: Account unless its form names it. */
export function accountLabel(
  form: IntegrationFormDefinition | undefined,
  t: T,
): string {
  return form?.account
    ? t(form.account.key, { ns: form.account.ns })
    : t('columns.account');
}

/** How the page names a connection: its integration, and the account it signs in as once a check has read it. */
export function labelOf(
  connection: ConnectionView,
  integrationTitle: string,
  form: IntegrationFormDefinition | undefined,
  t: T,
): string {
  const account = accountOf(connection, form, t);
  return account ? `${integrationTitle} · ${account}` : integrationTitle;
}

/** What `useLoad` answers: the last data or error, and a way to load again. */
export interface Loaded<TData> {
  readonly data?: TData;
  readonly error?: unknown;
  readonly reload: () => void;
}

export function useLoad<TData>(load: () => Promise<TData>): Loaded<TData> {
  const [state, setState] = useState<{
    readonly data?: TData;
    readonly error?: unknown;
  }>({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    load().then(
      (data) => {
        if (active) setState({ data });
      },
      (error: unknown) => {
        if (active) setState({ error });
      },
    );
    return () => {
      active = false;
    };
  }, [load, version]);
  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { ...state, reload };
}

/** The badge, and below it how long a failing connection is paused and how often it failed in a row. */
const PURPOSES = new Set([
  'messaging',
  'issues',
  'pullRequests',
  'code',
  'notifications',
  'mail',
]);

/** A purpose's name: the integration's own where its form gives one (Jira's work items for `issues`), else this plugin's. */
export function purposeLabel(
  t: T,
  purpose: string,
  form: IntegrationFormDefinition | undefined,
): string {
  const own = form?.purposeTitles?.[purpose];
  if (own) return t(own.key, { ns: own.ns });
  return PURPOSES.has(purpose) ? t(`purposes.${purpose}`) : purpose;
}

/**
 * What a connection's tags show: what it is switched on for, where its integration declares capabilities, and otherwise
 * what its integration is for.
 */
export function tagsOf(
  connection: ConnectionView,
  form: IntegrationFormDefinition | undefined,
  declared: readonly ConnectionCapabilityView[] | undefined,
): readonly string[] | undefined {
  return declared && declared.length > 0
    ? connection.capabilities
    : form?.purposes;
}

/** The switched-on capabilities whose last test found a permission missing. */
export function missingOf(connection: ConnectionView): ReadonlySet<string> {
  return new Set(
    connection.capabilities.filter(
      (id) => connection.capabilityChecks?.[id]?.state === 'missing',
    ),
  );
}

/**
 * The header's trail on a connection's page and an integration's connect page: the connections list, then the integration by
 * name in place of the route's generic title. Until the integration is known the route's own trail shows.
 */
export function useIntegrationCrumb(
  listPath: string,
  integrationTitle: string | null,
): void {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const listLabel = t('navigation.integrations');
  const levels = useMemo(
    () =>
      integrationTitle
        ? [{ label: listLabel, to: listPath }, { label: integrationTitle }]
        : null,
    [listLabel, listPath, integrationTitle],
  );
  usePageBreadcrumb(levels);
}

/** The warning before a connection that records depend on is disabled or deleted; null when nothing depends on it. */
export function useUsageWarning(
  form: IntegrationFormDefinition | undefined,
  usage: number | null,
): string | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  if (!usage || !form?.usage) return null;
  return t(form.usage.warning.key, { ns: form.usage.warning.ns, count: usage });
}

/**
 * The fields of an entry an environment variable sets, by field path relative to the entry, with the variable: the
 * whole key's for a single entry, those under the name for a named one.
 */
export function lockedFieldsOf(
  definition: IntegrationView | undefined,
  name: string | null,
): Readonly<Record<string, string>> {
  const locks = definition?.config?.environmentLocks ?? [];
  const prefix = name === null ? '' : `${name}.`;
  return Object.fromEntries(
    locks
      .filter((lock) => lock.path.startsWith(prefix))
      .map((lock) => [lock.path.slice(prefix.length), lock.variable]),
  );
}

/** An integration's icon, or its initial when it brings none. */
/**
 * An integration's mark inside its square: the SVG its plugin manifest names, shown as an image and never as markup,
 * else the icon its form registers, else the first letter of its title.
 */
export function markOf(
  form: Pick<IntegrationFormDefinition, 'icon'> | undefined,
  title: string,
  svg?: string | null,
): ReactNode {
  if (svg)
    return (
      <img
        alt=''
        className='size-5'
        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
      />
    );
  const Icon = form?.icon;
  return Icon ? <Icon className='size-5' /> : title.slice(0, 1).toUpperCase();
}

/** Save's name: the form's own, else Save for a configuration entry and Save connection for a connection. */
export function saveLabelOf(
  form: IntegrationFormDefinition | undefined,
  definition: IntegrationView | undefined,
  t: T,
): string {
  const save = form?.actions?.save;
  if (save && 'label' in save) return t(save.label.key, { ns: save.label.ns });
  return t(definition?.config ? 'actions.save' : 'actions.saveConnection');
}

/** Delete's name: the form's own, else Delete for a configuration entry and Disconnect for a connection. */
export function removeLabelOf(
  form: IntegrationFormDefinition | undefined,
  definition: IntegrationView | undefined,
  t: T,
): string {
  const remove = form?.actions?.remove;
  if (remove && 'label' in remove)
    return t(remove.label.key, { ns: remove.label.ns });
  return t(definition?.config ? 'actions.remove' : 'actions.delete');
}

const actionKeys = new WeakMap<object, string>();
let nextActionKey = 0;

/** A stable key for a component a form lists among its actions. */
export function actionKeyOf(component: object): string {
  let key = actionKeys.get(component);
  if (key === undefined) {
    nextActionKey += 1;
    key = `action-${nextActionKey}`;
    actionKeys.set(component, key);
  }
  return key;
}
