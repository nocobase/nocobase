import { AsyncLocalStorage } from 'node:async_hooks';

import { settleShutdown } from './shutdown.js';
import { AUTH_NUMBER_LIMITS } from './config.js';
import {
  resolveMailSenderFactory,
  type MailSender,
} from '@nocobase/app-server/mailers';
import { createPasswordResetSender } from './reset-sender.js';
import {
  EmailVerificationMail,
  signInPagePath,
  verificationEmailSentPlugin,
  type VerificationSender,
} from './email-verification.js';
import { isPlaceholderEmail } from './placeholder-email.js';
import type { AuthEmailConfig } from './email-config.js';
import {
  PasswordResetPolicy,
  resolveClientAddress,
  type PasswordResetConfig,
  type PasswordResetDiagnosis,
  type PasswordResetServices,
} from './password-reset.js';
import type { DatabaseConnection } from '@nocobase/db';
import {
  APIError,
  betterAuth,
  BASE_ERROR_CODES,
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
import {
  createAuthEndpoint,
  createAuthMiddleware,
  createEmailVerificationToken,
} from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { findInvalidTrustedProxies } from '@better-auth/core/utils/ip';
import {
  accountDisabledError,
  accountStatePlugin,
  guardSessionLookups,
  isInactiveUser,
} from './account-state.js';
import { trustDeviceDaysOf } from './authenticators/two-factor.js';
import { managedLinkingPlugin } from './managed-linking.js';
import { configuredProviders } from './settings.js';
import { unlinkGuardPlugin } from './unlink-guard.js';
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

export interface AuthOptions extends Omit<BetterAuthOptions, 'database'> {
  connection: DatabaseConnection;
  email?: AuthEmailConfig;
  passwordReset?: PasswordResetConfig;
  passwordResetServices?: PasswordResetServices;
  /**
   * Whether signing in with a username is on when `plugins` holds no `username()`. On unless this is `false`, as when
   * the configuration turns the `username` authenticator off.
   */
  defaultUsername?: boolean;
  /**
   * The providers `auth.authenticators` configures, rather than `socialProviders` or `plugins`. Their accounts are
   * linked only when a signed-in person asks, whatever the email address.
   */
  managedProviderIds?: ReadonlySet<string>;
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
  /**
   * The actions it was given that its user holds, by `<resource id>/<action>`. A route that lets it pass permissions on,
   * such as one issuing API keys, bounds them by these and refuses a credential that does not say.
   */
  readonly actions?: () => Promise<ReadonlySet<string>>;
}

/**
 * The security requirements of a route a person, an API key or an agent may call: each is bounded by the action the
 * route checks, which `cliRoute({ action })` names, and a key or an agent holds only the actions it was given.
 */
export const credentialRouteSecurity: Record<string, string[]>[] = [
  { cookieAuth: [] },
  { apiKeyAuth: [] },
  { runToken: [] },
];

/**
 * Whether the issued credential of a request, if any, was given an action (`<resource id>/<action>`). The route's
 * declared action is checked before it runs; ask this for one that depends on the request, such as a field it changes.
 */
export async function credentialHolds(
  auth: AuthSession | undefined,
  action: string,
): Promise<boolean> {
  if (!auth?.credential) return true;
  return (await auth.credential.actions?.())?.has(action) ?? false;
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
    authHttpIdentity?: { readonly userId: string; readonly apiKeyId?: string };
  };
}

/** How `Auth.getSession()` resolves a request's credential. */
export interface GetSessionOptions {
  /**
   * Leave the session's expiry as it is instead of extending it. A read that must not change state, such as
   * deciding whether a request may read the API documentation, passes `true`.
   */
  readonly disableRefresh?: boolean;
  /**
   * @deprecated Always on: the stored session is checked even when the browser carries a cached one, so a revoked
   * session never authenticates a request.
   */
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
  /** The language of the request, for the emails it causes. */
  readonly locale?: string;
  /** Observe the identity established by the native HTTP endpoint. */
  readonly onIdentity?: (identity: AuthHttpIdentity) => void;
}

