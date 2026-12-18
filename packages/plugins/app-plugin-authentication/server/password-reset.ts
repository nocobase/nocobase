import type { MailSendView } from '@nocobase/app-server/mailers';
import { assertAuthEmailConfig, type AuthEmailConfig } from './email-config.js';
import { createHash } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { MailExecutions, type EmailMessage } from '@nocobase/mailer';
import type { DatabaseConnection } from '@nocobase/db';
import {
  APIError,
  type AuthContext,
  type BetterAuthOptions,
  type BetterAuthPlugin,
} from 'better-auth';
import { createAuthMiddleware, getIP } from 'better-auth/api';

import { configuredResetOrigin } from './public-origin.js';

export function resolveClientAddress(
  headers: Headers | undefined,
  peer: string | undefined,
  options: BetterAuthOptions,
): string | null {
  if (!peer) return null;
  const ipOptions = options.advanced?.ipAddress;
  const anchored = new Headers();
  for (const name of ipOptions?.ipAddressHeaders ?? ['x-forwarded-for']) {
    // Anchor proxy parsing to the actual peer. An untrusted peer wins over every forwarded value.
    const forwarded = ipOptions?.trustedProxies?.length
      ? headers?.get(name)
      : undefined;
    anchored.set(name, forwarded ? `${forwarded},${peer}` : peer);
  }
  return getIP(anchored, options);
}

type ResetSender = NonNullable<
  NonNullable<BetterAuthOptions['emailAndPassword']>['sendResetPassword']
>;
type ResetData = Parameters<ResetSender>[0];

export interface PasswordResetConfig {
  readonly enabled?: boolean;
  /** Named application mailer; omission retains existing inline/channel/default selection. */
  readonly mailer?: string;
  /** @deprecated Legacy applications only. Configure mailers instead. */
  readonly emailChannel?: string;
  readonly template?: (data: ResetData, appName: string) => EmailMessage;
}

export interface PasswordResetServices {
  /** A caller-created sender. Auth uses it but does not close or revalidate it. */
  readonly sender?: MailSendView;
  /** Whether `sender` came from a deprecated notification channel. */
  readonly legacySender?: boolean;
  /** Legacy channels a standalone Auth selects from when no sender is given. */
  readonly legacyChannels?: Readonly<Record<string, unknown>>;
  readonly increment?: (key: string) => Promise<number>;
  readonly warning?: (message: string) => void;
  readonly report?: (category: string) => void;
  readonly executions?: MailExecutions;
  /** Closes a user's live connections after a password reset ended their sessions. */
  readonly disconnectUser?: (userId: string) => void | Promise<void>;
}

/** How many password reset requests one client address, or one email address, may make in a window. */
const RESET_REQUEST_LIMIT = 3;
const RESET_REQUEST_WINDOW_MS = 60_000;
/** The most client addresses and email addresses a standalone Auth remembers; the least recently used go first. */
const MAX_RESET_BUCKETS = 10_000;

/**
 * Why email password reset is or is not available, from the same values `PasswordResetPolicy.available` is computed
 * from, so a settings page and the sign-in page cannot disagree.
 */
export interface PasswordResetDiagnosis {
  readonly available: boolean;
  /** Password sign-in is on (`auth.emailAndPassword.enabled` is not `false`). */
  readonly passwordSignIn: boolean;
  /** `auth.passwordReset.enabled` is `true`. */
  readonly enabled: boolean;
  /** `auth.passwordReset.enabled` is explicitly `false`. */
  readonly disabled: boolean;
  /** `auth.emailAndPassword.sendResetPassword` is the application's own callback, which takes precedence. */
  readonly customSender: boolean;
  /** A mail sender was selected for reset emails. */
  readonly sender: boolean;
  /** The application has a fixed public origin to build reset links from. */
  readonly publicOrigin: boolean;
}

