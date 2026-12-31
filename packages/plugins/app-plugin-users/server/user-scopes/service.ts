import type { RepositoryPolicy } from '@nocobase/db';
import type { UserAdministrationService } from '@nocobase/app-plugin-authentication';
import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';
import { z } from 'zod';

import type {
  UserScopeCapabilities,
  UserScopeNeeds,
  UserScopeTraceStep,
} from '../../shared/user-scope.js';
import type { UserRoleScopeRegistry } from '../tokens.js';

/** One condition of a user scope: a registered type's `key` and that type's parameters. */
export interface UserScopeCondition {
  readonly type: string;
  readonly params?: unknown;
}

const resolvedRoles: unique symbol = Symbol('resolvedRoles');
type RoleCache = Map<string, { available: Set<string>; seen: Set<string> }>;
export interface UserScopeResolveContext {
  readonly [resolvedRoles]?: RoleCache;
  /** The caller's transaction, or the application's connection; read through it and never commit or roll it back. */
  readonly connection: DatabaseConnection;
  /**
   * The person the scope is resolved for, such as whoever starts an approval, when the caller names one. A type that
   * names people relative to someone, such as "my department's leaders", reads it, and refuses to resolve without it
   * by throwing `UserScopeError('USER_SCOPE_SUBJECT_REQUIRED', …)`.
   */
  readonly subjectId?: string;
  /** Read-only values supplied by the host, never by the preview request. */
  readonly variables?: Readonly<Record<string, unknown>>;
}

/** The people a condition names, and how it reached them, for a type whose answer is not obvious from its parameters. */
export interface UserScopeResolution {
  readonly userIds: readonly string[];
  /** From the person the scope is resolved for to the people found; neither end is a step of its own. */
  readonly trace: readonly UserScopeTraceStep[];
}

/**
 * A way to name people, such as "these users", "everyone with this role" or, registered by the plugin that owns the
 * data, "everyone in this department". `params` validates and normalizes a condition's parameters before `resolve` is
 * called; `resolve` answers user ids in its own meaningful order and may include disabled accounts, which the service
 * drops. A type that works its people out in steps, such as walking up a department tree, may answer a
 * `UserScopeResolution` to say how it got there. Refuse a parameter that names something that no longer exists by throwing
 * `UserScopeError('USER_SCOPE_REFERENCE_NOT_FOUND', …)` rather than answering nobody.
 */
export interface UserScopeDeclaration<TParams = unknown> {
  /** Unique, such as `users`, `role` or `department`; stored in configurations, so never renamed. */
  readonly key: string;
  /** A readable English fallback for the title. */
  readonly title: string;
  readonly titleI18nKey?: string;
  readonly titleI18nNs?: string;
  readonly params: z.ZodType<TParams>;
  needs?(params: TParams): UserScopeNeeds;
}

/** A declared type that can also be resolved. */
export interface UserScopeType<
  TParams = unknown,
> extends UserScopeDeclaration<TParams> {
  resolve(
    params: TParams,
    context: UserScopeResolveContext,
  ): Promise<readonly string[] | UserScopeResolution>;
}

/** What `list()` tells a caller about a registered type. */
export interface UserScopeTypeInfo {
  readonly key: string;
  readonly title: string;
  readonly titleI18nKey?: string;
  readonly titleI18nNs?: string;
}

export interface UserScopeResolveOptions {
  readonly policy?: RepositoryPolicy;
  /** Resolve inside this transaction, for example the one that starts an approval. */
  readonly connection?: DatabaseConnection;
  /** The person the scope is resolved for, such as whoever starts the approval; see `UserScopeResolveContext`. */
  readonly subjectId?: string;
  /** Read-only values supplied by the host, never by the preview request. */
  readonly variables?: Readonly<Record<string, unknown>>;
}

