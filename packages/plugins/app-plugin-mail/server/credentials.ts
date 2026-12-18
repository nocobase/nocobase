import { randomUUID } from 'node:crypto';

import {
  createSecretsTableStore,
  type SecretsService,
  type SecretsStore,
} from '@nocobase/app-server/secrets';
import type { DatabaseConnection, DatabaseManager, Row } from '@nocobase/db';

import type { MailCredentialVault } from './contracts/provider.js';

interface CredentialRow extends Row {
  reference: string;
  value: string;
  purpose: 'account' | 'authorization';
  expiresAt?: string | null;
  refreshLeaseToken?: string | null;
  refreshLeaseExpiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

type CredentialPurpose = CredentialRow['purpose'];

/** The secrets purpose `mailCredentials.value` is sealed for. */
export const MAIL_CREDENTIAL_SECRET_PURPOSE =
  '@nocobase/app-plugin-mail/credentials';
/** The secrets store `nocobase secrets status` and `secrets rotate` list for Mail credentials. */
export const MAIL_CREDENTIALS_SECRETS_STORE = 'mail/credentials';

export const MAIL_CREDENTIALS_UNENCRYPTED_WARNING =
  'Mail credentials (OAuth tokens and mailbox passwords) are stored unencrypted because no secrets key is configured. Set secrets.keys (SECRETS_KEYS), then run nocobase secrets rotate to encrypt the stored ones.';

/** A sealed value opens only for the row it was written to: swapping values between rows fails. */
function credentialAad(
  reference: string,
  purpose: CredentialPurpose,
): readonly string[] {
  return [reference, purpose];
}

/** Values written before encryption, or without a secrets key, are the plain JSON of the credential. */
function isPlaintextCredential(value: string): boolean {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

const REFRESH_LEASE_MS = 2 * 60 * 1_000;
const REFRESH_POLL_MS = 50;
const REFRESH_TIMEOUT_MS = 30 * 1_000;

/**
 * The built-in credential vault, over the `mailCredentials` table.
 *
 * With a ready secrets service every value is sealed (AES-GCM envelope from `@nocobase/secrets`) for
 * `MAIL_CREDENTIAL_SECRET_PURPOSE`, bound to the row's reference and purpose. Rows written as plain JSON, before
 * encryption or without a key, stay readable and are sealed on their next write or by `nocobase secrets rotate`.
 * Without a ready secrets service the vault keeps writing plain JSON: the credentials are then protected only by
 * access to the database and its backups.
 */
export class DatabaseMailCredentialVault implements MailCredentialVault {
  private readonly refreshes = new Map<string, Promise<unknown>>();

  public constructor(
    private readonly database: DatabaseManager,
    private readonly refreshLeaseMs: number = REFRESH_LEASE_MS,
    private readonly refreshPollMs: number = REFRESH_POLL_MS,
    private readonly refreshTimeoutMs: number = REFRESH_TIMEOUT_MS,
    private readonly secrets?: SecretsService,
  ) {}

  /** Whether new values are sealed. */
  public get encrypted(): boolean {
    return this.secrets?.ready === true;
  }

  private encode(
    reference: string,
    purpose: CredentialPurpose,
    value: unknown,
  ): string {
    const plaintext = JSON.stringify(value);
    if (!this.secrets?.ready) return plaintext;
    return this.secrets.seal(plaintext, {
      purpose: MAIL_CREDENTIAL_SECRET_PURPOSE,
      aad: credentialAad(reference, purpose),
    });
  }

  private decode<T>(row: CredentialRow): T {
    if (isPlaintextCredential(row.value)) return JSON.parse(row.value) as T;
    if (!this.secrets?.ready) {
      throw new Error(
        'Mail credential is encrypted, but no secrets key is configured.',
      );
    }
    return JSON.parse(
      this.secrets.open(row.value, {
        purpose: MAIL_CREDENTIAL_SECRET_PURPOSE,
        aad: credentialAad(row.reference, row.purpose),
      }),
    ) as T;
  }

  private async read(reference: string): Promise<CredentialRow> {
    const row = await this.database
      .query()
      .selectFrom<CredentialRow>('mailCredentials')
      .selectAll()
      .where('reference', '=', reference)
      .executeTakeFirst<CredentialRow>();
    if (!row) throw new Error('Mail credential was not found.');
    return row;
  }

  public async put(
    value: unknown,
    options: {
      readonly purpose?: 'account' | 'authorization';
      readonly expiresAt?: string;
    } = {},
  ): Promise<string> {
    const reference = `mail-credential:${randomUUID()}`;
    const purpose = options.purpose ?? 'account';
    const now = new Date().toISOString();
    await this.database
      .query()
      .insertInto<CredentialRow>('mailCredentials')
      .values({
        reference,
        value: this.encode(reference, purpose, value),
        purpose,
        expiresAt: options.expiresAt,
        createdAt: now,
        updatedAt: now,
      })
      .execute();
    return reference;
  }

  public async get<T>(reference: string): Promise<T> {
    return this.decode<T>(await this.read(reference));
  }

  public async replace(reference: string, value: unknown): Promise<void> {
    const { purpose } = await this.read(reference);
    const result = await this.database
      .query()
      .updateTable<CredentialRow>('mailCredentials')
      .set({
        value: this.encode(reference, purpose, value),
        updatedAt: new Date().toISOString(),
      })
      .where('reference', '=', reference)
      .where('purpose', '=', purpose)
      .execute();
    if (result.updatedCount !== 1) {
      throw new Error('Mail credential was not found.');
    }
  }

  public async getOrRefresh<T>(
    reference: string,
    isFresh: (value: T) => boolean,
    refresh: (value: T, signal?: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    throwIfAborted(signal);
    const current = await this.get<T>(reference);
    if (isFresh(current)) return current;

    const active = this.refreshes.get(reference) as Promise<T> | undefined;
    if (active) return waitForPromise(active, signal);

    const pending = (async () => {
      const latest = await this.get<T>(reference);
      if (isFresh(latest)) return latest;
      return this.refreshWithLease(reference, isFresh, refresh, signal);
    })();
    this.refreshes.set(reference, pending);
    try {
      return await pending;
    } finally {
      if (this.refreshes.get(reference) === pending) {
        this.refreshes.delete(reference);
      }
    }
  }

  private async refreshWithLease<T>(
    reference: string,
    isFresh: (value: T) => boolean,
    refresh: (value: T, signal?: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    const timeoutController = new AbortController();
    const timeout = setTimeout(
      () =>
        timeoutController.abort(
          new Error('Mail credential refresh timed out.'),
        ),
      this.refreshTimeoutMs,
    );
    const refreshSignal = signal
      ? AbortSignal.any([signal, timeoutController.signal])
      : timeoutController.signal;
    const leaseToken = randomUUID();
    try {
      while (true) {
        throwIfAborted(refreshSignal);
        const current = await this.get<T>(reference);
        if (isFresh(current)) return current;

        const now = new Date();
        const claimed = await this.database
          .query()
          .updateTable<CredentialRow>('mailCredentials')
          .set({
            refreshLeaseToken: leaseToken,
            refreshLeaseExpiresAt: new Date(
              now.getTime() + this.refreshLeaseMs,
            ).toISOString(),
          })
          .where('reference', '=', reference)
          .where((builder) =>
            builder.or([
              builder.eb('refreshLeaseToken', 'is', null),
              builder.eb('refreshLeaseExpiresAt', '<=', now.toISOString()),
            ]),
          )
          .execute();
        if (claimed.updatedCount !== 1) {
          await delay(this.refreshPollMs, refreshSignal);
          continue;
        }

        try {
          const claimedRow = await this.read(reference);
          const claimedCurrent = this.decode<T>(claimedRow);
          if (isFresh(claimedCurrent)) {
            await this.releaseRefreshLease(reference, leaseToken);
            return claimedCurrent;
          }
          const heartbeatController = new AbortController();
          const heartbeatSignal = AbortSignal.any([
            refreshSignal,
            heartbeatController.signal,
          ]);
          let heartbeatError: Error | undefined;
          const heartbeat = this.maintainRefreshLease(
            reference,
            leaseToken,
            heartbeatSignal,
          ).catch((error: unknown) => {
            heartbeatError =
              error instanceof Error
                ? error
                : new Error('Mail credential refresh lease renewal failed.');
          });
          try {
            const next = await waitForPromise(
              refresh(claimedCurrent, refreshSignal),
              refreshSignal,
            );
            throwIfAborted(refreshSignal);
            if (heartbeatError) throw heartbeatError;
            const saved = await this.database
              .query()
              .updateTable<CredentialRow>('mailCredentials')
              .set({
                value: this.encode(reference, claimedRow.purpose, next),
                refreshLeaseToken: null,
                refreshLeaseExpiresAt: null,
                updatedAt: new Date().toISOString(),
              })
              .where('reference', '=', reference)
              .where('refreshLeaseToken', '=', leaseToken)
              .execute();
            if (saved.updatedCount !== 1) {
              throw new Error('Mail credential refresh lease was lost.');
            }
            return next;
          } finally {
            heartbeatController.abort();
            await heartbeat;
          }
        } catch (error) {
          await this.releaseRefreshLease(reference, leaseToken);
          throw error;
        }
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  private async maintainRefreshLease(
    reference: string,
    leaseToken: string,
    signal: AbortSignal,
  ): Promise<void> {
    while (!signal.aborted) {
      await delay(this.refreshLeaseMs / 3, signal);
      if (signal.aborted) return;
      const renewed = await this.database
        .query()
        .updateTable<CredentialRow>('mailCredentials')
        .set({
          refreshLeaseExpiresAt: new Date(
            Date.now() + this.refreshLeaseMs,
          ).toISOString(),
        })
        .where('reference', '=', reference)
        .where('refreshLeaseToken', '=', leaseToken)
        .execute();
      if (renewed.updatedCount !== 1) {
        throw new Error('Mail credential refresh lease was lost.');
      }
    }
  }

  private async releaseRefreshLease(
    reference: string,
    leaseToken: string,
  ): Promise<void> {
    await this.database
      .query()
      .updateTable<CredentialRow>('mailCredentials')
      .set({ refreshLeaseToken: null, refreshLeaseExpiresAt: null })
      .where('reference', '=', reference)
      .where('refreshLeaseToken', '=', leaseToken)
      .execute();
  }

  public async delete(reference: string): Promise<void> {
    await this.database
      .query()
      .deleteFrom<CredentialRow>('mailCredentials')
      .where('reference', '=', reference)
      .execute();
  }

  public async deleteExpired(now: string): Promise<number> {
    const result = await this.database
      .query()
      .deleteFrom<CredentialRow>('mailCredentials')
      .where('purpose', '=', 'authorization')
      .where('expiresAt', '<=', now)
      .execute();
    return result.deletedCount ?? 0;
  }
}

async function delay(
  milliseconds: number,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(finish, milliseconds);
    signal?.addEventListener('abort', finish, { once: true });
    function finish(): void {
      clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve();
    }
  });
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return;
  throw signal.reason instanceof Error
    ? signal.reason
    : new Error('Mail credential refresh was aborted.');
}

async function waitForPromise<T>(
  promise: Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (!signal) return promise;
  throwIfAborted(signal);
  return new Promise<T>((resolve, reject) => {
    const onAbort = (): void => {
      cleanup();
      reject(
        signal.reason instanceof Error
          ? signal.reason
          : new Error('Mail credential refresh was aborted.'),
      );
    };
    const cleanup = (): void => {
      signal.removeEventListener('abort', onAbort);
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (error: unknown) => {
        cleanup();
        reject(
          error instanceof Error
            ? error
            : new Error('Mail credential refresh failed.'),
        );
      },
    );
  });
}

export interface DatabaseMailCredentialVaultOptions {
  /** Seals credentials when ready; without it, or without keys, they are stored as plain JSON. */
  readonly secrets?: SecretsService;
  /** Receives the one-time warning that credentials are stored unencrypted. */
  readonly warn?: (message: string) => void;
}

export function createDatabaseMailCredentialVault(
  database: DatabaseManager,
  options: DatabaseMailCredentialVaultOptions = {},
): DatabaseMailCredentialVault {
  const vault = new DatabaseMailCredentialVault(
    database,
    REFRESH_LEASE_MS,
    REFRESH_POLL_MS,
    REFRESH_TIMEOUT_MS,
    options.secrets,
  );
  if (!vault.encrypted) options.warn?.(MAIL_CREDENTIALS_UNENCRYPTED_WARNING);
  return vault;
}

/** The store `nocobase secrets rotate` reseals Mail credentials through, plain JSON rows included. */
export function createMailCredentialsSecretsStore(
  connection: () => DatabaseConnection,
): SecretsStore {
  return createSecretsTableStore({
    name: MAIL_CREDENTIALS_SECRETS_STORE,
    table: 'mailCredentials',
    key: 'reference',
    select: ['purpose'],
    columns: [
      {
        column: 'value',
        purpose: MAIL_CREDENTIAL_SECRET_PURPOSE,
        aad: (row) =>
          credentialAad(
            String(row.reference),
            row.purpose as CredentialPurpose,
          ),
        legacy: {
          matches: isPlaintextCredential,
          open: (value) => value,
        },
      },
    ],
    connection,
  });
}