export class PasswordResetPolicy {
  public readonly available: boolean;
  public readonly automatic: boolean;
  public readonly diagnosis: PasswordResetDiagnosis;
  private readonly sender: ResetSender | undefined;
  private readonly executions: MailExecutions;
  private readonly customSender: boolean;
  private closePromise?: Promise<void>;
  private readonly buckets = new Map<
    string,
    { count: number; expires: number }
  >();
  private readonly resetWrites = new AsyncLocalStorage<string>();
  private readonly requestAddress = new AsyncLocalStorage<string | undefined>();

  public constructor(
    config: PasswordResetConfig,
    private readonly options: BetterAuthOptions,
    private readonly connection: DatabaseConnection,
    private readonly services: PasswordResetServices,
    email?: AuthEmailConfig,
  ) {
    assertAuthEmailConfig(email);
    this.executions = services.executions ?? new MailExecutions();
    const configuredSender = options.emailAndPassword?.sendResetPassword;
    const custom =
      typeof configuredSender === 'function' ? configuredSender : undefined;
    this.customSender = custom !== undefined;
    const selected = services.sender;
    this.automatic =
      !custom &&
      config.enabled === true &&
      configuredResetOrigin(options.baseURL) &&
      selected !== undefined;
    this.available =
      options.emailAndPassword?.enabled !== false &&
      config.enabled !== false &&
      (Boolean(custom) || this.automatic);
    this.diagnosis = {
      available: this.available,
      passwordSignIn: options.emailAndPassword?.enabled !== false,
      enabled: config.enabled === true,
      disabled: config.enabled === false,
      customSender: custom !== undefined,
      sender: selected !== undefined,
      publicOrigin: configuredResetOrigin(options.baseURL),
    };
    if (this.available) {
      if (custom && config.mailer !== undefined)
        services.warning?.(
          'auth.passwordReset.mailer is unused; auth.emailAndPassword.sendResetPassword takes precedence.',
        );
      if (custom && email !== undefined)
        services.warning?.(
          'auth.email is unused for password reset; auth.emailAndPassword.sendResetPassword takes precedence.',
        );
      if (
        config.emailChannel !== undefined &&
        (custom || config.mailer !== undefined || email !== undefined)
      )
        services.warning?.(
          custom
            ? 'auth.passwordReset.emailChannel is unused; auth.emailAndPassword.sendResetPassword takes precedence.'
            : config.mailer !== undefined
              ? 'auth.passwordReset.emailChannel is unused; auth.passwordReset.mailer takes precedence.'
              : 'auth.passwordReset.emailChannel is unused; auth.email takes precedence.',
        );
      if (custom && !configuredResetOrigin(options.baseURL))
        services.warning?.(
          'auth.emailAndPassword.sendResetPassword receives reset links built from the request Host header, because the application has no fixed public origin. Set app.publicOrigin, or check the link before sending it.',
        );
      if (
        this.automatic &&
        email === undefined &&
        services.legacySender === true
      )
        services.warning?.(
          'auth.passwordReset.emailChannel is deprecated. Migrate to mailers and auth.passwordReset.mailer; legacy applications remain supported.',
        );
    }
    this.sender = this.available
      ? (custom ??
        (async (data, request) => {
          const message = (config.template ?? defaultPasswordResetEmail)(
            data,
            options.appName ?? 'NocoBase',
          );
          const sendOptions = { signal: request?.signal };
          const result = await selected!.send(message, sendOptions);
          if (result.status !== 'accepted')
            services.report?.(result.error.category);
        }))
      : undefined;
  }