/** What each condition contributed to a resolved scope. */
export interface ExplainedUserScope {
  readonly userIds: readonly string[];
  /** One entry per condition, in order: the enabled people it names, and its trace when its type gives one. */
  readonly conditions: readonly {
    readonly userIds: readonly string[];
    readonly trace?: readonly UserScopeTraceStep[];
  }[];
}

/** Knows which condition types exist and what parameters they take, without reading any people. */
export interface UserScopeValidator {
  has(key: string): boolean;
  list(): readonly UserScopeTypeInfo[];
  /** Check parameters and available context without resolving people or reading the database. */
  validate(
    conditions: readonly UserScopeCondition[],
    available?: UserScopeCapabilities,
  ): readonly UserScopeNeeds[];
}

export interface UserScopeService extends UserScopeValidator {
  /** Registers a condition type and returns what removes it; a second type with the same key is refused. */
  register<TParams>(type: UserScopeType<TParams>): () => void;
  /**
   * The enabled people the conditions name, without duplicates, ordered by where each person first appears: the first
   * condition's people in its own order, then the people only the second one adds, and so on. Throws a
   * `UserScopeError` naming the condition for an unregistered type, invalid parameters or a reference that no longer
   * exists.
   */
  resolve(
    conditions: readonly UserScopeCondition[],
    options?: UserScopeResolveOptions,
  ): Promise<string[]>;
  /**
   * `resolve()`, with what each condition contributed and how. A trace is not filtered by `policy`: it can say that a
   * department has a leader the policy hides, so whoever shows it to a restricted viewer leaves it out.
   */
  explain(
    conditions: readonly UserScopeCondition[],
    options?: UserScopeResolveOptions,
  ): Promise<ExplainedUserScope>;
}

export type UserScopeErrorCode =
  | 'USER_SCOPE_TYPE_NOT_FOUND'
  | 'INVALID_USER_SCOPE_PARAMS'
  | 'USER_SCOPE_REFERENCE_NOT_FOUND'
  | 'USER_SCOPE_SUBJECT_REQUIRED'
  | 'USER_SCOPE_VARIABLES_REQUIRED';

/** A condition the service cannot resolve. `index` is the condition's position, `field` its offending parameter. */
export class UserScopeError extends Error {
  constructor(
    readonly code: UserScopeErrorCode,
    message: string,
    readonly details: { readonly index?: number; readonly field?: string } = {},
  ) {
    super(message);
    this.name = 'UserScopeError';
  }

  get index(): number | undefined {
    return this.details.index;
  }

  get field(): string | undefined {
    return this.details.field;
  }
}

/** The keys of the types this plugin registers itself. */
export const BUILT_IN_USER_SCOPE_TYPES: {
  readonly users: 'users';
  readonly role: 'role';
} = Object.freeze({ users: 'users', role: 'role' });

const ACCOUNT_PAGE_SIZE = 100;
const KEY_PATTERN = /^[A-Za-z][\w.-]{0,63}$/u;

const UsersParams = z.strictObject({
  userIds: z.array(z.string().min(1)).min(1).max(500),
});

const RoleParams = z
  .strictObject({
    /** The role scope, `app` for the application's permission sets. */
    scope: z.string().min(1),
    roles: z.array(z.string().min(1)).min(1).max(100),
    /**
     * Whether the condition may name several roles. Settings saved before the flag existed leave it out and keep
     * however many roles they hold; only an explicit `false` limits the condition to one.
     */
    multiple: z.boolean().optional(),
  })
  .refine((params) => params.multiple !== false || params.roles.length === 1, {
    path: ['roles'],
    message: 'Choose one role, or set `multiple` to choose several.',
  })
  .transform((params) => ({ ...params, roles: [...new Set(params.roles)] }));