/** Who an `/api/auth/*` request acted as, and the record it acted on when that is not the user. */
export interface AuthHttpIdentity {
  readonly userId: string;
  readonly session?: AuthSession;
  /** The API key an `/api-key/create` or `/api-key/delete` request created or deleted: its ID, never the key. */
  readonly apiKeyId?: string;
}

export interface RequiredAuthMiddlewareOptions extends AuthMiddlewareOptions {
  /**
   * Accept scoped credentials: an API key limited to a scope, and every key of a service account. Such a session is
   * refused with 403 `SCOPED_KEY_FORBIDDEN` unless the route opts in, because only a route that authorizes each
   * operation through the authorization plugin (or narrows by the identity's `keyScope` itself) honours the scope.
   */
  scopedKeys?: boolean;
}

/** Not a disabled, deleted or service account, nor an address that stands in for a missing one. */
function receivesVerificationEmail(user: { readonly email: string }): boolean {
  return (
    !isInactiveUser(user) &&
    !isServiceAccount(user) &&
    !isPlaceholderEmail(user.email)
  );
}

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
  private auth!: ReturnType<Auth['createBetterAuth']>;
  private readonly httpObservers = new WeakMap<
    Request,
    NonNullable<AuthRequestOptions['onIdentity']>
  >();
  private readonly connection: DatabaseConnection;
  private options!: AuthOptions;
  private resetPolicy!: PasswordResetPolicy;
  /** Sends verification emails through the selected mailer; absent while the code sends them or none is needed. */
  private verificationMail?: EmailVerificationMail;
  /** Whether the HTTP request being served sent a verification email because its sign-in was refused without one. */
  private readonly signInVerification = new AsyncLocalStorage<{
    sent: boolean;
  }>();
  /**
   * What `reconfigure()` replaced and is still finishing the emails it was sending. Each closes once they are sent;
   * `close()` ends those still here.
   */
  private readonly retiring = new Set<{ close(): Promise<void> }>();
  private closePromise?: Promise<void>;
  /** Created by this instance when the caller supplied no sender; borrowed by connection bindings. */
  private readonly ownedSenders: MailSender[] = [];
  private scopedCredentialChecks = new Set<ScopedCredentialCheck>();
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
    this.connection = options.connection;
    this.configure(options);
  }

  /**
   * Applies changed settings, such as whether people may sign up, the password lengths, the session lifetime or the
   * rate limit, to the requests that start from now on. Better Auth reads its options once, so its instance is built
   * again; what other plugins registered here (credential checks, user initializers) stays. The connection stays as
   * well. A request already running finishes under the settings it started with.
   */
  reconfigure(options: Omit<AuthOptions, 'connection'>): void {
    const previous = [this.resetPolicy, this.verificationMail];
    const running = {
      options: this.options,
      resetPolicy: this.resetPolicy,
      verificationMail: this.verificationMail,
    };
    try {
      this.configure({ ...options, connection: this.connection });
    } catch (error) {
      // Options Better Auth refuses must not leave the instance half changed: it keeps serving with the previous ones.
      Object.assign(this, running);
      throw error;
    }
    for (const replaced of previous) if (replaced) this.retire(replaced);
  }

  /** Closes what `reconfigure()` replaced once the emails it is still sending have finished. */
  private retire(replaced: {
    idle(): Promise<void>;
    close(): Promise<void>;
  }): void {
    this.retiring.add(replaced);
    void replaced
      .idle()
      .then(() => replaced.close())
      .catch(() => undefined)
      .finally(() => this.retiring.delete(replaced));
  }

  private configure(options: AuthOptions): void {
    const {
      connection,
      email,
      passwordReset,
      passwordResetServices,
      defaultUsername: _defaultUsername,
      managedProviderIds: _managedProviderIds,
      ...config
    } = options;
    if (!config.secret?.trim() && !config.secrets?.length) {
      throw new Error('Authentication secret is required.');
    }
    const invalidProxies = findInvalidTrustedProxies(
      config.advanced?.ipAddress?.trustedProxies ?? [],
    );
    if (invalidProxies.length)
      throw new Error(
        `auth.advanced.ipAddress.trustedProxies accepts only IP addresses and CIDR ranges: ${invalidProxies.join(', ')}.`,
      );
    let resetServices: PasswordResetServices = passwordResetServices ?? {};
    if (!Object.hasOwn(resetServices, 'sender')) {
      // Preserve standalone inline/legacy/default selection; named mailers are injected by the caller.
      const selection = createPasswordResetSender(resolveMailSenderFactory(), {
        email,
        passwordReset,
        legacyChannels: resetServices.legacyChannels,
      });
      if (selection.sender) this.ownedSenders.push(selection.sender);
      resetServices = {
        ...resetServices,
        sender: selection.sender,
        legacySender: selection.legacy,
      };
    }
    // The selected sender is kept, so building again for changed settings does not select or create another.
    this.options = { ...options, passwordResetServices: resetServices };
    this.resetPolicy = new PasswordResetPolicy(
      passwordReset ?? {},
      config,
      connection,
      resetServices,
      email,
    );
    const { resetPolicy } = this;
    this.verificationMail = EmailVerificationMail.for(
      config,
      resetServices.sender,
      () => resetPolicy.requestLocale(),
      resetServices.report,
    );
    this.auth = this.createBetterAuth(config, connection);
  }

  private createBetterAuth(
    config: Omit<
      AuthOptions,
      | 'connection'
      | 'email'
      | 'passwordReset'
      | 'passwordResetServices'
      | 'defaultUsername'
      | 'managedProviderIds'
    >,
    connection: DatabaseConnection,
  ) {
    // The services `configure()` selected for this build, so a reset reaches the realtime connections it should end.
    const resetServices = this.options.passwordResetServices ?? {};
    const isUsername = (plugin: BetterAuthPlugin): boolean =>
      plugin.id === 'username';
    const configuresUsername = (config.plugins ?? []).some(isUsername);
    // Better Auth's own switch closes `/sign-in/email` only, so the plugin behind `/sign-in/username` goes with it.
    const passwordSignIn = config.emailAndPassword?.enabled !== false;
    const hasUsername =
      passwordSignIn &&
      (configuresUsername || this.options.defaultUsername !== false);
    const plugins = !passwordSignIn
      ? config.plugins?.filter((plugin) => !isUsername(plugin))
      : configuresUsername || !hasUsername
        ? config.plugins
        : [username({ displayUsername: false }), ...(config.plugins ?? [])];
    // The `username()` plugin declares this field. Without the plugin nobody signs in with a username, but people keep
    // theirs, and administrators still see and edit them. Typed as nothing, so the instance's own types stay the same.
    const keptUsername: Record<never, never> = hasUsername
      ? {}
      : {
          username: {
            type: 'string',
            required: false,
            unique: true,
            input: false,
          },
        };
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
        const apiKeyId = apiKeyIdOf(context);
        observer({
          userId: session.user.id,
          session,
          ...(apiKeyId ? { apiKeyId } : {}),
        });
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
    const requestGuard = createAuthMiddleware(async (context) => {
      guardSessionLookups(context);
      applyPasswordLimits(context);
    });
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
    const { verificationMail } = this;
    const customVerification = config.emailVerification?.sendVerificationEmail;
    // Every verification email passes here, whoever asks for it. Skipping one is not reported to the caller: the resend
    // endpoint must answer the same for every address. A refused sign-in names no page to return to, so its link leads
    // to the sign-in page, which also explains a link that no longer works.
    const sendVerificationEmail: VerificationSender = async (data, request) => {
      if (!receivesVerificationEmail(data.user)) return;
      const signIn =
        request && new URL(request.url).pathname.includes('/sign-in/');
      let email = data;
      if (signIn) {
        const url = new URL(data.url);
        if (url.searchParams.get('callbackURL') === '/')
          url.searchParams.set('callbackURL', signInPagePath(config.basePath));
        email = { ...data, url: url.href };
      }
      let sent = true;
      if (verificationMail) sent = await verificationMail.submit(email);
      else await customVerification?.(email, request);
      const store = this.signInVerification.getStore();
      if (signIn && store) store.sent = sent;
    };
    return betterAuth({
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
        accountStatePlugin({
          protectUsernameAvailability:
            config.emailAndPassword?.disableSignUp === true,
        }),
        managedLinkingPlugin(this.options.managedProviderIds ?? new Set()),
        verificationEmailSentPlugin(
          () => this.signInVerification.getStore()?.sent === true,
        ),
        ...(passwordSignIn
          ? []
          : [
              unlinkGuardPlugin(async () =>
                (await configuredProviders(this))
                  .filter(({ missing }) => !missing.length)
                  .map(({ id }) => id),
              ),
            ]),
      ],
      hooks: {
        ...config.hooks,
        // Delegate the original middleware with its header/response envelope intact.
        before: Object.assign(
          async (...args: Parameters<typeof configuredBefore>) => {
            await resetGate(...args);
            await requestGuard(...args);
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
          // Signed-out sessions must not keep their live connections either.
          try {
            await resetServices.disconnectUser?.(data.user.id);
          } catch {
            resetServices.report?.('disconnect');
          }
        },
        enabled: config.emailAndPassword?.enabled ?? true,
        ...(this.resetPolicy.available
          ? { sendResetPassword: this.resetPolicy.send }
          : { sendResetPassword: undefined }),
        // Whoever sends the link, a reset ends every session the old password opened.
        revokeSessionsOnPasswordReset:
          config.emailAndPassword?.revokeSessionsOnPasswordReset ?? true,
        ...(this.resetPolicy.automatic
          ? {
              resetPasswordTokenExpiresIn:
                config.emailAndPassword?.resetPasswordTokenExpiresIn ?? 3600,
            }
          : {}),
      },
      account: {
        ...config.account,
        encryptOAuthTokens: config.account?.encryptOAuthTokens ?? true,
      },
      ...(config.emailAndPassword?.requireEmailVerification === true &&
      (verificationMail || customVerification)
        ? {
            emailVerification: {
              ...config.emailVerification,
              // An account an invitation or an administrator created, or from before verification was required, has no
              // other way to get the email.
              sendOnSignIn: config.emailVerification?.sendOnSignIn ?? true,
              sendVerificationEmail,
            },
          }
        : {}),
      user: {
        ...config.user,
        additionalFields: {
          ...keptUsername,
          ...config.user?.additionalFields,
          deletedAt: { type: 'date', required: false, input: false },
          deletedBy: { type: 'string', required: false, input: false },
          disabledAt: {
            type: 'date',
            required: false,
            input: false,
          },
          // Kept when the account is enabled again; never sent to clients.
          lastDisabledAt: {
            type: 'date',
            required: false,
            input: false,
            returned: false,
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
                    .select(['disabledAt', 'deletedAt', 'kind'])
                    .where('id', '=', session.userId)
                    .executeTakeFirst();
              const service = isServiceAccount(user);
              if (isInactiveUser(user) || service) {
                // A login already in flight may persist after user deletion.
                // Remove its new session before returning it to the caller.
                const adapter =
                  context?.context.internalAdapter ??
                  (await this.currentContext()).internalAdapter;
                await adapter.deleteSession(session.token);
                if (service) throw serviceAccountRefusal();
                throw accountDisabledError();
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
                    .select(['id', 'disabledAt', 'deletedAt', 'kind'])
                    .where('id', '=', candidate.userId)
                    .executeTakeFirst();
              if (isInactiveUser(user)) throw accountDisabledError();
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

  /**
   * Serves Better Auth's endpoints. Better Auth reads the client address (rate limits, a session's IP address) from
   * forwarding headers; they reach it only as the address anchored to the transport's peer, so a client cannot choose
   * its own rate-limit bucket and a direct connection is not mistaken for an unknown one.
   */
  async handler(
    request: Request,
    options: AuthRequestOptions = {},
  ): Promise<Response> {
    const anchored = this.withAnchoredClientAddress(
      request,
      options.clientAddress,
    );
    if (options.onIdentity)
      this.httpObservers.set(anchored, options.onIdentity);
    try {
      return await this.resetPolicy.runRequest(options, () =>
        this.signInVerification.run({ sent: false }, () =>
          this.auth.handler(anchored),
        ),
      );
    } finally {
      if (options.onIdentity) this.httpObservers.delete(anchored);
    }
  }

  /** The request with its client-address headers replaced by the one address resolved from `peer`, or none. */
  private withAnchoredClientAddress(
    request: Request,
    peer: string | undefined,
  ): Request {
    const names = this.options.advanced?.ipAddress?.ipAddressHeaders ?? [
      'x-forwarded-for',
    ];
    const address = this.clientAddress(request, peer);
    const headers = new Headers(request.headers);
    for (const name of names) headers.delete(name);
    if (address) headers.set(names[0] ?? 'x-forwarded-for', address);
    const init: RequestInit & { duplex?: 'half' } = {
      method: request.method,
      headers,
      signal: request.signal,
      redirect: request.redirect,
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
      init.duplex = 'half';
    }
    return new Request(request.url, init);
  }

  /**
   * Creates an ordinary browser session after a trusted caller has authorized this sign-in. Has no HTTP endpoint;
   * callers own their access policy. Session hooks, disabled/service-account checks and cookie configuration apply.
   */
  async signInUser(
    userId: string,
    request: Request,
    options: AuthRequestOptions = {},
  ): Promise<Response> {
    if (options.onIdentity) this.httpObservers.set(request, options.onIdentity);
    try {
      return await this.resetPolicy.runRequest(options, () =>
        this.auth.api.signInUser({
          body: { userId },
          headers: request.headers,
          request,
          asResponse: true,
        }),
      );
    } finally {
      if (options.onIdentity) this.httpObservers.delete(request);
    }
  }

  /**
   * Sends the verification email to an account trusted server code created, once that change has committed. Does nothing
   * while verification is not required, for a verified address or an account that gets none, or when nothing can send the email or no fixed public
   * origin exists to build its link from; the person's first sign-in then sends it. Never rejects: the account exists
   * whether or not the email could be sent.
   */
  async sendVerificationEmail(
    userId: string,
    options: Pick<AuthRequestOptions, 'locale'> = {},
  ): Promise<void> {
    try {
      const context = await this.currentContext();
      const { emailAndPassword, emailVerification, basePath } = context.options;
      if (
        emailAndPassword?.requireEmailVerification !== true ||
        !emailVerification?.sendVerificationEmail ||
        !context.baseURL
      )
        return;
      const user = await context.internalAdapter.findUserById(userId);
      if (!user || user.emailVerified || !receivesVerificationEmail(user))
        return;
      const token = await createEmailVerificationToken(
        context.secret,
        user.email,
        undefined,
        emailVerification.expiresIn,
        { userId: user.id },
      );
      const query = new URLSearchParams({
        token,
        callbackURL: signInPagePath(basePath),
      });
      await this.resetPolicy.runRequest(options, () =>
        emailVerification.sendVerificationEmail?.({
          user,
          url: `${context.baseURL}/verify-email?${query.toString()}`,
          token,
        }),
      );
    } catch {
      this.options.passwordResetServices?.report?.('sender');
    }
  }

  /** Whether people can sign in with a password now, by email address or username. */
  passwordSignInAvailable(): boolean {
    return this.resetPolicy.diagnosis.passwordSignIn;
  }

  /** For how many days a person can trust a device, which then skips the two-factor code; `0` when they cannot. */
  trustDeviceDays(): number {
    return trustDeviceDaysOf(this.plugin('two-factor'));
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
      [
        ...[this.resetPolicy, this.verificationMail, ...this.retiring].map(
          (owned) => () => owned?.close(),
        ),
        ...this.ownedSenders.map((sender) => () => sender.close()),
      ],
      'Authentication shutdown failed.',
    );
    return this.closePromise;
  }

  /** Better Auth's context, typed loosely so the instance's own options do not depend on it. */
  private currentContext(): Promise<AuthContext> {
    return this.auth.$context as unknown as Promise<AuthContext>;
  }

  async getSession(
    headers: Headers,
    options: GetSessionOptions = {},
  ): Promise<AuthSession> {
    for (const resolve of [...this.credentialResolvers]) {
      const credential = await resolve(headers);
      if (credential) return this.credentialSession(credential);
    }
    // A cached session cookie outlives revocation; only the stored session says whether it is still valid.
    const session = await this.auth.api.getSession({
      headers,
      query: {
        disableRefresh: options.disableRefresh,
        disableCookieCache: true,
      },
    });
    if (!session) return null;
    const user = await this.connection.query
      .selectFrom('user')
      .select(['id', 'disabledAt', 'deletedAt'])
      .where('id', '=', session.user.id)
      .executeTakeFirst();
    if (isInactiveUser(user)) return null;
    return session;
  }

  /** The session of an issued credential: its user, unless gone or disabled. */
  private async credentialSession(
    credential: IssuedCredential,
  ): Promise<AuthSession> {
    const context = await this.auth.$context;
    const user = await context.internalAdapter.findUserById(credential.userId);
    if (!user || isInactiveUser(user)) return null;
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

  private async prepareSession(
    context: Context<AuthEnv>,
    options: AuthMiddlewareOptions,
  ): Promise<{ auth: AuthSession } | { response: Response } | { skip: true }> {
    const originFailure = await this.checkCookieWriteOrigin(context);
    if (originFailure) return { response: originFailure };
    if (options.skip?.(context)) return { skip: true };
    try {
      return { auth: await this.getSession(context.req.raw.headers) };
    } catch (error) {
      if (error instanceof APIError)
        return { response: rejectedCredential(context, error) };
      throw error;
    }
  }

  optional(options: AuthMiddlewareOptions = {}): MiddlewareHandler<AuthEnv> {
    return async (context, next) => {
      const session = await this.prepareSession(context, options);
      if ('response' in session) return session.response;
      if ('skip' in session) {
        await next();
        return;
      }
      const { auth } = session;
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
      const session = await this.prepareSession(context, options);
      if ('response' in session) return session.response;
      if ('skip' in session) {
        await next();
        return;
      }
      const { auth } = session;
      if (!auth) {
        return apiErrorHandler(
          new ApiError({
            status: 'UNAUTHENTICATED',
            reason: 'AUTHENTICATION_REQUIRED',
            domain: 'authentication',
            message: 'Authentication required.',
          }),
          context,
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
        return credentialNotAccepted(context);
      if (
        !options.scopedKeys &&
        admission !== true &&
        (await this.isScopedSession(auth, context.req.raw))
      ) {
        return apiErrorHandler(
          new ApiError({
            status: 'PERMISSION_DENIED',
            reason: 'SCOPED_KEY_FORBIDDEN',
            domain: 'authentication',
            message:
              'This endpoint does not accept scoped API keys or service-account keys.',
          }),
          context,
        );
      }
      await next();
    };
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

/** The API key an `/api-key/create` or `/api-key/delete` request acted on: its ID, read from the result or the body. */
function apiKeyIdOf(context: {
  readonly path?: string;
  readonly body?: unknown;
  readonly context: { readonly returned?: unknown };
}): string | undefined {
  const source =
    context.path === '/api-key/create'
      ? context.context.returned
      : context.path === '/api-key/delete'
        ? context.body
        : undefined;
  if (!source || typeof source !== 'object') return undefined;
  const id: unknown = Reflect.get(
    source,
    context.path === '/api-key/create' ? 'id' : 'keyId',
  );
  return typeof id === 'string' && id ? id : undefined;
}

// Better Auth uses one limit for both fields. Replace only the request's password
// object so concurrent registrations and resets keep the configured policy.
const existingPasswordPaths = new Set([
  '/sign-in/email',
  '/sign-in/username',
  '/verify-password',
  '/delete-user',
  '/two-factor/enable',
  '/two-factor/disable',
  '/two-factor/get-totp-uri',
  '/two-factor/generate-backup-codes',
]);

function applyPasswordLimits({
  path,
  body,
  context,
}: {
  path: string;
  body?: { newPassword?: string; currentPassword?: string };
  context: Pick<AuthContext, 'password'>;
}): void {
  const { password } = context;
  const maxPasswordLength = AUTH_NUMBER_LIMITS.passwordLength.max;
  if (path === '/change-password') {
    if (
      body?.newPassword &&
      body.newPassword.length > password.config.maxPasswordLength
    )
      throw APIError.from('BAD_REQUEST', BASE_ERROR_CODES.PASSWORD_TOO_LONG);
    if (
      body?.currentPassword &&
      body.currentPassword.length > maxPasswordLength
    )
      throw APIError.from('BAD_REQUEST', BASE_ERROR_CODES.INVALID_PASSWORD);
  } else if (!existingPasswordPaths.has(path)) return;
  context.password = {
    ...password,
    config: { ...password.config, maxPasswordLength },
  };
}