  /**
   * Whether `userId` may reset a password: an active person with a password. With `issuedAt`, the time a reset link
   * was issued, the link must also be newer than the password, so a link sent before an administrator set a new
   * password, or before the user changed it, no longer works.
   */
  public async eligible(
    userId: string,
    adapter?: Pick<
      AuthContext['internalAdapter'],
      'findUserById' | 'findCredentialAccount'
    > &
      Partial<Pick<AuthContext['internalAdapter'], 'findVerificationValue'>>,
    issuedAt?: unknown,
  ): Promise<boolean> {
    // Request checks must use Better Auth's adapter so they join its current transaction.
    const user = adapter
      ? await adapter.findUserById(userId)
      : await this.connection.query
          .selectFrom('user')
          .select(['id', 'kind', 'disabledAt', 'deletedAt'])
          .where('id', '=', userId)
          .executeTakeFirst();
    if (
      !user ||
      Reflect.get(user, 'kind') === 'service' ||
      Reflect.get(user, 'disabledAt') != null ||
      Reflect.get(user, 'deletedAt') != null
    )
      return false;
    const credential = adapter
      ? await adapter.findCredentialAccount(userId)
      : await this.connection.query
          .selectFrom('account')
          .select(['password', 'updatedAt'])
          .where('userId', '=', userId)
          .where('providerId', '=', 'credential')
          .executeTakeFirst();
    if (
      typeof credential?.password !== 'string' ||
      credential.password.length === 0
    )
      return false;
    const issued = timeOf(issuedAt);
    if (issued === undefined) return true;
    const changed = timeOf(credential.updatedAt);
    if (changed !== undefined && issued < changed) return false;
    // A link issued before the account was disabled stays void after it is enabled again.
    const voided = await adapter?.findVerificationValue?.(
      voidedResetLinksIdentifier(userId),
    );
    const voidedAt = timeOf(voided?.createdAt);
    return voidedAt === undefined || issued >= voidedAt;
  }

  /** Return immediately; only original completion releases the reserved slot. */
  public send: ResetSender = async (data, request): Promise<void> => {
    if (!this.sender || !this.available) return;
    const execution = this.executions.submit(async (signal) => {
      if (!(await this.eligible(data.user.id)) || signal.aborted) return;
      // Abort is advisory for custom callbacks; ignoring it retains the execution slot.
      const backgroundRequest = request
        ? requestWithSignal(request, signal)
        : this.automatic
          ? new Request(data.url, { signal })
          : undefined;
      await this.sender!(data, backgroundRequest);
    });
    if (!execution) {
      this.services.report?.('capacity');
      return;
    }
    void execution.completion.catch(() => this.services.report?.('sender'));
  };

  public async prepareRequest(ctx: {
    readonly path?: string;
    readonly request?: Request;
    readonly context: { logger: AuthContext['logger'] };
  }): Promise<void> {
    if (
      ctx.path !== '/request-password-reset' &&
      ctx.path !== '/reset-password' &&
      !ctx.path?.startsWith('/reset-password/')
    )
      return;
    // Dispatch owns a fresh context for this request. Provider errors never reach ordinary auth logs.
    const originalLogger = ctx.context.logger;
    const safeLog = (): void => this.services.report?.('request');
    ctx.context.logger = {
      ...originalLogger,
      debug: safeLog,
      info: safeLog,
      warn: safeLog,
      error: safeLog,
      success: safeLog,
    };
    if (!this.available)
      throw APIError.from('BAD_REQUEST', {
        code: 'RESET_PASSWORD_DISABLED',
        message: 'Password reset is disabled.',
      });
    if (ctx.path === '/request-password-reset') {
      const ip = this.clientAddress(ctx.request);
      const body: unknown = Reflect.get(ctx, 'body');
      const email: unknown =
        body && typeof body === 'object'
          ? Reflect.get(body, 'email')
          : undefined;
      // Per address, and per email so rotating addresses cannot flood one mailbox.
      const keys = [
        ip ?? 'no-trusted-ip',
        ...(typeof email === 'string' && email.trim()
          ? [`email:${email.trim().toLowerCase()}`]
          : []),
      ];
      for (const key of keys)
        if (
          (await this.increment(
            createHash('sha256').update(key).digest('hex'),
          )) > RESET_REQUEST_LIMIT
        )
          throw APIError.from('TOO_MANY_REQUESTS', {
            code: 'PASSWORD_RESET_RATE_LIMIT',
            message: 'Please try again later.',
          });
    }
  }