/** Checks the entire list, so that nothing runs before every condition is known to be valid. */
function prepare<T extends UserScopeDeclaration<never>>(
  types: ReadonlyMap<string, T>,
  conditions: readonly UserScopeCondition[],
  available: UserScopeCapabilities = {},
): { type: T; params: never; needs: UserScopeNeeds }[] {
  return conditions.map((condition, index) => {
    const type = types.get(condition.type);
    if (!type)
      throw new UserScopeError(
        'USER_SCOPE_TYPE_NOT_FOUND',
        `User scope type "${condition.type}" is not registered.`,
        { index, field: 'type' },
      );
    const result = type.params.safeParse(condition.params ?? {});
    if (!result.success) {
      const issue = result.error.issues[0];
      const path = issue?.path.map(String).join('.');
      throw new UserScopeError(
        'INVALID_USER_SCOPE_PARAMS',
        `Invalid parameters for user scope type "${type.key}"${
          issue ? `: ${path ? `${path}: ` : ''}${issue.message}` : '.'
        }`,
        { index, field: path ? `params.${path}` : 'params' },
      );
    }
    const needs = type.needs?.(result.data) ?? {};
    if (needs.subject && !available.subject)
      throw new UserScopeError(
        'USER_SCOPE_SUBJECT_REQUIRED',
        'This condition requires a subject.',
        { index, field: 'subjectId' },
      );
    if (needs.variables?.length && !available.variables)
      throw new UserScopeError(
        'USER_SCOPE_VARIABLES_REQUIRED',
        'This condition requires variables.',
        { index, field: 'variables' },
      );
    return { type, params: result.data, needs };
  });
}

/** The read-only half of the service over a set of types. */
export function createUserScopeValidator(
  types: ReadonlyMap<string, UserScopeDeclaration<never>>,
): UserScopeValidator {
  return {
    has: (key) => types.has(key),
    list: () =>
      [...types.values()].map((type) => ({
        key: type.key,
        title: type.title,
        ...(type.titleI18nKey ? { titleI18nKey: type.titleI18nKey } : {}),
        ...(type.titleI18nNs ? { titleI18nNs: type.titleI18nNs } : {}),
      })),
    validate: (conditions, available) =>
      prepare(types, conditions, available).map(({ needs }) => needs),
  };
}

const usersType: UserScopeDeclaration<z.infer<typeof UsersParams>> = {
  key: BUILT_IN_USER_SCOPE_TYPES.users,
  title: 'Specific users',
  titleI18nKey: 'userScopes.types.users',
  titleI18nNs: '@nocobase/app-plugin-users',
  params: UsersParams,
};
const roleType: UserScopeDeclaration<z.infer<typeof RoleParams>> = {
  key: BUILT_IN_USER_SCOPE_TYPES.role,
  title: 'Users with a role',
  titleI18nKey: 'userScopes.types.role',
  titleI18nNs: '@nocobase/app-plugin-users',
  params: RoleParams,
};
/** What this plugin declares for its own types. */
export const BUILT_IN_USER_SCOPE_DECLARATIONS: readonly UserScopeDeclaration<never>[] =
  [
    usersType as UserScopeDeclaration<never>,
    roleType as UserScopeDeclaration<never>,
  ];

