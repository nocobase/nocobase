import {
  resolveMailSenderFactory,
  type MailSender,
} from '@nocobase/app-server/mailers';
import { createPasswordResetSender } from './reset-sender.js';
import type { AuthEmailConfig } from './email-config.js';
import {
  PasswordResetPolicy,
  resolveClientAddress,
  type PasswordResetConfig,
  type PasswordResetDiagnosis,
  type PasswordResetServices,
} from './password-reset.js';
import type { DatabaseConnection } from '@nocobase/db';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import {
  APIError,
  betterAuth,
  getBaseURL,
  getOrigin,
  type AuthContext,
  type BetterAuthOptions,
  type BetterAuthPlugin,
  type FilteredAPI,
  type Session,
  type User,
} from 'better-auth';
import {
  openAPI,
  username,
  type OpenAPIModelSchema,
  type Path,
} from 'better-auth/plugins';
import type { Context, MiddlewareHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import {
  ApiError,
  apiErrorHandler,
  apiErrorStatusFromHttp,
  routeAcceptsScheme,
} from '@nocobase/app-server/router';
import { databaseAdapter } from './better-auth/database-adapter.js';
import {
  isTransactionConnection,
  runAuthTransaction,
  type AuthTransaction,
} from './auth-transaction.js';
import { createAuthEndpoint, createAuthMiddleware } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { z } from 'zod';

// No HTTP path: only trusted server code can invoke this through Auth.signInUser().
const trustedSessionPlugin = {
  id: 'nocobase-trusted-session',
  endpoints: {
    signInUser: createAuthEndpoint(
      {
        method: 'POST',
        body: z.object({ userId: z.string().min(1) }),
      },
      async (context) => {
        const user = await context.context.internalAdapter.findUserById(
          context.body.userId,
        );
        if (!user || Reflect.get(user, 'deletedAt') != null)
          throw APIError.from('NOT_FOUND', {
            code: 'USER_NOT_FOUND',
            message: 'User not found.',
          });
        const session = await context.context.internalAdapter.createSession(
          user.id,
          true,
        );
        if (!session)
          throw APIError.from('UNAUTHORIZED', {
            code: 'SESSION_CREATION_FAILED',
            message: 'Could not create a session.',
          });
        await setSessionCookie(context, { session, user }, true);
        return context.json({ success: true });
      },
    ),
  },
} satisfies BetterAuthPlugin;

function settleShutdown(
  operations: readonly (() => void | Promise<void>)[],
  message: string,
): Promise<void> {
  const started = operations.map((operation) => {
    try {
      return Promise.resolve(operation());
    } catch (error) {
      return Promise.reject(asError(error));
    }
  });
  return Promise.allSettled(started).then((results) => {
    const failures: unknown[] = [];
    for (const result of results)
      if (result.status === 'rejected') failures.push(result.reason);
    if (failures.length) throw new AggregateError(failures, message);
  });
}

function asError(value: unknown): Error {
  return value instanceof Error
    ? value
    : new Error('Authentication shutdown operation failed.', {
        cause: value,
      });
}

export interface AuthOptions extends Omit<BetterAuthOptions, 'database'> {
  connection: DatabaseConnection;
  email?: AuthEmailConfig;
  passwordReset?: PasswordResetConfig;
  passwordResetServices?: PasswordResetServices;
}

export interface CreateAuthenticationOptions extends Omit<
  AuthOptions,
  'connection'
> {
  connection?: DatabaseConnection;
}

/**
 * A credential another plugin issues besides sessions and API keys, such as an agent's run token (`x-nocobase-run-token`).
 * It acts for a user and is always scoped: a route that does not accept scoped credentials refuses it, and so does a
 * route whose own security requirements do not list its `scheme`.
 */
export interface IssuedCredential {
  /** What kind of credential, such as `run`. */
  readonly type: string;
  /** Its id, such as the run's. */
  readonly id: string;
  /** The user it acts for. */
  readonly userId: string;
  /** The security scheme that names it in the API document, such as `runToken`. */
  readonly scheme: string;
  readonly expiresAt?: Date;
  /** What the issuing plugin keeps with it, read back through the session. */
  readonly data?: unknown;
}

/**
 * Recognizes an issued credential in a request's headers: the credential, or `undefined` when the request does not
 * carry one. A credential that is present but not valid is refused by throwing an `ApiError`.
 */
export type CredentialResolver = (
  headers: Headers,
) => Promise<IssuedCredential | undefined>;

export type AuthSession = {
  user: User;
  session: Session;
  /** Set when the request authenticated with an issued credential rather than a session or an API key. */
  credential?: IssuedCredential;
} | null;

export interface AuthEnv {
  Variables: {
    auth: AuthSession;
    authHttpIdentity?: { readonly userId: string };
  };
}

/** How `Auth.getSession()` resolves a request's credential. */
export interface GetSessionOptions {
  /**
   * Leave the session's expiry as it is instead of extending it. A read that must not change state, such as
   * deciding whether a request may read the API documentation, passes `true`.
   */
  readonly disableRefresh?: boolean;
  /** Check stored session state even when the browser carries a cached session. */
  readonly disableCookieCache?: boolean;
}

/** One operation of Better Auth's OpenAPI description, as its generator writes it. */
export type AuthOpenAPIOperation = NonNullable<Path['get']>;

/** What `Auth.openAPISchema()` returns: Better Auth's paths, keyed by path then lower-case method, and its models. */
export interface AuthOpenAPISchema {
  /** The public path Better Auth serves its endpoints under, including the application's base path. */
  readonly basePath: string;
  readonly paths: Record<string, Record<string, AuthOpenAPIOperation>>;
  readonly components: {
    readonly schemas: Record<string, OpenAPIModelSchema>;
  };
}

export interface AuthMiddlewareOptions {
  skip?: (context: Context) => boolean;
}

export interface AuthRequestOptions {
  /** The transport's real connection peer, never a client-supplied header. */
  readonly clientAddress?: string;
  /** Observe the identity established by the native HTTP endpoint. */
  readonly onIdentity?: (identity: {
    readonly userId: string;
    readonly session?: AuthSession;
  }) => void;
}

export interface RequiredAuthMiddlewareOptions extends AuthMiddlewareOptions {
  /**
   * Accept scoped credentials: an API key limited to a scope, and every key of a service account. Such a session is
   * refused with 403 `SCOPED_KEY_FORBIDDEN` unless the route opts in, because only a route that authorizes each
   * operation through the authorization plugin (or narrows by the identity's `keyScope` itself) honours the scope. A
   * function decides per session instead, such as accepting only a run's token, and overrides the application's
   * admission of an issued credential.
   */
  scopedKeys?:
    | boolean
    | ((
        session: NonNullable<AuthSession>,
        context: Context,
      ) => boolean | Promise<boolean>);
}

/**
 * The header of an admission probe (`Auth.admits`): `required()` answers whether it would admit the credential the
 * probe carries, instead of running the route.
 */
export const ADMISSION_PROBE_HEADER = 'x-nocobase-admission-probe';

/**
 * The header of a probe's answer: `admitted`; `scoped-refused` on the refusal of a route that does not take scoped
 * credentials; `refused` on any other refusal, such as an invalid credential.
 */
export const ADMISSION_HEADER = 'x-nocobase-admission';

/** Sends a request to the application's own router. */
export type AdmissionDispatch = (request: Request) => Promise<Response>;

/** The kind of a user: `person` signs in, `service` (a service account, such as an organization's API key identity) only uses API keys. */
export type UserKind = 'person' | 'service';

export const USER_KINDS: readonly UserKind[] = ['person', 'service'];

/** Whether a user record (a session's user, a row) is a service account. */
export function isServiceAccount(user: unknown): boolean {
  return (
    typeof user === 'object' &&
    user !== null &&
    Reflect.get(user, 'kind') === 'service'
  );
}

/**
 * Recognizes a scoped credential behind a session, such as an API key with a scope. Registered by the plugin that
 * issues the credential (`Auth.addScopedCredentialCheck`).
 */
export type ScopedCredentialCheck = (
  session: NonNullable<AuthSession>,
  request: Request,
) => boolean | Promise<boolean>;

/**
 * An application's issued-credential admission policy. Undefined keeps the route's declared security and scoped-key
 * opt-in; false refuses it; true accepts this issued credential and delegates scope enforcement to the application.
 * This never applies to ordinary sessions or API keys. Authentication and authorization still run normally.
 */
export type CredentialRoutePolicy = (
  context: Context,
  credential: IssuedCredential,
) => boolean | undefined | Promise<boolean | undefined>;

const serviceAccountRefusal = () =>
  APIError.from('FORBIDDEN', {
    code: 'SERVICE_ACCOUNT_NO_LOGIN',
    message: 'A service account cannot sign in; it acts only through API keys.',
  });

export class Auth {
  private readonly auth;
  private readonly httpObservers = new WeakMap<
    Request,
    NonNullable<AuthRequestOptions['onIdentity']>
  >();
  private readonly connection: DatabaseConnection;
  private readonly options: AuthOptions;
  private readonly resetPolicy: PasswordResetPolicy;
  private closePromise?: Promise<void>;
  /** Created by this instance when the caller supplied no sender; borrowed by connection bindings. */
  private readonly ownedSender?: MailSender;
  private scopedCredentialChecks = new Set<ScopedCredentialCheck>();
  /** Proves an admission probe comes from this process (`admits`); shared with connection bindings. */
  private admissionSecret = randomBytes(32);
  private credentialResolvers = new Set<CredentialResolver>();
  private credentialRoutePolicies = new Set<CredentialRoutePolicy>();
  private userInitializers = new Set<
    (
      user: Record<string, unknown>,
      connection: DatabaseConnection,
    ) => Promise<void>
  >();

  /** Trusted initialization in the same transaction as the first user insert. */
  addUserInitializer(
    initializer: (
      user: Record<string, unknown>,
      connection: DatabaseConnection,
    ) => Promise<void>,
  ): () => void {
    this.userInitializers.add(initializer);
    return () => {
      this.userInitializers.delete(initializer);
    };
  }

  constructor(options: AuthOptions) {
    const {
      connection,
      email,
      passwordReset,
      passwordResetServices,
      ...config
    } = options;
    this.connection = connection;
    if (!config.secret?.trim() && !config.secrets?.length) {
      throw new Error('Authentication secret is required.');
    }
    let resetServices: PasswordResetServices = passwordResetServices ?? {};
    if (!Object.hasOwn(resetServices, 'sender')) {
      // Preserve standalone inline/legacy/default selection; named mailers are injected by the caller.
      const selection = createPasswordResetSender(resolveMailSenderFactory(), {
        email,
        passwordReset,
        legacyChannels: resetServices.legacyChannels,
      });
      this.ownedSender = selection.sender;
      resetServices = {
        ...resetServices,
        sender: selection.sender,
        legacySender: selection.legacy,
      };
    }
    this.options = { ...options, passwordResetServices: resetServices };
    this.resetPolicy = new PasswordResetPolicy(
      passwordReset ?? {},
      config,
      connection,
      resetServices,
      email,
    );
    const plugins = (config.plugins ?? []).some(
      (plugin) => Reflect.get(plugin, 'id') === 'username',
    )
      ? config.plugins
      : [username({ displayUsername: false }), ...(config.plugins ?? [])];
    const configuredSessionCreate = config.databaseHooks?.session?.create;
    const configuredAccountCreate = config.databaseHooks?.account?.create;
    const configuredAccountUpdate = config.databaseHooks?.account?.update;
    const configuredBefore =
      config.hooks?.before ?? createAuthMiddleware(async () => undefined);
    const configuredAfter =
      config.hooks?.after ?? createAuthMiddleware(async () => undefined);
    const observeIdentity = createAuthMiddleware(async (context) => {
      const observer =
        context.request && this.httpObservers.get(context.request);
      if (!observer) return;
      const session = context.context.newSession ?? context.context.session;
      if (session) {
        observer({ userId: session.user.id, session });
      } else if (context.path === '/sign-up/email') {
        const returned: unknown = context.context.returned;
        const user: unknown =
          returned && typeof returned === 'object'
            ? Reflect.get(returned, 'user')
            : undefined;
        const id: unknown =
          user && typeof user === 'object'
            ? Reflect.get(user, 'id')
            : undefined;
        if (typeof id === 'string') observer({ userId: id });
      }
    });
    const resetGate = createAuthMiddleware(async (context) =>
      this.resetPolicy.prepareRequest(context),
    );
    // Read through the hook's own adapter when there is one: it runs on the sign-in's transaction, which may hold
    // the only connection (SQLite).
    const userKindOf = async (
      userId: string,
      context:
        | {
            context: {
              internalAdapter: { findUserById(id: string): Promise<unknown> };
            };
          }
        | null
        | undefined,
    ): Promise<unknown> =>
      context
        ? Reflect.get(
            (await context.context.internalAdapter.findUserById(userId)) ?? {},
            'kind',
          )
        : (
            await connection.query
              .selectFrom('user')
              .select('kind')
              .where('id', '=', userId)
              .executeTakeFirst()
          )?.kind;
    this.auth = betterAuth({
      ...config,
      appName: config.appName ?? 'NocoBase3',
      database: databaseAdapter(connection, {
        initializeUser: async (user, transaction) => {
          for (const initialize of this.userInitializers)
            await initialize(user, transaction);
        },
      }),
      plugins: [
        ...(plugins ?? []),
        this.resetPolicy.plugin(),
        trustedSessionPlugin,
      ],
      hooks: {
        ...config.hooks,
        // Delegate the original middleware with its header/response envelope intact.
        before: Object.assign(
          async (...args: Parameters<typeof configuredBefore>) => {
            await resetGate(...args);
            return configuredBefore(...args);
          },
          configuredBefore,
        ),
        after: Object.assign(
          async (...args: Parameters<typeof configuredAfter>) => {
            await observeIdentity(...args);
            return configuredAfter(...args);
          },
          configuredAfter,
        ),
      },
      emailAndPassword: {
        ...config.emailAndPassword,
        onPasswordReset: async (data, request) => {
          if (request)
            this.httpObservers.get(request)?.({ userId: data.user.id });
          await config.emailAndPassword?.onPasswordReset?.(data, request);
        },
        enabled: config.emailAndPassword?.enabled ?? true,
        ...(this.resetPolicy.available
          ? { sendResetPassword: this.resetPolicy.send }
          : { sendResetPassword: undefined }),
        ...(this.resetPolicy.automatic
          ? {
              resetPasswordTokenExpiresIn:
                config.emailAndPassword?.resetPasswordTokenExpiresIn ?? 3600,
              revokeSessionsOnPasswordReset:
                config.emailAndPassword?.revokeSessionsOnPasswordReset ?? true,
            }
          : {}),
      },
      user: {
        ...config.user,
        additionalFields: {
          ...config.user?.additionalFields,
          deletedAt: { type: 'date', required: false, input: false },
          deletedBy: { type: 'string', required: false, input: false },
          disabledAt: {
            type: 'date',
            required: false,
            input: false,
          },
          kind: {
            type: 'string',
            required: false,
            input: false,
            defaultValue: 'person',
          },
          description: { type: 'string', required: false, input: false },
        },
      },
      databaseHooks: {
        ...config.databaseHooks,
        account: {
          ...config.databaseHooks?.account,
          create: {
            ...configuredAccountCreate,
            // No password and no linked provider for a service account: a reset link or a social sign-in that got
            // this far still has nothing to sign in with.
            before: async (account, context) => {
              if ((await userKindOf(account.userId, context)) === 'service')
                throw serviceAccountRefusal();
              const result = await configuredAccountCreate?.before?.(
                account,
                context,
              );
              if (result === false) return false;
              await this.resetPolicy.guardWrite(context);
              return result;
            },
          },
          update: {
            ...configuredAccountUpdate,
            before: async (account, context) => {
              const result = await configuredAccountUpdate?.before?.(
                account,
                context,
              );
              if (result === false) return false;
              await this.resetPolicy.guardWrite(context);
              return result;
            },
          },
        },
        session: {
          ...config.databaseHooks?.session,
          delete: {
            ...config.databaseHooks?.session?.delete,
            before: async (session, context) => {
              if (context?.path === '/sign-out' && context.request)
                this.httpObservers.get(context.request)?.({
                  userId: session.userId,
                });
              return config.databaseHooks?.session?.delete?.before?.(
                session,
                context,
              );
            },
          },
          create: {
            ...configuredSessionCreate,
            after: async (session, context) => {
              await configuredSessionCreate?.after?.(session, context);
              const user = context
                ? await context.context.internalAdapter.findUserById(
                    session.userId,
                  )
                : await connection.query
                    .selectFrom('user')
                    .select(['disabledAt', 'kind'])
                    .where('id', '=', session.userId)
                    .executeTakeFirst();
              const service = isServiceAccount(user);
              if (!user || Reflect.get(user, 'disabledAt') != null || service) {
                // A login already in flight may persist after user deletion.
                // Remove its new session before returning it to the caller.
                const adapter =
                  context?.context.internalAdapter ??
                  (await this.auth.$context).internalAdapter;
                await adapter.deleteSession(session.token);
                if (service) throw serviceAccountRefusal();
                throw APIError.from('FORBIDDEN', {
                  code: 'ACCOUNT_DISABLED',
                  message: 'This account is disabled.',
                });
              }
            },
            before: async (session, context) => {
              const configuredResult = await configuredSessionCreate?.before?.(
                session,
                context,
              );
              if (configuredResult === false) return false;
              const candidate =
                typeof configuredResult === 'object' &&
                configuredResult !== null &&
                'data' in configuredResult
                  ? { ...session, ...configuredResult.data }
                  : session;
              const user = context
                ? await context.context.internalAdapter.findUserById(
                    candidate.userId,
                  )
                : await connection.query
                    .selectFrom('user')
                    .select(['id', 'disabledAt', 'kind'])
                    .where('id', '=', candidate.userId)
                    .executeTakeFirst();
              if (!user || Reflect.get(user, 'disabledAt') != null) {
                throw APIError.from('FORBIDDEN', {
                  code: 'ACCOUNT_DISABLED',
                  message: 'This account is disabled.',
                });
              }
              // Every interactive sign-in (password, magic link, one-time code, social or OIDC provider) ends in a
              // session row; an API key's session is never stored, so this refuses the account everything but keys.
              if (isServiceAccount(user)) throw serviceAccountRefusal();
              return configuredResult;
            },
          },
        },
      },
      advanced: {
        ...config.advanced,
        database: {
          ...config.advanced?.database,
          generateId:
            config.advanced?.database?.generateId ??
            (() => crypto.randomUUID()),
        },
      },
    });
  }

  /** Resolve a client address using the same peer-anchored proxy policy as password reset. */
  clientAddress(
    request: Request,
    peer: string | undefined,
  ): string | undefined {
    return (
      resolveClientAddress(request.headers, peer, this.options) ?? undefined
    );
  }

  async handler(
    request: Request,
    options: AuthRequestOptions = {},
  ): Promise<Response> {
    if (options.onIdentity) this.httpObservers.set(request, options.onIdentity);
    try {
      return await this.resetPolicy.runRequest(options.clientAddress, () =>
        this.auth.handler(request),
      );
    } finally {
      if (options.onIdentity) this.httpObservers.delete(request);
    }
  }

  /**
   * Creates an ordinary browser session after a trusted caller has authorized this sign-in. Has no HTTP endpoint;
   * callers own their access policy. Session hooks, disabled/service-account checks and cookie configuration apply.
   */
  signInUser(
    userId: string,
    request: Request,
    options: AuthRequestOptions = {},
  ): Promise<Response> {
    return this.resetPolicy.runRequest(options.clientAddress, () =>
      this.auth.api.signInUser({
        body: { userId },
        headers: request.headers,
        request,
        asResponse: true,
      }),
    );
  }

  passwordResetAvailable(): boolean {
    return this.resetPolicy.available;
  }

  /** Why password reset is or is not available, for the settings page; never any sender or secret. */
  passwordResetDiagnosis(): PasswordResetDiagnosis {
    return this.resetPolicy.diagnosis;
  }

  close(): Promise<void> {
    this.closePromise ??= settleShutdown(
      [() => this.resetPolicy.close(), () => this.ownedSender?.close()],
      'Authentication shutdown failed.',
    );
    return this.closePromise;
  }

  async getSession(
    headers: Headers,
    options: GetSessionOptions = {},
  ): Promise<AuthSession> {
    for (const resolve of [...this.credentialResolvers]) {
      const credential = await resolve(headers);
      if (credential) return this.credentialSession(credential);
    }
    const session = await this.auth.api.getSession({
      headers,
      query: {
        disableRefresh: options.disableRefresh,
        disableCookieCache: options.disableCookieCache,
      },
    });
    if (!session) return null;
    const user = await this.connection.query
      .selectFrom('user')
      .select(['id', 'disabledAt'])
      .where('id', '=', session.user.id)
      .executeTakeFirst();
    if (!user || user.disabledAt != null) return null;
    return session;
  }

  /** The session of an issued credential: its user, unless gone or disabled. */
  private async credentialSession(
    credential: IssuedCredential,
  ): Promise<AuthSession> {
    const context = await this.auth.$context;
    const user = await context.internalAdapter.findUserById(credential.userId);
    if (!user || Reflect.get(user, 'disabledAt') != null) return null;
    const now = new Date();
    const key = `${credential.type}:${credential.id}`;
    return {
      user,
      session: {
        id: key,
        token: key,
        userId: user.id,
        expiresAt: credential.expiresAt ?? now,
        createdAt: now,
        updatedAt: now,
        ipAddress: null,
        userAgent: null,
      },
      credential,
    };
  }

  /** Protect writes authenticated by a browser cookie, including routes that skip normal session lookup. */
  private async checkCookieWriteOrigin(
    context: Context,
  ): Promise<Response | undefined> {
    if (['GET', 'HEAD', 'OPTIONS'].includes(context.req.method)) return;
    // A credential header is not proof that it was used: an invalid API key may fall back to a valid cookie.
    // Cookie-free API key requests have no ambient browser credential to forge.
    if (!context.req.header('cookie')) return;

    const authContext = await this.auth.$context;
    const origin = context.req.header('origin');
    const inferredBaseURL =
      origin === 'null' &&
      context.req.header('sec-fetch-site') === 'same-origin'
        ? getBaseURL(
            undefined,
            authContext.options.basePath,
            context.req.raw,
            false,
            authContext.options.advanced?.trustedProxyHeaders,
          )
        : undefined;
    const source =
      (inferredBaseURL ? getOrigin(inferredBaseURL) : undefined) ??
      origin ??
      context.req.header('referer');
    if (!source || source === 'null') {
      return invalidCsrfOrigin(context);
    }

    // Match Better Auth's request context when no base URL is configured; never derive trust from the Origin header.
    const requestBaseURL = authContext.options.baseURL
      ? undefined
      : getBaseURL(
          undefined,
          authContext.options.basePath,
          context.req.raw,
          undefined,
          authContext.options.advanced?.trustedProxyHeaders,
        );
    const requestOrigin = requestBaseURL
      ? getOrigin(requestBaseURL)
      : undefined;
    // Better Auth also accepts per-request trusted origins. Its static context contains the
    // configured base URL, static origins, plugin origins, and BETTER_AUTH_TRUSTED_ORIGINS.
    const configuredOrigins = authContext.options.trustedOrigins;
    const mergedOrigins =
      typeof configuredOrigins === 'function'
        ? await configuredOrigins(context.req.raw)
        : (configuredOrigins ?? []);
    const requestAuthContext = Object.create(authContext) as typeof authContext;
    requestAuthContext.trustedOrigins = [
      ...authContext.trustedOrigins,
      ...(requestOrigin ? [requestOrigin] : []),
      ...mergedOrigins.filter(
        (origin): origin is string =>
          typeof origin === 'string' && Boolean(origin),
      ),
    ];
    const trustedByAuth = requestAuthContext.isTrustedOrigin(source, {
      allowRelativePaths: false,
    });
    if (!trustedByAuth) {
      return invalidCsrfOrigin(context);
    }
  }

  /** Returns only a registered plugin's API methods, including the normal hook pipeline. */
  pluginApi<TPlugin extends BetterAuthPlugin>(
    pluginId: TPlugin['id'],
  ): FilteredAPI<NonNullable<TPlugin['endpoints']>> {
    const plugin = this.options.plugins?.find((item) => item.id === pluginId);
    if (!plugin?.endpoints)
      throw new Error(`Authentication plugin "${pluginId}" is not registered.`);
    const api: Record<string, unknown> = {};
    for (const name of Object.keys(plugin.endpoints)) {
      const endpoint: unknown = Reflect.get(this.auth.api, name);
      if (typeof endpoint === 'function') api[name] = endpoint;
    }
    return api as FilteredAPI<NonNullable<TPlugin['endpoints']>>;
  }

  /** The Better Auth plugin registered under `pluginId`, as the application configured it, or `undefined`. */
  plugin<TPlugin extends BetterAuthPlugin>(
    pluginId: TPlugin['id'],
  ): TPlugin | undefined {
    return this.options.plugins?.find((item) => item.id === pluginId) as
      TPlugin | undefined;
  }

  /**
   * Better Auth's OpenAPI description of every endpoint it serves, built by its own generator. Paths are relative to
   * Better Auth's base path, and each operation's `operationId` is the name of its `auth.api` method.
   */
  async openAPISchema(): Promise<AuthOpenAPISchema> {
    // The same context object: its type is parameterized by this instance's literal options, which TypeScript holds
    // invariant against the generator's `AuthContext<BetterAuthOptions>`.
    const context = (await this.auth.$context) as unknown as AuthContext;
    const schema = await generateOpenAPISchema(context);
    const methodNames = new Map<string, string>();
    for (const [name, endpoint] of Object.entries(this.auth.api)) {
      const path: unknown = Reflect.get(endpoint, 'path');
      const options: unknown = Reflect.get(endpoint, 'options');
      if (typeof path !== 'string' || typeof options !== 'object' || !options)
        continue;
      const method: unknown = Reflect.get(options, 'method');
      for (const verb of Array.isArray(method) ? method : [method]) {
        if (typeof verb === 'string')
          methodNames.set(`${verb.toLowerCase()} ${toOpenAPIPath(path)}`, name);
      }
    }
    const used = new Set<string>();
    const paths: Record<string, Record<string, AuthOpenAPIOperation>> = {};
    for (const [path, item] of Object.entries(schema.paths)) {
      const operations: Record<string, AuthOpenAPIOperation> = {};
      for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
        const operation = item[method];
        if (!operation) continue;
        const name =
          methodNames.get(`${method} ${path}`) ?? operation.operationId;
        let operationId = name;
        if (operationId && used.has(operationId))
          operationId = `${operationId}${method.charAt(0).toUpperCase()}${method.slice(1)}`;
        if (operationId) used.add(operationId);
        operations[method] = {
          ...operation,
          ...(operationId ? { operationId } : {}),
        };
      }
      paths[path] = operations;
    }
    return {
      basePath: context.options.basePath ?? '/api/auth',
      paths,
      components: { schemas: schema.components.schemas },
    };
  }

  /**
   * The name of the cookie that carries a signed-in session, as Better Auth sets it under this configuration: the cookie
   * prefix (`advanced.cookiePrefix`), `__Secure-` in front when cookies are secure, and any `advanced.cookies` rename.
   */
  async sessionCookieName(): Promise<string> {
    return (await this.auth.$context).authCookies.sessionToken.name;
  }

  /**
   * @internal Used by the Authentication-owned administration service. Other plugins use `withTransaction()`, which
   * binds Better Auth to their transaction.
   */
  administrationContext(): typeof this.auth.$context {
    return this.auth.$context;
  }

  /**
   * Runs `work` with trusted user and account operations on `transaction`, a transaction the caller owns: finding users
   * and accounts, creating a user with a linked account, linking an account, updating a profile, locking a user's row,
   * and Better Auth calls bound to the transaction. They write through Better Auth's adapters, so the configured
   * database hooks and user initializers run, and their database writes commit or roll back with the caller's
   * transaction; inside it, `authTransactionConnection()` returns the transaction. A rejection of `work` is returned to
   * the caller, whose transaction rolls back when the caller lets it propagate. Better Auth's after-commit hooks wait for
   * the outermost commit (see `AuthTransaction`). The operations authorize nothing; the caller has decided the write is
   * allowed. Rejects when `transaction` is not a transaction.
   */
  async withTransaction<T>(
    transaction: DatabaseConnection,
    work: (auth: AuthTransaction) => Promise<T>,
  ): Promise<T> {
    if (!(await isTransactionConnection(transaction)))
      throw new TypeError(
        'Auth.withTransaction() needs a transaction: call it inside connection.transaction().',
      );
    const bound = this.forConnection(transaction);
    // The same context object: its type is parameterized by this instance's literal options, which TypeScript holds
    // invariant against `AuthContext<BetterAuthOptions>`.
    const context = (await bound.auth.$context) as unknown as AuthContext;
    return runAuthTransaction(context, transaction, work);
  }

  /** Binds trusted server operations to a caller-owned connection or transaction. */
  forConnection(connection: DatabaseConnection): Auth {
    const bound = new Auth({
      ...this.options,
      connection,
      passwordResetServices: {
        ...this.options.passwordResetServices,
        // Startup diagnostics belong to the main instance, not transaction bindings.
        warning: undefined,
      },
    });
    bound.scopedCredentialChecks = this.scopedCredentialChecks;
    bound.admissionSecret = this.admissionSecret;
    bound.credentialResolvers = this.credentialResolvers;
    bound.credentialRoutePolicies = this.credentialRoutePolicies;
    bound.userInitializers = this.userInitializers;
    return bound;
  }

  /**
   * Registers how to recognize a scoped credential, such as an API key limited to a scope. `required()` refuses such
   * a session unless the route opts in with `scopedKeys: true`. Returns what removes the check.
   */
  addScopedCredentialCheck(check: ScopedCredentialCheck): () => void {
    this.scopedCredentialChecks.add(check);
    return () => {
      this.scopedCredentialChecks.delete(check);
    };
  }

  /**
   * Registers how to recognize a credential another plugin issues, such as an agent's run token. Its session acts for
   * the credential's user and is scoped (`isScopedSession`); a route accepts it only when it opts in to scoped
   * credentials and its own security requirements list the credential's scheme. Returns what removes the resolver.
   */
  addCredentialResolver(resolver: CredentialResolver): () => void {
    this.credentialResolvers.add(resolver);
    return () => {
      this.credentialResolvers.delete(resolver);
    };
  }

  /** Register trusted application admission for issued credentials; an explicit refusal always wins. */
  addCredentialRoutePolicy(policy: CredentialRoutePolicy): () => void {
    this.credentialRoutePolicies.add(policy);
    return () => {
      this.credentialRoutePolicies.delete(policy);
    };
  }

  /** Reuse application admission in an additional plugin guard; undefined preserves its native credential rules. */
  async credentialRouteDecision(
    context: Context,
    credential: IssuedCredential,
  ): Promise<boolean | undefined> {
    let decision: boolean | undefined;
    for (const policy of this.credentialRoutePolicies) {
      const value = await policy(context, credential);
      if (value === false) return false;
      if (value === true) decision = true;
    }
    return decision;
  }

  /**
   * Whether a session is bounded by a scoped credential: a scoped API key, any key of a service account, or an issued
   * credential.
   */
  async isScopedSession(
    session: NonNullable<AuthSession>,
    request: Request,
  ): Promise<boolean> {
    if (session.credential) return true;
    if (isServiceAccount(session.user)) return true;
    for (const check of this.scopedCredentialChecks)
      if (await check(session, request)) return true;
    return false;
  }

  optional(options: AuthMiddlewareOptions = {}): MiddlewareHandler<AuthEnv> {
    return async (context, next) => {
      const originFailure = await this.checkCookieWriteOrigin(context);
      if (originFailure) return originFailure;
      if (options.skip?.(context)) {
        await next();
        return;
      }
      let auth: AuthSession;
      try {
        auth = await this.getSession(context.req.raw.headers);
      } catch (error) {
        if (error instanceof APIError)
          return rejectedCredential(context, error);
        throw error;
      }
      context.set('auth', auth);
      const admission = auth?.credential
        ? await this.credentialRouteDecision(context, auth.credential)
        : undefined;
      if (
        auth?.credential &&
        !(admission ?? routeAcceptsScheme(context, auth.credential.scheme))
      )
        return credentialNotAccepted(context);
      await next();
    };
  }

  required(
    options: RequiredAuthMiddlewareOptions = {},
  ): MiddlewareHandler<AuthEnv> {
    return async (context, next) => {
      const probe = this.admissionProbeOf(context.req.raw);
      if (probe) {
        const refusal = options.skip?.(context)
          ? undefined
          : await this.admit(context, probe, options);
        const answer = refusal?.response ?? context.body(null, 204);
        answer.headers.set(
          ADMISSION_HEADER,
          !refusal ? 'admitted' : refusal.scoped ? 'scoped-refused' : 'refused',
        );
        return answer;
      }
      if (options.skip?.(context)) {
        const originFailure = await this.checkCookieWriteOrigin(context);
        if (originFailure) return originFailure;
        await next();
        return;
      }
      const refusal = await this.admit(context, context.req.raw, options);
      if (refusal) return refusal.response;
      await next();
    };
  }

  /**
   * Whether the route `request` names admits its credential, as the route's `required()` decides, without running the
   * route: true when it would let the request through, false when the route does not take scoped credentials and this
   * one is scoped (`isScopedSession`), undefined for any other refusal (an invalid credential), when no `required()`
   * answered (a public route, a path that does not exist) or when something before it did. The probe carries the
   * credential only inside its own header, which only this process can write, so a route that does not call
   * `required()` sees an anonymous request and acts for nobody.
   */
  async admits(
    dispatch: AdmissionDispatch,
    request: Request,
  ): Promise<boolean | undefined> {
    const carried: Record<string, string> = {};
    request.headers.forEach((value, name) => {
      carried[name] = value;
    });
    const encoded = Buffer.from(JSON.stringify(carried)).toString('base64url');
    const response = await dispatch(
      new Request(request.url, {
        method: request.method,
        headers: {
          [ADMISSION_PROBE_HEADER]: `${this.admissionSecret.toString('base64url')}.${encoded}`,
        },
        signal: request.signal,
      }),
    );
    void response.body?.cancel().catch(() => undefined);
    const answer = response.headers.get(ADMISSION_HEADER);
    return answer === 'admitted'
      ? true
      : answer === 'scoped-refused'
        ? false
        : undefined;
  }

  /** The request a genuine admission probe stands for, with the headers it carries; undefined for any other request. */
  private admissionProbeOf(request: Request): Request | undefined {
    const value = request.headers.get(ADMISSION_PROBE_HEADER);
    if (!value) return undefined;
    const [secret = '', encoded = ''] = value.split('.');
    const presented = Buffer.from(secret, 'base64url');
    if (
      presented.length !== this.admissionSecret.length ||
      !timingSafeEqual(presented, this.admissionSecret)
    )
      return undefined;
    let carried: unknown;
    try {
      carried = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    } catch {
      return undefined;
    }
    if (!carried || typeof carried !== 'object') return undefined;
    return new Request(request.url, {
      method: request.method,
      headers: carried as Record<string, string>,
    });
  }

  /**
   * The refusal `required()` answers for `request` on this route, and whether it refuses a scoped credential; undefined
   * once the session is set.
   */
  private async admit(
    context: Context,
    request: Request,
    options: RequiredAuthMiddlewareOptions,
  ): Promise<{ response: Response; scoped?: true } | undefined> {
    const refuse = (response: Response) => ({ response });
    const originFailure = await this.checkCookieWriteOrigin(context);
    if (originFailure) return refuse(originFailure);
    let auth: AuthSession;
    try {
      auth = await this.getSession(request.headers);
      // A refused credential is Better Auth's APIError; answer with its status, and its code as the reason.
    } catch (error) {
      if (error instanceof APIError)
        return refuse(rejectedCredential(context, error));
      throw error;
    }
    if (!auth) {
      return refuse(
        apiErrorHandler(
          new ApiError({
            status: 'UNAUTHENTICATED',
            reason: 'AUTHENTICATION_REQUIRED',
            domain: 'authentication',
            message: 'Authentication required.',
          }),
          context,
        ),
      );
    }
    context.set('auth', auth);
    const admission = auth.credential
      ? await this.credentialRouteDecision(context, auth.credential)
      : undefined;
    if (
      auth.credential &&
      !(admission ?? routeAcceptsScheme(context, auth.credential.scheme))
    )
      return refuse(credentialNotAccepted(context));
    const scopedKeys =
      typeof options.scopedKeys === 'function'
        ? await options.scopedKeys(auth, context)
        : options.scopedKeys || admission === true;
    if (!scopedKeys && (await this.isScopedSession(auth, request))) {
      return {
        response: apiErrorHandler(
          new ApiError({
            status: 'PERMISSION_DENIED',
            reason: 'SCOPED_KEY_FORBIDDEN',
            domain: 'authentication',
            message:
              'This endpoint does not accept scoped API keys or service-account keys.',
          }),
          context,
        ),
        scoped: true,
      };
    }
    return undefined;
  }
}