  public plugin(): BetterAuthPlugin {
    return {
      id: 'password-reset-policy',
      hooks: {
        before: [
          {
            matcher: (ctx) =>
              ctx.path === '/request-password-reset' ||
              ctx.path === '/reset-password' ||
              ctx.path?.startsWith('/reset-password/') === true,
            handler: createAuthMiddleware(async (ctx) => {
              if (ctx.path === '/request-password-reset') {
                const adapter = ctx.context.internalAdapter;
                // Keep Better Auth's input/origin validation and anonymous missing-user response for every account state.
                ctx.context.internalAdapter = {
                  ...adapter,
                  findUserByEmail: async (email, options) => {
                    const user = await adapter.findUserByEmail(email, options);
                    return user && !(await this.eligible(user.user.id, adapter))
                      ? null
                      : user;
                  },
                };
                return;
              }
              if (ctx.path !== '/reset-password') {
                const adapter = ctx.context.internalAdapter;
                // Let the endpoint validate callbackURL and use its normal invalid-link redirect.
                ctx.context.internalAdapter = {
                  ...adapter,
                  findVerificationValue: async (identifier) => {
                    const value =
                      await adapter.findVerificationValue(identifier);
                    return value &&
                      identifier.startsWith('reset-password:') &&
                      !(await this.eligible(
                        value.value,
                        adapter,
                        value.createdAt,
                      ))
                      ? null
                      : value;
                  },
                };
                return;
              }
              const body: unknown = ctx.body;
              const token: unknown =
                (body && typeof body === 'object'
                  ? (Reflect.get(body, 'token') as unknown)
                  : undefined) || ctx.query?.token;
              if (typeof token !== 'string') return;
              const verification =
                await ctx.context.internalAdapter.findVerificationValue(
                  `reset-password:${token}`,
                );
              if (
                verification &&
                !(await this.eligible(
                  verification.value,
                  ctx.context.internalAdapter,
                  verification.createdAt,
                ))
              )
                throw APIError.from('BAD_REQUEST', {
                  code: 'INVALID_TOKEN',
                  message: 'Invalid token.',
                });
              if (ctx.path === '/reset-password') {
                const adapter = ctx.context.internalAdapter;
                ctx.context.internalAdapter = {
                  ...adapter,
                  updatePassword: async (userId, password) => {
                    if (!(await this.eligible(userId, adapter)))
                      throw APIError.from('BAD_REQUEST', {
                        code: 'INVALID_TOKEN',
                        message: 'Invalid token.',
                      });
                    return this.resetWrites.run(userId, () =>
                      adapter.updatePassword(userId, password),
                    );
                  },
                  createAccount: async (account) => {
                    if (!(await this.eligible(account.userId, adapter)))
                      throw APIError.from('BAD_REQUEST', {
                        code: 'INVALID_TOKEN',
                        message: 'Invalid token.',
                      });
                    return this.resetWrites.run(account.userId, () =>
                      adapter.createAccount(account),
                    );
                  },
                };
              }
            }),
          },
        ],
      },
    };
  }

  private async increment(key: string): Promise<number> {
    if (this.services.increment) return this.services.increment(key);
    const now = Date.now();
    const current = this.buckets.get(key);
    const bucket =
      current && current.expires > now
        ? current
        : { count: 0, expires: now + RESET_REQUEST_WINDOW_MS };
    // A standalone Auth instance without caching keeps a bounded memory: the least recently used bucket makes room,
    // so a flood of new addresses never locks out everyone else.
    this.buckets.delete(key);
    for (const [name, other] of this.buckets) {
      if (this.buckets.size < MAX_RESET_BUCKETS && other.expires > now) break;
      this.buckets.delete(name);
    }
    bucket.count += 1;
    this.buckets.set(key, bucket);
    return bucket.count;
  }

  /** Resolves once the reset emails already being sent have finished. */
  public idle(): Promise<void> {
    return this.executions.wait();
  }