export function createUserScopeService(options: {
  readonly database: DatabaseManager;
  readonly users: UserAdministrationService;
  readonly roleScopes: UserRoleScopeRegistry;
}): UserScopeService {
  const types = new Map<string, UserScopeType<never>>();

  const service: UserScopeService = {
    ...createUserScopeValidator(types),
    register(type) {
      if (!KEY_PATTERN.test(type.key))
        throw new TypeError(`Invalid user scope type key: ${type.key}`);
      if (types.has(type.key))
        throw new Error(`User scope type "${type.key}" is already registered.`);
      const entry = Object.freeze({ ...type }) as UserScopeType<never>;
      types.set(type.key, entry);
      return () => {
        if (types.get(type.key) === entry) types.delete(type.key);
      };
    },
    async resolve(conditions, resolveOptions) {
      return [...(await service.explain(conditions, resolveOptions)).userIds];
    },
    async explain(conditions, resolveOptions = {}) {
      const parsed = prepare(types, conditions, {
        subject: Boolean(resolveOptions.subjectId),
        variables: Boolean(resolveOptions.variables),
      });
      const connection =
        resolveOptions.connection ?? options.database.connection();
      const cache: RoleCache = new Map();
      const ordered = new Set<string>();
      const answers: UserScopeResolution[] = [];
      for (const [index, { type, params }] of parsed.entries()) {
        let answer: readonly string[] | UserScopeResolution;
        try {
          answer = await type.resolve(params, {
            [resolvedRoles]: cache,
            variables: resolveOptions.variables,
            connection,
            ...(resolveOptions.subjectId
              ? { subjectId: resolveOptions.subjectId }
              : {}),
          });
        } catch (error) {
          if (error instanceof UserScopeError && error.index === undefined)
            throw new UserScopeError(error.code, error.message, {
              ...error.details,
              index,
            });
          throw error;
        }
        const resolution =
          'userIds' in answer ? answer : { userIds: answer, trace: [] };
        answers.push(resolution);
        for (const id of resolution.userIds) ordered.add(String(id));
      }
      const enabled = await enabledPeople(
        options.users.withConnection(connection),
        [...ordered],
        resolveOptions.policy,
      );
      const people = (ids: Iterable<string>) =>
        [...ids].filter((id) => enabled.has(id));
      return {
        userIds: people(ordered),
        conditions: answers.map(({ userIds, trace }) => ({
          userIds: people(new Set(userIds.map(String))),
          ...(trace.length ? { trace } : {}),
        })),
      };
    },
  };

  service.register<z.infer<typeof UsersParams>>({
    ...usersType,
    // Removed and disabled accounts drop out with every other disabled one: a person leaving does not break the
    // configurations that name them.
    resolve: (params) => Promise.resolve(params.userIds),
  });
  service.register<z.infer<typeof RoleParams>>({
    ...roleType,
    async resolve(params, { connection, [resolvedRoles]: cache }) {
      const scope = options.roleScopes.get(params.scope);
      if (!scope)
        throw new UserScopeError(
          'USER_SCOPE_REFERENCE_NOT_FOUND',
          `Role scope "${params.scope}" does not exist.`,
          { field: 'params.scope' },
        );
      let state = cache?.get(params.scope);
      if (!state) {
        state = {
          available: new Set(
            (await scope.options(connection)).map((option) => option.value),
          ),
          seen: new Set(),
        };
        cache?.set(params.scope, state);
      }
      const { available, seen } = state;
      const missing = params.roles.findIndex((role) => !available.has(role));
      if (missing >= 0)
        throw new UserScopeError(
          'USER_SCOPE_REFERENCE_NOT_FOUND',
          `Role "${params.roles[missing]}" no longer exists.`,
          { field: `params.roles.${missing}` },
        );
      const ids: string[] = [];
      // Appended one by one: a large role would exceed the engine's argument limit as spread arguments.
      for (const role of params.roles) {
        if (seen.has(role)) continue;
        seen.add(role);
        for (const id of await scope.findUserIds(role, connection))
          ids.push(id);
      }
      return ids;
    },
  });

  return service;
}

/** The enabled people among `ids`, one page per batch rather than one query per account. */
async function enabledPeople(
  users: UserAdministrationService,
  ids: readonly string[],
  policy?: RepositoryPolicy,
): Promise<Set<string>> {
  const enabled = new Set<string>();
  for (let start = 0; start < ids.length; start += ACCOUNT_PAGE_SIZE) {
    const page = await users.list(
      {
        userIds: ids.slice(start, start + ACCOUNT_PAGE_SIZE),
        status: 'enabled',
        kind: 'person',
        pageSize: ACCOUNT_PAGE_SIZE,
      },
      policy,
    );
    for (const user of page.items) enabled.add(user.id);
  }
  return enabled;
}