export function createAuthentication(
  options: CreateAuthenticationOptions,
): Auth {
  if (!options.connection) {
    throw new Error('Authentication requires a database connection.');
  }
  return new Auth({
    ...options,
    connection: options.connection,
  });
}

/**
 * Runs Better Auth's own OpenAPI generator. `better-auth/plugins` declares `generator` but does not export it at
 * runtime, so this calls the `openAPI` plugin's endpoint function directly with the application's auth context. The
 * plugin is never registered, so neither its `/open-api/generate-schema` route nor its `/reference` page is served.
 */
async function generateOpenAPISchema(context: AuthContext) {
  return openAPI().endpoints.generateOpenAPISchema({ context });
}

/** Better Auth's `/reset-password/:token` as its generator writes it, `/reset-password/{token}`. */
function toOpenAPIPath(path: string): string {
  return path
    .split('/')
    .map((part) => (part.startsWith(':') ? `{${part.slice(1)}}` : part))
    .join('/');
}

/** A cookie-bearing write whose origin is neither the application's own nor a trusted one. */
function invalidCsrfOrigin(context: Context): Response {
  return apiErrorHandler(
    new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'INVALID_CSRF_ORIGIN',
      domain: 'authentication',
      message:
        'The request origin is not trusted for a cookie-authenticated write.',
    }),
    context,
  );
}

/** An issued credential, such as a run token, on a route that does not list its security scheme. */
function credentialNotAccepted(context: Context): Response {
  return apiErrorHandler(
    new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'CREDENTIAL_NOT_ACCEPTED',
      domain: 'authentication',
      message: 'This endpoint does not accept this credential.',
    }),
    context,
  );
}

/** A credential Better Auth refused, answered in the standard API error body with Better Auth's code as the reason. */
function rejectedCredential(context: Context, error: APIError): Response {
  return apiErrorHandler(
    new ApiError({
      status: apiErrorStatusFromHttp(error.statusCode),
      reason:
        typeof error.body?.code === 'string'
          ? error.body.code
          : 'AUTHENTICATION_FAILED',
      domain: 'authentication',
      message: error.message,
      httpStatus: error.statusCode as ContentfulStatusCode,
      cause: error,
    }),
    context,
  );
}