  public close(): Promise<void> {
    this.closePromise ??= this.closeInternal();
    return this.closePromise;
  }

  private async closeInternal(): Promise<void> {
    const failures: unknown[] = [];
    try {
      this.executions.stop();
    } catch (error) {
      failures.push(error);
    }

    try {
      const waiting = this.executions.wait();
      if (this.customSender) {
        if (!(await waitBounded(waiting, 5_000)))
          this.services.report?.('shutdown_timeout');
      } else {
        await waiting;
      }
    } catch (error) {
      failures.push(error);
    }
    if (failures.length)
      throw new AggregateError(failures, 'Password reset shutdown failed.');
  }

  public runRequest<T>(address: string | undefined, handler: () => T): T {
    return this.requestAddress.run(address, handler);
  }

  private clientAddress(request: Request | undefined): string | null {
    const peer = this.requestAddress.getStore();
    return resolveClientAddress(request?.headers, peer, this.options);
  }

  public async guardWrite(
    context:
      | { path?: string; context: Pick<AuthContext, 'internalAdapter'> }
      | null
      | undefined,
  ): Promise<void> {
    if (context?.path !== '/reset-password') return;
    const userId = this.resetWrites.getStore();
    if (
      !this.available ||
      !userId ||
      !(await this.eligible(userId, context.context.internalAdapter))
    )
      throw APIError.from('BAD_REQUEST', {
        code: 'INVALID_TOKEN',
        message: 'Invalid token.',
      });
  }
}

async function waitBounded(
  completion: Promise<void>,
  waitMs: number,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), waitMs);
    timer.unref();
  });
  try {
    return await Promise.race([completion.then(() => true), timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** The verification recording when a user's pending reset links were voided, kept where reset links are kept. */
export function voidedResetLinksIdentifier(userId: string): string {
  return `nocobase-reset-links-voided:${userId}`;
}

/**
 * Voids the reset links `userId` was sent so far, wherever Better Auth keeps them (the database or secondary storage,
 * whose entries cannot be listed). The record outlives every link it voids: it lasts as long as a link does.
 */
export async function voidPendingResetLinks(
  context: Pick<AuthContext, 'internalAdapter' | 'options'>,
  userId: string,
): Promise<void> {
  const seconds =
    context.options.emailAndPassword?.resetPasswordTokenExpiresIn ?? 3600;
  await context.internalAdapter.createVerificationValue({
    identifier: voidedResetLinksIdentifier(userId),
    value: userId,
    expiresAt: new Date(Date.now() + seconds * 1000),
  });
}

function timeOf(value: unknown): number | undefined {
  const time =
    value instanceof Date
      ? value.getTime()
      : typeof value === 'string' || typeof value === 'number'
        ? new Date(value).getTime()
        : Number.NaN;
  return Number.isFinite(time) ? time : undefined;
}

/** Keep consumed bodies, HTTP methods and native Request getters intact while exposing advisory cancellation. */
function requestWithSignal(request: Request, signal: AbortSignal): Request {
  return new Proxy(request, {
    get(target, property): unknown {
      if (property === 'signal') return signal;
      const value: unknown = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

export function defaultPasswordResetEmail(
  data: ResetData,
  appName: string,
): EmailMessage {
  const escape = (value: string): string =>
    value.replace(
      /[&<>"']/gu,
      (char) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[char]!,
    );
  return {
    to: data.user.email,
    subject: `${appName} — Reset your password / 重置密码`,
    text: `Reset your ${appName} password using this link:\n${data.url}\n\n请通过此链接重置密码。若非本人申请，请忽略此邮件。\nIf you did not request this, ignore this email.`,
    html: `<p>Reset your ${escape(appName)} password / 重置密码</p><p><a href="${escape(data.url)}">Reset password / 重置密码</a></p><p>If you did not request this, ignore this email. 若非本人申请，请忽略此邮件。</p>`,
  };
}
