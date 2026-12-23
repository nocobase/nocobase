import {
  apiClientToken,
  ClientApplicationContext,
  type ApiClient,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useContext, useSyncExternalStore } from 'react';

import { USERS_NAMESPACE } from '../namespace.js';
import { useUserScopeTypes, type UserScopeTypeDefinition } from './registry.js';

/**
 * The names `describe` asked for, shared by everything on the page that describes conditions. A name is asked for
 * while rendering and read together with the others of its type afterwards; once nothing on the page describes
 * conditions any more, the names are forgotten, so a renamed record shows its new name on the next page.
 */
class DescribedNames {
  private readonly names = new Map<string, Map<string, string | undefined>>();
  private readonly wanted = new Map<UserScopeTypeDefinition, Set<string>>();
  private readonly listeners = new Set<() => void>();
  private version = 0;

  public constructor(private readonly api: ApiClient) {}

  public readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
      if (!this.listeners.size) this.names.clear();
    };
  };

  public readonly current = (): number => this.version;

  public name(type: UserScopeTypeDefinition, id: string): string | undefined {
    if (!type.loadNames) return undefined;
    let known = this.names.get(type.key);
    if (!known)
      this.names.set(type.key, (known = new Map<string, string | undefined>()));
    if (known.has(id)) return known.get(id);
    known.set(id, undefined);
    if (!this.wanted.size) queueMicrotask(() => this.load());
    const ids = this.wanted.get(type) ?? new Set();
    this.wanted.set(type, ids.add(id));
    return undefined;
  }

  private load(): void {
    const batch = [...this.wanted];
    this.wanted.clear();
    for (const [type, ids] of batch)
      type.loadNames!(this.api, [...ids]).then(
        (found) => {
          const known =
            this.names.get(type.key) ?? new Map<string, string | undefined>();
          this.names.set(type.key, known);
          for (const [id, name] of found) known.set(id, name);
          this.version += 1;
          for (const listener of this.listeners) listener();
        },
        // Without the names the description stays general.
        () => undefined,
      );
  }
}

const stores = new WeakMap<ApiClient, DescribedNames>();
const none = { subscribe: () => () => undefined, current: () => 0 };

function namesOf(api: ApiClient): DescribedNames {
  let store = stores.get(api);
  if (!store) stores.set(api, (store = new DescribedNames(api)));
  return store;
}

/**
 * Says whom a saved condition names, such as "Leaders of the applicant's department", for showing a configuration
 * without editing it. `subjectLabel` is what the host calls the person conditions are relative to. Without `params`,
 * or with parameters the type does not accept, it answers the type's title; for an unregistered type, `undefined`.
 */
export function useUserScopeDescriber(
  subjectLabel?: string,
): (type: string, params?: unknown) => string | undefined {
  const types = useUserScopeTypes();
  const services = useContext(ClientApplicationContext)?.services;
  const store = services?.has(apiClientToken)
    ? namesOf(services.resolve(apiClientToken))
    : undefined;
  const version = useSyncExternalStore(
    (store ?? none).subscribe,
    (store ?? none).current,
  );
  const { t } = useTranslation(USERS_NAMESPACE);
  const subject = subjectLabel ?? t('userScopes.subject');
  return useCallback(
    (key, params) => {
      const type = types.find((entry) => entry.key === key);
      if (!type) return undefined;
      const translate = (name: string, options: Record<string, unknown>) =>
        t(name, options);
      try {
        if (
          params !== undefined &&
          type.describe &&
          (!type.validate || type.validate(params))
        )
          return type.describe(params, {
            t: translate,
            subject,
            name: (id) => store?.name(type, id),
          });
      } catch {
        // Saved parameters of an unexpected shape; the title still says what kind of condition it is.
      }
      return type.titleI18nKey
        ? t(type.titleI18nKey, {
            ns: type.titleI18nNs,
            defaultValue: type.title,
            subject,
          })
        : type.title;
    },
    // A new version means more names are known, so everything described is described again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [types, t, subject, store, version],
  );
}
