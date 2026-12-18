import { isUniqueConstraintViolation } from '@nocobase/db';
import type { AuthContext } from 'better-auth';
import type { Knex } from 'knex';
import type {
  DatabaseConnection,
  FilterBuilder,
  SortBuilder,
  FilterNode,
  RepositoryPolicy,
} from '@nocobase/db';
import type { RealtimeService } from '@nocobase/app-server/realtime';

import { randomUUID } from 'node:crypto';

import type { Auth, UserKind } from './auth.js';

import {
  type DirectoryPerson,
  type PersonName,
  type PersonFilter,
  type PersonPage,
  type ListPeopleInput,
  countPeople,
  listPeople,
  readPeople,
  positiveInteger,
} from './person-directory.js';

export interface AdministratedUser {
  readonly id: string;
  readonly name: string;
  readonly username?: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly disabledAt: Date | null;
  /** `person`, or `service` for a service account. */
  readonly kind: UserKind;
  /** What a service account is for; null for people. */
  readonly description: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ListAdministratedUsersInput {
  readonly page?: number;
  readonly pageSize?: number;
  readonly search?: string;
  readonly status?: 'enabled' | 'disabled';
  readonly userIds?: readonly string[];
  /** Which accounts to list: people (the default), service accounts, or both. */
  readonly kind?: UserKind | 'all';
  /** `createdAt` newest first by default. */
  readonly sort?: 'name' | 'email' | 'createdAt';
  readonly order?: 'asc' | 'desc';
}

export interface CreateServiceAccountInput {
  readonly name: string;
  readonly description?: string | null;
}

export interface UpdateServiceAccountInput {
  readonly name?: string;
  readonly description?: string | null;
}

/** The domain of a service account's address: reserved (RFC 2606), so nothing is ever delivered to it. */
export const SERVICE_ACCOUNT_EMAIL_DOMAIN = 'service.invalid';

export interface AdministratedUserPage {
  readonly items: readonly AdministratedUser[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export interface CreateAdministratedUserInput {
  readonly name: string;
  readonly username?: string;
  readonly email: string;
  readonly password: string;
}

export interface UpdateAdministratedUserInput {
  readonly name?: string;
  readonly username?: string | null;
  readonly email?: string;
}

export interface UserRemoval {
  readonly connection: DatabaseConnection;
  readonly user: Pick<AdministratedUser, 'id' | 'name' | 'kind'>;
  readonly actorId: string;
  readonly locale?: string;
}

/** Runs once per live account under its row lock. Throw to abort the transaction. */
export type UserRemovalHook = (removal: UserRemoval) => Promise<void>;

export interface UserAdministrationService {
  withConnection(connection: DatabaseConnection): UserAdministrationService;
  /** Trusted server reads. Callers must authorize the directory or history operation. */
  findPeopleByIds(
    userIds: readonly string[],
  ): Promise<readonly DirectoryPerson[]>;
  /** History only: IDs and names of people and service accounts, including soft-deleted actors. */
  historicalPersonNames(
    userIds: readonly string[],
  ): Promise<readonly PersonName[]>;
  listPeople(input?: ListPeopleInput): Promise<PersonPage>;
  countPeople(input?: PersonFilter): Promise<number>;
  /** People by default; `kind` lists service accounts instead, or both. */
  list(
    input?: ListAdministratedUsersInput,
    policy?: RepositoryPolicy,
  ): Promise<AdministratedUserPage>;
  get(
    userId: string,
    policy?: RepositoryPolicy,
    kind?: UserKind,
  ): Promise<AdministratedUser | undefined>;
  create(input: CreateAdministratedUserInput): Promise<AdministratedUser>;
  /**
   * Creates a service account: a user of kind `service` with no password and an unroutable address. It can never sign
   * in; it acts only through API keys issued to it, with the roles it is given.
   */
  createServiceAccount(
    input: CreateServiceAccountInput,
  ): Promise<AdministratedUser>;
  /** Renames a service account or changes its description; 404 `USER_NOT_FOUND` for anyone else. */
  updateServiceAccount(
    userId: string,
    input: UpdateServiceAccountInput,
  ): Promise<AdministratedUser>;
  update(
    userId: string,
    input: UpdateAdministratedUserInput,
  ): Promise<AdministratedUser>;
  disable(userId: string, kind?: UserKind): Promise<AdministratedUser>;
  enable(userId: string, kind?: UserKind): Promise<AdministratedUser>;
  resetPassword(userId: string, password: string): Promise<void>;
  /** The password lengths `create` and `resetPassword` accept, for a form to state them before submitting. */
  passwordPolicy?(): Promise<{ minLength: number; maxLength: number }>;
  revokeSessions(userId: string, kind?: UserKind): Promise<void>;
  remove(userId: string, actorId: string, locale?: string): Promise<void>;
  /** Trusted callers authorize every target before submitting this atomic batch. */
  removeMany(
    userIds: readonly string[],
    actorId: string,
    locale?: string,
  ): Promise<void>;
}

export class UserAdministrationError extends Error {
  constructor(
    readonly code:
      | 'USER_NOT_FOUND'
      | 'USER_EMAIL_CONFLICT'
      | 'USER_USERNAME_CONFLICT'
      | 'USER_IDENTITY_CONFLICT'
      | 'INVALID_USERNAME'
      | 'PASSWORD_TOO_SHORT'
      | 'PASSWORD_TOO_LONG'
      | 'SERVICE_ACCOUNT_NO_PASSWORD',
    message: string,
  ) {
    super(message);
    this.name = 'UserAdministrationError';
  }
}

export interface CreateUserAdministrationServiceOptions {
  readonly auth: Auth;
  readonly connection: DatabaseConnection;
  readonly realtime?: RealtimeService;
  readonly beforeRemove?: ReadonlySet<UserRemovalHook>;
}

export function createUserAdministrationService(
  options: CreateUserAdministrationServiceOptions,
): UserAdministrationService {
  return new DefaultUserAdministrationService(options);
}

class DefaultUserAdministrationService implements UserAdministrationService {
  constructor(
    private readonly options: CreateUserAdministrationServiceOptions,
  ) {}

  withConnection(connection: DatabaseConnection): UserAdministrationService {
    return new DefaultUserAdministrationService({
      ...this.options,
      connection,
      auth: this.options.auth.forConnection(connection),
    });
  }

  findPeopleByIds(
    userIds: readonly string[],
  ): Promise<readonly DirectoryPerson[]> {
    return readPeople(this.options.connection, userIds, 'current');
  }

  historicalPersonNames(
    userIds: readonly string[],
  ): Promise<readonly PersonName[]> {
    return readPeople(this.options.connection, userIds, 'history');
  }

  listPeople(input: ListPeopleInput = {}): Promise<PersonPage> {
    return listPeople(this.options.connection, input);
  }

  countPeople(input: PersonFilter = {}): Promise<number> {
    return countPeople(this.options.connection, input);
  }

  async list(
    input: ListAdministratedUsersInput = {},
    policy?: RepositoryPolicy,
  ): Promise<AdministratedUserPage> {
    const page = positiveInteger(input.page, 1);
    const pageSize = Math.min(positiveInteger(input.pageSize, 20), 100);
    if (input.userIds && input.userIds.length === 0) {
      return { items: [], total: 0, page, pageSize };
    }
    // Large membership lists exceed SQL parameter and expression limits. Intersect
    // ordered, policy-visible IDs first and bind only the requested page.
    const uniqueIds = input.userIds && new Set(input.userIds);
    const members = uniqueIds && uniqueIds.size > 500 ? uniqueIds : undefined;
    let userIds = uniqueIds && !members ? [...uniqueIds] : undefined;
    const search = input.search?.trim();
    const kind = input.kind ?? 'person';
    // Read through the Repository rather than the Query API: its `includes`
    // matches the search term as literal text, so `%` and `_` typed into the
    // search box mean themselves instead of acting as SQL wildcards.
    const accounts = this.options.connection.repository('user');
    const users = policy ? accounts.withPolicy(policy) : accounts;
    const condition = (builder: FilterBuilder): FilterNode =>
      builder.and([
        builder.date('deletedAt').empty(),
        ...(kind === 'all' ? [] : [builder.string('kind').eq(kind)]),
        ...(input.status === 'enabled'
          ? [builder.date('disabledAt').empty()]
          : []),
        ...(input.status === 'disabled'
          ? [builder.date('disabledAt').notEmpty()]
          : []),
        ...(userIds ? [builder.string('id').in(userIds)] : []),
        ...(search
          ? [
              builder.or([
                // Explicitly case-insensitive: the default mode follows the database's own comparison, which is
                // case-sensitive on PostgreSQL and not on SQLite or MySQL.
                builder
                  .string('name')
                  .includes(search, { mode: 'insensitive' }),
                builder
                  .string('username')
                  .includes(search, { mode: 'insensitive' }),
                builder
                  .string('email')
                  .includes(search, { mode: 'insensitive' }),
              ]),
            ]
          : []),
      ]);
    // `createdAt` alone is not a total order, so a shared timestamp could
    // drop or repeat a row across pages; `id` breaks the tie.
    const order = (sort: SortBuilder) => [
      input.sort
        ? (input.order ?? (input.sort === 'createdAt' ? 'desc' : 'asc')) ===
          'desc'
          ? sort.field(input.sort).desc()
          : sort.field(input.sort).asc()
        : sort.field('createdAt').desc(),
      sort.field('id').asc(),
    ];
    let total: number;
    let offset = (page - 1) * pageSize;
    if (members) {
      const ordered = await users.findMany({
        filter: condition,
        select: (s) => s.fields('id'),
        sort: order,
      });
      const matches = ordered
        .map((row) => row.id as string)
        .filter((id) => members.has(id));
      total = matches.length;
      userIds = matches.slice(offset, offset + pageSize);
      if (!userIds.length) return { items: [], total, page, pageSize };
      offset = 0;
    } else total = await users.count({ filter: condition });
    const rows = await users.findMany({
      filter: condition,
      select: (select) => select.fields(...userColumns),
      sort: order,
      limit: pageSize,
      offset,
    });
    return {
      items: rows.map((row) => toAdministratedUser(row)),
      total,
      page,
      pageSize,
    };
  }

  async get(
    userId: string,
    policy?: RepositoryPolicy,
    kind?: UserKind,
  ): Promise<AdministratedUser | undefined> {
    if (policy) {
      const row = await this.options.connection
        .repository('user')
        .withPolicy(policy)
        .findOne({
          filter: (f) =>
            f.and([
              f.string('id').eq(userId),
              f.date('deletedAt').empty(),
              ...(kind ? [f.string('kind').eq(kind)] : []),
            ]),
          select: (s) => s.fields(...userColumns),
        });
      return row ? toAdministratedUser(row) : undefined;
    }
    let query = this.options.connection.query
      .selectFrom('user')
      .select(userColumns)
      .where('id', '=', userId)
      .where('deletedAt', 'is', null);
    if (kind) query = query.where('kind', '=', kind);
    const row = await query.executeTakeFirst();
    return row ? toAdministratedUser(row) : undefined;
  }

  private write<T>(
    work: (
      service: DefaultUserAdministrationService,
      context: AuthContext,
    ) => Promise<T>,
  ): Promise<T> {
    return this.options.connection.transaction((connection) =>
      this.options.auth.withTransaction(connection, (auth) =>
        auth.betterAuth((context) =>
          work(
            new DefaultUserAdministrationService({
              ...this.options,
              connection,
            }),
            context,
          ),
        ),
      ),
    );
  }

  async create(
    input: CreateAdministratedUserInput,
  ): Promise<AdministratedUser> {
    return this.write(async (service, context) => {
      validatePassword(input.password, context.password.config);
      const username = optionalUsername(input.username);
      if (username !== undefined)
        await validateUsername(username, context.options);
      const email = normalizedEmail(input.email);
      await service.assertIdentityAvailable({ email, username });
      const user = await context.internalAdapter
        .createUser(
          {
            name: requiredText(input.name, 'User name'),
            username,
            email,
            emailVerified: false,
            disabledAt: null,
          },
          { method: 'admin' },
        )
        .catch(throwIdentityConflict);
      const account = await context.internalAdapter.createAccount({
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: await context.password.hash(input.password),
      });
      if (!account) throw new Error('Credential creation was declined.');
      return (await service.get(user.id))!;
    });
  }

  async createServiceAccount(
    input: CreateServiceAccountInput,
  ): Promise<AdministratedUser> {
    const context = await this.options.auth.administrationContext();
    const user = await context.internalAdapter.createUser(
      {
        name: requiredText(input.name, 'Service account name'),
        email: `${randomUUID()}@${SERVICE_ACCOUNT_EMAIL_DOMAIN}`,
        emailVerified: false,
        disabledAt: null,
        kind: 'service',
        description: optionalText(input.description),
      },
      { method: 'admin' },
    );
    return (await this.get(user.id))!;
  }

  async updateServiceAccount(
    userId: string,
    input: UpdateServiceAccountInput,
  ): Promise<AdministratedUser> {
    return this.write(async (service, context) => {
      const current = await service.requireUser(userId);
      if (current.kind !== 'service')
        throw new UserAdministrationError(
          'USER_NOT_FOUND',
          `Unknown service account: ${userId}`,
        );
      await context.internalAdapter.updateUser(userId, {
        ...(input.name === undefined
          ? {}
          : { name: requiredText(input.name, 'Service account name') }),
        ...(input.description === undefined
          ? {}
          : { description: optionalText(input.description) }),
      });
      return (await service.get(userId))!;
    });
  }

  async update(
    userId: string,
    input: UpdateAdministratedUserInput,
  ): Promise<AdministratedUser> {
    return this.write(async (service, context) => {
      const currentUser = await service.requireUser(userId, 'person');
      const requestedUsername =
        input.username === undefined
          ? undefined
          : (optionalUsername(input.username ?? undefined) ?? null);
      const username =
        requestedUsername === currentUser.username
          ? undefined
          : requestedUsername;
      if (username) await validateUsername(username, context.options);
      const email =
        input.email === undefined ? undefined : normalizedEmail(input.email);
      await service.assertIdentityAvailable(
        {
          ...(email === undefined ? {} : { email }),
          ...(username == null ? {} : { username }),
        },
        userId,
      );
      try {
        await context.internalAdapter.updateUser(userId, {
          ...(input.name === undefined
            ? {}
            : { name: requiredText(input.name, 'User name') }),
          ...(input.username === undefined ? {} : { username }),
          // A new address has not been verified by its owner.
          ...(email === undefined || email === currentUser.email
            ? {}
            : { email, emailVerified: false }),
        });
      } catch (error) {
        throwIdentityConflict(error);
      }
      return (await service.get(userId))!;
    });
  }

  async disable(userId: string, kind?: UserKind): Promise<AdministratedUser> {
    return this.write(async (service, context) => {
      await service.requireUser(userId, kind);
      const now = new Date();
      // `lastDisabledAt` survives enabling, so a reset link sent before now never works again, wherever it is kept.
      await context.internalAdapter.updateUser(userId, {
        disabledAt: now,
        lastDisabledAt: now,
      });
      await service.endSessions(context, userId);
      await deletePendingVerifications(context, userId);
      return (await service.get(userId))!;
    });
  }

  async enable(userId: string, kind?: UserKind): Promise<AdministratedUser> {
    return this.write(async (service, context) => {
      await service.requireUser(userId, kind);
      await context.internalAdapter.updateUser(userId, { disabledAt: null });
      return (await service.get(userId))!;
    });
  }

  async passwordPolicy(): Promise<{ minLength: number; maxLength: number }> {
    const { config } = (await this.options.auth.administrationContext())
      .password;
    return {
      minLength: config.minPasswordLength,
      maxLength: config.maxPasswordLength,
    };
  }

  async resetPassword(userId: string, password: string): Promise<void> {
    return this.write(async (service, context) => {
      const user = await service.requireUser(userId);
      if (user.kind === 'service')
        throw new UserAdministrationError(
          'SERVICE_ACCOUNT_NO_PASSWORD',
          'A service account has no password; it signs in only with API keys.',
        );
      validatePassword(password, context.password.config);
      const hash = await context.password.hash(password);
      const account =
        await context.internalAdapter.findCredentialAccount(userId);
      if (account) {
        await context.internalAdapter.updatePassword(userId, hash);
      } else {
        await context.internalAdapter.linkAccount({
          accountId: userId,
          providerId: 'credential',
          userId,
          password: hash,
        });
      }
      await service.endSessions(context, userId);
      // A reset link sent before the administrator set this password must not override it.
      await deletePendingVerifications(context, userId);
    });
  }

  async revokeSessions(userId: string, kind?: UserKind): Promise<void> {
    return this.write(async (service, context) => {
      await service.requireUser(userId, kind);
      await service.endSessions(context, userId);
    });
  }

  private async endSessions(context: AuthContext, userId: string) {
    await context.internalAdapter.deleteUserSessions(userId);
    this.options.connection.afterCommit(async () => {
      await this.options.realtime?.disconnectUser(userId);
    });
  }

  remove(userId: string, actorId: string, locale?: string): Promise<void> {
    return this.removeMany([userId], actorId, locale);
  }

  async removeMany(
    userIds: readonly string[],
    actorId: string,
    locale?: string,
  ): Promise<void> {
    const ids = [...new Set(userIds)].sort();
    if (!ids.length) return;
    if (ids.includes(actorId))
      throw new TypeError('You cannot delete your own account.');
    // A savepoint when called by user management. Better Auth and realtime
    // effects wait for the outer commit, including when a later target fails.
    await this.options.connection.transaction((connection) =>
      this.options.auth.withTransaction(connection, async (auth) => {
        // Take all account locks before a hook can acquire a shared resource
        // that a concurrent single-account removal also needs.
        for (const id of ids) await auth.lockUser(id);
        for (const id of ids) {
          const row = await connection.query
            .selectFrom('user')
            .select(['id', 'name', 'kind', 'deletedAt'])
            .where('id', '=', id)
            .executeTakeFirst<UserRemoval['user'] & { deletedAt: unknown }>();
          if (!row) continue;
          if (row.id === actorId)
            throw new TypeError('You cannot delete your own account.');
          if (row.deletedAt == null) {
            const user = { id: row.id, name: row.name, kind: row.kind };
            for (const hook of this.options.beforeRemove ?? [])
              await hook({ connection, user, actorId, locale });
            const now = new Date();
            const updated = await auth.betterAuth(({ internalAdapter }) =>
              internalAdapter.updateUser<Record<string, unknown>>(row.id, {
                disabledAt: now,
                deletedAt: now,
                deletedBy: actorId,
              }),
            );
            if (!updated || updated.deletedAt == null)
              throw new Error('User deletion was declined.');
          }
          // Retry interrupted cleanup without repeating the removal hooks.
          await auth.betterAuth(({ internalAdapter }) =>
            internalAdapter.deleteUserSessions(row.id),
          );
          await connection.query
            .deleteFrom('account')
            .where('userId', '=', row.id)
            .execute();
          await auth.betterAuth(async (context) => {
            await deletePendingVerifications(context, row.id);
            await deletePluginCredentials(context, row.id);
          });
          connection.afterCommit(async () => {
            await this.options.realtime?.disconnectUser(row.id);
          });
        }
      }),
    );
  }

  private async requireUser(
    userId: string,
    kind?: UserKind,
  ): Promise<AdministratedUser> {
    const user = await this.get(userId, undefined, kind);
    if (!user) {
      throw new UserAdministrationError(
        'USER_NOT_FOUND',
        `Unknown user: ${userId}`,
      );
    }
    return user;
  }

  private async assertIdentityAvailable(
    identity: { readonly email?: string; readonly username?: string },
    excludeUserId?: string,
  ): Promise<void> {
    for (const [field, value, code, message] of [
      [
        'email',
        identity.email,
        'USER_EMAIL_CONFLICT',
        'A user with this email already exists',
      ],
      [
        'username',
        identity.username,
        'USER_USERNAME_CONFLICT',
        'A user with this username already exists',
      ],
    ] as const) {
      if (value === undefined) continue;
      let query = this.options.connection.query
        .selectFrom('user')
        .select('id')
        .where((eb) => eb(eb.fn.lower(field), '=', eb.fn.lower(eb.val(value))));
      if (excludeUserId !== undefined) {
        query = query.where('id', '<>', excludeUserId);
      }
      if (await query.executeTakeFirst()) {
        throw new UserAdministrationError(code, message);
      }
    }
  }
}

/**
 * Deletes the stored verification links of a user, such as unused password reset links. Links kept in a shared cache
 * (secondary storage) cannot be found by user; they expire by themselves, and password reset refuses a disabled or
 * deleted account and any link older than the current password.
 */
interface CredentialStore {
  readonly adapter: {
    deleteMany(input: {
      model: string;
      where: { field: string; value: string }[];
    }): Promise<unknown>;
  };
  readonly tables?: Readonly<
    Record<string, { readonly fields: Readonly<Record<string, unknown>> }>
  >;
}

async function deletePendingVerifications(
  context: CredentialStore,
  userId: string,
): Promise<void> {
  // Absent from the schema while verifications live only in secondary storage.
  if (!context.tables?.verification) return;
  await context.adapter.deleteMany({
    model: 'verification',
    where: [{ field: 'value', value: userId }],
  });
}

/** Better Auth plugin rows that let an account sign in, for the plugins the application enabled. */
const PLUGIN_CREDENTIAL_MODELS = ['passkey', 'twoFactor', 'deviceCode'];

async function deletePluginCredentials(
  context: CredentialStore,
  userId: string,
): Promise<void> {
  for (const model of PLUGIN_CREDENTIAL_MODELS) {
    const table = context.tables?.[model];
    if (!table || !('userId' in table.fields)) continue;
    await context.adapter.deleteMany({
      model,
      where: [{ field: 'userId', value: userId }],
    });
  }
}

const userColumns = [
  'id',
  'name',
  'username',
  'email',
  'emailVerified',
  'disabledAt',
  'kind',
  'description',
  'createdAt',
  'updatedAt',
] as const;

function toAdministratedUser(row: Record<string, unknown>): AdministratedUser {
  return {
    id: scalarString(row.id, 'user ID'),
    name: scalarString(row.name, 'user name'),
    ...(row.username == null
      ? {}
      : { username: scalarString(row.username, 'username') }),
    email: scalarString(row.email, 'user email'),
    emailVerified: Boolean(row.emailVerified),
    disabledAt:
      row.disabledAt == null ? null : dateValue(row.disabledAt, 'disabledAt'),
    kind: row.kind === 'service' ? 'service' : 'person',
    description:
      typeof row.description === 'string' && row.description
        ? row.description
        : null,
    createdAt: dateValue(row.createdAt, 'createdAt'),
    updatedAt: dateValue(row.updatedAt, 'updatedAt'),
  };
}

function scalarString(value: unknown, label: string): string {
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }
  throw new Error(`Invalid ${label}`);
}

function dateValue(value: unknown, label: string): Date {
  if (value instanceof Date) return value;
  const numericString =
    typeof value === 'string' && /^-?\d+(?:\.\d+)?$/u.test(value.trim())
      ? Number(value)
      : undefined;
  const date =
    typeof value === 'number'
      ? new Date(value)
      : typeof value === 'bigint'
        ? new Date(Number(value))
        : typeof value === 'string'
          ? new Date(numericString ?? value)
          : undefined;
  if (!date) throw new Error(`Invalid ${label}`);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid ${label}`);
  return date;
}

function requiredText(value: string, label: string): string {
  const normalized = value.trim();
  if (!normalized) throw new TypeError(`${label} must not be empty`);
  return normalized;
}

function optionalText(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized || null;
}

function optionalUsername(value: string | undefined): string | undefined {
  const normalized = value?.trim().toLowerCase();
  return normalized || undefined;
}

/**
 * Checks a username against the rules of the application's Better Auth `username()` plugin: its length limits (3 to 30
 * characters by default) and its validator (letters, digits, underscores and dots by default). The plugin's own
 * database hooks check the same, but throw an error the API cannot tell from a defect; checking here first answers
 * `INVALID_USERNAME` instead.
 */
async function validateUsername(
  username: string,
  options: { readonly plugins?: readonly unknown[] },
): Promise<void> {
  const plugin = options.plugins?.find(
    (candidate) =>
      candidate !== null &&
      typeof candidate === 'object' &&
      Reflect.get(candidate, 'id') === 'username',
  );
  if (!plugin || typeof plugin !== 'object') return;
  const configured: unknown = Reflect.get(plugin, 'options');
  const config = (
    configured && typeof configured === 'object' ? configured : {}
  ) as {
    minUsernameLength?: number;
    maxUsernameLength?: number;
    usernameValidator?: (username: string) => boolean | Promise<boolean>;
  };
  const min = config.minUsernameLength || 3;
  const max = config.maxUsernameLength || 30;
  if (username.length < min || username.length > max)
    throw new UserAdministrationError(
      'INVALID_USERNAME',
      `Username must be ${min} to ${max} characters long`,
    );
  const valid = config.usernameValidator
    ? await config.usernameValidator(username)
    : /^[a-zA-Z0-9_.]+$/u.test(username);
  if (!valid)
    throw new UserAdministrationError(
      'INVALID_USERNAME',
      'Username may contain only letters, digits, underscores and dots',
    );
}

function normalizedEmail(value: string): string {
  return requiredText(value, 'User email').toLowerCase();
}

function throwIdentityConflict(error: unknown): never {
  if (isUniqueConstraintViolation(error)) {
    throw new UserAdministrationError(
      'USER_IDENTITY_CONFLICT',
      'A user with this email or username already exists',
    );
  }
  throw error;
}

function validatePassword(
  password: string,
  config: { minPasswordLength: number; maxPasswordLength: number },
): void {
  if (password.length < config.minPasswordLength) {
    throw new UserAdministrationError(
      'PASSWORD_TOO_SHORT',
      `Password must be at least ${config.minPasswordLength} characters`,
    );
  }
  if (password.length > config.maxPasswordLength) {
    throw new UserAdministrationError(
      'PASSWORD_TOO_LONG',
      `Password must be at most ${config.maxPasswordLength} characters`,
    );
  }
}

/** Serialize account deletion with creation of resources owned by that account. Use inside a transaction. */
export async function lockUserForAdministration(
  connection: DatabaseConnection,
  userId: string,
): Promise<void> {
  if (connection.dialect === 'sqlite') {
    await connection.query
      .updateTable('user')
      .set({ id: userId })
      .where('id', '=', userId)
      .execute();
    return;
  }
  const physical = await connection.collections.getPhysical('user');
  if (!physical) throw new Error('User schema is unavailable');
  const knex = await connection.client<Knex>();
  const query = knex(physical.tableName);
  if (physical.schema) query.withSchema(physical.schema);
  await query.where({ id: userId }).select('id').forUpdate();
}
