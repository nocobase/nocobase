import { ClientApplicationContext } from '@nocobase/app-client';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import { useContext, useSyncExternalStore, type ComponentType } from 'react';

/** What the picker hands a condition type's parameter editor. */
export interface UserScopeParamsEditorProps<TParams = unknown> {
  readonly value: TParams;
  readonly onChange: (value: TParams) => void;
  readonly disabled?: boolean;
  /** Why the server refused this condition, already translated, for the editor to show beside its fields. */
  readonly error?: string;
  /** The accessible name of the condition, such as "Condition 2: Users with a role". */
  readonly label: string;
}

/**
 * A condition type the picker offers, matched by `key` to the type the server resolves (`userScopeServiceToken`).
 * Register one in a client service provider's `boot()`:
 *
 * ```ts
 * this.app.container.resolve(userScopeTypesToken).add({
 *   key: 'department',
 *   title: 'Department members',
 *   titleI18nKey: 'userScope.department',
 *   titleI18nNs: '@acme/app-plugin-departments',
 *   defaultParams: () => ({ departmentIds: [] }),
 *   isComplete: (params) => params.departmentIds.length > 0,
 *   Editor: DepartmentEditor,
 * });
 * ```
 */
export interface UserScopeTypeDefinition<TParams = unknown> {
  readonly key: string;
  /** The readable English fallback for the title. */
  readonly title: string;
  readonly titleI18nKey?: string;
  readonly titleI18nNs?: string;
  /** Lower first in the Add condition menu; defaults to 0. The built-in types use -20 and -10. */
  readonly order?: number;
  /** The parameters of a newly added condition. */
  readonly defaultParams: () => TParams;
  /** False while the condition is not ready to resolve, such as before anything is chosen; it is then left out of the preview. */
  readonly isComplete?: (params: TParams) => boolean;
  readonly Editor: ComponentType<UserScopeParamsEditorProps<TParams>>;
}

/** The condition types the picker offers, in `order`, then registration order. */
export class UserScopeTypeRegistry {
  private readonly entries = new Map<string, UserScopeTypeDefinition>();
  private readonly listeners = new Set<() => void>();
  private snapshot: readonly UserScopeTypeDefinition[] = [];

  /** Registers a type and returns a function that removes it; a second type with the same key is refused. */
  public add<TParams>(
    definition: UserScopeTypeDefinition<TParams>,
  ): () => void {
    if (!definition.key) throw new TypeError('A user scope type needs a key.');
    if (this.entries.has(definition.key))
      throw new Error(
        `User scope type "${definition.key}" is already registered.`,
      );
    const entry = Object.freeze({
      ...definition,
    }) as unknown as UserScopeTypeDefinition;
    this.entries.set(definition.key, entry);
    this.changed();
    return () => {
      if (this.entries.get(definition.key) !== entry) return;
      this.entries.delete(definition.key);
      this.changed();
    };
  }

  public get(key: string): UserScopeTypeDefinition | undefined {
    return this.entries.get(key);
  }

  public list(): readonly UserScopeTypeDefinition[] {
    return this.snapshot;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private changed(): void {
    this.snapshot = [...this.entries.values()]
      .map((entry, index) => ({ entry, index }))
      .sort(
        (left, right) =>
          (left.entry.order ?? 0) - (right.entry.order ?? 0) ||
          left.index - right.index,
      )
      .map(({ entry }) => entry);
    for (const listener of this.listeners) listener();
  }
}

export const userScopeTypesToken: ServiceToken<UserScopeTypeRegistry> =
  createServiceToken<UserScopeTypeRegistry>(
    '@nocobase/app-plugin-users/client/user-scope-types',
  );

const EMPTY = new UserScopeTypeRegistry();

/** The application's registry, or an empty one outside an application that registers the Users client plugin. */
export function useUserScopeTypeRegistry(): UserScopeTypeRegistry {
  const services = useContext(ClientApplicationContext)?.services;
  return services?.has(userScopeTypesToken)
    ? services.resolve(userScopeTypesToken)
    : EMPTY;
}

/** The registered types, re-rendering when one is added or removed. */
export function useUserScopeTypes(): readonly UserScopeTypeDefinition[] {
  const registry = useUserScopeTypeRegistry();
  return useSyncExternalStore(
    (listener) => registry.subscribe(listener),
    () => registry.list(),
  );
}
