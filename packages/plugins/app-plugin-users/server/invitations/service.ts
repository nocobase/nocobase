/**
 * Email invitations: an address without an account gets a link to create one.
 *
 * - An address that already has an account is reported back (`existingUser`) and nothing is sent; the caller decides
 *   what that account gets.
 * - Each invitation's token authorizes only that invitation's roles and data. Other invitations for the same address
 *   need their own tokens; an existing account must also authenticate before accepting an invitation.
 * - Only token hashes are stored. Authorized inviters may deliver the link themselves when email is unavailable.
 *   Accepting an invitation creates an account without claiming that its email address has been verified.
 */
import { randomUUID } from 'node:crypto';

import {
  UserAdministrationError,
  type UserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';
import type { I18nRuntime } from '@nocobase/i18n';

import { USER_LOCALE_PREFERENCE_KEY } from '../preferences/locale.js';
import type { UserPreferencesService } from '../preferences/service.js';

import {
  UserManagementError,
  type AcceptedUserInvitation,
  type UserInvitation,
  type UserInvitationAcceptedHandler,
  type UserInvitationResult,
  type UserManagementService,
  type UserRoleScope,
  type UserRoleValue,
} from '../tokens.js';
import {
  buildInvitationEmail,
  INVITATION_EMAIL_LOCALES,
  type InvitationMailer,
} from './mail.js';
import {
  InvitationEmailConflict,
  INVITATION_TTL_MS,
  hashToken,
  mintToken,
  normalizeEmails,
  requireOpen,
  statusOf,
} from './rules.js';
import {
  claimInvitation,
  recordInvitationDelivery,
  findInvitation,
  insertInvitation,
  listPending,
  updateInvitation,
  type InvitationRecord,
} from './store.js';

/** Where links point and what the email calls the application. */
export interface InvitationSite {
  /** Only this configured origin may be used in email. Manual links can use the request origin. */
  readonly publicOrigin?: string;
  readonly publicBasePath: string;
  readonly appTitle: string;
}

export interface InvitationManagerOptions {
  readonly database: DatabaseManager;
  readonly users: UserAdministrationService;
  readonly requireScope: (key: string) => UserRoleScope;
  /** The checks account creation applies: known scopes, valid values, required scopes present. */
  readonly validateRoleScopes: (
    roleScopes: Readonly<Record<string, UserRoleValue>>,
  ) => void;
  readonly mailer: InvitationMailer;
  readonly site: InvitationSite;
  readonly onRoleScopesChanged?: (userId: string) => void | Promise<void>;
  /** The application's languages; without it, the languages this plugin has email text for, and no default. */
  readonly i18n?: Pick<I18nRuntime, 'getLocales' | 'getDefaultLocale'>;
  /** Keeps a new account's language; without it, accepting stores none. */
  readonly preferences?: Pick<UserPreferencesService, 'set'>;
}

export type InvitationManager = Pick<
  UserManagementService,
  | 'invite'
  | 'listInvitations'
  | 'getInvitation'
  | 'resendInvitation'
  | 'revokeInvitation'
  | 'lookupInvitation'
  | 'acceptInvitation'
  | 'onInvitationAccepted'
>;

const DELIVERY_CONCURRENCY = 5;
const DELIVERY_BUDGET_MS = 30_000;

/** A link to deliver once the rows have committed. */
interface Outgoing {
  readonly row: InvitationRecord;
  readonly token: string;
  /** The email's language: the row's, or for an older row without one, the resending person's. */
  readonly locale: string | null;
}

function notFound(): UserManagementError {
  return new UserManagementError(
    'INVITATION_NOT_FOUND',
    'This invitation does not exist.',
    404,
  );
}

export function createInvitationManager(
  options: InvitationManagerOptions,
): InvitationManager {
  const { database, users } = options;
  const handlers = new Set<UserInvitationAcceptedHandler>();

  /** The value when the application offers it. */
  function offered(locale: string | null | undefined): string | undefined {
    return locale &&
      (options.i18n?.getLocales() ?? INVITATION_EMAIL_LOCALES).includes(locale)
      ? locale
      : undefined;
  }

  /** The chosen language, else the inviter's when offered, else the application's default. */
  function invitationLocale(
    locale: string | undefined,
    inviterLocale: string | undefined,
  ): string | null {
    if (locale !== undefined) {
      if (offered(locale)) return locale;
      throw new UserManagementError(
        'INVALID_INVITATION',
        `This application does not offer the language "${locale}".`,
        400,
      );
    }
    return offered(inviterLocale) ?? options.i18n?.getDefaultLocale() ?? null;
  }

  // Invite input is capped at 50. Deleted accounts still reserve their email.
  async function usersByEmail(
    emails: readonly string[],
    connection: DatabaseConnection,
    submitted?: readonly string[],
  ) {
    const rows = await connection.query
      .selectFrom('user')
      .select(['id', 'email', 'deletedAt', 'kind'])
      .where('email', 'in', emails)
      .execute();
    const ids = new Map<string, string>();
    for (const row of rows) {
      const email = String(row.email).toLowerCase();
      if (row.deletedAt != null || row.kind !== 'person') {
        const index = submitted?.findIndex(
          (value) => value.trim().toLowerCase() === email,
        );
        if (index !== undefined && index >= 0)
          throw new InvitationEmailConflict(index);
        throw new UserAdministrationError(
          'USER_IDENTITY_CONFLICT',
          'A user with this email or username already exists',
        );
      }
      ids.set(email, String(row.id));
    }
    return ids;
  }

  async function nameOf(userId: string): Promise<string> {
    return (await users.get(userId))?.name ?? userId;
  }

  function linkBase(origin: string | undefined): string {
    const url = URL.parse(options.site.publicOrigin ?? origin ?? '');
    if (
      !url ||
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/'
    )
      throw new UserManagementError(
        'INVALID_INVITATION',
        'Invitation links require a valid HTTP or HTTPS origin.',
      );
    return `${url.origin}${options.site.publicBasePath.replace(/\/+$/u, '')}`;
  }

  async function checkInvitationRoles(
    roles: UserInvitation['roleScopes'],
    actorId: string,
    connection: DatabaseConnection,
  ) {
    for (const [key, value] of Object.entries(roles)) {
      const scope = options.requireScope(key);
      await scope.assertCanInvite?.(value, actorId, connection);
      const allowed = new Set(
        (await scope.options(connection))
          .filter((option) => option.assignable !== false)
          .map((option) => option.value),
      );
      for (const role of typeof value === 'string' ? [value] : value)
        if (!allowed.has(role))
          throw new UserManagementError(
            'INVALID_ROLE_SCOPE_VALUE',
            'The requested role is unavailable.',
          );
    }
  }

  /** Emails a committed invitation once; failure does not prevent private delivery of its link. */
  async function sendInvitation(
    row: InvitationRecord,
    url: string,
    deadline: number,
    locale: string | null,
  ): Promise<boolean> {
    let error: string | null = null;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const inviterName = await nameOf(row.invitedById);
      const remaining = deadline - Date.now();
      if (remaining <= 0)
        throw new Error('Invitation email delivery budget exhausted.');
      await Promise.race([
        buildInvitationEmail({
          to: row.email,
          appTitle: options.site.appTitle,
          inviterName,
          summary: row.summary,
          url,
          expiresAt: new Date(row.expiresAt),
          ...(locale ? { locale } : {}),
          ...(options.i18n
            ? { defaultLocale: options.i18n.getDefaultLocale() }
            : {}),
        }).then((email) => options.mailer.send(email)),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(
            () =>
              reject(
                new Error(
                  'Invitation email delivery timed out; delivery is unknown.',
                ),
              ),
            remaining,
          );
        }),
      ]);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
    } finally {
      if (timeout) clearTimeout(timeout);
    }
    await recordInvitationDelivery(database.connection(), row, error);
    return error === null;
  }

  /** Submits each email after the rows committed and records the outcome on the row. */
  async function deliver(
    outgoing: readonly Outgoing[],
    base: string,
    sendEmail: boolean = true,
  ): Promise<UserInvitationResult[]> {
    const deadline = Date.now() + DELIVERY_BUDGET_MS;
    const results = new Array<UserInvitationResult>(outgoing.length);
    const pending = outgoing.entries();
    async function sendNext(): Promise<void> {
      for (const [index, { row, token, locale }] of pending) {
        let emailSent = false;
        // Check before sending and again afterwards so concurrent closure or rotation never returns a stale link.
        const before = await findInvitation(database.connection(), {
          id: row.id,
        });
        if (
          // Never mail a credential to a destination derived from the request Host.
          options.site.publicOrigin &&
          sendEmail &&
          Date.now() < deadline &&
          before?.tokenHash === row.tokenHash &&
          statusOf(before) === 'pending'
        )
          emailSent = await sendInvitation(
            row,
            `${base}/invite/${token}`,
            deadline,
            locale,
          );
        const current = await findInvitation(database.connection(), {
          id: row.id,
        });
        const isOpen =
          current?.tokenHash === row.tokenHash &&
          statusOf(current) === 'pending';
        results[index] = {
          email: row.email,
          outcome: 'invited',
          invitationId: row.id,
          emailSent: isOpen && emailSent,
          ...(isOpen ? { inviteUrl: `${base}/invite/${token}` } : {}),
        };
      }
    }
    // Share a deadline across workers so slow delivery cannot consume the CLI's request timeout.
    await Promise.all(
      Array.from(
        { length: Math.min(DELIVERY_CONCURRENCY, outgoing.length) },
        sendNext,
      ),
    );
    return results;
  }

  async function view(
    rows: readonly InvitationRecord[],
  ): Promise<UserInvitation[]> {
    const names = new Map<string, string>();
    for (const id of new Set(rows.map((row) => row.invitedById)))
      names.set(id, await nameOf(id));
    const now = new Date();
    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      status: statusOf(row, now),
      invitedBy: {
        id: row.invitedById,
        name: names.get(row.invitedById) ?? row.invitedById,
      },
      roleScopes: row.roleScopes,
      data: row.data,
      summary: row.summary,
      expiresAt: row.expiresAt,
      sentAt: row.sentAt,
      locale: row.locale ?? null,
      createdAt: row.createdAt,
    }));
  }

  return {
    async invite(input) {
      const emails = normalizeEmails(input.emails);
      // Check shape before writing and check the issuer's authority again on acceptance.
      options.validateRoleScopes(input.roleScopes ?? {});
      const locale = invitationLocale(input.locale, input.inviterLocale);
      const base = linkBase(input.origin);
      const direct: UserInvitationResult[] = [];
      const outgoing = await database.transaction(async (connection) => {
        await checkInvitationRoles(
          input.roleScopes ?? {},
          input.invitedBy,
          connection,
        );
        const links: Outgoing[] = [];
        const existing = await usersByEmail(emails, connection, input.emails);
        for (const email of emails) {
          const userId = existing.get(email);
          if (userId) {
            direct.push({ email, outcome: 'existingUser', userId });
            continue;
          }
          const { token, hash } = mintToken();
          const now = new Date();
          const row: InvitationRecord = {
            id: randomUUID(),
            email,
            tokenHash: hash,
            roleScopes: input.roleScopes ?? {},
            data: input.data ?? {},
            summary: [...(input.summary ?? [])],
            status: 'pending',
            invitedById: input.invitedBy,
            expiresAt: new Date(
              now.getTime() + INVITATION_TTL_MS,
            ).toISOString(),
            sentAt: null,
            sendError: null,
            acceptedUserId: null,
            acceptedAt: null,
            locale,
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
          };
          await insertInvitation(connection, row);
          links.push({ row, token, locale });
        }
        return links;
      });
      const sent = await deliver(outgoing, base);
      const byEmail = new Map(
        [...direct, ...sent].map((result) => [result.email, result]),
      );
      return emails.flatMap((email) => byEmail.get(email) ?? []);
    },

    async listInvitations(input = {}) {
      return view(
        await listPending(
          database.connection(),
          input.invitedBy ? { invitedById: input.invitedBy } : {},
        ),
      );
    },

    async getInvitation(id) {
      const row = await findInvitation(database.connection(), { id });
      return row ? (await view([row]))[0] : undefined;
    },

    async resendInvitation(id, input = {}) {
      const base = linkBase(input.origin);
      const outgoing = await database.transaction(async (connection) => {
        const row = await findInvitation(connection, { id });
        if (!row) throw notFound();
        if (row.status !== 'pending')
          throw new UserManagementError(
            'INVITATION_CLOSED',
            'Only a pending invitation can be sent again.',
            409,
          );
        await checkInvitationRoles(
          row.roleScopes,
          input.actorId ?? row.invitedById,
          connection,
        );
        const { token, hash } = mintToken();
        const expiresAt = new Date(
          Date.now() + INVITATION_TTL_MS,
        ).toISOString();
        await updateInvitation(connection, id, {
          tokenHash: hash,
          expiresAt,
          sentAt: null,
          sendError: null,
        });
        return {
          row: { ...row, tokenHash: hash, expiresAt },
          token,
          // Older invitations kept no language: write this send in the resending person's, without storing it.
          locale:
            row.locale ?? invitationLocale(undefined, input.inviterLocale),
        };
      });
      const [result] = await deliver([outgoing], base, input.sendEmail);
      return result;
    },

    async revokeInvitation(id) {
      await database.transaction(async (connection) => {
        const row = await findInvitation(connection, { id });
        if (!row) throw notFound();
        if (row.status !== 'pending')
          throw new UserManagementError(
            'INVITATION_CLOSED',
            'Only a pending invitation can be revoked.',
            409,
          );
        await updateInvitation(connection, id, { status: 'revoked' });
      });
    },

    async lookupInvitation(token) {
      const row = requireOpen(
        await findInvitation(database.connection(), {
          tokenHash: hashToken(token),
        }),
      );
      return {
        email: row.email,
        inviterName: await nameOf(row.invitedById),
        summary: row.summary,
        expiresAt: row.expiresAt,
        locale: row.locale ?? null,
        ...(users.passwordPolicy
          ? { passwordPolicy: await users.passwordPolicy() }
          : {}),
      };
    },

    async acceptInvitation(
      input,
      authenticatedUserId,
    ): Promise<AcceptedUserInvitation> {
      const accepted = await database.transaction(async (connection) => {
        const row = requireOpen(
          await findInvitation(connection, {
            tokenHash: hashToken(input.token),
          }),
        );
        const existing = (await usersByEmail([row.email], connection)).get(
          row.email,
        );
        if (existing && existing !== authenticatedUserId)
          throw new UserManagementError(
            'INVITATION_SIGN_IN_REQUIRED',
            'Sign in with the invited account before accepting this invitation.',
            409,
          );
        let userId = existing;
        if (!userId) {
          // Account creation checks duplicate usernames. Also exclude other accounts' email sign-in identities here.
          const username = input.username?.trim().toLowerCase() || undefined;
          if (username) {
            const conflicting = await connection.query
              .selectFrom('user')
              .select('id')
              .where('email', '=', username)
              .executeTakeFirst();
            if (conflicting)
              throw new UserAdministrationError(
                'USER_IDENTITY_CONFLICT',
                'A user with this email or username already exists',
              );
          }
          const created = await users
            .withConnection(connection)
            .create({
              name: input.name,
              username,
              email: row.email,
              password: input.password,
            })
            .catch((error: unknown) => {
              if (
                error instanceof UserAdministrationError &&
                (error.code === 'USER_USERNAME_CONFLICT' ||
                  error.code === 'USER_EMAIL_CONFLICT')
              )
                throw new UserAdministrationError(
                  'USER_IDENTITY_CONFLICT',
                  'A user with this email or username already exists',
                );
              throw error;
            });
          userId = created.id;
          for (const [key, value] of Object.entries(row.roleScopes))
            await options
              .requireScope(key)
              .replace(userId, value, connection, row.invitedById);
          // The language the page was in becomes the new account's, so its first sign-in matches the invitation.
          const locale = offered(input.locale) ?? offered(row.locale);
          if (locale && options.preferences)
            await options.preferences.set(
              userId,
              USER_LOCALE_PREFERENCE_KEY,
              locale,
              connection,
            );
        }
        if (!(await claimInvitation(connection, row.id, userId, row.tokenHash)))
          throw new UserManagementError(
            'INVITATION_ACCEPTED',
            'This invitation has already been accepted.',
            409,
          );
        for (const handler of handlers)
          await handler({
            connection,
            invitationId: row.id,
            userId,
            email: row.email,
            createdAccount: !existing,
            data: row.data,
          });
        return { email: row.email, userId, existingAccount: !!existing };
      });
      await options.onRoleScopesChanged?.(accepted.userId);
      return accepted;
    },

    onInvitationAccepted(handler) {
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    },
  };
}
