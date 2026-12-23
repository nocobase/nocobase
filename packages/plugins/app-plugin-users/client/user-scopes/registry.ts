import { ClientApplicationContext } from '@nocobase/app-client';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import { useContext, useSyncExternalStore, type ComponentType } from 'react';

import type {
  UserScopeCapabilities,
  UserScopeNeeds,
} from '../../shared/user-scope.js';

export interface UserScopeScene {
  readonly subject: boolean;
  readonly variables: boolean;
  readonly types?: readonly string[];
  readonly fields: readonly {
    readonly path: string;
    readonly title: string;
    readonly type: string;
    readonly target?: string;
    readonly multiple?: boolean;
  }[];
}

/** What the picker hands a condition type's parameter editor. */
export interface UserScopeParamsEditorProps<TParams = unknown> {
  readonly scene: UserScopeScene;
  readonly value: TParams;
  readonly onChange: (value: TParams) => void;
  readonly disabled?: boolean;
  /**
   * Why this condition cannot resolve, already translated. The picker shows it below the editor; mark the fields
   * invalid with it (`aria-invalid`) and point them at the message with `aria-describedby={errorId}`.
   */
  readonly error?: string;
  /** The id of the message the picker shows while there is an `error`. */
  readonly errorId?: string;
  /** The accessible name of the condition, such as "2. Users with a role". */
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
 *   validate: (params): params is { departmentIds: string[] } => isStringArray((params as any)?.departmentIds),
 *   isComplete: (params) => params.departmentIds.length > 0,
 *   Editor: DepartmentEditor,
 * });
 * ```
 */
export interface UserScopeTypeDefinition<TParams = unknown> {
  /** Minimum context required to offer this type before it has parameters. */
  readonly requires?: UserScopeCapabilities;
  /** Only offer this type when the host names it in scene.types. */
  readonly explicitOnly?: boolean;
  readonly needs?: (params: TParams) => UserScopeNeeds;
  readonly key: string;
  /** The readable English fallback for the title. */
  readonly title: string;
  readonly titleI18nKey?: string;
  readonly titleI18nNs?: string;
  /** Lower first in the Add people menu; defaults to 0. The built-in types use -20 and -10. */
  readonly order?: number;
  /** The parameters of a newly added condition. */
  readonly defaultParams: () => TParams;
  /**
   * Whether saved parameters have this type's shape. A stored configuration can be edited or outdated, so the picker
   * calls this before `isComplete` and the editor; parameters it rejects are shown as invalid, with Reset and Remove,
   * instead of reaching the editor.
   */
  readonly validate?: (params: unknown) => params is TParams;
  /**
   * False while the condition is not ready to resolve, such as before anything is chosen. The server refuses such a
   * condition, so the picker marks it and previews nothing until it is completed or removed.
   */
  readonly isComplete?: (params: TParams) => boolean;
  /** Give a `lazy()` component to keep the editor out of the application's first download; the picker waits for it. */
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
