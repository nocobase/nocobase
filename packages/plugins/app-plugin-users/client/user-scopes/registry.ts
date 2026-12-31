import { ClientApplicationContext, type ApiClient } from '@nocobase/app-client';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import { useContext, useSyncExternalStore, type ComponentType } from 'react';

import type {
  UserScopeCapabilities,
  UserScopeNeeds,
} from '../../shared/user-scope.js';

/**
 * The kinds of choice the Add people menu tells apart: relative to the person the scope is resolved for, read from
 * the record at hand, and everything else.
 */
export type UserScopeGroupKey = 'subject' | 'fixed' | 'variables';

export interface UserScopeGroup {
  readonly key: UserScopeGroupKey;
  /** Already translated. */
  readonly title: string;
}

export interface UserScopeScene {
  readonly subject: boolean;
  /**
   * What the host calls the person conditions are relative to, already translated and as it reads inside a sentence,
   * such as "applicant". A general word is used without it.
   */
  readonly subjectLabel?: string;
  readonly variables: boolean;
  /**
   * The groups of the Add people menu, in order. A group without choices is not shown, and choices of a group left out
   * are not offered, though saved ones still show and can be edited. Without it the menu is one plain list.
   */
  readonly groups?: readonly UserScopeGroup[];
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

/** What a type's `describe` can read besides its parameters. */
export interface UserScopeDescribeContext {
  /** Translates a key, `ns` included, with `defaultValue` as the fallback. */
  readonly t: (key: string, options: Record<string, unknown>) => string;
  /** What the host calls the person the condition is relative to. */
  readonly subject: string;
  /** The name of a record the parameters refer to by id, through `loadNames`; `undefined` until it is known. */
  readonly name: (id: string) => string | undefined;
}

/**
 * One way the Add people menu offers a type. A type whose parameters have several shapes, such as "this department"
 * and "the applicant's department", offers one per shape, each with its own title, group and first parameters.
 */
export interface UserScopeChoice<TParams = unknown> {
  /** Unique within the type. */
  readonly key: string;
  readonly title: string;
  readonly titleI18nKey?: string;
  readonly titleI18nNs?: string;
  /** Context this choice needs besides the type's own; it also decides the choice's group. */
  readonly requires?: UserScopeCapabilities;
  /** Defaults to the type's. */
  readonly order?: number;
  readonly defaultParams: () => TParams;
  /** Whether valid saved parameters are of this choice's shape, so their card takes its title. */
  readonly matches: (params: TParams) => boolean;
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
  /** The ways the menu offers this type; without them it offers the type itself, once. */
  readonly choices?: readonly UserScopeChoice<TParams>[];
  /** Kept for saved conditions only: they show and can be edited, but the menu never offers the type. */
  readonly retired?: boolean;
  /**
   * Says whom the condition names in full, such as "Leaders of the applicant's department", where a configuration is
   * shown rather than edited. Without it the title is shown.
   */
  readonly describe?: (
    params: TParams,
    context: UserScopeDescribeContext,
  ) => string;
  /** Reads the names `describe` asks for, in one request where the source allows it. */
  readonly loadNames?: (
    api: ApiClient,
    ids: readonly string[],
  ) => Promise<Iterable<readonly [id: string, name: string]>>;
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
