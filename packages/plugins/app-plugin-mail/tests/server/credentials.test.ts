import {
  createMailTestDatabase,
  destroyMailTestDatabase,
} from '../helpers/database.js';
import { type DatabaseManager, type Row } from '@nocobase/db';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { createSecretsService } from '@nocobase/app-server/secrets';

import {
  createDatabaseMailCredentialVault,
  createMailCredentialsSecretsStore,
  DatabaseMailCredentialVault,
  MAIL_CREDENTIALS_UNENCRYPTED_WARNING,
} from '../../server/credentials.js';
import { hashMailOAuthBrowserBinding } from '../../server/oauth-browser-binding.js';
import { createDatabaseMailStore } from '../../server/store.js';

const v1 = { version: 1, key: '1'.repeat(64) };
const v2 = { version: 2, key: '2'.repeat(64) };

describe('Mail OAuth persistence', () => {
  let database: DatabaseManager;
  const accountId = '00000000-0000-4000-8000-000000000001';

  beforeEach(async () => {
    database = await createMailTestDatabase();
  });

  afterEach(async () => {
    await destroyMailTestDatabase(database);
  });

  it('persists a rotated token after the initiating caller disconnects', async () => {
    const vault = createDatabaseMailCredentialVault(database);
    const ref = await vault.put('old');
    const controller = new AbortController();
    const started = Promise.withResolvers<void>();
    const rotated = Promise.withResolvers<string>();
    const refresh = vi.fn(() => {
      started.resolve();
      return rotated.promise;
    });
    const fresh = (value: string) => value === 'new';
    const first = vault.getOrRefresh(ref, fresh, refresh, controller.signal);
    await started.promise;
    const second = vault.getOrRefresh(ref, fresh, refresh);
    controller.abort();
    await expect(first).rejects.toThrow();
    rotated.resolve('new');
    expect(await second).toBe('new');
    expect(await vault.get(ref)).toBe('new');
    expect(refresh).toHaveBeenCalledTimes(1);
  });
  it('stores credentials as JSON and supports token rotation', async () => {
    const vault = createDatabaseMailCredentialVault(database);
    const reference = await vault.put({
      accessToken: 'access-secret',
      refreshToken: 'refresh-secret',
    });
    const row = await database
      .query()
      .selectFrom<Row>('mailCredentials')
      .selectAll()
      .where('reference', '=', reference)
      .executeTakeFirstOrThrow();

    expect(JSON.parse(String(row.value))).toEqual({
      accessToken: 'access-secret',
      refreshToken: 'refresh-secret',
    });
    await expect(vault.get(reference)).resolves.toEqual({
      accessToken: 'access-secret',
      refreshToken: 'refresh-secret',
    });

    await vault.replace(reference, { accessToken: 'rotated-secret' });
    await expect(vault.get(reference)).resolves.toEqual({
      accessToken: 'rotated-secret',
    });
  });

  it('removes expired OAuth verifier credentials without deleting account credentials', async () => {
    const vault = createDatabaseMailCredentialVault(database);
    const accountReference = await vault.put({ accessToken: 'account-token' });
    const verifierReference = await vault.put(
      { codeVerifier: 'temporary-verifier' },
      {
        purpose: 'authorization',
        expiresAt: '2026-09-04T00:00:00.000Z',
      },
    );

    await expect(vault.deleteExpired('2026-09-04T00:00:01.000Z')).resolves.toBe(
      1,
    );
    await expect(vault.get(accountReference)).resolves.toEqual({
      accessToken: 'account-token',
    });
    await expect(vault.get(verifierReference)).rejects.toThrow(
      'Mail credential was not found.',
    );
  });

  it('coalesces concurrent refreshes for the same credential', async () => {
    const vault = createDatabaseMailCredentialVault(database);
    const secondVault = createDatabaseMailCredentialVault(database);
    const reference = await vault.put({ token: 'expired' });
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const refresh = vi.fn(async () => {
      await gate;
      return { token: 'fresh' };
    });

    const first = vault.getOrRefresh<{ token: string }>(
      reference,
      (value) => value.token === 'fresh',
      refresh,
    );
    const second = secondVault.getOrRefresh<{ token: string }>(
      reference,
      (value) => value.token === 'fresh',
      refresh,
    );
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    release?.();

    await expect(Promise.all([first, second])).resolves.toEqual([
      { token: 'fresh' },
      { token: 'fresh' },
    ]);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('renews the credential lease while a slow refresh is running', async () => {
    const vault = new DatabaseMailCredentialVault(database, 30, 5);
    const secondVault = new DatabaseMailCredentialVault(database, 30, 5);
    const reference = await vault.put({ token: 'expired' });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const refresh = vi.fn(async () => {
      await gate;
      return { token: 'fresh' };
    });

    // Keep timers and database IO real, but advance lease time only after each heartbeat has reached storage.
    // A busy event loop must not expire this synthetic 30 ms lease before its heartbeat can run.
    const startedAt = Date.now();
    vi.setSystemTime(startedAt);
    const pending = Promise.all([
      vault.getOrRefresh(
        reference,
        (value: { token: string }) => value.token === 'fresh',
        refresh,
      ),
      secondVault.getOrRefresh(
        reference,
        (value: { token: string }) => value.token === 'fresh',
        refresh,
      ),
    ]);
    try {
      await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      // Move beyond the original deadline, observing each renewal before advancing the clock again.
      for (const elapsed of [10, 20, 30, 40]) {
        vi.setSystemTime(startedAt + elapsed);
        await vi.waitFor(async () => {
          const row = await database
            .query()
            .selectFrom<Row>('mailCredentials')
            .selectAll()
            .where('reference', '=', reference)
            .executeTakeFirstOrThrow();
          expect(row.refreshLeaseExpiresAt).toBe(
            new Date(startedAt + elapsed + 30).toISOString(),
          );
        });
        expect(refresh).toHaveBeenCalledTimes(1);
      }
      release();
      await expect(pending).resolves.toEqual([
        { token: 'fresh' },
        { token: 'fresh' },
      ]);
      expect(refresh).toHaveBeenCalledTimes(1);
    } finally {
      release();
      await Promise.allSettled([pending]);
      vi.useRealTimers();
    }
  });

  it('aborts a refresh that never completes and releases its local flight', async () => {
    const vault = new DatabaseMailCredentialVault(database, 100, 5, 20);
    const reference = await vault.put({ token: 'expired' });
    const refresh = vi.fn(
      (_value: { token: string }, signal?: AbortSignal) =>
        new Promise<{ token: string }>((_resolve, reject) => {
          signal?.addEventListener('abort', () => reject(signal.reason), {
            once: true,
          });
        }),
    );

    await expect(
      vault.getOrRefresh(
        reference,
        (value: { token: string }) => value.token === 'fresh',
        refresh,
      ),
    ).rejects.toThrow('Mail credential refresh timed out.');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('consumes an OAuth state transaction exactly once, only from the browser and user that started it', async () => {
    const store = createDatabaseMailStore(database);
    const transaction = {
      stateHash: 'a'.repeat(64),
      userId: 'user-1',
      provider: { type: 'gmail', name: 'google' },
      redirectUri: 'https://example.com/main/mail/oauth/callback',
      verifierCredentialReference: 'mail-credential:verifier',
      scopes: ['gmail.modify'],
      initialSyncReceivedAfter: '2026-02-01T00:00:00.000Z',
      browserBindingHash: hashMailOAuthBrowserBinding('browser-token'),
      expiresAt: '2099-01-01T00:00:00.000Z',
    } as const;
    const legacy = {
      ...transaction,
      stateHash: 'b'.repeat(64),
      browserBindingHash: undefined,
    };

    await store.createAuthorizationTransaction(transaction);
    await store.createAuthorizationTransaction(legacy);

    // Another browser, an empty cookie or another signed-in user leaves the state usable.
    for (const binding of [
      { browserBinding: 'attacker-token' },
      { browserBinding: '' },
      { browserBinding: 'browser-token', sessionUserId: 'user-2' },
    ])
      await expect(
        store.consumeAuthorizationTransaction(
          transaction.stateHash,
          '2026-09-04T00:00:00.000Z',
          binding,
        ),
      ).resolves.toBeUndefined();
    // A state stored before browser binding existed never completes.
    await expect(
      store.consumeAuthorizationTransaction(
        legacy.stateHash,
        '2026-09-04T00:00:00.000Z',
        { browserBinding: 'browser-token' },
      ),
    ).resolves.toBeUndefined();
    await expect(
      store.consumeAuthorizationTransaction(
        transaction.stateHash,
        '2026-09-04T00:00:00.000Z',
        { browserBinding: 'browser-token', sessionUserId: 'user-1' },
      ),
    ).resolves.toMatchObject(transaction);
    await expect(
      store.consumeAuthorizationTransaction(
        transaction.stateHash,
        '2026-09-04T00:00:01.000Z',
        { browserBinding: 'browser-token' },
      ),
    ).resolves.toBeUndefined();
  });

  it('stores an authorized account and its identity atomically', async () => {
    const store = createDatabaseMailStore(database);
    const account = {
      id: accountId,
      userId: 'user-1',
      provider: { type: 'gmail', name: 'google' },
      address: 'user@example.com',
      credentialReference: 'mail-credential:account-1',
      scopes: ['gmail.modify'],
      status: 'active' as const,
    };
    const identity = {
      id: '00000000-0000-4000-8000-000000000002',
      accountId: account.id,
      address: account.address,
      isPrimary: true,
      canSend: true,
    };

    await expect(
      store.saveAuthorizedAccount(account, [identity, identity]),
    ).rejects.toThrow();
    await expect(store.getAccount(account.id)).resolves.toBeUndefined();
  });

  it('finds an account by stable Provider subject after its address changes', async () => {
    const store = createDatabaseMailStore(database);
    await store.saveAuthorizedAccount(
      {
        id: accountId,
        userId: 'user-1',
        provider: { type: 'microsoft', name: 'microsoft-365' },
        address: 'User@Example.com',
        credentialReference: 'mail-credential:account-1',
        authorizationSubject: 'provider-subject-1',
        scopes: [],
        status: 'active',
      },
      [],
    );

    await expect(
      store.findAccountByProviderIdentity(
        { type: 'microsoft', name: 'microsoft-365' },
        'renamed@example.com',
        'provider-subject-1',
      ),
    ).resolves.toMatchObject({
      id: accountId,
      address: 'user@example.com',
    });
    await expect(
      store.findActiveAccountsForPush(
        { type: 'microsoft', name: 'microsoft-365' },
        [],
        ['USER@EXAMPLE.COM'],
      ),
    ).resolves.toMatchObject([{ id: accountId }]);
  });
});

describe('Mail credential encryption', () => {
  let database: DatabaseManager;

  // One migrated database for the file; every case starts from an empty credentials table.
  beforeAll(async () => {
    database = await createMailTestDatabase();
  });

  afterAll(async () => {
    await destroyMailTestDatabase(database);
  });

  beforeEach(async () => {
    await database
      .query()
      .deleteFrom<Row>('mailCredentials')
      .allowAllRows()
      .execute();
  });

  const storedValue = async (reference: string): Promise<string> =>
    String(
      (
        await database
          .query()
          .selectFrom<Row>('mailCredentials')
          .select('value')
          .where('reference', '=', reference)
          .executeTakeFirstOrThrow()
      ).value,
    );

  it('keeps credentials sealed at rest through every write', async () => {
    const secrets = createSecretsService({ keys: [v1] });
    const warn = vi.fn();
    const vault = createDatabaseMailCredentialVault(database, {
      secrets,
      warn,
    });
    const reference = await vault.put({
      accessToken: 'access-secret',
      refreshToken: 'refresh-secret',
    });

    expect(warn).not.toHaveBeenCalled();
    const sealed = await storedValue(reference);
    expect(sealed).toMatch(/^nbs1\./u);
    expect(sealed).not.toContain('access-secret');
    expect(sealed).not.toContain('refresh-secret');
    await expect(vault.get(reference)).resolves.toEqual({
      accessToken: 'access-secret',
      refreshToken: 'refresh-secret',
    });

    await vault.replace(reference, { accessToken: 'replaced-secret' });
    expect(await storedValue(reference)).not.toContain('replaced-secret');
    await vault.getOrRefresh(
      reference,
      (value: { accessToken: string }) => value.accessToken === 'fresh-secret',
      async () => ({ accessToken: 'fresh-secret' }),
    );
    expect(await storedValue(reference)).not.toContain('fresh-secret');
    await expect(vault.get(reference)).resolves.toEqual({
      accessToken: 'fresh-secret',
    });
  });

  it('refuses a sealed value moved to another credential', async () => {
    const vault = createDatabaseMailCredentialVault(database, {
      secrets: createSecretsService({ keys: [v1] }),
    });
    const victim = await vault.put({ accessToken: 'victim-secret' });
    const other = await vault.put({ accessToken: 'other-secret' });
    await database
      .query()
      .updateTable<Row>('mailCredentials')
      .set({ value: await storedValue(victim) })
      .where('reference', '=', other)
      .execute();

    await expect(vault.get(other)).rejects.toThrow();
  });

  it('reads plaintext credentials written without a key and seals them on the next write', async () => {
    const warn = vi.fn();
    const plain = createDatabaseMailCredentialVault(database, {
      secrets: createSecretsService({ keys: [] }),
      warn,
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      MAIL_CREDENTIALS_UNENCRYPTED_WARNING,
    );
    const reference = await plain.put(
      { codeVerifier: 'legacy-verifier' },
      { purpose: 'authorization', expiresAt: '2099-01-01T00:00:00.000Z' },
    );
    expect(JSON.parse(await storedValue(reference))).toEqual({
      codeVerifier: 'legacy-verifier',
    });

    const vault = createDatabaseMailCredentialVault(database, {
      secrets: createSecretsService({ keys: [v1] }),
    });
    await expect(vault.get(reference)).resolves.toEqual({
      codeVerifier: 'legacy-verifier',
    });
    await vault.replace(reference, { codeVerifier: 'next-verifier' });
    expect(await storedValue(reference)).not.toContain('next-verifier');
    await expect(vault.get(reference)).resolves.toEqual({
      codeVerifier: 'next-verifier',
    });
    // Sealed values stay unreadable once the key is gone.
    await expect(plain.get(reference)).rejects.toThrow(
      'Mail credential is encrypted, but no secrets key is configured.',
    );
  });

  it('reseals plaintext and old-key credentials through the secrets store', async () => {
    const legacy = await createDatabaseMailCredentialVault(database).put({
      password: 'legacy-password',
    });
    const old = await createDatabaseMailCredentialVault(database, {
      secrets: createSecretsService({ keys: [v1] }),
    }).put({ password: 'old-password' }, { purpose: 'authorization' });
    const secrets = createSecretsService({ keys: [v2, v1] });
    const store = createMailCredentialsSecretsStore(() =>
      database.connection(),
    );
    const context = { secrets, batchSize: 1, dryRun: false };

    await expect(store.status(context)).resolves.toEqual({
      total: 2,
      byVersion: { legacy: 1, 1: 1 },
      needsReseal: 2,
      legacy: 1,
    });
    await expect(store.reseal(context)).resolves.toEqual({
      resealed: 2,
      failed: 0,
    });
    await expect(store.status(context)).resolves.toMatchObject({
      byVersion: { 2: 2 },
      needsReseal: 0,
    });
    expect(await storedValue(legacy)).not.toContain('legacy-password');
    const vault = createDatabaseMailCredentialVault(database, {
      secrets: createSecretsService({ keys: [v2] }),
    });
    await expect(vault.get(legacy)).resolves.toEqual({
      password: 'legacy-password',
    });
    await expect(vault.get(old)).resolves.toEqual({ password: 'old-password' });
  });
});
