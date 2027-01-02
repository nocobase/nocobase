import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import { originalMime } from '../fixtures/original-message.js';
import { ImapSmtpAdapter } from '../../server/adapters/imap-smtp/adapter.js';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { type DatabaseManager } from '@nocobase/db';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** An in-memory IMAP server: folders, UIDs, flags and raw messages. */
const server = vi.hoisted(() => {
  interface FakeMessage {
    raw: Buffer;
    flags: Set<string>;
    emailId?: string;
    date: Date;
    structure?: Record<string, unknown>;
    omitInternalDate?: boolean;
  }
  interface FakeFolder {
    uidValidity: bigint;
    uidNext: number;
    messages: Map<number, FakeMessage>;
  }
  return {
    sentCopyMode: undefined as 'server' | 'client' | undefined,
    sentCopy: undefined as ((raw: Buffer) => Promise<void>) | undefined,
    folders: new Map<string, FakeFolder>(),
    capabilities: new Set<string>(),
    nonselectable: new Set<string>(),
    sourceReads: [] as string[],
    bodyReads: [] as string[],
    fullFetches: [] as { path: string; uids: number[] }[],
    identitySearches: [] as { path: string; uid: unknown }[],
    onBody: undefined as
      ((path: string, uid: number) => Promise<void> | void) | undefined,
    batchFetches: [] as {
      path: string;
      uids: number[];
      query: Record<string, unknown>;
    }[],
    lists: 0,
    statuses: 0,
    singleFlagReads: 0,
    onFetchAll: undefined as (() => void) | undefined,
    failFlags: new Set<string>(),
    logouts: 0,
    closes: 0,
    locks: 0,
    expunges: [] as string[],
    transfers: [] as string[],
    mapping: 'valid' as
      | 'valid'
      | 'missing'
      | 'wrong-source'
      | 'wrong-generation'
      | 'invalid-generation'
      | 'deleted'
      | 'untagged'
      | 'conflict',
    failTransfer: false,
    loseResponse: false,
    onTransfer: undefined as (() => Promise<void> | void) | undefined,
    stores: [] as string[],
    onSelect: undefined as ((path: string) => void) | undefined,
    onList: undefined as (() => void) | undefined,
    onFlag: undefined as (() => void) | undefined,
    onSearch: undefined as (() => number[] | false | undefined) | undefined,
    onIdentitySearch: undefined as (() => Promise<void> | void) | undefined,
    selectionModes: [] as boolean[],
    allowNetwork: true,
    reset(): void {
      this.sentCopyMode = undefined;
      this.sentCopy = undefined;
      this.folders.clear();
      this.capabilities.clear();
      this.nonselectable.clear();
      this.sourceReads.length = 0;
      this.bodyReads.length = 0;
      this.fullFetches.length = 0;
      this.identitySearches.length = 0;
      this.onBody = undefined;
      this.batchFetches.length = 0;
      this.lists = 0;
      this.statuses = 0;
      this.singleFlagReads = 0;
      this.onFetchAll = undefined;
      this.failFlags.clear();
      this.logouts = 0;
      this.closes = 0;
      this.locks = 0;
      this.expunges.length = 0;
      this.transfers.length = 0;
      this.mapping = 'valid';
      this.failTransfer = false;
      this.loseResponse = false;
      this.onTransfer = undefined;
      this.stores.length = 0;
      this.onSelect = undefined;
      this.onList = undefined;
      this.onFlag = undefined;
      this.onSearch = undefined;
      this.onIdentitySearch = undefined;
      this.selectionModes.length = 0;
      this.allowNetwork = true;
    },
  };
});

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => {
      if (!server.allowNetwork)
        throw new Error('Migration must not create SMTP transports');
      return {
        sendMail: async (
          mail: ConstructorParameters<typeof MailComposer>[0],
        ) => {
          if (server.sentCopyMode === 'server')
            await server.sentCopy?.(
              await new MailComposer(mail).compile().build(),
            );
          return { messageId: mail.messageId };
        },
        verify: vi.fn(),
        close: vi.fn(),
      };
    }),
  },
}));

vi.mock('imapflow', () => {
  type Folder = ReturnType<typeof server.folders.get> & object;
  const split = (raw: Buffer): { header: Buffer; body: Buffer } => {
    const end = raw.indexOf('\r\n\r\n');
    return {
      header: raw.subarray(0, end + 4),
      body: raw.subarray(end + 4),
    };
  };
  const projectHeaders = (
    header: Buffer,
    names: readonly unknown[],
  ): Buffer => {
    let selected = '';
    let include = false;
    for (const line of header.toString().split('\r\n')) {
      if (!line) continue;
      if (!/^[ \t]/.test(line))
        include = names.some(
          (name) =>
            typeof name === 'string' &&
            line.toLowerCase().startsWith(name.toLowerCase() + ':'),
        );
      if (include) selected += line + '\r\n';
    }
    return Buffer.from(selected + '\r\n');
  };
  const messageIdOf = (raw: Buffer): string | undefined =>
    /^Message-ID: (.+)$/im.exec(split(raw).header.toString())?.[1]?.trim();
  const uidsOf = (range: unknown, folder: Folder): number[] => {
    const all = [...folder.messages.keys()].sort((a, b) => a - b);
    if (Array.isArray(range)) return all.filter((uid) => range.includes(uid));
    const parts = String(range)
      .split(',')
      .map((part) => part.split(':').map((value) => Number(value)));
    return all.filter((uid) =>
      parts.some(([start, end = start]) => uid >= start && uid <= end),
    );
  };
  class ImapFlow {
    public capabilities = server.capabilities;
    public mailbox: { path: string; uidValidity: bigint } | false = false;
    public async getMailboxLock(path: string, options: { readOnly?: boolean }) {
      await this.mailboxOpen(path, options);
      server.locks += 1;
      return {
        release: () => {
          server.locks -= 1;
        },
      };
    }
    public usable = true;
    private onError?: (error: Error) => void;
    public on(event: string, listener: (error: Error) => void): void {
      if (event === 'error') this.onError = listener;
    }
    public async connect(): Promise<void> {
      if (!server.allowNetwork)
        throw new Error('Migration must not connect to IMAP');
    }
    public async logout(): Promise<void> {
      server.logouts += 1;
    }
    public close(): void {
      this.usable = false;
      server.closes += 1;
    }
    public async status(path: string): Promise<unknown> {
      await this.exec('STATUS', []);
      server.statuses += 1;
      return { uidNext: server.folders.get(path)!.uidNext };
    }
    public async list(): Promise<unknown[]> {
      await this.exec('LIST', []);
      server.lists += 1;
      server.onList?.();
      return [...server.folders].map(([path, folder]) => ({
        path,
        name: path,
        flags: new Set(server.nonselectable.has(path) ? ['\\Noselect'] : []),
        specialUse: path === 'INBOX' ? '\\Inbox' : undefined,
        status: {
          messages: folder.messages.size,
          unseen: 0,
          uidNext: folder.uidNext,
          uidValidity: folder.uidValidity,
        },
      }));
    }
    public async mailboxOpen(
      path: string,
      options?: { readOnly?: boolean },
    ): Promise<unknown> {
      await this.exec('SELECT', []);
      server.onSelect?.(path);
      const folder = server.folders.get(path);
      if (!folder)
        throw Object.assign(new Error('Mailbox does not exist'), {
          code: 'NONEXISTENT',
        });
      server.selectionModes.push(options?.readOnly === true);
      this.mailbox = { path, uidValidity: folder.uidValidity };
      return {
        path,
        uidValidity: folder.uidValidity,
        uidNext: folder.uidNext,
        exists: folder.messages.size,
      };
    }
    private selected(): Folder {
      const folder = this.mailbox && server.folders.get(this.mailbox.path);
      if (!folder) throw new Error('No mailbox is selected.');
      return folder;
    }
    public async append(path: string, content: Buffer) {
      if (path !== 'Sent') throw new Error('Unexpected sent folder.');
      await server.sentCopy!(content);
      return true;
    }
    public async search(query: {
      uid?: string;
      since?: Date;
      emailId?: string;
      header?: Record<string, string | boolean>;
      or?: { emailId?: string; header?: Record<string, string | boolean> }[];
    }): Promise<number[] | false> {
      await this.exec('UID SEARCH', []);
      let result;
      try {
        result = server.onSearch?.();
      } catch (error) {
        if ((error as { code?: string }).code !== 'LineTooLarge') throw error;
        this.onError?.(error as Error);
        return false;
      }
      if (result !== undefined) return result;
      const folder = this.selected();
      const identities =
        query.or ?? (query.emailId || query.header ? [query] : []);
      if (identities.length)
        server.identitySearches.push({
          path: String(this.mailbox && this.mailbox.path),
          uid: query.uid,
        });
      if (identities.length) await server.onIdentitySearch?.();
      const resultUids = query.uid
        ? uidsOf(query.uid, folder)
        : [...folder.messages.keys()].sort((a, b) => a - b);
      const dateMatched = query.since
        ? resultUids.filter(
            (uid) => folder.messages.get(uid)!.date >= query.since!,
          )
        : resultUids;
      return identities.length
        ? dateMatched.filter((uid) =>
            identities.some((identity) =>
              identity.emailId
                ? folder.messages.get(uid)!.emailId === identity.emailId
                : Object.entries(identity.header ?? {}).every(
                    ([name, value]) =>
                      name.toLowerCase() === 'message-id' &&
                      typeof value === 'string' &&
                      messageIdOf(folder.messages.get(uid)!.raw)?.includes(
                        value,
                      ),
                  ),
            ),
          )
        : dateMatched;
    }
    private metadata(
      uid: number,
      folder: Folder,
      query?: Record<string, unknown>,
    ): Record<string, unknown> {
      const message = folder.messages.get(uid)!;
      const { header, body } = split(message.raw);
      return {
        uid,
        id: `synthetic-${uid}`,
        size: message.raw.byteLength,
        flags: new Set(message.flags),
        internalDate: message.omitInternalDate ? undefined : message.date,
        envelope: { messageId: messageIdOf(message.raw), subject: 'Subject' },
        bodyStructure: message.structure ?? {
          type: 'text/plain',
          part: '1',
          parameters: { charset: 'utf-8' },
          size: body.byteLength,
        },
        ...(query?.headers
          ? {
              headers: Array.isArray(query.headers)
                ? projectHeaders(header, query.headers)
                : header,
            }
          : query
            ? {}
            : { headers: header }),
        ...(message.emailId ? { emailId: message.emailId } : {}),
      };
    }
    public async *fetch(range: unknown): AsyncGenerator<unknown> {
      await this.exec('UID FETCH', [{ type: 'ATOM', value: 'BODYSTRUCTURE' }]);
      const folder = this.selected();
      server.fullFetches.push({
        path: String(this.mailbox && this.mailbox.path),
        uids: uidsOf(range, folder),
      });
      for (const uid of uidsOf(range, folder)) yield this.metadata(uid, folder);
    }
    public async fetchAll(
      range: unknown,
      query: Record<string, unknown>,
    ): Promise<unknown[]> {
      await this.exec('UID FETCH', [
        { type: 'ATOM', value: query.internalDate ? 'HEADER.FIELDS' : 'FLAGS' },
      ]);
      const folder = this.selected();
      const path = this.mailbox && this.mailbox.path;
      server.batchFetches.push({
        path: String(path),
        uids: uidsOf(range, folder),
        query,
      });
      server.onFetchAll?.();
      return uidsOf(range, folder).map((uid) =>
        this.metadata(uid, folder, query),
      );
    }
    public async fetchOne(
      range: number | string,
      query: {
        flags?: boolean;
        source?: { start: number; maxLength: number };
        bodyParts?: { key: string; start?: number; maxLength?: number }[];
      },
    ): Promise<unknown> {
      await this.exec('UID FETCH', [
        {
          type: 'ATOM',
          value: query.bodyParts || query.source ? 'BODY.PEEK' : 'FLAGS',
        },
      ]);
      const folder = this.selected();
      if (query.flags) server.singleFlagReads += 1;
      const uid = Number(range);
      const message = folder.messages.get(uid);
      if (!message) return false;
      if (query.source) {
        const { start, maxLength } = query.source;
        server.sourceReads.push(`${this.mailbox && this.mailbox.path}:${uid}`);
        return {
          uid,
          source: message.raw.subarray(start, start + maxLength),
          partialOrigins: new Map([['', start]]),
        };
      }
      if (query.bodyParts) {
        if (query.bodyParts.some((part) => part.key !== 'HEADER')) {
          const path = String(this.mailbox && this.mailbox.path);
          server.bodyReads.push(`${path}:${uid}`);
          await server.onBody?.(path, uid);
        }
        const { header, body } = split(message.raw);
        return {
          ...this.metadata(uid, folder),
          bodyParts: new Map(
            query.bodyParts.map(({ key, start = 0, maxLength }) => {
              const value = key === 'HEADER' ? header : body;
              return [
                key.toLowerCase(),
                value.subarray(start, start + (maxLength ?? value.length)),
              ];
            }),
          ),
        };
      }
      return this.metadata(uid, folder);
    }
    private flag(range: string, flags: string[], add: boolean): boolean {
      const path = this.mailbox && this.mailbox.path;
      server.stores.push(`${path}:${range}:${flags.join(',')}`);
      if (
        server.failFlags.has(String(path)) ||
        server.failFlags.has(`${path}:${flags[0]}`)
      )
        return false;
      const folder = this.selected();
      for (const uid of uidsOf(range, folder))
        for (const flag of flags)
          if (add) folder.messages.get(uid)!.flags.add(flag);
          else folder.messages.get(uid)!.flags.delete(flag);
      return true;
    }
    public async messageFlagsAdd(range: string, flags: string[]) {
      const result = this.flag(range, flags, true);
      server.onFlag?.();
      return result;
    }
    public async messageFlagsRemove(range: string, flags: string[]) {
      return this.flag(range, flags, false);
    }
    public readonly enabled = new Set<string>();
    public async exec(
      command: string,
      attributes: { value: string; type?: string }[],
      options?: { untagged: { OK(response: unknown): Promise<void> } },
    ) {
      if (
        ['LIST', 'SELECT', 'UID SEARCH', 'UID FETCH', 'STATUS'].includes(
          command,
        )
      )
        return { next() {} };
      if (command === 'UID MOVE' || command === 'UID COPY') {
        const source = this.selected();
        const uid = Number(attributes[0].value);
        const destination = server.folders.get(attributes[1].value)!;
        server.transfers.push(
          `${command}:${this.mailbox && this.mailbox.path}:${uid}:${attributes[1].value}`,
        );
        if (server.failTransfer)
          throw Object.assign(new Error('COPY rejected'), {
            responseStatus: 'NO',
          });
        const original = source.messages.get(uid)!;
        const copied = destination.uidNext++;
        destination.messages.set(copied, {
          ...original,
          flags: new Set(original.flags),
        });
        if (server.mapping === 'deleted')
          destination.messages.get(copied)!.flags.add('\\Deleted');
        if (command === 'UID MOVE') source.messages.delete(uid);
        await server.onTransfer?.();
        if (server.loseResponse)
          throw new Error('Connection lost after transfer');
        const response = {
          attributes: [
            {
              section: [
                { value: 'COPYUID' },
                {
                  value:
                    server.mapping === 'invalid-generation'
                      ? '1:1'
                      : String(
                          server.mapping === 'wrong-generation'
                            ? destination.uidValidity + 1n
                            : destination.uidValidity,
                        ),
                },
                {
                  value: String(
                    server.mapping === 'wrong-source' ? uid + 1 : uid,
                  ),
                },
                { value: String(copied) },
              ],
            },
          ],
        };
        if (server.mapping === 'untagged' || server.mapping === 'conflict')
          await options?.untagged.OK(response);
        if (server.mapping === 'conflict')
          response.attributes[0].section[3].value = String(copied + 1);
        return {
          next() {},
          response:
            server.mapping === 'missing' || server.mapping === 'untagged'
              ? {}
              : response,
        };
      }
      if (command !== 'UID EXPUNGE')
        throw new Error('Global EXPUNGE is forbidden.');
      server.expunges.push(command);
      const folder = this.selected();
      for (const uid of uidsOf(attributes[0].value, folder))
        if (folder.messages.get(uid)!.flags.has('\\Deleted'))
          folder.messages.delete(uid);
      return { next() {} };
    }
    public async messageDelete(range: string): Promise<boolean> {
      const folder = this.selected();
      for (const uid of uidsOf(range, folder)) folder.messages.delete(uid);
      return true;
    }
    public async download(): Promise<unknown> {
      return {
        meta: { contentType: 'application/pdf', filename: 'file.pdf' },
        content: Readable.from([Buffer.from('attachment')]),
      };
    }
  }
  return { ImapFlow };
});

import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { createDatabaseMailStore } from '../../server/store.js';
import { createImapLocationPersistence } from '../../server/store/sync.js';
import { DefaultMailService } from '../../server/service.js';
import { SyncMailboxOperation } from '../../server/operations/sync-mailbox.js';
import { createImapSmtpMailProviderDefinition } from '../../server/adapters/imap-smtp/definition.js';
import type { ImapSmtpMailProviderConfig } from '../../server/adapters/imap-smtp/config.js';
import type {
  MailAccount,
  MailProviderAdapter,
  MailStore,
  NormalizedMailMessage,
} from '../../server/types.js';
import {
  encodeAttachmentLocator,
  parseAttachmentLocator,
  parseSyncCursor,
  syncCursor,
} from '../../server/adapters/imap-smtp/locators.js';

const accountId = '10000000-0000-4000-8000-000000000001';
const owner = { actorId: 'owner' };
const config: ImapSmtpMailProviderConfig = {
  type: 'imap-smtp',
  name: 'imap',
  imap: { host: 'imap.example.com', port: 993, secure: true },
  smtp: { host: 'smtp.example.com', port: 465, secure: true },
};
let fixture: TestDatabase;
let database: DatabaseManager;
let store: MailStore;
let batchSize: number;

const migrations = [
  {
    directory: resolve(import.meta.dirname, '../../database/migrations'),
    packageName: '@nocobase/app-plugin-mail',
  },
];
async function initializeMailbox() {
  fixture = await createTestDatabase({ template: true, migrations });
  database = fixture.database;
  store = createDatabaseMailStore(database);
  await store.saveAccount({
    id: accountId,
    userId: 'owner',
    address: 'owner@example.com',
    status: 'active',
    provider: { type: 'imap-smtp', name: 'imap' },
    credentialReference: 'credential',
    scopes: [],
    initialSyncReceivedAfter: '2026-01-01T00:00:00.000Z',
  });
}

beforeEach(async () => {
  server.reset();
  batchSize = 100;
  await initializeMailbox();
});
afterEach(async () => {
  vi.useRealTimers();
  await fixture.destroy();
});

function folder(path: string, uidValidity = 1n): void {
  server.folders.set(path, { uidValidity, uidNext: 1, messages: new Map() });
}

function raw(messageId: string, body = 'Hello'): Buffer {
  return Buffer.from(
    `From: Alice <alice@example.com>\r\nTo: Owner <owner@example.com>\r\nSubject: Subject\r\nMessage-ID: ${messageId}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${body}`,
  );
}

function deliver(
  path: string,
  message: {
    raw: Buffer;
    emailId?: string;
    flags?: string[];
    date?: string;
    structure?: Record<string, unknown>;
    omitInternalDate?: boolean;
  },
): number {
  const target = server.folders.get(path)!;
  const uid = target.uidNext;
  target.uidNext += 1;
  target.messages.set(uid, {
    raw: message.raw,
    emailId: message.emailId,
    flags: new Set(message.flags ?? []),
    date: new Date(message.date ?? '2026-03-01T00:00:00.000Z'),
    structure: message.structure,
    omitInternalDate: message.omitInternalDate,
  });
  return uid;
}

const definition = createImapSmtpMailProviderDefinition((id) =>
  createImapLocationPersistence(database, id),
);
const adapters = {
  resolve: async (account: MailAccount): Promise<MailProviderAdapter> =>
    definition.createAdapter(
      {
        publicBasePath: '/test',
        credentials: {
          put: vi.fn(),
          get: async <T>() => ({ username: 'u', password: 'p' }) as T,
          replace: vi.fn(),
          getOrRefresh: vi.fn(),
          delete: vi.fn(),
        },
      },
      { ...config, sentCopyMode: server.sentCopyMode },
      account,
    ),
};

function service(): DefaultMailService {
  return new DefaultMailService({
    store,
    adapters,
    outbox: { kick: vi.fn() },
    syncBatchSize: batchSize,
  });
}

async function step(
  resolver: typeof adapters = adapters,
  logger?: import('../../server/logging.js').MailLogger,
): Promise<boolean> {
  const tasks = await store.claimOutbox(
    new Date().toISOString(),
    'publisher',
    new Date(Date.now() + 30_000).toISOString(),
    1,
  );
  if (tasks.length === 0) return false;
  expect(tasks).toHaveLength(1);
  const task = tasks[0];
  if (task.type !== 'syncMailbox') throw new Error('Expected synchronization');
  await store.markOutboxPublished(
    task.id,
    task.leaseToken!,
    new Date().toISOString(),
  );
  await new SyncMailboxOperation({ store, adapters: resolver, logger }).execute(
    task.payload,
  );
  return true;
}

async function sync(
  input: Pick<
    import('../../shared/mail.js').MailStartSyncInput,
    'mode' | 'receivedAfter'
  > = {},
  expectedStatus = 'completed',
): Promise<string> {
  const run = await service().startSync(owner, { accountId, ...input });
  for (let index = 0; index < 50 && (await step()); index += 1);
  expect((await store.getSyncRun(run.id))?.error).toBeUndefined();
  expect(await store.getSyncRun(run.id)).toMatchObject({
    status: expectedStatus,
  });
  return run.id;
}

describe('IMAP original message download', () => {
  it('reads complete MIME from a verified read-only copy and never changes flags', async () => {
    expect(definition.capabilities.downloadOriginal).toBe(true);
    folder('INBOX');
    const uid = deliver('INBOX', { raw: originalMime });
    await sync();
    const [message] = await messages();
    server.selectionModes.length = 0;
    server.sourceReads.length = 0;
    const previousCloses = server.closes;
    const original = await service().getOriginalMessage(
      owner,
      accountId,
      message.id,
    );
    expect(original.size).toBe(originalMime.length);
    expect(server.locks).toBe(1);
    expect(
      Buffer.from(await new Response(original.stream).arrayBuffer()),
    ).toEqual(originalMime);
    expect(server.selectionModes).toEqual([true]);
    expect(server.sourceReads).toEqual([`INBOX:${uid}`, `INBOX:${uid}`]);
    expect(server.locks).toBe(0);
    expect(server.closes).toBe(previousCloses + 1);
    expect(server.folders.get('INBOX')!.messages.get(uid)!.flags.size).toBe(0);
    expect(server.stores).toEqual([]);
  });

  it.each([
    'wrong generation',
    'missing UID',
    'wrong identity',
    'deleted UID',
  ] as const)(
    'does not download the bytes of a stale copy (%s)',
    async (reason) => {
      server.capabilities.add('OBJECTID');
      folder('INBOX');
      const uid = deliver('INBOX', { raw: originalMime, emailId: 'ORIGINAL' });
      await sync();
      const [message] = await messages();
      const inbox = server.folders.get('INBOX')!;
      const remote = inbox.messages.get(uid)!;
      if (reason === 'wrong generation') inbox.uidValidity = 2n;
      if (reason === 'missing UID') inbox.messages.delete(uid);
      if (reason === 'wrong identity')
        inbox.messages.set(uid, { ...remote, emailId: 'OTHER' });
      if (reason === 'deleted UID') remote.flags.add('\\Deleted');
      server.sourceReads.length = 0;
      await expect(
        service().getOriginalMessage(owner, accountId, message.id),
      ).rejects.toMatchObject({ reason: 'MAIL_ORIGINAL_NOT_FOUND' });
      expect(server.sourceReads).toEqual([]);
      expect(server.locks).toBe(0);
      expect(server.stores).toEqual([]);
    },
  );

  it('holds the final window until EOF is verified and releases the lock on cancellation', async () => {
    folder('INBOX');
    const largeRaw = Buffer.concat([
      originalMime,
      Buffer.alloc(1024 * 1024, 0x61),
    ]);
    const uid = deliver('INBOX', { raw: largeRaw });
    await sync();
    const [message] = await messages();
    const remote = server.folders.get('INBOX')!.messages.get(uid)!;
    const original = await service().getOriginalMessage(
      owner,
      accountId,
      message.id,
    );
    const reader = original.stream.getReader();
    expect((await reader.read()).value?.byteLength).toBe(1024 * 1024);
    remote.raw = Buffer.concat([
      largeRaw,
      Buffer.from('extra byte past announced size'),
    ]);
    await expect(reader.read()).rejects.toThrow(
      'Original message download was interrupted',
    );
    expect(server.locks).toBe(0);

    const abort = new AbortController();
    const cancelled = await service().getOriginalMessage(
      { ...owner, signal: abort.signal },
      accountId,
      message.id,
    );
    expect(server.locks).toBe(1);
    abort.abort();
    await expect(new Response(cancelled.stream).arrayBuffer()).rejects.toThrow(
      'Original message download was interrupted',
    );
    expect(server.locks).toBe(0);
  });
});

async function messages(): Promise<
  {
    id: string;
    providerMessageId: string;
    imapIdSource: string | null;
    imapOrphanRunId: string | null;
    read: boolean;
    starred: boolean;
    note: string | null;
    receivedAt: string;
    folders: string[];
    locations: { folder: string; uid: number; status: string; id: string }[];
  }[]
> {
  const rows = await database
    .query()
    .selectFrom('mailMessages')
    .selectAll()
    .where('accountId', '=', accountId)
    .orderBy('providerMessageId')
    .execute<Record<string, unknown>>();
  const result = [];
  for (const row of rows) {
    const folders = await database
      .query()
      .selectFrom('mailMessageFolders')
      .select('providerFolderId')
      .where('messageId', '=', row.id)
      .orderBy('providerFolderId')
      .execute<{ providerFolderId: string }>();
    const locations = await database
      .query()
      .selectFrom('mailMessageImapLocations')
      .selectAll()
      .where('messageId', '=', row.id)
      .orderBy('providerFolderId')
      .orderBy('uid')
      .execute<Record<string, unknown>>();
    result.push({
      id: row.id as string,
      providerMessageId: row.providerMessageId as string,
      imapIdSource: (row.imapIdSource as string | null) ?? null,
      imapOrphanRunId: (row.imapOrphanRunId as string | null) ?? null,
      read: Boolean(row.read),
      starred: Boolean(row.starred),
      note: (row.note as string | null) ?? null,
      receivedAt: new Date(String(row.receivedAt)).toISOString(),
      folders: folders.map((item) => item.providerFolderId),
      locations: locations.map((item) => ({
        id: item.id as string,
        folder: item.providerFolderId as string,
        uid: Number(item.uid),
        status: item.status as string,
      })),
    });
  }
  return result;
}

describe('IMAP message identity', () => {
  it.each([
    ['client', '', undefined, 'rfc-message-id', 'send first'],
    ['server', 'OBJECTID', 'M1', 'objectid', 'send first'],
    ['client', 'X-GM-EXT-1', '456', 'x-gm-msgid', 'send first'],
    ['client', '', undefined, 'rfc-message-id', 'self-cc'],
    ['server', 'OBJECTID', 'M1', 'objectid', 'self-cc'],
    ['server', '', undefined, 'rfc-message-id', 'sync first'],
    ['client', 'OBJECTID', 'M1', 'objectid', 'sync first'],
    ['server', 'X-GM-EXT-1', '456', 'x-gm-msgid', 'sync first'],
  ] as const)(
    'keeps one %s Sent copy with %s (id %s, source %s, %s)',
    async (mode, capability, emailId, source, order) => {
      const syncFirst = order === 'sync first';
      const selfCc = order === 'self-cc';
      if (capability) server.capabilities.add(capability);
      server.sentCopyMode = mode;
      folder('INBOX');
      folder('Sent');
      if (syncFirst) deliver('INBOX', { raw: raw('<original@example.com>') });
      await sync();
      const original = (await messages())[0];
      const identityId = randomUUID();
      await store.replaceIdentities(accountId, [
        {
          id: identityId,
          accountId,
          address: 'owner@example.com',
          isPrimary: true,
          canSend: true,
        },
      ]);
      let syncedId: string | undefined;
      let deferredSent: Buffer | undefined;
      server.sentCopy = async (content) => {
        if (selfCc) {
          // The receiving server adds a header, so the two copies differ on the wire.
          deliver('INBOX', {
            raw: Buffer.concat([
              Buffer.from('Received: by mx.example.com\r\n'),
              content,
            ]),
            emailId: emailId && 'Inbox1',
          });
          deferredSent = content;
          return;
        }
        deliver('Sent', { raw: content, emailId, flags: ['\\Flagged'] });
        if (syncFirst) {
          await sync();
          syncedId = (await messages()).find((row) =>
            row.folders.includes('Sent'),
          )!.id;
        }
      };
      const save = vi.spyOn(store, 'saveMessage');
      const result = await service().sendMessage(owner, {
        accountId,
        identityId,
        to: [{ address: 'alice@example.com' }],
        subject: 'Subject',
        text: 'Hello',
        cc: selfCc ? [{ address: 'owner@example.com' }] : [],
        idempotencyKey: 'send',
        inReplyToMessageId: original?.id,
      });
      expect(result).toMatchObject({ status: 'accepted' });
      const saved = await save.mock.results.at(-1)!.value;
      expect(saved).toBeDefined();
      if (syncFirst)
        expect(saved).toMatchObject({ id: syncedId, starred: true });
      const label = await store.createLabel('owner', 'Work', 'blue');
      await store.updateMessageLabels(accountId, saved.id, [label.id], []);
      await service().updateMessage(owner, {
        accountId,
        messageId: saved.id,
        note: 'keep',
        todo: true,
      });
      // Consume the immediate post-send refresh and drive its sync explicitly.
      const [task] = await store.claimOutbox(
        new Date().toISOString(),
        'publisher',
        new Date(Date.now() + 30000).toISOString(),
        1,
      );
      expect(task.type).toBe('requestMailboxSync');
      await store.markOutboxPublished(
        task.id,
        task.leaseToken!,
        new Date().toISOString(),
      );
      if (deferredSent) {
        await sync();
        const inbox = await service().listMessages(owner, {
          folderIds: ['INBOX'],
        });
        expect(inbox.items).toHaveLength(1);
        expect(inbox.items[0].id).not.toBe(saved.id);
        expect(
          await store.getMessage('owner', accountId, saved.id),
        ).toMatchObject({
          folderIds: ['Sent'],
          note: 'keep',
          todo: true,
          labelIds: [label.id],
        });
        deliver('Sent', { raw: deferredSent, emailId });
      }
      await sync();
      const rows = await messages();
      const other = selfCc
        ? rows.find((row) => row.folders.includes('INBOX'))
        : original;
      expect(rows.filter((row) => row.id !== other?.id)).toMatchObject([
        {
          id: saved.id,
          providerMessageId: emailId ?? saved.internetMessageId,
          imapIdSource: source,
          folders: ['Sent'],
          locations: [{ folder: 'Sent' }],
        },
      ]);
      expect(
        await store.getMessage('owner', accountId, saved.id),
      ).toMatchObject({ note: 'keep', todo: true, labelIds: [label.id] });
      const sent = await service().listMessages(owner, { folderIds: ['Sent'] });
      expect(sent.items).toMatchObject([{ id: saved.id }]);
      const team = await store.listAllMessages({ folderIds: ['Sent'] });
      expect(team.items).toMatchObject([{ id: saved.id }]);
      const thread = await store.listConversationMessages(
        'owner',
        accountId,
        sent.items[0].conversationId!,
        {},
      );
      expect(thread.items.map((item) => item.id).sort()).toEqual(
        other ? [other.id, saved.id].sort() : [saved.id],
      );
    },
  );

  it('stores one business message per native object with every folder copy', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    deliver('INBOX', {
      raw: raw('<one@example.com>'),
      emailId: 'M1',
      date: '2026-03-02T00:00:00.000Z',
    });
    deliver('INBOX', { raw: raw('<two@example.com>'), emailId: 'M2' });
    deliver('Archive', {
      raw: raw('<one@example.com>'),
      emailId: 'M1',
      flags: ['\\Seen', '\\Flagged'],
      date: '2026-03-01T00:00:00.000Z',
    });
    // One message per page: copies of M1 arrive on different pages.
    batchSize = 1;
    await sync();
    const [one, two] = await messages();
    expect(one).toMatchObject({
      providerMessageId: 'M1',
      imapIdSource: 'objectid',
      // Read only when every copy is; starred when any copy is.
      read: false,
      starred: true,
      receivedAt: '2026-03-01T00:00:00.000Z',
      folders: ['Archive', 'INBOX'],
      locations: [
        { folder: 'Archive', uid: 1, status: 'valid' },
        { folder: 'INBOX', uid: 1, status: 'valid' },
      ],
    });
    expect(two).toMatchObject({ providerMessageId: 'M2', folders: ['INBOX'] });

    // A later run keeps the local UUID and local data.
    await service().updateMessage(owner, {
      accountId,
      messageId: one.id,
      note: 'keep',
      todo: true,
    });
    await sync();
    expect((await messages())[0]).toMatchObject({ id: one.id, note: 'keep' });
  });

  it('keeps Gmail IDs as exact uint64 strings and ignores IDs without a native capability', async () => {
    server.capabilities.add('X-GM-EXT-1');
    folder('INBOX');
    deliver('INBOX', {
      raw: raw('<gmail@example.com>'),
      emailId: '18446744073709551615',
    });
    await sync();
    expect(await messages()).toMatchObject([
      { providerMessageId: '18446744073709551615', imapIdSource: 'x-gm-msgid' },
    ]);

    await fixture.destroy();
    await initializeMailbox();
    server.capabilities.clear();
    // Without OBJECTID or X-GM-EXT-1 the ID is not the server's own identity.
    await sync();
    expect(await messages()).toMatchObject([
      {
        providerMessageId: '<gmail@example.com>',
        imapIdSource: 'rfc-message-id',
      },
    ]);
  });

  it('reuses an RFC Message-ID only for byte-identical copies without attachments', async () => {
    folder('INBOX');
    folder('Archive');
    folder('Sent');
    deliver('INBOX', { raw: raw('<same@example.com>') });
    deliver('Archive', { raw: raw('<same@example.com>') });
    // Same Message-ID, different bytes: never merged.
    deliver('Sent', { raw: raw('<same@example.com>', 'Jello') });
    // An attachment cannot be proven without downloading it.
    deliver('Sent', {
      raw: raw('<file@example.com>'),
      structure: {
        type: 'multipart/mixed',
        childNodes: [
          { type: 'text/plain', part: '1', size: 5 },
          {
            type: 'application/pdf',
            part: '2',
            size: 9,
            disposition: 'attachment',
          },
        ],
      },
    });
    deliver('INBOX', { raw: raw('<file@example.com>') });
    await sync();
    const rows = await messages();
    const same = rows.find(
      (row) => row.providerMessageId === '<same@example.com>',
    );
    expect(same?.locations.map((item) => item.folder)).toEqual([
      'Archive',
      'INBOX',
    ]);
    const locators = rows.filter((row) => row.imapIdSource === 'locator');
    expect(locators.map((row) => row.folders)).toEqual(
      expect.arrayContaining([['Sent'], expect.any(Array)]),
    );
    expect(locators).toHaveLength(2);
    expect(rows).toHaveLength(4);
    expect(server.sourceReads.some((read) => read === 'Sent:2')).toBe(false);
  });

  it('proves an RFC Message-ID against a stored copy on a later page and stays within budgets', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    // An invalid native ID falls back to the Message-ID, never to a synthetic ID.
    deliver('INBOX', { raw: raw('<same@example.com>'), emailId: 'bad id!' });
    deliver('Archive', { raw: raw('<same@example.com>'), emailId: 'bad id!' });
    // Keep the MIME proof above 2 MiB without testing unrelated decoded-body column limits.
    const encoded =
      'Hello' + '=\r\n'.repeat(Math.floor((2 * 1024 * 1024 - 5) / 3));
    const large = Buffer.from(
      raw('<large@example.com>', encoded)
        .toString()
        .replace(
          '\r\n\r\n',
          '\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n',
        ),
    );
    expect(large.byteLength).toBeGreaterThan(2 * 1024 * 1024);
    const structure = {
      type: 'text/plain',
      part: '1',
      encoding: 'quoted-printable',
      size: Buffer.byteLength(encoded),
    };
    deliver('INBOX', { raw: large, emailId: 'bad id!', structure });
    deliver('Archive', { raw: large, emailId: 'bad id!', structure });
    batchSize = 1;
    await sync();
    const rows = await messages();
    expect(
      rows.find((row) => row.providerMessageId === '<same@example.com>'),
    ).toMatchObject({
      imapIdSource: 'rfc-message-id',
      folders: ['Archive', 'INBOX'],
    });
    // Over the 2 MiB proof limit: the second copy keeps its own location identity.
    expect(rows.filter((row) => row.imapIdSource === 'locator')).toHaveLength(
      1,
    );
    expect(server.sourceReads.filter((read) => read.endsWith(':2'))).toEqual(
      [],
    );
  });

  it('names a copy with a long locator by its persisted location', async () => {
    const path = `Folder/${'x'.repeat(400)}`;
    folder(path);
    deliver(path, { raw: raw('not-a-message-id') });
    await sync();
    const [message] = await messages();
    expect(message.providerMessageId).toBe(
      `imap-loc:${message.locations[0].id}`,
    );
    await sync();
    expect((await messages())[0].providerMessageId).toBe(
      message.providerMessageId,
    );
  });
});

describe('IMAP verification and orphans', () => {
  it('checks only selectable folders in LIST order and repeats SEARCH before accepting a snapshot', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Group');
    server.nonselectable.add('Group');
    folder('Group/Archive', 3n);
    deliver('INBOX', { raw: raw('<seen@example.com>'), emailId: 'SEEN' });
    await sync();
    vi.useFakeTimers({ toFake: ['Date'] });
    const commands: string[] = [];
    server.onList = () => commands.push('LIST');
    server.onSelect = (path) => commands.push('SELECT ' + path);
    server.onSearch = () => {
      commands.push('SEARCH');
      return undefined;
    };
    server.onFetchAll = () => commands.push('FETCH');
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      const page = await adapter.listChanges!({
        cursor: await store.getSyncCursor(accountId),
        limit: 100,
      });
      if (!page.ok) throw new Error(page.error.message);
      expect(parseSyncCursor(page.value.nextCursor).verify?.folders).toEqual({
        INBOX: { uidValidity: '1', uidNext: 2, uids: '1' },
        'Group/Archive': { uidValidity: '3', uidNext: 1, uids: '' },
      });
      expect(commands).toEqual([
        'LIST',
        'SELECT INBOX',
        'SEARCH',
        'FETCH',
        'SELECT Group/Archive',
        'SEARCH',
        'LIST',
        'SELECT INBOX',
        'SEARCH',
        'SELECT Group/Archive',
        'SEARCH',
        'LIST',
      ]);
    } finally {
      await adapter.close?.();
    }
  });

  it('stops at an incomplete first SEARCH and reports a retryable failure', async () => {
    folder('INBOX');
    folder('Archive');
    await sync();
    const selected: string[] = [];
    server.onSelect = (path) => selected.push(path);
    server.onSearch = () => false;
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      expect(
        await adapter.listChanges!({
          cursor: await store.getSyncCursor(accountId),
          limit: 100,
        }),
      ).toMatchObject({
        ok: false,
        error: { message: 'IMAP SEARCH did not complete.', retryable: true },
      });
      expect(selected).toEqual(['INBOX']);
    } finally {
      await adapter.close?.();
    }
  });

  it.each([1, 47])(
    'batches verification of %i copies per folder without per-copy flag reads',
    async (count) => {
      server.capabilities.add('OBJECTID');
      for (let index = 0; index < 6; index += 1) {
        const path = index === 0 ? 'INBOX' : `Folder${index}`;
        folder(path);
        for (let uid = 1; uid <= count; uid += 1)
          deliver(path, {
            raw: raw(`<${index}-${uid}@example.com>`),
            emailId: `M${index}-${uid}`,
          });
      }
      await sync();
      server.batchFetches.length = 0;
      server.singleFlagReads = 0;
      server.selectionModes.length = 0;
      for (const target of server.folders.values())
        for (const message of target.messages.values())
          message.flags.add('\\Seen');
      await sync();
      expect(server.batchFetches).toHaveLength(12);
      expect(
        server.batchFetches.every(
          (batch) =>
            batch.uids.length === count &&
            batch.query.emailId === true &&
            !batch.query.envelope,
        ),
      ).toBe(true);
      expect(server.singleFlagReads).toBe(0);
      expect(server.selectionModes).toHaveLength(24);
      expect((await messages()).every((message) => message.read)).toBe(true);
    },
  );

  it.each([true, false])(
    'imports new mail on the step after interrupting verification (LIST-STATUS: %s)',
    async (listStatus) => {
      if (listStatus) server.capabilities.add('LIST-STATUS');
      folder('INBOX');
      folder('Archive');
      deliver('INBOX', { raw: raw('<existing@example.com>') });
      deliver('Archive', { raw: raw('<archive@example.com>') });
      await sync();
      await service().startSync(owner, { accountId });
      await step();
      await step(); // Keep a complete pass for the cleanup comparison.
      vi.useFakeTimers({ toFake: ['Date'] });
      const now = Date.now();
      server.onFetchAll = () => {
        server.onFetchAll = undefined;
        deliver('INBOX', { raw: raw('<new@example.com>') });
        vi.setSystemTime(now + 4_001);
      };
      server.batchFetches.length = 0;
      await step();
      expect(server.batchFetches).toHaveLength(1); // Stop before Archive.
      expect(
        (await messages()).map((message) => message.providerMessageId),
      ).not.toContain('<new@example.com>');
      await store.markPushSyncPending(accountId, 'idle-during-verification');
      // Deterministically precede the next claim, even on fast machines.
      await database
        .query()
        .updateTable('mailPushPending')
        .set({ requestedAt: '2000-01-01T00:00:00.000Z' })
        .where('accountId', '=', accountId)
        .execute();
      await step();
      expect(
        (
          await service().listMessages(owner, { accountIds: [accountId] })
        ).items.map((message) => message.providerMessageId),
      ).toContain('<new@example.com>');
      await step(); // The retained complete pass permits cleanup immediately.
      expect(await store.findActiveSyncRun(accountId)).toBeUndefined();
      expect(
        await database
          .query()
          .selectFrom('mailPushPending')
          .selectAll()
          .where('accountId', '=', accountId)
          .execute(),
      ).toEqual([]);
      expect(server.statuses > 0).toBe(!listStatus);
    },
  );

  it.each(['later', 'same millisecond'] as const)(
    'retains a %s push arriving after the final IMAP LIST',
    async (timing) => {
      folder('INBOX');
      deliver('INBOX', { raw: raw('<existing@example.com>') });
      await sync();
      await service().startSync(owner, { accountId });
      await step();
      await step();
      const original = ImapSmtpAdapter.prototype.commitSyncStep;
      const commit = vi
        .spyOn(ImapSmtpAdapter.prototype, 'commitSyncStep')
        .mockImplementationOnce(async function (input) {
          expect(input.status).toBe('completed');
          deliver('INBOX', { raw: raw('<late@example.com>') });
          await store.markPushSyncPending(accountId, 'late-idle');
          await database
            .query()
            .updateTable('mailPushPending')
            .set({
              requestedAt: new Date(
                Date.parse(input.run.updatedAt) + (timing === 'later' ? 1 : 0),
              ).toISOString(),
            })
            .where('accountId', '=', accountId)
            .execute();
          return original.call(this, input);
        });
      try {
        await step();
        expect(await store.findActiveSyncRun(accountId)).toMatchObject({
          phase: 'preparing',
          status: 'running',
        });
        while (await step());
        expect(
          (await messages()).map((message) => message.providerMessageId),
        ).toContain('<late@example.com>');
        expect(await store.findActiveSyncRun(accountId)).toBeUndefined();
      } finally {
        commit.mockRestore();
      }
    },
  );

  it('restarts when a pending push is replaced after being read in the commit transaction', async () => {
    folder('INBOX');
    deliver('INBOX', { raw: raw('<existing@example.com>') });
    await sync();
    await service().startSync(owner, { accountId });
    await step();
    await step();
    await store.markPushSyncPending(accountId, 'observed-push');
    await database
      .query()
      .updateTable('mailPushPending')
      .set({ requestedAt: '2000-01-01T00:00:00.000Z' })
      .where('accountId', '=', accountId)
      .execute();
    let replaced = false;
    const executeTransaction = database.transaction.bind(database);
    const transactions = vi
      .spyOn(database, 'transaction')
      .mockImplementation(async (work, name) =>
        executeTransaction(async (connection) => {
          const prototype = Object.getPrototypeOf(
            connection.query.selectFrom('mailPushPending'),
          );
          const original = prototype.executeTakeFirst;
          const read = vi
            .spyOn(prototype, 'executeTakeFirst')
            .mockImplementation(async function (...args) {
              const row = await original.apply(this, args);
              if (!replaced && row?.requestToken === 'observed-push') {
                replaced = true;
                // Reproduce a newer notification between the SELECT and token-fenced DELETE.
                // Use this transaction so SQLite can exercise the interleaving deterministically.
                deliver('INBOX', { raw: raw('<replacement@example.com>') });
                await connection.query
                  .updateTable('mailPushPending')
                  .set({
                    requestToken: 'replacement-push',
                    requestedAt: new Date().toISOString(),
                  })
                  .where('accountId', '=', accountId)
                  .execute();
              }
              return row;
            });
          try {
            return await work(connection);
          } finally {
            read.mockRestore();
          }
        }, name),
      );
    try {
      await step();
      expect(replaced).toBe(true);
      expect(await store.findActiveSyncRun(accountId)).toMatchObject({
        status: 'running',
        phase: 'preparing',
      });
      expect(
        await database
          .query()
          .selectFrom('mailPushPending')
          .selectAll()
          .where('accountId', '=', accountId)
          .execute(),
      ).toMatchObject([{ requestToken: 'replacement-push' }]);
    } finally {
      transactions.mockRestore();
    }
    while (await step());
    expect(
      (
        await service().listMessages(owner, { accountIds: [accountId] })
      ).items.map((message) => message.providerMessageId),
    ).toContain('<replacement@example.com>');
    expect(await store.findActiveSyncRun(accountId)).toBeUndefined();
  });

  it('requires another complete pass for a new copy expunged after import', async () => {
    folder('INBOX');
    deliver('INBOX', { raw: raw('<existing@example.com>') });
    await sync();
    await service().startSync(owner, { accountId });
    await step();
    await step();
    deliver('INBOX', { raw: raw('<transient@example.com>') });
    await step(); // Import while retaining the older pass.
    server.folders.get('INBOX')!.messages.delete(2);
    await step();
    expect(await store.findActiveSyncRun(accountId)).toBeDefined();
    expect(
      (await messages()).map((message) => message.providerMessageId),
    ).toContain('<transient@example.com>');
    await step();
    expect(await store.findActiveSyncRun(accountId)).toBeUndefined();
    expect(
      (await messages()).map((message) => message.providerMessageId),
    ).not.toContain('<transient@example.com>');
  });

  it.each([0, 3_500])(
    'bounds quiet verification LISTs with %i ms batches',
    async (batchDuration) => {
      server.capabilities.add('LIST-STATUS');
      for (const path of ['INBOX', 'A', 'B', 'C', 'D', 'E']) {
        folder(path);
        deliver(path, { raw: raw(`<${path}@example.com>`) });
      }
      folder('Container');
      server.nonselectable.add('Container');
      await sync();
      vi.useFakeTimers({ toFake: ['Date'] });
      let now = Date.now();
      server.onFetchAll = () => {
        now += batchDuration;
        vi.setSystemTime(now);
      };
      server.lists = 0;
      const logger = { info: vi.fn() };
      const run = await service().startSync(owner, { accountId });
      while (await step(adapters, logger));
      expect(await store.getSyncRun(run.id)).toMatchObject({
        status: 'completed',
      });
      // Baseline: one folder-discovery LIST + three LISTs per verification pass.
      // Six 3.5s batches add two timed checks per pass: 7 + 4 = 11.
      console.info(
        'Quiet IMAP run: baseline LIST=7; timed verification LIST=' +
          server.lists,
      );
      expect(server.lists).toBe(batchDuration === 0 ? 7 : 11);
      const counts = logger.info.mock.calls
        .map(([data]: [Record<string, unknown>, string]) => data)
        .filter((data) => data.event === 'mail.sync.imap_commands');
      expect(counts).toHaveLength(3);
      expect(
        counts.every(
          (data) => data.yielded === false && data.stepDurationMs !== undefined,
        ),
      ).toBe(true);
      const metrics = counts.map(
        (data) =>
          data.imapCommands as {
            instrumented: boolean;
            total: number;
            byCommand: Record<string, { count: number }>;
          },
      );
      expect(metrics.every((metric) => metric.instrumented)).toBe(true);
      expect(
        metrics.reduce(
          (total, metric) => total + (metric.byCommand.LIST?.count ?? 0),
          0,
        ),
      ).toBe(server.lists);
      expect(metrics.reduce((total, metric) => total + metric.total, 0)).toBe(
        batchDuration === 0 ? 67 : 71,
      );
    },
  );

  it('reconciles a UID deleted between SEARCH and FETCH in the same run', async () => {
    folder('INBOX');
    deliver('INBOX', { raw: raw('<deleted@example.com>') });
    deliver('INBOX', { raw: raw('<retained@example.com>') });
    await sync();
    server.onFetchAll = () => {
      server.onFetchAll = undefined;
      server.folders.get('INBOX')!.messages.delete(1);
    };
    const run = await service().startSync(owner, { accountId });
    await step(); // Prepare the incremental run.
    await step(); // The UID disappears during the first verification pass.
    await step(); // The next SEARCH marks the missing copy before cleanup.
    expect(
      await database
        .query()
        .selectFrom('mailMessageImapLocations')
        .select(['status', 'invalidationReason'])
        .where('uid', '=', 1)
        .execute(),
    ).toMatchObject([{ status: 'invalid', invalidationReason: 'uid-missing' }]);
    while (await step());
    expect(await store.getSyncRun(run.id)).toMatchObject({
      status: 'completed',
    });
    expect(await messages()).toMatchObject([
      { providerMessageId: '<retained@example.com>' },
    ]);
  });

  it.each(['batch', 'recheck', 'final snapshot'] as const)(
    'honors cancellation during the %s loop',
    async (phase) => {
      folder('INBOX');
      deliver('INBOX', { raw: raw('<abort@example.com>') });
      await sync();
      const controller = new AbortController();
      let lists = 0;
      server.onList = () => {
        lists += 1;
        if (
          lists ===
          (phase === 'recheck' ? 2 : phase === 'final snapshot' ? 3 : -1)
        )
          controller.abort(new Error('Verification stopped'));
      };
      if (phase === 'batch')
        server.onFetchAll = () =>
          controller.abort(new Error('Verification stopped'));
      const adapter = await adapters.resolve(
        (await store.getAccount(accountId))!,
      );
      try {
        expect(
          await adapter.listChanges!({
            cursor: await store.getSyncCursor(accountId),
            limit: 100,
            signal: controller.signal,
          }),
        ).toMatchObject({
          ok: false,
          error: { message: 'Verification stopped' },
        });
      } finally {
        await adapter.close?.();
      }
    },
  );

  it('keeps mismatched identities partial instead of failing the whole run', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', {
      raw: raw('<changed@example.com>'),
      emailId: 'ORIGINAL',
    });
    await sync();
    server.folders.get('INBOX')!.messages.get(1)!.emailId = 'DIFFERENT';
    await sync({}, 'partial');
    expect(await messages()).toMatchObject([
      { providerMessageId: 'ORIGINAL', locations: [{ status: 'valid' }] },
    ]);
  });

  it('marks a missing copy, restores a moved one and deletes orphans only after two matching passes', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    deliver('INBOX', { raw: raw('<one@example.com>'), emailId: 'M1' });
    deliver('INBOX', { raw: raw('<two@example.com>'), emailId: 'M2' });
    await sync();
    const before = await messages();
    // M1 moves to Archive; M2 is deleted elsewhere.
    server.folders.get('INBOX')!.messages.clear();
    deliver('Archive', { raw: raw('<one@example.com>'), emailId: 'M1' });

    const run = await service().startSync(owner, { accountId });
    const seen: { orphan: (string | null)[]; count: number }[] = [];
    while (await step()) {
      const rows = await messages();
      seen.push({
        orphan: rows.map((row) => row.imapOrphanRunId),
        count: rows.length,
      });
    }
    expect(await store.getSyncRun(run.id)).toMatchObject({
      status: 'completed',
    });
    // M2 stayed, marked as an orphan, until the final verified step.
    expect(seen.some((state) => state.orphan.includes(run.id))).toBe(true);
    expect(seen.at(-2)?.count).toBe(2);
    const after = await messages();
    expect(after).toMatchObject([
      {
        id: before[0].id,
        providerMessageId: 'M1',
        imapOrphanRunId: null,
        folders: ['Archive'],
        locations: [
          { folder: 'Archive', status: 'valid' },
          { folder: 'INBOX', status: 'invalid' },
        ],
      },
    ]);
  });

  it('postpones cleanup while the mailbox changes between verification passes', async () => {
    folder('INBOX');
    deliver('INBOX', { raw: raw('<one@example.com>') });
    deliver('INBOX', { raw: raw('<two@example.com>') });
    deliver('INBOX', { raw: raw('<three@example.com>') });
    await sync();
    server.folders.get('INBOX')!.messages.delete(1);
    const run = await service().startSync(owner, { accountId });
    // preparing, then the first verification pass
    await step();
    await step();
    server.folders.get('INBOX')!.messages.delete(2);
    // The second pass differs from the first: nothing is deleted yet.
    await step();
    expect(await messages()).toHaveLength(3);
    while (await step());
    expect(await store.getSyncRun(run.id)).toMatchObject({
      status: 'completed',
    });
    expect((await messages()).map((row) => row.providerMessageId)).toEqual([
      '<three@example.com>',
    ]);
  });

  it('keeps messages whose folder disappeared or whose generation changed', async () => {
    folder('INBOX');
    folder('Archive');
    deliver('INBOX', { raw: raw('not-an-id-1') });
    deliver('Archive', { raw: raw('not-an-id-2') });
    await sync();
    const before = await messages();
    for (const row of before)
      await service().updateMessage(owner, {
        accountId,
        messageId: row.id,
        note: 'local',
      });
    server.folders.delete('Archive');
    server.folders.get('INBOX')!.uidValidity = 2n;
    // The generation change restarts the run; nothing proves the old copies gone.
    const run = await service().startSync(owner, { accountId });
    for (let index = 0; index < 50 && (await step()); index += 1);
    expect(await store.getSyncRun(run.id)).toMatchObject({
      status: 'completed',
    });
    const after = await messages();
    for (const row of before)
      expect(after.find((item) => item.id === row.id)).toMatchObject({
        note: 'local',
        locations: [{ status: 'pending' }],
      });
    // The new generation's copy is a new location identity.
    expect(after).toHaveLength(3);
  });

  it('rolls back location evidence when the lease or revision is lost', async () => {
    folder('INBOX');
    const { id } = await service().startSync(owner, { accountId });
    const run = (await store.getSyncRun(id))!;
    const claimed = await store.claimSyncRun(
      run.id,
      run.revision,
      run.phase,
      'token',
      new Date(Date.now() + 60_000).toISOString(),
    );
    const persistence = createImapLocationPersistence(database, accountId);
    const evidence = {
      copies: [
        {
          locationId: randomUUID(),
          providerMessageId: 'M1',
          source: 'objectid' as const,
          folder: 'INBOX',
          uidValidity: '1',
          uid: 1,
          read: false,
          starred: false,
        },
      ],
      changes: [],
      cleanup: true,
    };
    const input = {
      messages: [
        {
          providerMessageId: 'M1',
          providerFolderIds: ['INBOX'],
          to: [],
          cc: [],
          bcc: [],
          replyTo: [],
          references: [],
          subject: 'Lost',
          read: false,
          starred: false,
          draft: false,
          attachments: [],
        },
      ],
      phase: 'preparing' as const,
      status: 'running' as const,
      createNextTask: true,
    };
    await expect(
      persistence.commitSyncStep(
        { ...input, run: { ...claimed!, revision: claimed!.revision + 1 } },
        evidence,
      ),
    ).rejects.toThrow('lease was lost');
    await database
      .query()
      .updateTable('mailSyncRuns')
      .set({ leaseExpiresAt: new Date(Date.now() - 1_000).toISOString() })
      .where('id', '=', run.id)
      .execute();
    await expect(
      persistence.commitSyncStep({ ...input, run: claimed! }, evidence),
    ).rejects.toThrow('lease was lost');
    expect(await messages()).toEqual([]);
    // Another account's persistence cannot commit this run.
    expect(() =>
      createImapLocationPersistence(database, randomUUID()).commitSyncStep(
        { ...input, run: claimed! },
        evidence,
      ),
    ).toThrow('another account');
  });
});

describe('IMAP operations on verified copies', () => {
  async function syncedCopies(): Promise<string> {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    deliver('INBOX', { raw: raw('<one@example.com>'), emailId: 'M1' });
    deliver('Archive', { raw: raw('<one@example.com>'), emailId: 'M1' });
    await sync();
    return (await messages())[0].id;
  }

  it('changes flags on every copy and keeps confirmed copies when a later copy fails', async () => {
    const messageId = await syncedCopies();
    const updated = await service().updateMessage(owner, {
      accountId,
      messageId,
      read: true,
      note: 'done',
    });
    expect(updated).toMatchObject({ read: true, note: 'done' });
    for (const path of ['INBOX', 'Archive'])
      expect([...server.folders.get(path)!.messages.get(1)!.flags]).toContain(
        '\\Seen',
      );

    // INBOX is changed first and succeeds; Archive then fails.
    await database
      .query()
      .updateTable('mailMessageImapLocations')
      .set({ createdAt: new Date(Date.now() + 60_000).toISOString() })
      .where('providerFolderId', '=', 'Archive')
      .execute();
    server.failFlags.add('Archive');
    await expect(
      service().updateMessage(owner, {
        accountId,
        messageId,
        starred: true,
        note: 'not saved',
      }),
    ).rejects.toThrow();
    // The first copy was confirmed and committed; note waits for full success.
    expect((await messages())[0]).toMatchObject({
      starred: true,
      note: 'done',
    });
  });

  it('reads another copy when one is gone, without marking it read', async () => {
    await syncedCopies();
    server.folders.get('INBOX')!.messages.delete(1);
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      const result = await adapter.getMessage!('M1');
      expect(result).toMatchObject({
        ok: true,
        value: { providerMessageId: 'M1', providerFolderIds: ['Archive'] },
      });
      expect([
        ...server.folders.get('Archive')!.messages.get(1)!.flags,
      ]).toEqual([]);
      await expect(adapter.getMessage!('M404')).resolves.toMatchObject({
        ok: false,
        error: { code: 'IMAP_MESSAGE_NOT_FOUND' },
      });
    } finally {
      await adapter.close?.();
    }
  });

  it('requires UIDPLUS and removes the message only after its last copy is expunged', async () => {
    const messageId = await syncedCopies();
    await expect(
      service().deleteMessage(owner, {
        accountId,
        messageId,
        permanently: true,
      }),
    ).rejects.toThrow();
    expect(server.folders.get('INBOX')!.messages.size).toBe(1);
    expect(await messages()).toHaveLength(1);

    server.capabilities.add('UIDPLUS');
    await service().deleteMessage(owner, {
      accountId,
      messageId,
      permanently: true,
    });
    expect(server.folders.get('INBOX')!.messages.size).toBe(0);
    expect(server.folders.get('Archive')!.messages.size).toBe(0);
    expect(await messages()).toEqual([]);
  });

  it('downloads an attachment only from its own valid copy and closes on cancel', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', {
      raw: raw('<file@example.com>'),
      emailId: 'F1',
      structure: {
        type: 'multipart/mixed',
        childNodes: [
          { type: 'text/plain', part: '1', size: 5 },
          {
            type: 'application/pdf',
            part: '2',
            size: 10,
            disposition: 'attachment',
            dispositionParameters: { filename: 'file.pdf' },
          },
        ],
      },
    });
    await sync();
    const message = await store.getMessageForAccount(
      accountId,
      (await messages())[0].id,
    );
    const attachment = message!.attachments[0];
    const logouts = server.logouts;
    const closes = server.closes;
    const content = await service().getAttachment(
      owner,
      accountId,
      message!.id,
      attachment.id!,
    );
    // The connection stays open while the stream is in use.
    expect(server.logouts).toBe(logouts);
    await content.stream.cancel();
    expect(server.closes).toBe(closes + 1);
    expect(server.logouts).toBe(logouts);

    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      await expect(
        adapter.getAttachment!('other', attachment.providerAttachmentId),
      ).resolves.toMatchObject({
        ok: false,
        error: { code: 'IMAP_ATTACHMENT_NOT_FOUND' },
      });
    } finally {
      await adapter.close?.();
    }
  });
});

describe('IMAP review regressions', () => {
  it('rechecks an invalid orphan after cancellation when its folder disappears', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<old@example.com>'), emailId: 'OLD' });
    await sync();
    const original = (await messages())[0];
    server.folders.get('INBOX')!.messages.clear();
    const interrupted = await service().startSync(owner, { accountId });
    await step();
    await step();
    expect((await messages())[0]).toMatchObject({
      imapOrphanRunId: interrupted.id,
      locations: [{ status: 'invalid' }],
    });
    await store.cancelSyncRun(interrupted.id);
    server.folders.delete('INBOX');
    await sync();
    expect((await messages())[0]).toMatchObject({
      id: original.id,
      locations: [{ status: 'pending' }],
    });
  });

  it('recovers the UUID of a native object after a new generation is fully rescanned', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<native@example.com>'), emailId: 'NATIVE' });
    await sync();
    const original = (await messages())[0];
    server.folders.get('INBOX')!.uidValidity = 2n;
    await sync();
    expect(await messages()).toHaveLength(1);
    expect((await messages())[0]).toMatchObject({
      id: original.id,
      imapOrphanRunId: null,
    });
    expect(
      (await messages())[0].locations.map((location) => location.status).sort(),
    ).toEqual(['invalid', 'valid']);
  });

  it('rejects native identity contradictions and preserves the original record', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<native@example.com>'), emailId: 'OLD' });
    await sync();
    const before = await messages();
    server.folders.get('INBOX')!.messages.get(1)!.emailId = 'NEW';
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      expect(await adapter.listMessages!({ limit: 100 })).toMatchObject({
        ok: false,
        error: { code: 'IMAP_IDENTITY_CONFLICT' },
      });
    } finally {
      await adapter.close?.();
    }
    expect(await messages()).toEqual(before);
  });

  it('retains identity when a native field is temporarily absent', async () => {
    server.capabilities.add('OBJECTID');
    server.capabilities.add('X-GM-EXT-1');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<native@example.com>'), emailId: 'OBJECT' });
    await sync();
    const before = (await messages())[0];
    server.folders.get('INBOX')!.messages.get(1)!.emailId = undefined;
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      expect(await adapter.listMessages!({ limit: 100 })).toMatchObject({
        ok: true,
        value: { messages: [{ providerMessageId: 'OBJECT' }] },
      });
      expect(await adapter.getMessage!('OBJECT')).toMatchObject({
        ok: true,
        value: { providerMessageId: 'OBJECT', text: 'Hello' },
      });
    } finally {
      await adapter.close?.();
    }
    await sync();
    expect(
      await service().getMessage(owner, accountId, before.id),
    ).toMatchObject({ id: before.id, text: 'Hello' });
    await service().updateMessage(owner, {
      accountId,
      messageId: before.id,
      read: true,
    });
    expect((await messages())[0]).toMatchObject({
      read: true,
      id: before.id,
      imapIdSource: 'objectid',
    });
  });

  it('rejects a source collision instead of hiding it behind a locator', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<first@example.com>'), emailId: '1234' });
    await sync();
    server.capabilities.delete('OBJECTID');
    server.capabilities.add('X-GM-EXT-1');
    folder('Archive');
    deliver('Archive', { raw: raw('<second@example.com>'), emailId: '1234' });
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      expect(
        await adapter.listMessages!({
          providerFolderIds: ['Archive'],
          limit: 100,
        }),
      ).toMatchObject({ ok: false, error: { code: 'IMAP_IDENTITY_CONFLICT' } });
    } finally {
      await adapter.close?.();
    }
    expect(await messages()).toHaveLength(1);
  });

  it('rejects a delayed history result after an independently confirmed read operation', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<delayed@example.com>'), emailId: 'DELAYED' });
    await sync();
    const original = (await messages())[0];
    const pending = await service().startSync(owner, { accountId });
    const queued = (await store.getSyncRun(pending.id))!;
    const claimed = (await store.claimSyncRun(
      queued.id,
      queued.revision,
      queued.phase,
      'delayed',
      new Date(Date.now() + 60000).toISOString(),
    ))!;
    const base = await adapters.resolve((await store.getAccount(accountId))!);
    const adapter = (
      base as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
    ).forSync(claimed);
    await base.close?.();
    try {
      const page = await adapter.listMessages!({ limit: 100 });
      if (!page.ok) throw new Error(page.error.message);
      await service().updateMessage(owner, {
        accountId,
        messageId: original.id,
        read: true,
      });
      await expect(
        (
          adapter as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
        ).commitSyncStep({
          run: claimed,
          messages: page.value.messages,
          historyPage: true,
          phase: claimed.phase,
          status: 'running',
          createNextTask: true,
        }),
      ).rejects.toThrow('copy changed');
      expect((await messages())[0]).toMatchObject({
        id: original.id,
        read: true,
      });
    } finally {
      await adapter.close?.();
    }
  });

  it('rejects stale mutation snapshots including same-millisecond ABA state changes', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<flags@example.com>'), emailId: 'FLAGS' });
    await sync();
    const persistence = createImapLocationPersistence(database, accountId);
    const [snapshot] = await persistence.listValidLocations('FLAGS');
    await persistence.commitFlags(snapshot, { read: true });
    const [newer] = await persistence.listValidLocations('FLAGS');
    expect(Date.parse(newer.updatedAt)).toBeGreaterThan(
      Date.parse(snapshot.updatedAt),
    );
    await persistence.commitFlags(newer, { read: false });
    await expect(
      persistence.commitFlags(snapshot, { starred: true }),
    ).rejects.toThrow('copy changed');
    expect((await messages())[0]).toMatchObject({
      read: false,
      starred: false,
    });
  });

  it('binds a mutation to its original UUID and refuses a replacement owner before STORE', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<target@example.com>'), emailId: 'TARGET' });
    await sync();
    const original = (await messages())[0];
    const base = await adapters.resolve((await store.getAccount(accountId))!);
    const bound = await (
      base as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
    ).forMessage(original.id, 'TARGET', 'flags');
    await base.close?.();
    const row = (await database
      .query()
      .selectFrom('mailMessages')
      .selectAll()
      .where('id', '=', original.id)
      .executeTakeFirst())!;
    await database
      .query()
      .deleteFrom('mailMessages')
      .where('id', '=', original.id)
      .execute();
    await database
      .query()
      .insertInto('mailMessages')
      .values({ ...row, id: randomUUID() })
      .execute();
    try {
      expect(await bound.setRead('TARGET', true)).toMatchObject({ ok: false });
      expect(
        server.folders.get('INBOX')!.messages.get(1)!.flags.has('\\Seen'),
      ).toBe(false);
    } finally {
      await bound.close();
    }
  });

  it('retains read results when starred fails within the same request', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<partial@example.com>'), emailId: 'PARTIAL' });
    await sync();
    const original = (await messages())[0];
    server.failFlags.add('INBOX:\\Flagged');
    await expect(
      service().updateMessage(owner, {
        accountId,
        messageId: original.id,
        read: true,
        starred: true,
        note: 'not committed',
      }),
    ).rejects.toThrow();
    expect((await messages())[0]).toMatchObject({
      id: original.id,
      read: true,
      starred: false,
      note: null,
    });
  });
});

describe('IMAP bounded verification and protocol evidence', () => {
  it('revokes a second matching pass when LIST changes during traversal', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<moving@example.com>'), emailId: 'MOVING' });
    await sync();
    const original = (await messages())[0];
    server.folders.get('INBOX')!.messages.clear();
    let adapter = await adapters.resolve((await store.getAccount(accountId))!);
    const first = await adapter.listChanges!({
      cursor: await store.getSyncCursor(accountId),
      limit: 100,
    });
    if (!first.ok) throw new Error(first.error.message);
    expect(first.value.hasMore).toBe(true);
    await adapter.close?.();
    let lists = 0;
    server.onList = () => {
      if (++lists === 2) {
        folder('Archive');
        deliver('Archive', {
          raw: raw('<moving@example.com>'),
          emailId: 'MOVING',
        });
      }
    };
    adapter = await adapters.resolve((await store.getAccount(accountId))!);
    try {
      const second = await adapter.listChanges!({
        cursor: first.value.nextCursor,
        limit: 100,
      });
      expect(second).toMatchObject({ ok: true, value: { hasMore: true } });
      expect(lists).toBeGreaterThanOrEqual(2);
      expect((await messages())[0].id).toBe(original.id);
    } finally {
      server.onList = undefined;
      await adapter.close?.();
    }
  });

  it('restores an old-date unbound native copy below the saved high-water mark', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    server.folders.get('Archive')!.uidNext = 10;
    deliver('INBOX', { raw: raw('<moving@example.com>'), emailId: 'MOVING' });
    await sync();
    const original = (await messages())[0];
    const copied = server.folders.get('INBOX')!.messages.get(1)!;
    server.folders
      .get('Archive')!
      .messages.set(2, { ...copied, date: new Date('2025-01-01T00:00:00Z') });
    server.folders.get('Archive')!.messages.set(3, {
      ...copied,
      emailId: 'UNRELATED-OLD',
      raw: raw('<unrelated-old@example.com>'),
      date: new Date('2025-01-01T00:00:00Z'),
    });
    server.folders.get('INBOX')!.messages.clear();
    const receivedAfter = '2026-01-01T00:00:00.000Z';
    const runId = await sync({ mode: 'incremental', receivedAfter });
    expect(await store.getSyncRun(runId)).toMatchObject({
      mode: 'incremental',
      policy: { receivedAfter },
    });
    expect(await messages()).toHaveLength(1);
    expect((await messages())[0]).toMatchObject({
      id: original.id,
      folders: ['Archive'],
      imapOrphanRunId: null,
    });
  });

  it.each([2 * 1024 * 1024, 2 * 1024 * 1024 - 1])(
    'charges candidates, cache and terminal probes against the 8 MiB budget (%s bytes)',
    async (size) => {
      folder('INBOX');
      const headerBytes = raw('<budget@example.com>', '').length;
      const bytes = raw('<budget@example.com>', 'x'.repeat(size - headerBytes));
      for (let index = 0; index < 5; index += 1)
        deliver('INBOX', { raw: bytes });
      const adapter = await adapters.resolve(
        (await store.getAccount(accountId))!,
      );
      try {
        const result = await adapter.listMessages!({ limit: 100 });
        if (!result.ok) throw new Error(result.error.message);
        const merged = size === 2 * 1024 * 1024 ? 3 : 4;
        expect(
          result.value.messages.filter(
            (message) => message.providerMessageId === '<budget@example.com>',
          ),
        ).toHaveLength(merged);
        expect(server.sourceReads).toHaveLength(merged * 3);
      } finally {
        await adapter.close?.();
      }
    },
  );

  it.each([
    { type: 'multipart/mixed' },
    {
      type: 'multipart/alternative',
      disposition: 'attachment',
      childNodes: [{ type: 'text/plain' }],
    },
    {
      type: 'multipart/related',
      id: '<cid>',
      childNodes: [{ type: 'text/html' }],
    },
  ])(
    'does not download raw attachment or unknown structures to prove RFC identity',
    async (structure) => {
      folder('INBOX');
      for (let index = 0; index < 2; index += 1)
        deliver('INBOX', { raw: raw('<unknown@example.com>'), structure });
      const adapter = await adapters.resolve(
        (await store.getAccount(accountId))!,
      );
      try {
        const result = await adapter.listMessages!({ limit: 100 });
        if (!result.ok) throw new Error(result.error.message);
        expect(
          new Set(
            result.value.messages.map((message) => message.providerMessageId),
          ).size,
        ).toBe(2);
        expect(server.sourceReads).toEqual([]);
      } finally {
        await adapter.close?.();
      }
    },
  );

  it('fails explicitly on an over-budget header instead of trusting ENVELOPE', async () => {
    folder('INBOX');
    deliver('INBOX', { raw: raw(`<${'x'.repeat(65536)}@example.com>`) });
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      expect(await adapter.listMessages!({ limit: 100 })).toMatchObject({
        ok: false,
        error: { code: 'IMAP_HEADER_INCOMPLETE' },
      });
      expect(await messages()).toEqual([]);
    } finally {
      await adapter.close?.();
    }
  });
});

describe('IMAP production writes and draft protection', () => {
  it('protects a scheduled native draft during sync, orphan cleanup and bound mutations', async () => {
    server.capabilities.add('OBJECTID');
    server.capabilities.add('UIDPLUS');
    folder('Drafts');
    deliver('Drafts', {
      raw: raw('<scheduled@example.com>', 'scheduled body'),
      emailId: 'SCHEDULED',
      flags: ['\\Draft'],
    });
    await sync();
    const original = (await messages())[0];
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      const snapshot = await adapter.getMessage!('SCHEDULED');
      if (!snapshot.ok) throw new Error(snapshot.error.message);
      const submissionId = randomUUID();
      await store.createScheduledSubmission(
        {
          id: submissionId,
          accountId,
          status: 'pending',
          scheduledAt: '2099-01-01T00:00:00.000Z',
        },
        'scheduled-imap',
        'fingerprint',
        owner.actorId,
        {
          accountId,
          idempotencyKey: 'scheduled-imap',
          draftMessageId: original.id,
          to: [{ address: 'recipient@example.com' }],
          subject: 'Scheduled',
          text: 'scheduled body',
        },
        snapshot.value,
      );
      expect(
        await database
          .query()
          .selectFrom('mailMessages')
          .selectAll()
          .where('id', '=', original.id)
          .executeTakeFirst(),
      ).toMatchObject({
        scheduledSubmissionId: submissionId,
        imapIdSource: 'objectid',
        providerMessageId: 'SCHEDULED',
      });
      const remote = server.folders.get('Drafts')!.messages.get(1)!;
      remote.raw = raw('<scheduled@example.com>', 'remote replacement');
      remote.flags.add('\\Seen');
      await sync();
      expect(
        await store.getMessageForAccount(accountId, original.id),
      ).toMatchObject({ text: 'scheduled body', read: false });
      // Exercise the bound adapter itself, rather than only the service schedule guard.
      const flags = await (
        adapter as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
      ).forMessage(original.id, 'SCHEDULED', 'flags');
      const deletion = await (
        adapter as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
      ).forMessage(original.id, 'SCHEDULED', 'delete');
      try {
        expect(await flags.setRead('SCHEDULED', true)).toMatchObject({
          ok: false,
        });
        expect(await flags.setStarred('SCHEDULED', true)).toMatchObject({
          ok: false,
        });
        expect(await deletion.deleteMessage('SCHEDULED', true)).toMatchObject({
          ok: false,
        });
        expect(server.stores).toEqual([]);
        expect(server.expunges).toEqual([]);
      } finally {
        await flags.close();
        await deletion.close();
      }
      server.folders.get('Drafts')!.messages.clear();
      const cleanupRun = await sync();
      expect((await messages())[0]).toMatchObject({
        id: original.id,
        imapOrphanRunId: cleanupRun,
        locations: [{ status: 'invalid' }],
      });
      expect(
        await store.getMessageForAccount(accountId, original.id),
      ).toMatchObject({
        text: 'scheduled body',
        scheduledSend: { id: submissionId },
      });
    } finally {
      await adapter.close?.();
    }
  });

  it.each(['complete-first', 'complete-last'] as const)(
    'selects complete content from same-page native copies (%s)',
    async (order) => {
      server.capabilities.add('OBJECTID');
      folder('INBOX');
      const complete = {
        raw: raw('<content@example.com>', 'complete body'),
        emailId: 'CONTENT',
        structure: {
          type: 'multipart/mixed',
          childNodes: [
            { type: 'text/plain', part: '1', size: 13 },
            {
              type: 'application/pdf',
              part: '2',
              disposition: 'attachment',
              dispositionParameters: { filename: 'complete.pdf' },
              size: 10,
            },
          ],
        },
      };
      const incomplete = {
        raw: raw('<content@example.com>', 'incomplete body'),
        emailId: 'CONTENT',
        flags: ['\\Seen', '\\Flagged'],
        structure: { type: 'text/plain', part: '1', size: 20 * 1024 * 1024 },
      };
      for (const copy of order === 'complete-first'
        ? [complete, incomplete]
        : [incomplete, complete])
        deliver('INBOX', copy);
      const pages: import('../../server/contracts/provider.js').NormalizedMailMessage[][] =
        [];
      const persistence = createImapLocationPersistence(database, accountId);
      const commit = vi.spyOn(persistence, 'commitSyncStep');
      const pageAdapters = {
        resolve: async (account: MailAccount) =>
          createImapSmtpMailProviderDefinition(() => persistence).createAdapter(
            {
              publicBasePath: '/test',
              credentials: {
                put: vi.fn(),
                get: async <T>() => ({ username: 'u', password: 'p' }) as T,
                replace: vi.fn(),
                getOrRefresh: vi.fn(),
                delete: vi.fn(),
              },
            },
            config,
            account,
          ),
      };
      // Capture the real history input to prove both content variants share one commit.
      commit.mockImplementation(async (input, evidence) => {
        pages.push([...input.messages]);
        return createImapLocationPersistence(
          database,
          accountId,
        ).commitSyncStep(input, evidence);
      });
      const run = await service().startSync(owner, { accountId });
      for (let index = 0; index < 50; index += 1) {
        const current = (await store.getSyncRun(run.id))!;
        if (current.status === 'completed') break;
        expect(await step(pageAdapters)).toBe(true);
      }
      expect((await store.getSyncRun(run.id))?.status).toBe('completed');
      expect(
        pages.some(
          (page) =>
            page.length === 2 &&
            page
              .map((copy) => copy.contentStatus)
              .sort()
              .join(',') === 'complete,deferred',
        ),
      ).toBe(true);
      const [saved] = await messages();
      expect(saved.locations).toHaveLength(2);
      expect(saved).toMatchObject({ read: false, starred: true });
      expect(
        await store.getMessageForAccount(accountId, saved.id),
      ).toMatchObject({
        text: 'complete body',
        contentStatus: 'complete',
        attachments: [{ fileName: 'complete.pdf' }],
      });
    },
  );

  it('retains complete content through a later incomplete page and detail retry', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', {
      raw: raw('<later@example.com>', 'complete body'),
      emailId: 'LATER',
      structure: {
        type: 'multipart/mixed',
        childNodes: [
          { type: 'text/plain', part: '1', size: 13 },
          {
            type: 'application/pdf',
            part: '2',
            disposition: 'attachment',
            dispositionParameters: { filename: 'complete.pdf' },
            size: 10,
          },
        ],
      },
    });
    await sync();
    const original = (await messages())[0];
    const before = (await store.getMessageForAccount(accountId, original.id))!;
    expect(before).toMatchObject({
      contentStatus: 'complete',
      text: 'complete body',
      attachments: [{ fileName: 'complete.pdf' }],
    });
    folder('Archive');
    deliver('Archive', {
      raw: raw('<later@example.com>', 'incomplete replacement'),
      emailId: 'LATER',
      flags: ['\\Seen', '\\Flagged'],
      structure: { type: 'text/plain', part: '1', size: 20 * 1024 * 1024 },
    });
    batchSize = 1;
    await sync();
    expect((await messages())[0]).toMatchObject({
      id: original.id,
      read: false,
      starred: true,
      locations: [
        { folder: 'Archive', status: 'valid' },
        { folder: 'INBOX', status: 'valid' },
      ],
    });
    const after = (await store.getMessageForAccount(accountId, original.id))!;
    const newCopy = await database
      .query()
      .selectFrom('mailMessageImapLocations')
      .selectAll()
      .where('messageId', '=', original.id)
      .where('providerFolderId', '=', 'Archive')
      .executeTakeFirst();
    expect(Boolean(newCopy?.read)).toBe(true);
    expect(Boolean(newCopy?.starred)).toBe(true);
    expect(after.text).toBe(before.text);
    expect(after.attachments).toEqual(before.attachments);
    expect(after.contentStatus).toBe('complete');
    // Make either selected copy incomplete for the real detail FETCH path.
    server.folders.get('INBOX')!.messages.get(1)!.structure = {
      type: 'text/plain',
      part: '1',
      size: 20 * 1024 * 1024,
    };
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      const detail = await adapter.getMessage!('LATER');
      if (!detail.ok) throw new Error(detail.error.message);
      expect(detail.value).toMatchObject({
        contentStatus: 'deferred',
        attachments: [],
      });
      const saved = await store.saveMessageContent(
        accountId,
        original.id,
        detail.value,
      );
      expect(saved).toMatchObject({
        id: original.id,
        text: before.text,
        contentStatus: 'complete',
        read: false,
        starred: true,
      });
      expect(saved.attachments).toEqual(before.attachments);
      expect((await messages())[0].locations).toHaveLength(2);
    } finally {
      await adapter.close?.();
    }
  });

  it('preserves localized draft UUID, authored content and remote identity source', async () => {
    server.capabilities.add('OBJECTID');
    folder('Drafts');
    deliver('Drafts', {
      raw: raw('<draft@example.com>'),
      emailId: 'DRAFT',
      flags: ['\\Draft'],
    });
    await sync();
    const original = (await messages())[0];
    await store.localizeDraft(accountId, original.id);
    await database
      .query()
      .updateTable('mailMessages')
      .set({ text: 'locally authored', attachments: '[]' })
      .where('id', '=', original.id)
      .execute();
    // A new remote copy must remain a mirror, rather than a competing business draft.
    deliver('Drafts', {
      raw: raw('<draft@example.com>', 'remote body'),
      emailId: 'DRAFT',
      flags: ['\\Draft'],
    });
    await sync();
    const rows = await database
      .query()
      .selectFrom('mailMessages')
      .selectAll()
      .where('accountId', '=', accountId)
      .execute();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: original.id,
      text: 'locally authored',
      imapIdSource: null,
      providerDraftMessageId: 'DRAFT',
      providerDraftMessageIdSource: 'objectid',
    });
  });

  it('rejects illegal location values at the actual sync transaction entry point', async () => {
    const queued = await service().startSync(owner, { accountId });
    const run = (await store.getSyncRun(queued.id))!;
    const claimed = (await store.claimSyncRun(
      run.id,
      run.revision,
      run.phase,
      'validation',
      new Date(Date.now() + 60000).toISOString(),
    ))!;
    const persistence = createImapLocationPersistence(database, accountId);
    const copy = {
      locationId: randomUUID(),
      folder: 'INBOX',
      uidValidity: '1',
      uid: 1,
      providerMessageId: 'VALID',
      source: 'objectid' as const,
      read: false,
      starred: false,
    };
    const input = {
      run: claimed,
      messages: [],
      phase: claimed.phase,
      status: 'running' as const,
      createNextTask: true,
    };
    for (const invalid of [
      { uid: 0 },
      { uid: 4294967296 },
      { uid: 1.5 },
      { uidValidity: '01' },
      { uidValidity: '0' },
      { uidValidity: '4294967296' },
      { source: 'unknown' },
      { providerMessageId: 'x'.repeat(256) },
      { source: 'x-gm-msgid', providerMessageId: '18446744073709551616' },
      { read: 'true' },
      { receivedAt: 'invalid' },
    ]) {
      await expect(
        persistence.commitSyncStep(input, {
          copies: [{ ...copy, ...invalid } as typeof copy],
          changes: [],
          cleanup: false,
        }),
      ).rejects.toThrow('Invalid IMAP');
    }
    expect(await messages()).toEqual([]);
    expect((await store.getSyncRun(run.id))?.revision).toBe(claimed.revision);
  });

  it('rolls back orphan deletion when the lease expires while waiting for the account lock', async () => {
    const guard = await import('../../server/store/account-guard.js');
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<fence@example.com>'), emailId: 'FENCE' });
    await sync();
    const original = (await messages())[0];
    const checkpoint = await store.getSyncCursor(accountId);
    const queued = await service().startSync(owner, { accountId });
    const run = (await store.getSyncRun(queued.id))!;
    const expires = Date.now() + 60000;
    const claimed = (await store.claimSyncRun(
      run.id,
      run.revision,
      run.phase,
      'fence',
      new Date(expires).toISOString(),
    ))!;
    await database
      .query()
      .updateTable('mailMessages')
      .set({ imapOrphanRunId: run.id })
      .where('id', '=', original.id)
      .execute();
    await database
      .query()
      .updateTable('mailMessageImapLocations')
      .set({ status: 'invalid' })
      .where('messageId', '=', original.id)
      .execute();
    const actualLock = guard.lockWritableAccount;
    vi.useFakeTimers({ toFake: ['Date'] });
    const lock = vi
      .spyOn(guard, 'lockWritableAccount')
      .mockImplementation(async (query, id) => {
        await actualLock(query, id);
        vi.setSystemTime(expires + 1);
      });
    try {
      await expect(
        createImapLocationPersistence(database, accountId).commitSyncStep(
          {
            run: claimed,
            messages: [],
            phase: 'completed',
            status: 'completed',
            createNextTask: false,
          },
          { copies: [], changes: [], cleanup: true },
        ),
      ).rejects.toThrow('lease was lost');
      expect((await messages())[0].id).toBe(original.id);
      expect(await store.getSyncCursor(accountId)).toEqual(checkpoint);
      expect((await store.getSyncRun(run.id))?.revision).toBe(claimed.revision);
    } finally {
      lock.mockRestore();
      vi.useRealTimers();
    }
  });

  it('boots upgraded legacy data and preserves locator UUIDs through details, attachments, flags, sync and scheduled cleanup', async () => {
    await fixture.destroy();
    fixture = await createTestDatabase();
    database = fixture.database;
    const migrator = database.createMigrator({
      sources: migrations,
    });
    await migrator.upTo('202610090001_mail_create_message_participants');
    const query = database.query();
    const now = '2026-10-12T00:00:00.000Z';
    await query
      .insertInto('mailAccounts')
      .values({
        id: accountId,
        userId: owner.actorId,
        providerType: 'imap-smtp',
        providerName: 'imap',
        address: 'owner@example.com',
        authorizationSubject: owner.actorId,
        credentialReference: 'credential',
        initialSyncReceivedAfter: '2026-01-01T00:00:00.000Z',
        scopes: [],
        status: 'active',
        createdAt: now,
        updatedAt: now,
      })
      .execute();
    const legacy = (folder: string) =>
      `imap:${Buffer.from(JSON.stringify({ folder, uidValidity: '1', uid: 1 })).toString('base64url')}`;
    const identity = legacy('INBOX');
    const draftIdentity = legacy('Drafts');
    const ordinary = randomUUID();
    const scheduled = randomUUID();
    const submission = randomUUID();
    const oldAttachment = `imap-attachment:${Buffer.from(JSON.stringify({ folder: 'INBOX', uidValidity: '1', uid: 1, attachment: 0 })).toString('base64url')}`;
    const base = {
      accountId,
      recipients: { to: [], cc: [], bcc: [] },
      replyTo: [],
      references: [],
      subject: 'Subject',
      text: 'Hello',
      contentStatus: 'complete',
      attachments: [],
      draft: false,
      todo: false,
      receivedAt: now,
      sortAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await query
      .insertInto('mailMessages')
      .values([
        {
          ...base,
          id: ordinary,
          providerMessageId: identity,
          note: 'Keep note',
          todo: true,
          attachments: [
            {
              id: 'legacy-file',
              providerAttachmentId: oldAttachment,
              fileName: 'file.pdf',
              contentType: 'application/pdf',
              size: 10,
              inline: false,
            },
          ],
        },
        {
          ...base,
          id: scheduled,
          providerMessageId: 'local-draft:scheduled-legacy',
          providerDraftMessageId: draftIdentity,
          draft: true,
          text: 'Locally authored schedule',
          scheduledSubmissionId: submission,
        },
      ])
      .execute();
    await query
      .insertInto('mailSubmissions')
      .values({
        id: submission,
        accountId,
        idempotencyKey: 'legacy-schedule',
        requestFingerprint: 'fingerprint',
        status: 'pending',
        scheduledAt: '2099-01-01T00:00:00.000Z',
        requestedBy: owner.actorId,
        composeInput: {
          accountId,
          idempotencyKey: 'legacy-schedule',
          draftMessageId: scheduled,
          to: [{ address: 'recipient@example.com' }],
          subject: 'Subject',
          text: 'Locally authored schedule',
          deliverySnapshot: {
            text: 'Retain delivery snapshot',
            attachments: [],
          },
        },
        createdAt: now,
        updatedAt: now,
      })
      .execute();
    const before = await query
      .selectFrom('mailMessages')
      .selectAll()
      .orderBy('id')
      .execute();
    const submissionBefore = await query
      .selectFrom('mailSubmissions')
      .selectAll()
      .execute();
    server.allowNetwork = false;
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new Error('Migration must not fetch');
    });
    try {
      await migrator.latest();
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      server.allowNetwork = true;
      fetch.mockRestore();
    }
    const after = await query
      .selectFrom('mailMessages')
      .selectAll()
      .orderBy('id')
      .execute();
    expect(
      after.map(
        ({
          imapIdSource: _source,
          providerDraftMessageIdSource: _draft,
          imapOrphanRunId: _orphan,
          ...row
        }) => row,
      ),
    ).toEqual(before);
    store = createDatabaseMailStore(database);
    expect(
      await query.selectFrom('mailSubmissions').selectAll().execute(),
    ).toEqual(
      submissionBefore.map((row) => ({ ...row, draftMessageId: null })),
    );
    expect(await store.getMessageForAccount(accountId, ordinary)).toMatchObject(
      { id: ordinary, text: 'Hello', note: 'Keep note', todo: true },
    );
    const { ServiceContainer } = await import('@nocobase/service-provider');
    const { createAppPaths } = await import('@nocobase/app-server/config');
    const { Hono } = await import('hono');
    const { databaseManagerToken } = await import('@nocobase/db');
    const tokens = await import('../../server/tokens.js');
    const { default: plugin } = await import('../../server/plugin.js');
    const container = new ServiceContainer();
    container.instance(databaseManagerToken, database);
    container.instance(tokens.mailCredentialVaultToken, {
      put: vi.fn(),
      get: async <T>() => ({ username: 'u', password: 'p' }) as T,
      replace: vi.fn(),
      getOrRefresh: vi.fn(),
      delete: vi.fn(),
    });
    const app = {
      appName: 'test',
      publicBasePath: '/test',
      config: {
        app: { name: 'test', publicBasePath: '/test' },
        get: () => ({ providers: { imap: config } }),
      },
      paths: createAppPaths({ rootDir: '/missing' }),
      router: new Hono(),
      container,
    };
    const providers = plugin.serviceProviders.map(
      (Provider) => new Provider(app),
    );
    server.capabilities.add('OBJECTID');
    server.capabilities.add('UIDPLUS');
    folder('INBOX');
    folder('Drafts');
    deliver('INBOX', {
      raw: raw('<legacy@example.com>'),
      emailId: 'NEW-NATIVE',
      structure: {
        type: 'multipart/mixed',
        childNodes: [
          { type: 'text/plain', part: '1', size: 5 },
          {
            type: 'application/pdf',
            part: '2',
            size: 10,
            disposition: 'attachment',
            dispositionParameters: { filename: 'file.pdf' },
          },
        ],
      },
    });
    deliver('Drafts', {
      raw: raw('<scheduled-legacy@example.com>', 'remote replacement'),
      emailId: 'DRAFT-NATIVE',
      flags: ['\\Draft'],
    });
    try {
      for (const provider of providers) await provider.register();
      for (const provider of providers) await provider.boot();
      const adapter = await container
        .resolve(tokens.mailProviderAdapterResolverToken)
        .resolve((await store.getAccount(accountId))!);
      try {
        expect(await adapter.getMessage!(identity)).toMatchObject({
          ok: true,
          value: { providerMessageId: identity, text: 'Hello' },
        });
        const content = await service().getAttachment(
          owner,
          accountId,
          ordinary,
          oldAttachment,
        );
        const reader = content.stream.getReader();
        const bytes: Uint8Array[] = [];
        for (;;) {
          const result = await reader.read();
          if (result.done) break;
          bytes.push(result.value);
        }
        expect(Buffer.concat(bytes).toString()).toBe('attachment');
        const bound = await (
          adapter as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
        ).forMessage(ordinary, identity, 'flags');
        try {
          expect(await bound.setRead(identity, true)).toMatchObject({
            ok: true,
          });
          expect(await bound.setStarred(identity, true)).toMatchObject({
            ok: true,
          });
        } finally {
          await bound.close();
        }
        expect(
          await store.getMessageForAccount(accountId, ordinary),
        ).toMatchObject({
          read: true,
          starred: true,
          text: 'Hello',
          note: 'Keep note',
          todo: true,
        });
        await sync();
        expect(await messages()).toHaveLength(2);
        expect(
          await store.getMessageForAccount(accountId, ordinary),
        ).toMatchObject({
          text: 'Hello',
          note: 'Keep note',
          todo: true,
          attachments: [{ providerAttachmentId: oldAttachment }],
        });
        expect(
          (await messages()).find((row) => row.id === ordinary),
        ).toMatchObject({
          providerMessageId: identity,
          imapIdSource: 'locator',
        });
        expect(
          await store.getMessageForAccount(accountId, scheduled),
        ).toMatchObject({
          text: 'Locally authored schedule',
          scheduledSend: { id: submission },
        });
        const stores = [...server.stores];
        const flags = await (
          adapter as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
        ).forMessage(scheduled, draftIdentity, 'flags');
        const deletion = await (
          adapter as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
        ).forMessage(scheduled, draftIdentity, 'delete');
        try {
          expect(await flags.setRead(draftIdentity, true)).toMatchObject({
            ok: false,
          });
          expect(await flags.setStarred(draftIdentity, true)).toMatchObject({
            ok: false,
          });
          expect(
            await deletion.deleteMessage(draftIdentity, true),
          ).toMatchObject({ ok: false });
        } finally {
          await flags.close();
          await deletion.close();
        }
        expect(server.stores).toEqual(stores);
        expect(server.expunges).toEqual([]);
        server.folders.get('Drafts')!.messages.clear();
        await sync();
        expect(await messages()).toHaveLength(2);
        expect(
          (await messages()).find((row) => row.id === scheduled),
        ).toMatchObject({ locations: [{ status: 'invalid' }] });
        expect(
          await store.getMessageForAccount(accountId, scheduled),
        ).toMatchObject({
          id: scheduled,
          text: 'Locally authored schedule',
          scheduledSend: { id: submission },
        });
        expect(
          (await messages()).find((row) => row.id === ordinary)
            ?.providerMessageId,
        ).toBe(identity);
        expect(
          await query
            .selectFrom('mailMessages')
            .select('providerDraftMessageIdSource')
            .where('id', '=', scheduled)
            .executeTakeFirst(),
        ).toEqual({ providerDraftMessageIdSource: 'locator' });
      } finally {
        await adapter.close?.();
      }
    } finally {
      for (const provider of providers.toReversed()) await provider.shutdown();
    }
  });

  it('uses the production boot registry and resolver to commit a confirmed copy', async () => {
    const { ServiceContainer } = await import('@nocobase/service-provider');
    const { createAppPaths } = await import('@nocobase/app-server/config');
    const { Hono } = await import('hono');
    const { databaseManagerToken } = await import('@nocobase/db');
    const tokens = await import('../../server/tokens.js');
    const { default: plugin } = await import('../../server/plugin.js');
    const container = new ServiceContainer();
    container.instance(databaseManagerToken, database);
    container.instance(tokens.mailCredentialVaultToken, {
      put: vi.fn(),
      get: async <T>() => ({ username: 'u', password: 'p' }) as T,
      replace: vi.fn(),
      getOrRefresh: vi.fn(),
      delete: vi.fn(),
    });
    const app = {
      appName: 'test',
      publicBasePath: '/test',
      config: {
        app: { name: 'test', publicBasePath: '/test' },
        get: () => ({ providers: { imap: config } }),
      },
      paths: createAppPaths({ rootDir: '/missing' }),
      router: new Hono(),
      container,
    };
    const providers = plugin.serviceProviders.map(
      (Provider) => new Provider(app),
    );
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', {
      raw: raw('<production@example.com>'),
      emailId: 'PRODUCTION',
    });
    await sync();
    try {
      for (const provider of providers) await provider.register();
      for (const provider of providers) await provider.boot();
      const resolver = container.resolve(
        tokens.mailProviderAdapterResolverToken,
      );
      const adapter = await resolver.resolve(
        (await store.getAccount(accountId))!,
      );
      try {
        expect(
          (
            adapter as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
          ).persistsLocations,
        ).toBe(true);
        expect(await adapter.setRead!('PRODUCTION', true)).toMatchObject({
          ok: false,
          error: { code: 'IMAP_OPERATION_MISMATCH' },
        });
        const target = (await messages())[0];
        const bound = await (
          adapter as import('../../server/adapters/imap-smtp/adapter.js').ImapSmtpAdapter
        ).forMessage(target.id, 'PRODUCTION', 'flags');
        try {
          expect(await bound.setRead('PRODUCTION', true)).toMatchObject({
            ok: true,
          });
          expect(await bound.deleteMessage('PRODUCTION', true)).toMatchObject({
            ok: false,
            error: { code: 'IMAP_OPERATION_MISMATCH' },
          });
          expect((await messages())[0].read).toBe(true);
        } finally {
          await bound.close();
        }
      } finally {
        await adapter.close?.();
      }
    } finally {
      for (const provider of providers.toReversed()) await provider.shutdown();
    }
  });
});

describe('IMAP final scope and mutation safety', () => {
  it('refreshes previously bound flags without rewriting content', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<flags@example.com>'), emailId: 'FLAGS' });
    await sync();
    const original = (await messages())[0];
    server.folders.get('INBOX')!.messages.get(1)!.flags.add('\\Seen');
    server.folders.get('INBOX')!.messages.get(1)!.flags.add('\\Flagged');
    await sync();
    expect((await messages())[0]).toMatchObject({
      id: original.id,
      read: true,
      starred: true,
    });
    expect(
      (await store.getMessageForAccount(accountId, original.id))?.text,
    ).toBe('Hello');
  });
  it('never chooses global EXPUNGE if UIDPLUS disappears after STORE', async () => {
    server.capabilities.add('OBJECTID');
    server.capabilities.add('UIDPLUS');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<delete@example.com>'), emailId: 'DELETE' });
    await sync();
    const original = (await messages())[0];
    server.onFlag = () => server.capabilities.delete('UIDPLUS');
    await expect(
      service().deleteMessage(owner, {
        accountId,
        messageId: original.id,
        permanently: true,
      }),
    ).rejects.toThrow();
    expect(server.expunges).toEqual([]);
    expect((await messages())[0].id).toBe(original.id);
  });
  it('retains the message after a later deletion fails and keeps the confirmed copy invalid', async () => {
    server.capabilities.add('OBJECTID');
    server.capabilities.add('UIDPLUS');
    folder('INBOX');
    folder('Sent');
    for (const path of ['INBOX', 'Sent'])
      deliver(path, {
        raw: raw('<partial-delete@example.com>'),
        emailId: 'DELETE',
      });
    await sync();
    const original = (await messages())[0];
    const ordered = await createImapLocationPersistence(
      database,
      accountId,
    ).listValidLocations(original.providerMessageId);
    server.failFlags.add(ordered[1].folder);
    await expect(
      service().deleteMessage(owner, {
        accountId,
        messageId: original.id,
        permanently: true,
      }),
    ).rejects.toThrow();
    const current = (await messages())[0];
    expect(current.id).toBe(original.id);
    expect(
      current.locations.find((copy) => copy.folder === ordered[0].folder)
        ?.status,
    ).toBe('invalid');
    expect(
      current.locations.find((copy) => copy.folder === ordered[1].folder)
        ?.status,
    ).toBe('valid');
  });
  it('falls back to UID FETCH when SEARCH exceeds the line limit', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<large@example.com>'), emailId: 'LARGE' });
    server.onSearch = () => {
      throw Object.assign(new Error('Large line'), { code: 'LineTooLarge' });
    };
    await sync();
    expect(await messages()).toHaveLength(1);
    server.folders.get('INBOX')!.uidNext += 10000;
    deliver('INBOX', { raw: raw('<later@example.com>'), emailId: 'LATER' });
    await sync({ mode: 'incremental' });
    expect(await messages()).toHaveLength(2);
  });
  it('does not authorize cleanup from an incomplete final SEARCH', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', { raw: raw('<search@example.com>'), emailId: 'SEARCH' });
    await sync();
    const original = (await messages())[0];
    server.folders.get('INBOX')!.messages.clear();
    let calls = 0;
    server.onSearch = () => (++calls === 2 ? false : undefined);
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      expect(
        await adapter.listChanges!({
          cursor: await store.getSyncCursor(accountId),
          limit: 100,
        }),
      ).toMatchObject({ ok: false });
      expect((await messages())[0].id).toBe(original.id);
    } finally {
      await adapter.close?.();
    }
  });
});

describe('IMAP verification exhaustion retains evidence', () => {
  it.each(['response', 'cursor', 'attempts'] as const)(
    'leaves the run partial without deletion when the %s budget is exhausted',
    async (budget) => {
      server.capabilities.add('OBJECTID');
      folder('INBOX');
      deliver('INBOX', {
        raw: raw('<retained@example.com>'),
        emailId: 'RETAINED',
      });
      await sync();
      const original = (await messages())[0];
      server.folders.get('INBOX')!.messages.clear();
      if (budget === 'response')
        server.onSearch = () => {
          throw Object.assign(new Error('Response too large'), {
            code: 'ResponseTooLarge',
          });
        };
      if (budget === 'cursor')
        server.onSearch = () =>
          Array.from({ length: 160000 }, (_, index) => 1000000 + index * 2);
      if (budget === 'attempts')
        server.onList = () => {
          server.folders.get('INBOX')!.uidNext += 1;
        };
      const run = await service().startSync(owner, { accountId });
      for (let index = 0; index < 30 && (await step()); index += 1);
      expect(await store.getSyncRun(run.id)).toMatchObject({
        status: 'partial',
      });
      expect((await messages())[0].id).toBe(original.id);
    },
  );
  it('preserves a complete long header at the exact header budget', async () => {
    folder('INBOX');
    const id = `<${'x'.repeat(1200)}@example.com>`;
    const base = raw(id).subarray(0, raw(id).indexOf('\r\n\r\n'));
    const prefix = Buffer.concat([base, Buffer.from('\r\nX-Padding: ')]);
    const bytes = Buffer.concat([
      prefix,
      Buffer.alloc(65536 - prefix.length - 4, 97),
      Buffer.from('\r\n\r\nHello'),
    ]);
    deliver('INBOX', { raw: bytes });
    const adapter = await adapters.resolve(
      (await store.getAccount(accountId))!,
    );
    try {
      const result = await adapter.listMessages!({ limit: 100 });
      expect(result).toMatchObject({
        ok: true,
        value: { messages: [{ internetMessageId: id }] },
      });
    } finally {
      await adapter.close?.();
    }
  });
});

describe('IMAP shared mutation boundary validation', () => {
  it('rejects illegal tuples for flags and delete effects before updating business data', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', {
      raw: raw('<boundary@example.com>'),
      emailId: 'BOUNDARY',
    });
    await sync();
    const original = (await messages())[0];
    const persistence = createImapLocationPersistence(database, accountId);
    const [location] = await persistence.listValidLocations('BOUNDARY');
    for (const invalid of [
      { uid: 0 },
      { uid: 4294967296 },
      { uidValidity: '01' },
      { source: 'unknown' },
      { status: 'unknown' },
    ]) {
      const observed = { ...location, ...invalid } as typeof location;
      await expect(
        persistence.commitFlags(observed, { read: true }),
      ).rejects.toThrow('Invalid');
      await expect(persistence.commitDeleted(observed)).rejects.toThrow(
        'Invalid',
      );
    }
    expect((await messages())[0]).toMatchObject({
      id: original.id,
      read: false,
    });
  });
});

describe('IMAP selected-copy move and durable protection', () => {
  async function prepareContent(
    identity: 'rfc' | 'objectid' | 'gmail' | 'locator' = 'rfc',
    native = false,
    copies = false,
    attachments = true,
  ) {
    folder('INBOX');
    folder('Trash');
    folder('Sent');
    server.capabilities.add(native ? 'MOVE' : 'UIDPLUS');
    if (identity === 'objectid') server.capabilities.add('OBJECTID');
    if (identity === 'gmail') server.capabilities.add('X-GM-EXT-1');
    const content = {
      raw: raw(
        identity === 'locator'
          ? 'not-a-message-id'
          : '<late-content@example.com>',
      ),
      emailId:
        identity === 'objectid'
          ? 'CONTENT-OBJECT'
          : identity === 'gmail'
            ? '123456'
            : undefined,
      structure: attachments
        ? {
            type: 'multipart/mixed',
            childNodes: [
              { type: 'text/plain', part: '1', size: 5 },
              {
                type: 'application/pdf',
                part: '2',
                size: 10,
                id: '<file@example.com>',
                disposition: 'inline',
                dispositionParameters: { filename: 'file.pdf' },
              },
            ],
          }
        : undefined,
    };
    deliver('INBOX', content);
    if (copies) deliver('Sent', content);
    await sync();
    const original = (await messages())[0];
    await store.updateMessageState(accountId, original.id, {
      note: 'Keep content note',
      todo: true,
    });
    await database
      .query()
      .updateTable('mailMessages')
      .set({
        text: 'previous body',
        html: 'previous html',
        contentStatus: 'deferred',
        contentError: 'body-limit',
      })
      .where('id', '=', original.id)
      .execute();
    return original;
  }
  async function loadContent(
    providerMessageId: string,
  ): Promise<NormalizedMailMessage> {
    const reader = await adapters.resolve((await store.getAccount(accountId))!);
    try {
      const loaded = await reader.getMessage!(providerMessageId);
      if (!loaded.ok) throw new Error(loaded.error.message);
      return loaded.value;
    } finally {
      await reader.close?.();
    }
  }
  async function expectAttachmentDownload(messageId: string) {
    const saved = (await store.getMessageForAccount(accountId, messageId))!;
    expect(saved.attachments[0]).toMatchObject({
      contentId: 'file@example.com',
      inline: true,
    });
    const content = await service().getAttachment(
      owner,
      accountId,
      messageId,
      saved.attachments[0].id!,
    );
    expect(await new Response(content.stream).text()).toBe('attachment');
  }
  it.each([
    ['rfc', false],
    ['rfc', true],
    ['objectid', false],
    ['objectid', true],
    ['gmail', false],
    ['gmail', true],
    ['locator', false],
    ['locator', true],
  ] as const)(
    'discards late content after a confirmed move and permits a fresh retry (%s, MOVE=%s)',
    async (identity, native) => {
      const original = await prepareContent(identity, native);
      const loaded = await loadContent(original.providerMessageId);
      expect(loaded).toMatchObject({
        contentStatus: 'complete',
        text: 'Hello',
      });
      expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
      const moved = (await store.getMessageForAccount(accountId, original.id))!;
      expect((await messages())[0].locations).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ folder: 'INBOX', status: 'invalid' }),
          expect.objectContaining({ folder: 'Trash', status: 'valid' }),
        ]),
      );
      expect(
        (await messages())[0].locations.some(
          (location) => location.status === 'pending',
        ),
      ).toBe(false);
      expect(moved.attachments[0].id).not.toBe(
        `${original.id}:${loaded.attachments[0].providerAttachmentId}`,
      );
      expect(
        await store.saveMessageContent(accountId, original.id, loaded),
      ).toEqual(moved);
      expect(moved).toMatchObject({
        id: original.id,
        text: 'previous body',
        html: 'previous html',
        contentStatus: 'deferred',
        note: 'Keep content note',
        todo: true,
      });
      await expectAttachmentDownload(original.id);
      const refreshed = await service().retryMessageContent(
        owner,
        accountId,
        original.id,
      );
      expect(refreshed).toMatchObject({
        id: original.id,
        contentStatus: 'complete',
        text: 'Hello',
        note: 'Keep content note',
        todo: true,
      });
      expect(refreshed.attachments).toEqual(moved.attachments);
      await expectAttachmentDownload(original.id);
    },
  );
  it.each([false, true])(
    'discards content while its source is protected by a pending move (MOVE=%s)',
    async (native) => {
      const original = await prepareContent('rfc', native);
      const loaded = await loadContent(original.providerMessageId);
      server.onTransfer = async () => {
        expect((await messages())[0].locations).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ folder: 'INBOX', status: 'pending' }),
          ]),
        );
        const current = (await store.getMessageForAccount(
          accountId,
          original.id,
        ))!;
        expect(
          await store.saveMessageContent(accountId, original.id, loaded),
        ).toEqual(current);
      };
      expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
      expect(
        (await store.getMessageForAccount(accountId, original.id))!
          .contentStatus,
      ).toBe('deferred');
      await expectAttachmentDownload(original.id);
    },
  );
  it('relocates attachments when the content write completes before the move', async () => {
    const original = await prepareContent();
    const loaded = await loadContent(original.providerMessageId);
    const saved = await store.saveMessageContent(
      accountId,
      original.id,
      loaded,
    );
    expect(saved).toMatchObject({ text: 'Hello', contentStatus: 'complete' });
    expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
    const moved = (await store.getMessageForAccount(accountId, original.id))!;
    expect(moved).toMatchObject({
      id: original.id,
      text: saved.text,
      html: saved.html,
      contentStatus: 'complete',
    });
    expect(moved.attachments[0].id).not.toBe(saved.attachments[0].id);
    await expectAttachmentDownload(original.id);
    expect(
      await store.saveMessageContent(accountId, original.id, loaded),
    ).toEqual(moved);
    const valid = await loadContent(moved.providerMessageId);
    const incomplete = {
      ...valid,
      text: 'incomplete body',
      attachments: [],
      contentStatus: 'deferred' as const,
    };
    expect(
      await store.saveMessageContent(accountId, original.id, incomplete),
    ).toEqual(moved);
  });
  it('accepts complete content and updated metadata from an unmoved valid copy', async () => {
    const original = await prepareContent('objectid', false, true);
    const sentMessage = server.folders.get('Sent')!.messages.get(1)!;
    sentMessage.structure = {
      type: 'multipart/mixed',
      childNodes: [
        { type: 'text/plain', part: '1', size: 5 },
        {
          type: 'application/pdf',
          part: '2',
          size: 11,
          id: '<file@example.com>',
          disposition: 'inline',
          dispositionParameters: { filename: 'file.pdf' },
        },
      ],
    };
    const persistence = createImapLocationPersistence(database, accountId);
    const sent = (
      await persistence.listValidLocations(original.providerMessageId)
    ).find((location) => location.folder === 'Sent')!;
    const reader = new ImapSmtpAdapter(
      {
        publicBasePath: '/test',
        credentials: {
          put: vi.fn(),
          get: vi.fn(),
          replace: vi.fn(),
          getOrRefresh: vi.fn(),
          delete: vi.fn(),
        },
      },
      config,
      (await store.getAccount(accountId))!,
      { username: 'u', password: 'p' },
      {
        ...persistence,
        listValidLocations: async () => [sent],
      },
    );
    let loaded: NormalizedMailMessage;
    try {
      const result = await reader.getMessage(original.providerMessageId);
      if (!result.ok) throw new Error(result.error.message);
      loaded = result.value;
    } finally {
      await reader.close();
    }
    expect(
      parseAttachmentLocator(loaded.attachments[0].providerAttachmentId)
        ?.folder,
    ).toBe('Sent');
    expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
    expect(
      (await store.getMessageForAccount(accountId, original.id))!.attachments[0]
        .size,
    ).toBe(10);
    const updated = {
      ...loaded,
      text: 'complete valid body',
      html: '<p>complete valid body</p>',
    };
    const saved = await store.saveMessageContent(
      accountId,
      original.id,
      updated,
    );
    expect(saved).toMatchObject({
      text: updated.text,
      html: updated.html,
      contentStatus: 'complete',
      note: 'Keep content note',
      todo: true,
    });
    expect(saved.attachments[0].id).toBe(
      `${original.id}:${loaded.attachments[0].providerAttachmentId}`,
    );
    expect(saved.attachments[0].size).toBe(11);
    expect(saved.folderIds).toEqual(expect.arrayContaining(['Sent', 'Trash']));
    await expectAttachmentDownload(original.id);
  });
  it.each([false, true])(
    'keeps attachment-free content writable after a move (locator=%s)',
    async (locator) => {
      const original = await prepareContent(
        locator ? 'locator' : 'rfc',
        false,
        false,
        false,
      );
      const loaded = await loadContent(original.providerMessageId);
      expect(loaded.attachments).toEqual([]);
      expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
      const moved = (await store.getMessageForAccount(accountId, original.id))!;
      const saved = await store.saveMessageContent(
        accountId,
        original.id,
        loaded,
      );
      expect(saved.contentStatus).toBe(locator ? 'deferred' : 'complete');
      if (locator) expect(saved).toEqual(moved);
      const refreshed = await service().retryMessageContent(
        owner,
        accountId,
        original.id,
      );
      expect(refreshed).toMatchObject({
        id: original.id,
        text: 'Hello',
        contentStatus: 'complete',
        attachments: [],
      });
    },
  );
  it.each(['invalid', 'missing', 'wrong-owner', 'wrong-generation'] as const)(
    'rejects all content when one attachment locator is %s',
    async (kind) => {
      const original = await prepareContent();
      const loaded = await loadContent(original.providerMessageId);
      const locator = parseAttachmentLocator(
        loaded.attachments[0].providerAttachmentId,
      )!;
      const invalid =
        kind === 'invalid'
          ? 'imap-attachment:invalid'
          : encodeAttachmentLocator({
              ...locator,
              uid: kind === 'wrong-generation' ? locator.uid : 2,
              uidValidity:
                kind === 'wrong-generation' ? '2' : locator.uidValidity,
            });
      if (kind === 'wrong-owner') {
        deliver('INBOX', { raw: raw('<other-owner@example.com>') });
        // The original message intentionally remains deferred during this import.
        await sync({ mode: 'incremental' }, 'partial');
      }
      const before = (await store.getMessageForAccount(
        accountId,
        original.id,
      ))!;
      expect(
        await store.saveMessageContent(accountId, original.id, {
          ...loaded,
          attachments: [
            loaded.attachments[0],
            { ...loaded.attachments[0], providerAttachmentId: invalid },
          ],
        }),
      ).toEqual(before);
    },
  );
  async function recordContentSave(
    messageId: string,
    content: NormalizedMailMessage,
  ) {
    const statements: string[] = [];
    const client = await database.connection().client<{
      on(event: 'query', listener: (statement: { sql: string }) => void): void;
      off(event: 'query', listener: (statement: { sql: string }) => void): void;
    }>();
    const observe = (statement: { sql: string }) =>
      statements.push(statement.sql.trimStart());
    const transactions = vi.spyOn(database, 'transaction');
    client.on('query', observe);
    try {
      const saved = await store.saveMessageContent(
        accountId,
        messageId,
        content,
      );
      expect(transactions).toHaveBeenCalledTimes(1);
      expect(
        statements.filter(
          (sql) => /left join/i.test(sql) && /\bfrom\s+[`"[]?mail_/i.test(sql),
        ),
      ).toHaveLength(1);
      // Count Mail data queries separately from the driver's schema/type inspection.
      expect(
        statements.filter(
          (sql) => /^select/i.test(sql) && /\bfrom\s+[`"[]?mail_/i.test(sql),
        ),
      ).toHaveLength(5);
      const writes = statements.filter((sql) =>
        /^(update|insert|delete)/i.test(sql),
      );
      expect(writes.every((sql) => /^update/i.test(sql))).toBe(true);
      return { saved, writes: writes.length };
    } finally {
      client.off('query', observe);
      transactions.mockRestore();
    }
  }
  it('uses one existing transaction and account lock for stale and valid content writes', async () => {
    const original = await prepareContent();
    const loaded = await loadContent(original.providerMessageId);
    expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
    const moved = (await store.getMessageForAccount(accountId, original.id))!;
    const stale = await recordContentSave(original.id, loaded);
    expect(stale).toEqual({ saved: moved, writes: 1 });
    const valid = await recordContentSave(
      original.id,
      await loadContent(moved.providerMessageId),
    );
    expect(valid.writes).toBe(2);
    expect(valid.saved).toMatchObject({
      text: 'Hello',
      contentStatus: 'complete',
    });
  });
  it.each(['gmail', 'microsoft'])(
    'preserves %s content write semantics without IMAP attachment locators',
    async (provider) => {
      const original = await prepareContent();
      const loaded = await loadContent(original.providerMessageId);
      await store.saveAccount({
        ...(await store.getAccount(accountId))!,
        provider: { type: provider, name: provider },
      });
      const content = {
        ...loaded,
        providerMessageId: `${provider}-content`,
        attachments: loaded.attachments.map((attachment) => ({
          ...attachment,
          providerAttachmentId: `${provider}-attachment`,
        })),
      };
      const message = await store.saveMessage(accountId, {
        ...content,
        contentStatus: 'deferred',
        text: 'previous body',
      });
      const updated = {
        ...content,
        text: 'complete body',
        html: '<p>Complete body</p>',
        attachments: content.attachments.map((attachment) => ({
          ...attachment,
          size: 42,
        })),
      };
      const { saved, writes } = await recordContentSave(message.id, updated);
      expect(writes).toBe(2);
      expect(saved).toMatchObject({
        id: message.id,
        text: updated.text,
        html: updated.html,
        contentStatus: 'complete',
        attachments: [{ size: 42 }],
      });
      expect(saved.attachments[0].id).toBe(
        `${message.id}:${provider}-attachment`,
      );
      expect(
        await store.saveMessageContent(accountId, message.id, {
          ...updated,
          text: 'incomplete body',
          attachments: [],
          contentStatus: 'deferred',
        }),
      ).toEqual(saved);
    },
  );
  async function prepare(native = false, copies = false, locator = false) {
    folder('INBOX');
    folder('Trash');
    folder('Sent');
    if (native) server.capabilities.add('MOVE');
    else server.capabilities.add('UIDPLUS');
    if (copies) server.capabilities.add('OBJECTID');
    deliver('INBOX', {
      raw: raw(locator ? 'not-a-message-id' : '<move@example.com>'),
      emailId: copies ? 'MOVE-OBJECT' : undefined,
    });
    if (copies)
      deliver('Sent', {
        raw: raw('<move@example.com>'),
        emailId: 'MOVE-OBJECT',
      });
    await sync();
    const message = (await messages())[0];
    await store.updateMessageState(accountId, message.id, {
      note: 'Keep my note',
      todo: true,
    });
    return message;
  }
  async function move(
    message: Awaited<ReturnType<typeof messages>>[number],
    sourceProviderFolderId?: string,
    destinationProviderFolderId = 'Trash',
  ) {
    const base = (await adapters.resolve(
      (await store.getAccount(accountId))!,
    )) as ImapSmtpAdapter;
    let bound: ImapSmtpAdapter | undefined;
    try {
      bound = await base.forMessage(
        message.id,
        message.providerMessageId,
        'move',
        { sourceProviderFolderId, destinationProviderFolderId },
      );
      return await bound.moveMessage(
        message.providerMessageId,
        destinationProviderFolderId,
      );
    } finally {
      await bound?.close();
      await base.close();
    }
  }
  it.each([false, true])(
    'moves one selected native-identity copy, preserving other copies and business UUID (MOVE=%s)',
    async (native) => {
      const original = await prepare(native, true);
      deliver('INBOX', {
        raw: raw('<external-deleted@example.com>'),
        flags: ['\\Deleted'],
      });
      let activeTransactions = 0;
      const executeTransaction = database.transaction.bind(database);
      const transactions = vi
        .spyOn(database, 'transaction')
        .mockImplementation(async (work, name) =>
          executeTransaction(async (connection) => {
            activeTransactions += 1;
            try {
              return await work(connection);
            } finally {
              activeTransactions -= 1;
            }
          }, name),
        );
      server.onTransfer = () => {
        expect(activeTransactions).toBe(0);
      };
      server.onFlag = () => {
        expect(activeTransactions).toBe(0);
      };
      const result = await move(original, 'INBOX');
      expect(transactions).toHaveBeenCalledTimes(3);
      expect(result).toEqual({
        ok: true,
        value: { providerMessageId: 'MOVE-OBJECT' },
      });
      expect((await messages())[0]).toMatchObject({
        id: original.id,
        note: 'Keep my note',
        folders: ['Sent', 'Trash'],
      });
      expect(server.folders.get('INBOX')!.messages.has(2)).toBe(true);
      expect(server.folders.get('Sent')!.messages.size).toBe(1);
      expect(server.transfers).toEqual([
        `${native ? 'UID MOVE' : 'UID COPY'}:INBOX:1:Trash`,
      ]);
      expect(server.expunges).toEqual(native ? [] : ['UID EXPUNGE']);
    },
  );
  it('changes a locator provider ID while keeping the UUID and subsequent flags usable', async () => {
    const original = await prepare(false, false, true);
    expect(await move(original)).toMatchObject({ ok: true });
    const moved = (await messages())[0];
    expect(moved.id).toBe(original.id);
    expect(moved.providerMessageId).not.toBe(original.providerMessageId);
    expect(moved.folders).toEqual(['Trash']);
    await service().updateMessage(owner, {
      accountId,
      messageId: moved.id,
      read: true,
    });
    expect(
      server.folders.get('Trash')!.messages.get(1)!.flags.has('\\Seen'),
    ).toBe(true);
    await sync({ mode: 'incremental' });
    expect((await messages()).map((message) => message.id)).toEqual([
      original.id,
    ]);
  });
  it('rejects ambiguous or incorrect sources before issuing any remote write', async () => {
    const original = await prepare(false, true);
    await expect(move(original)).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_SOURCE_REQUIRED',
    });
    await expect(move(original, 'Other')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_SOURCE_REQUIRED',
    });
    expect(server.transfers).toEqual([]);
  });
  it('rejects servers without a safe MOVE or UIDPLUS path', async () => {
    const original = await prepare();
    server.capabilities.clear();
    await expect(move(original, 'INBOX')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_UNSUPPORTED',
    });
    expect(server.transfers).toEqual([]);
    expect(server.stores).toEqual([]);
  });
  it('validates an existing source for a same-folder no-op', async () => {
    const original = await prepare();
    expect(await move(original, 'INBOX', 'INBOX')).toEqual({
      ok: true,
      value: { providerMessageId: original.providerMessageId },
    });
    expect(server.transfers).toEqual([]);
    expect((await messages())[0].locations[0].status).toBe('valid');
  });
  it.each([
    'missing',
    'wrong-source',
    'wrong-generation',
    'invalid-generation',
    'deleted',
    'conflict',
  ] as const)(
    'never clears a source when COPYUID/target evidence is %s',
    async (mapping) => {
      const original = await prepare();
      server.mapping = mapping;
      await expect(move(original, 'INBOX')).rejects.toMatchObject({
        reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
      });
      expect(server.stores).toEqual([]);
      expect(server.expunges).toEqual([]);
      expect(server.folders.get('INBOX')!.messages.size).toBe(1);
      expect((await messages())[0]).toMatchObject({
        id: original.id,
        note: 'Keep my note',
      });
      await expect(move(original, 'INBOX')).rejects.toMatchObject({
        reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
      });
      expect(server.transfers).toHaveLength(1);
    },
  );
  it('reconciles an abandoned move without repeating the remote command', async () => {
    const original = await prepare(true, true);
    server.loseResponse = true;
    await expect(move(original, 'INBOX')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
    });
    server.loseResponse = false;
    await database
      .query()
      .updateTable('mailMessageImapLocations')
      .set({ updatedAt: new Date(Date.now() - 600000).toISOString() })
      .where('messageId', '=', original.id)
      .where('status', '=', 'pending')
      .execute();
    await sync({ mode: 'incremental' });
    expect(await messages()).toContainEqual(
      expect.objectContaining({ id: original.id, note: 'Keep my note' }),
    );
    expect(
      (await messages())
        .find((item) => item.id === original.id)
        ?.locations.some((item) => item.status === 'pending'),
    ).toBe(false);
    expect(server.transfers).toHaveLength(1);
  });
  it('accepts the untagged COPYUID from native MOVE without UIDPLUS', async () => {
    const original = await prepare(true);
    server.mapping = 'untagged';
    expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
    expect(server.expunges).toEqual([]);
  });
  it('does not fallback or reissue native MOVE after response loss, even through synchronization', async () => {
    const original = await prepare(true, true);
    server.loseResponse = true;
    await expect(move(original, 'INBOX')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
    });
    server.loseResponse = false;
    await database.disconnect();
    await database.reconnect();
    await sync({ mode: 'incremental' }, 'partial');
    const retained = (await messages()).find(
      (message) => message.id === original.id,
    )!;
    expect(retained).toMatchObject({
      note: 'Keep my note',
      folders: ['INBOX', 'Sent'],
    });
    expect(
      retained.locations.find((location) => location.folder === 'INBOX')
        ?.status,
    ).toBe('pending');
    await expect(move(original, 'INBOX')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
    });
    expect(server.transfers).toHaveLength(1);
    expect(server.expunges).toEqual([]);
  });
  it.each(['after-copy', 'after-store'])(
    'does not globally expunge when UIDPLUS disappears %s and resumes one confirmed copy',
    async (phase) => {
      const original = await prepare();
      if (phase === 'after-copy')
        server.onTransfer = () => {
          server.capabilities.delete('UIDPLUS');
        };
      else
        server.onFlag = () => {
          server.capabilities.delete('UIDPLUS');
        };
      await expect(move(original, 'INBOX')).rejects.toMatchObject({
        reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
      });
      expect(server.expunges).toEqual([]);
      server.onTransfer = undefined;
      server.onFlag = undefined;
      server.capabilities.add('UIDPLUS');
      server.folders.get('Trash')!.messages.get(1)!.flags.add('\\Seen');
      server.folders.get('Trash')!.messages.get(1)!.flags.add('\\Flagged');
      expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
      expect((await messages())[0]).toMatchObject({
        read: true,
        starred: true,
      });
      expect(server.transfers).toHaveLength(1);
      expect(server.expunges).toEqual(['UID EXPUNGE']);
      expect((await messages())[0].id).toBe(original.id);
    },
  );
  it('preserves pending source and destination through sync and orphan cleanup before explicit recovery', async () => {
    const original = await prepare(false, true);
    server.failFlags.add('INBOX');
    await expect(move(original, 'INBOX')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
    });
    await sync({ mode: 'incremental' }, 'partial');
    const retained = (await messages()).find(
      (message) => message.id === original.id,
    )!;
    expect(
      retained.locations.filter((location) => location.status === 'pending'),
    ).toHaveLength(2);
    expect(retained.note).toBe('Keep my note');
    server.failFlags.clear();
    expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
    expect(server.transfers).toHaveLength(1);
  });
  it.each(['stale-generation', 'deleted-source'])(
    'rejects %s before copying and releases only its fresh protection',
    async (fault) => {
      const original = await prepare();
      if (fault === 'stale-generation')
        server.folders.get('INBOX')!.uidValidity += 1n;
      else server.folders.get('INBOX')!.messages.get(1)!.flags.add('\\Deleted');
      await expect(move(original, 'INBOX')).rejects.toThrow();
      expect(server.transfers).toEqual([]);
      expect(server.stores).toEqual([]);
      expect((await messages())[0].locations[0].status).toBe('valid');
    },
  );
  it('releases protection for a definite failed COPY and permits a later explicit attempt', async () => {
    const original = await prepare();
    server.failTransfer = true;
    await expect(move(original, 'INBOX')).resolves.toMatchObject({ ok: false });
    expect(server.stores).toEqual([]);
    expect(server.expunges).toEqual([]);
    expect((await messages())[0].locations[0].status).toBe('valid');
    server.failTransfer = false;
    expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
  });
  it('preserves body, local metadata and attachment bytes while issuing a new attachment API ID', async () => {
    folder('INBOX');
    folder('Trash');
    server.capabilities.add('UIDPLUS');
    deliver('INBOX', {
      raw: raw('not-a-message-id'),
      structure: {
        type: 'multipart/mixed',
        childNodes: [
          { type: 'text/plain', part: '1', size: 5 },
          {
            type: 'application/pdf',
            part: '2',
            size: 10,
            disposition: 'attachment',
            dispositionParameters: { filename: 'file.pdf' },
          },
        ],
      },
    });
    await sync();
    const original = (await messages())[0];
    await store.updateMessageState(accountId, original.id, {
      note: 'Protected note',
      todo: true,
    });
    const before = (await store.getMessageForAccount(accountId, original.id))!;
    expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
    const after = (await store.getMessageForAccount(accountId, original.id))!;
    expect(after).toMatchObject({
      id: original.id,
      note: 'Protected note',
      todo: true,
      text: before.text,
      html: before.html,
    });
    expect(after.attachments[0].id).not.toBe(before.attachments[0].id);
    expect(after.attachments[0]).toMatchObject({
      fileName: before.attachments[0].fileName,
      size: before.attachments[0].size,
    });
    const content = await service().getAttachment(
      owner,
      accountId,
      original.id,
      after.attachments[0].id!,
    );
    expect(await new Response(content.stream).text()).toBe('attachment');
  });
  it('uses imap-loc for long destination paths while retaining access to the new tuple', async () => {
    const original = await prepare(false, false, true);
    const path = 'Long/'.repeat(95);
    folder(path);
    await sync({ mode: 'incremental' });
    expect(await move(original, 'INBOX', path)).toMatchObject({ ok: true });
    const moved = (await messages())[0];
    expect(moved.providerMessageId).toMatch(/^imap-loc:/);
    expect(moved.id).toBe(original.id);
    await service().updateMessage(owner, {
      accountId,
      messageId: moved.id,
      starred: true,
    });
    expect(
      server.folders.get(path)!.messages.get(1)!.flags.has('\\Flagged'),
    ).toBe(true);
  });
  it('rejects scheduled targets at binding and destination ownership conflicts before source cleanup', async () => {
    const original = await prepare();
    await database
      .query()
      .updateTable('mailMessages')
      .set({ scheduledSubmissionId: 'pending-delivery' })
      .where('id', '=', original.id)
      .execute();
    await expect(move(original, 'INBOX')).rejects.toThrow(
      'Invalid IMAP move target',
    );
    expect(server.transfers).toEqual([]);
    await database
      .query()
      .updateTable('mailMessages')
      .set({ scheduledSubmissionId: null })
      .where('id', '=', original.id)
      .execute();
    const otherId = randomUUID();
    const other = await store.saveMessage(accountId, {
      providerMessageId: 'other-owner',
      providerFolderIds: [],
      to: [],
      cc: [],
      bcc: [],
      replyTo: [],
      references: [],
      subject: 'Other UUID',
      read: true,
      starred: false,
      draft: false,
      attachments: [],
    });
    await database
      .query()
      .insertInto('mailMessageImapLocations')
      .values({
        id: otherId,
        accountId,
        messageId: other.id,
        providerFolderId: 'Trash',
        uidValidity: '1',
        uid: 1,
        status: 'invalid',
        read: false,
        starred: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .execute();
    await expect(move(original, 'INBOX')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
    });
    expect(server.stores).toEqual([]);
    expect(server.expunges).toEqual([]);
  });
  it('rejects stale binding and fences remote flags while a move is pending', async () => {
    const original = await prepare();
    const persistence = createImapLocationPersistence(database, accountId);
    const binding = await persistence.bindMessage(
      original.id,
      original.providerMessageId,
      'move',
      { sourceProviderFolderId: 'INBOX', destinationProviderFolderId: 'Trash' },
    );
    await database
      .query()
      .updateTable('mailMessageImapLocations')
      .set({ uid: 2 })
      .where('messageId', '=', original.id)
      .execute();
    await expect(binding.persistence.beginMove()).rejects.toThrow(
      'selected IMAP source changed',
    );
    await database
      .query()
      .updateTable('mailMessageImapLocations')
      .set({ uid: 1 })
      .where('messageId', '=', original.id)
      .execute();
    server.mapping = 'missing';
    await expect(move(original, 'INBOX')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
    });
    await expect(
      service().updateMessage(owner, {
        accountId,
        messageId: original.id,
        read: true,
      }),
    ).rejects.toMatchObject({ reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN' });
    expect(server.stores).toEqual([]);
  });
  it('reuses a concurrently recorded mapped destination only for the original UUID', async () => {
    const original = await prepare(false, true);
    const destinationId = randomUUID();
    await database
      .query()
      .insertInto('mailMessageImapLocations')
      .values({
        id: destinationId,
        accountId,
        messageId: original.id,
        providerFolderId: 'Trash',
        uidValidity: '1',
        uid: 1,
        status: 'valid',
        read: true,
        starred: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .execute();
    expect(await move(original, 'INBOX')).toMatchObject({ ok: true });
    expect(
      (await messages())[0].locations.find(
        (location) => location.folder === 'Trash',
      ),
    ).toMatchObject({ id: destinationId, status: 'valid' });
  });
  it('fences scheduling and keeps bounded durable tokens while network cleanup is incomplete', async () => {
    const original = await prepare();
    server.failFlags.add('INBOX');
    await expect(move(original, 'INBOX')).rejects.toMatchObject({
      reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN',
    });
    const protectedRows = await database
      .query()
      .selectFrom('mailMessageImapLocations')
      .select('invalidationReason')
      .where('messageId', '=', original.id)
      .where('status', '=', 'pending')
      .execute<{ invalidationReason: string }>();
    expect(
      protectedRows.map((row) => row.invalidationReason.length).sort(),
    ).toEqual([34, 39]);
    await expect(
      store.createScheduledSubmission(
        {
          id: randomUUID(),
          accountId,
          status: 'pending',
          scheduledAt: '2099-01-01T00:00:00.000Z',
        },
        'pending-move-schedule',
        'fingerprint',
        owner.actorId,
        {
          accountId,
          idempotencyKey: 'pending-move-schedule',
          draftMessageId: original.id,
          to: [{ address: 'test@example.com' }],
          subject: 'Scheduled',
          text: 'Draft',
        },
        {
          providerMessageId: original.providerMessageId,
          providerFolderIds: ['INBOX'],
          to: [],
          cc: [],
          bcc: [],
          replyTo: [],
          references: [],
          subject: 'Draft',
          read: true,
          starred: false,
          draft: true,
          attachments: [],
        },
      ),
    ).rejects.toMatchObject({ reason: 'MAIL_IMAP_MOVE_OUTCOME_UNKNOWN' });
    expect(server.transfers).toHaveLength(1);
  });

  it('retains a localized draft identity while relocating its remote locator', async () => {
    const original = await prepare(false, false, true);
    await database
      .query()
      .updateTable('mailMessages')
      .set({ draft: true })
      .where('id', '=', original.id)
      .execute();
    const localized = await store.localizeDraft(accountId, original.id);
    const moved = await service().moveMessage(owner, {
      accountId,
      messageId: original.id,
      providerFolderId: 'Trash',
      sourceProviderFolderId: 'INBOX',
    });
    expect(moved.id).toBe(original.id);
    expect(moved.providerMessageId).toBe(localized.providerMessageId);
    expect(moved.providerDraftMessageId).not.toBe(
      localized.providerDraftMessageId,
    );
    expect(moved.providerMessageId).toMatch(/^local-draft:/);
    await service().updateMessage(owner, {
      accountId,
      messageId: original.id,
      read: true,
    });
    expect(
      server.folders.get('Trash')!.messages.get(1)!.flags.has('\\Seen'),
    ).toBe(true);
  });

  it('reloads the explicit IMAP move through private persistence without calling generic store movement', async () => {
    const original = await prepare();
    const generic = vi.spyOn(store, 'moveMessage');
    const moved = await service().moveMessage(owner, {
      accountId,
      messageId: original.id,
      providerFolderId: 'Trash',
      sourceProviderFolderId: 'INBOX',
    });
    expect(moved.id).toBe(original.id);
    expect(moved.folderIds).toEqual(['Trash']);
    expect(generic).not.toHaveBeenCalled();
  });

  it('soft deletion goes to Trash, retaining the business UUID', async () => {
    const original = await prepare();
    await service().deleteMessage(owner, {
      accountId,
      messageId: original.id,
      sourceProviderFolderId: 'INBOX',
    });
    expect((await messages())[0]).toMatchObject({
      id: original.id,
      folders: ['Trash'],
      note: 'Keep my note',
    });
  });
  it('fails ordinary deletion when Trash is missing without issuing permanent deletion', async () => {
    const original = await prepare();
    await database
      .query()
      .deleteFrom('mailFolders')
      .where('accountId', '=', accountId)
      .where('providerFolderId', '=', 'Trash')
      .execute();
    await expect(
      service().deleteMessage(owner, {
        accountId,
        messageId: original.id,
        sourceProviderFolderId: 'INBOX',
      }),
    ).rejects.toMatchObject({ reason: 'MAIL_IMAP_TRASH_NOT_FOUND' });
    expect(server.expunges).toEqual([]);
    expect(server.stores).toEqual([]);
  });
});

describe('IMAP large mailbox checkpoints and cooperative imports', () => {
  it('screens 2000 old UIDs without bodies and retains exclusions across completed runs', async () => {
    server.capabilities.add('X-GM-EXT-1');
    folder('INBOX');
    for (let uid = 1; uid <= 2000; uid += 1)
      deliver('INBOX', {
        raw: raw(`<old-${uid}@example.com>`),
        emailId: `OLD-${uid}`,
        date: '2026-02-27T00:00:00.000Z',
      });
    for (let uid = 1; uid <= 3; uid += 1)
      deliver('INBOX', {
        raw: raw(`<recent-${uid}@example.com>`),
        emailId: `RECENT-${uid}`,
      });
    const id = await sync({ receivedAfter: '2026-03-01T00:00:00.000Z' });
    expect(await store.getSyncRun(id)).toMatchObject({
      historyComplete: true,
      status: 'completed',
    });
    expect(await messages()).toHaveLength(3);
    expect(server.bodyReads).toEqual([
      'INBOX:2003',
      'INBOX:2002',
      'INBOX:2001',
    ]);
    expect(
      server.batchFetches.filter((batch) => batch.query.internalDate),
    ).toHaveLength(2);
    const cursor = parseSyncCursor(await store.getSyncCursor(accountId));
    expect(cursor.verify).toEqual({
      excluded: { INBOX: { uidValidity: '1', uids: '1:2000' } },
    });
    server.batchFetches.length = 0;
    server.bodyReads.length = 0;
    await sync();
    expect(
      server.batchFetches.filter((batch) => batch.query.internalDate),
    ).toEqual([]);
    expect(server.bodyReads).toEqual([]);
    expect(await messages()).toHaveLength(3);
  });

  it('retains compact exclusions for 34000 UIDs and accepts old tuple arrays', async () => {
    for (const path of ['INBOX', 'Archive']) {
      folder(path);
      for (let uid = 1; uid <= 17000; uid += 1)
        deliver(path, {
          raw: raw(`<old-${uid}@example.com>`),
          date: '2025-01-01T00:00:00.000Z',
        });
    }
    await sync();
    const cursor = await store.getSyncCursor(accountId);
    expect(Buffer.byteLength(String(cursor!.value))).toBeLessThan(1000);
    expect(parseSyncCursor(cursor).verify?.excluded).toEqual({
      INBOX: { uidValidity: '1', uids: '1:17000' },
      Archive: { uidValidity: '1', uids: '1:17000' },
    });
    expect(server.bodyReads).toEqual([]);
    for (let arrival = 0; arrival < 3; arrival += 1) {
      server.batchFetches.length = 0;
      server.identitySearches.length = 0;
      deliver('INBOX', { raw: raw('<new-' + arrival + '@example.com>') });
      await sync();
      expect(
        server.batchFetches.filter((batch) => batch.query.internalDate),
      ).toEqual([]);
      expect(server.identitySearches).toHaveLength(2);
      expect(
        server.identitySearches.every((query) => query.uid === '1:17000'),
      ).toBe(true);
      expect(
        parseSyncCursor(await store.getSyncCursor(accountId)).verify?.excluded,
      ).toEqual({
        INBOX: { uidValidity: '1', uids: '1:17000' },
        Archive: { uidValidity: '1', uids: '1:17000' },
      });
    }
    expect(await messages()).toHaveLength(3);
    const legacy = {
      ...parseSyncCursor(cursor),
      verify: { attempts: 1, excluded: ['old-tuple'] },
    };
    expect(
      parseSyncCursor({ value: JSON.stringify(legacy), version: 'imap-v1' })
        .verify?.excluded,
    ).toBeUndefined();
  });

  it('yields inside an unbound body batch on an IDLE push and commits the new arrival next', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    await sync();
    for (let uid = 1; uid <= 2000; uid += 1)
      deliver('INBOX', {
        raw: raw(`<excluded-${uid}@example.com>`),
        emailId: `OLD-${uid}`,
        date: '2026-02-28T23:59:59.000Z',
      });
    for (let uid = 1; uid <= 100; uid += 1)
      deliver('INBOX', {
        raw: raw(`<unbound-${uid}@example.com>`),
        emailId: `UNBOUND-${uid}`,
      });
    // Copies below an already captured high-water mark need verification.
    await store.commitSyncBatch({
      accountId,
      folders: [],
      messages: [],
      deletedProviderMessageIds: [],
      nextCursor: syncCursor({
        version: 1,
        receivedAfter: '2026-03-01T00:00:00.000Z',
        folders: { INBOX: { uidValidity: '1', uidNext: 2101 } },
      }),
    });
    const run = await service().startSync(owner, { accountId });
    await step();
    vi.useFakeTimers({ toFake: ['Date'] });
    let now = Date.now();
    let bodies = 0;
    let arrival = 0;
    server.onBody = async () => {
      now += 2000;
      vi.setSystemTime(now);
      bodies += 1;
      if (bodies !== 2) return;
      arrival = now;
      deliver('INBOX', { raw: raw('<urgent@example.com>'), emailId: 'URGENT' });
      const claimed = (await store.getSyncRun(run.id))!;
      await store.markPushSyncPending(accountId, 'idle-in-body');
      await database
        .query()
        .updateTable('mailPushPending')
        .set({
          requestedAt: new Date(
            Date.parse(claimed.updatedAt) + 1,
          ).toISOString(),
        })
        .where('accountId', '=', accountId)
        .execute();
    };
    const logger = { info: vi.fn() };
    await step(adapters, logger);
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'mail.sync.imap_commands',
        yielded: true,
        yieldReasons: ['push'],
        imapCommands: expect.objectContaining({ instrumented: true }),
      }),
      'IMAP synchronization step command counts.',
    );
    expect(server.bodyReads).toEqual(['INBOX:2001', 'INBOX:2002']);
    expect(
      (await messages()).map((message) => message.providerMessageId),
    ).toEqual(['UNBOUND-1', 'UNBOUND-2']);
    await step();
    expect(now - arrival).toBe(2000); // One controlled body read, one subsequent step.
    expect(
      (
        await service().listMessages(owner, { accountIds: [accountId] })
      ).items.map((message) => message.providerMessageId),
    ).toContain('URGENT');
    server.onBody = undefined;
    while (await step());
    expect(await store.getSyncRun(run.id)).toMatchObject({
      status: 'completed',
    });
    expect(await messages()).toHaveLength(101);
  });

  it('resumes history after the last read UID while giving a new arrival the next step', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    for (let uid = 1; uid <= 100; uid += 1)
      deliver('INBOX', {
        raw: raw(`<history-${uid}@example.com>`),
        emailId: `HISTORY-${uid}`,
      });
    const run = await service().startSync(owner, { accountId });
    await step();
    vi.useFakeTimers({ toFake: ['Date'] });
    let now = Date.now();
    let bodies = 0;
    server.onBody = async () => {
      now += 1000;
      vi.setSystemTime(now);
      bodies += 1;
      if (bodies !== 2) return;
      deliver('INBOX', {
        raw: raw('<history-urgent@example.com>'),
        emailId: 'URGENT',
      });
      const claimed = (await store.getSyncRun(run.id))!;
      await store.markPushSyncPending(accountId, 'idle-in-history');
      await database
        .query()
        .updateTable('mailPushPending')
        .set({
          requestedAt: new Date(
            Date.parse(claimed.updatedAt) + 1,
          ).toISOString(),
        })
        .where('accountId', '=', accountId)
        .execute();
    };
    await step();
    expect(server.bodyReads).toEqual(['INBOX:100', 'INBOX:99']);
    expect(await store.getSyncRun(run.id)).toMatchObject({
      phase: 'catchUp',
      historyComplete: false,
    });
    await step();
    expect(
      (await messages()).map((message) => message.providerMessageId),
    ).toContain('URGENT');
    expect(
      parseSyncCursor((await store.getSyncRun(run.id))!.changeCursor).verify,
    ).toBeUndefined();
    server.onBody = undefined;
    while (await step());
    expect(await store.getSyncRun(run.id)).toMatchObject({
      status: 'completed',
    });
    expect(await messages()).toHaveLength(101);
    expect(
      server.bodyReads.filter((read) => read === 'INBOX:100'),
    ).toHaveLength(1);
    expect(server.bodyReads.filter((read) => read === 'INBOX:99')).toHaveLength(
      1,
    );
  });

  it('saves a partial initial checkpoint and requires two new passes before orphan cleanup', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    deliver('Archive', {
      raw: raw('<old-archive@example.com>'),
      emailId: 'OLD-ARCHIVE',
      date: '2026-02-28T23:59:59.000Z',
    });
    const keep = deliver('INBOX', {
      raw: raw('<keep@example.com>'),
      emailId: 'KEEP',
    });
    const removed = deliver('INBOX', {
      raw: raw('<removed@example.com>'),
      emailId: 'REMOVED',
    });
    const run = await service().startSync(owner, {
      accountId,
      receivedAfter: '2026-03-01T00:00:00.000Z',
    });
    await step();
    await step();
    expect(await store.getSyncRun(run.id)).toMatchObject({
      historyComplete: true,
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    let now = Date.now();
    let arrivals = 0;
    server.onFetchAll = () => {
      now += 4001;
      vi.setSystemTime(now);
      arrivals += 1;
      deliver('INBOX', {
        raw: raw(`<interrupt-${arrivals}@example.com>`),
        emailId: `INTERRUPT-${arrivals}`,
      });
    };
    try {
      for (let index = 0; index < 30 && (await step()); index += 1);
      expect(await store.getSyncRun(run.id)).toMatchObject({
        status: 'partial',
        mode: 'initial',
      });
      expect(arrivals).toBe(5);
    } finally {
      server.onFetchAll = undefined;
    }
    const checkpoint = parseSyncCursor(await store.getSyncCursor(accountId));
    expect(checkpoint.verify).toEqual({ excluded: {} });
    expect(checkpoint.receivedAfter).toBe('2026-03-01T00:00:00.000Z');
    server.folders.get('INBOX')!.messages.delete(removed);
    server.bodyReads.length = 0;
    const next = await service().startSync(owner, { accountId });
    expect(next.mode).toBe('incremental');
    await step(); // Prepare the incremental continuation.
    await step(); // Import the fifth arrival.
    await step(); // First fresh complete verification pass.
    expect(await messages()).toHaveLength(7); // One missing pass never cleans up.
    expect(
      parseSyncCursor((await store.getSyncRun(next.id))!.changeCursor).verify
        ?.attempts,
    ).toBe(1);
    await step();
    expect(await store.getSyncRun(next.id)).toMatchObject({
      status: 'completed',
    });
    const remaining = await messages();
    expect(remaining).toHaveLength(6);
    expect(
      remaining.find((message) => message.providerMessageId === 'KEEP'),
    ).toMatchObject({ locations: [{ uid: keep }] });
    expect(
      remaining.some(
        (message) =>
          message.providerMessageId === 'REMOVED' ||
          message.providerMessageId === 'OLD-ARCHIVE',
      ),
    ).toBe(false);
    expect(server.bodyReads).toEqual(['INBOX:7']);
  });

  it('discards exclusions after UIDVALIDITY changes and imports a new in-scope copy', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', {
      raw: raw('<old@example.com>'),
      emailId: 'OLD',
      date: '2025-01-01T00:00:00Z',
    });
    await sync();
    folder('INBOX', 2n);
    deliver('INBOX', {
      raw: raw('<new-generation@example.com>'),
      emailId: 'NEW',
    });
    await sync();
    expect(await messages()).toMatchObject([{ providerMessageId: 'NEW' }]);
    expect(
      parseSyncCursor(await store.getSyncCursor(accountId)).verify?.excluded
        ?.INBOX,
    ).toBeUndefined();
  });
});

describe('IMAP excluded-copy identity changes', () => {
  it('rechecks excluded copies when another copy introduces their identity', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    deliver('Archive', {
      raw: raw('<old-shared@example.com>'),
      emailId: 'OLD-SHARED',
      date: '2025-01-01T00:00:00.000Z',
    });
    await sync();
    expect(await messages()).toEqual([]);
    const uid = deliver('INBOX', {
      raw: raw('<old-shared@example.com>'),
      emailId: 'OLD-SHARED',
    });
    await sync();
    expect(await messages()).toMatchObject([
      { providerMessageId: 'OLD-SHARED', folders: ['Archive', 'INBOX'] },
    ]);
    server.folders.get('INBOX')!.messages.delete(uid);
    await sync();
    expect(await messages()).toMatchObject([
      { providerMessageId: 'OLD-SHARED', folders: ['Archive'] },
    ]);
  });
});

describe('IMAP history scope after lightweight identity reads', () => {
  it.each([false, true])(
    'does not import an old copy with no Message-ID (missing INTERNALDATE: %s)',
    async (missingDate) => {
      folder('INBOX');
      const source = raw('<removed@example.com>')
        .toString()
        .replace(/^Message-ID:.*\r\n/m, '');
      deliver('INBOX', {
        raw: Buffer.from('Date: Wed, 1 Jan 2025 00:00:00 +0000\r\n' + source),
        date: '2025-01-01T00:00:00.000Z',
        omitInternalDate: missingDate,
      });
      await sync();
      expect(await messages()).toEqual([]);
      expect(server.bodyReads).toHaveLength(missingDate ? 1 : 0);
      expect(
        parseSyncCursor(await store.getSyncCursor(accountId)).verify?.excluded
          ?.INBOX?.uids,
      ).toBe('1');
      server.bodyReads.length = 0;
      server.batchFetches.length = 0;
      await sync();
      expect(server.bodyReads).toEqual([]);
      expect(
        server.batchFetches.filter((batch) => batch.query.internalDate),
      ).toEqual([]);
    },
  );
});

describe('IMAP deferred exclusion rechecks', () => {
  it('commits arrivals before slow identity searches, checkpoints progress, and blocks cleanup until finished', async () => {
    server.capabilities.add('OBJECTID');
    const paths = ['INBOX', 'Archive', 'Sent', 'Other'];
    for (const path of paths) {
      folder(path);
      deliver(path, {
        raw: raw(`<old-${path}@example.com>`),
        emailId: `OLD-${path}`,
        date: '2025-01-01T00:00:00.000Z',
      });
    }
    const missingUid = deliver('INBOX', {
      raw: raw('<missing@example.com>'),
      emailId: 'MISSING',
    });
    await sync();
    const missing = (await messages())[0];
    server.folders.get('INBOX')!.messages.delete(missingUid);
    deliver('INBOX', {
      raw: raw('<urgent-before-recheck@example.com>'),
      emailId: 'URGENT',
    });
    const run = await service().startSync(owner, { accountId });
    await step();
    server.identitySearches.length = 0;
    server.selectionModes.length = 0;
    vi.useFakeTimers({ toFake: ['Date'] });
    let now = Date.now();
    const importedAt = now;
    const logger = { info: vi.fn() };
    server.onIdentitySearch = async () => {
      now += 2000;
      vi.setSystemTime(now);
      expect(
        (
          await service().listMessages(owner, { accountIds: [accountId] })
        ).items.map((item) => item.providerMessageId),
      ).toContain('URGENT');
    };
    try {
      await step(adapters, logger); // Import and commit, without searching exclusions.
      expect(now).toBe(importedAt);
      expect(server.identitySearches).toEqual([]);
      expect(server.selectionModes).toHaveLength(1); // The new message's own mailbox only.
      expect(
        (
          await service().listMessages(owner, { accountIds: [accountId] })
        ).items.map((item) => item.providerMessageId),
      ).toContain('URGENT');
      const queued = parseSyncCursor(
        (await store.getSyncRun(run.id))!.changeCursor,
      ).verify!;
      expect(queued.rechecks).toEqual([
        { identities: [{ emailId: 'URGENT' }], folders: paths },
      ]);
      expect(queued.attempts).toBeUndefined();
      expect(logger.info).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'mail.sync.imap_commands',
          imapCommands: expect.objectContaining({
            byCommand: expect.not.objectContaining({
              SEARCH: expect.anything(),
            }),
          }),
        }),
        'IMAP synchronization step command counts.',
      );
      server.batchFetches.length = 0;
      await step();
      expect(server.identitySearches).toHaveLength(1);
      expect(
        parseSyncCursor((await store.getSyncRun(run.id))!.changeCursor).verify
          ?.rechecks?.[0].folders,
      ).toEqual(paths.slice(1));
      expect(server.batchFetches).toEqual([]); // No verification flags or lightweight FETCH.
      expect(
        await store.getMessageForAccount(accountId, missing.id),
      ).toBeDefined();

      // Publish the partially processed queue exactly as a terminal partial does.
      const current = (await store.getSyncRun(run.id))!;
      const checkpoint = current.changeCursor!;
      const claimed = await store.claimSyncRun(
        run.id,
        current.revision,
        current.phase,
        'partial-recheck',
        new Date(Date.now() + 60_000).toISOString(),
      );
      await store.commitSyncStep({
        run: claimed!,
        messages: [],
        phase: 'completed',
        status: 'partial',
        changeCursor: checkpoint,
        createNextTask: false,
      });
      expect(
        parseSyncCursor(await store.getSyncCursor(accountId)).verify
          ?.rechecks?.[0].folders,
      ).toEqual(paths.slice(1));
      while (await step()); // Settle the obsolete task queued before the partial transition.
      const resumed = await service().startSync(owner, { accountId });
      expect(resumed.mode).toBe('incremental');
      await step();
      for (const path of paths.slice(1)) {
        await step();
        expect(server.identitySearches.at(-1)?.path).toBe(path);
        expect(server.batchFetches).toEqual([]);
        expect(
          await store.getMessageForAccount(accountId, missing.id),
        ).toBeDefined();
      }
      expect(server.identitySearches.map((search) => search.path)).toEqual(
        paths,
      );
      expect(
        parseSyncCursor((await store.getSyncRun(resumed.id))!.changeCursor)
          .verify?.rechecks,
      ).toBeUndefined();
      expect(
        parseSyncCursor((await store.getSyncRun(resumed.id))!.changeCursor)
          .verify?.attempts,
      ).toBeUndefined();
      await step(); // First verification pass, after all rechecks.
      expect(
        await store.getMessageForAccount(accountId, missing.id),
      ).toBeDefined();
      await step(); // Matching second pass permits cleanup.
      expect(
        await store.getMessageForAccount(accountId, missing.id),
      ).toBeUndefined();
      expect(await store.getSyncRun(resumed.id)).toMatchObject({
        status: 'completed',
      });
      expect((await messages()).map((item) => item.providerMessageId)).toEqual([
        'URGENT',
      ]);
    } finally {
      server.onIdentitySearch = undefined;
    }
  });

  it('prioritizes another arrival while rechecks remain and revisits already searched folders for its identity', async () => {
    server.capabilities.add('OBJECTID');
    for (const path of ['INBOX', 'Archive']) {
      folder(path);
      deliver(path, {
        raw: raw(`<old-${path}@example.com>`),
        emailId: `OLD-${path}`,
        date: '2025-01-01T00:00:00.000Z',
      });
    }
    await sync();
    deliver('INBOX', { raw: raw('<first@example.com>'), emailId: 'FIRST' });
    const run = await service().startSync(owner, { accountId });
    await step();
    await step(); // Commit FIRST.
    await step(); // Search INBOX for FIRST.
    expect(
      parseSyncCursor((await store.getSyncRun(run.id))!.changeCursor).verify
        ?.rechecks?.[0].folders,
    ).toEqual(['Archive']);
    deliver('INBOX', { raw: raw('<second@example.com>'), emailId: 'SECOND' });
    server.identitySearches.length = 0;
    await step(); // Commit SECOND before the remaining recheck.
    expect(server.identitySearches).toEqual([]);
    expect(
      (
        await service().listMessages(owner, { accountIds: [accountId] })
      ).items.map((item) => item.providerMessageId),
    ).toContain('SECOND');
    const batches = parseSyncCursor(
      (await store.getSyncRun(run.id))!.changeCursor,
    ).verify?.rechecks;
    expect(batches).toEqual([
      { identities: [{ emailId: 'FIRST' }], folders: ['Archive'] },
      { identities: [{ emailId: 'SECOND' }], folders: ['INBOX', 'Archive'] },
    ]);
    while (await step());
    expect(await store.getSyncRun(run.id)).toMatchObject({
      status: 'completed',
    });
    expect((await messages()).map((item) => item.providerMessageId)).toEqual([
      'FIRST',
      'SECOND',
    ]);
  });
});

describe('IMAP deferred recheck checkpoint bounds', () => {
  it('keeps queued identities in a verification-exhausted partial checkpoint', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    deliver('INBOX', {
      raw: raw('<old-other@example.com>'),
      emailId: 'OLD',
      date: '2025-01-01T00:00:00.000Z',
    });
    deliver('Archive', {
      raw: raw('<shared-old@example.com>'),
      emailId: 'SHARED',
      date: '2025-01-01T00:00:00.000Z',
    });
    const current = deliver('INBOX', {
      raw: raw('<shared-new@example.com>'),
      emailId: 'SHARED',
    });
    await store.commitSyncBatch({
      accountId,
      folders: [],
      messages: [],
      deletedProviderMessageIds: [],
      nextCursor: syncCursor({
        version: 1,
        receivedAfter: '2026-01-01T00:00:00.000Z',
        folders: {
          INBOX: { uidValidity: '1', uidNext: 3 },
          Archive: { uidValidity: '1', uidNext: 2 },
        },
        verify: {
          attempts: 4,
          excluded: {
            INBOX: { uidValidity: '1', uids: '1' },
            Archive: { uidValidity: '1', uids: '1' },
          },
        },
      }),
    });
    const run = await service().startSync(owner, { accountId });
    await step();
    await step();
    expect(await store.getSyncRun(run.id)).toMatchObject({ status: 'partial' });
    const checkpoint = parseSyncCursor(await store.getSyncCursor(accountId));
    expect(checkpoint.verify?.attempts).toBeUndefined();
    expect(checkpoint.verify?.folders).toBeUndefined();
    expect(checkpoint.verify?.rechecks).toEqual([
      { identities: [{ emailId: 'SHARED' }], folders: ['INBOX', 'Archive'] },
    ]);
    const resumed = await sync();
    expect(await store.getSyncRun(resumed)).toMatchObject({
      mode: 'incremental',
      status: 'completed',
    });
    expect(await messages()).toMatchObject([
      { providerMessageId: 'SHARED', folders: ['Archive', 'INBOX'] },
    ]);
    server.folders.get('INBOX')!.messages.delete(current);
    await sync();
    expect(await messages()).toMatchObject([
      { providerMessageId: 'SHARED', folders: ['Archive'] },
    ]);
  });

  it('bounds queued identities and restarts two fresh passes when capacity is exceeded', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    deliver('INBOX', {
      raw: raw('<old-capacity@example.com>'),
      emailId: 'OLD',
      date: '2025-01-01T00:00:00.000Z',
    });
    deliver('INBOX', {
      raw: raw('<new-capacity@example.com>'),
      emailId: 'NEW',
    });
    const identities = Array.from({ length: 1000 }, (_, index) => ({
      emailId: `Q-${index}`,
    }));
    const rechecks = Array.from({ length: 10 }, (_, index) => ({
      identities: identities.slice(index * 100, index * 100 + 100),
      folders: ['INBOX'],
    }));
    await store.commitSyncBatch({
      accountId,
      folders: [],
      messages: [],
      deletedProviderMessageIds: [],
      nextCursor: syncCursor({
        version: 1,
        receivedAfter: '2026-01-01T00:00:00.000Z',
        folders: { INBOX: { uidValidity: '1', uidNext: 2 } },
        verify: {
          attempts: 3,
          excluded: { INBOX: { uidValidity: '1', uids: '1' } },
          rechecks,
        },
      }),
    });
    const run = await service().startSync(owner, { accountId });
    await step();
    await step();
    expect(
      parseSyncCursor((await store.getSyncRun(run.id))!.changeCursor).verify,
    ).toEqual({ attempts: 0 });
    expect(server.identitySearches).toEqual([]);
    expect((await messages()).map((item) => item.providerMessageId)).toEqual([
      'NEW',
    ]);
    await step();
    expect(await store.getSyncRun(run.id)).toMatchObject({ status: 'running' });
    expect(
      parseSyncCursor((await store.getSyncRun(run.id))!.changeCursor).verify
        ?.attempts,
    ).toBe(1);
    await step();
    expect(await store.getSyncRun(run.id)).toMatchObject({
      status: 'completed',
    });
    expect((await messages()).map((item) => item.providerMessageId)).toEqual([
      'NEW',
    ]);
  });
});

describe('IMAP bounded top history pages and folder commits', () => {
  it('commits a pre-claim baseline arrival within the top-page budget and resumes sparse UIDs without replay', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    const boundary = '2026-03-01T00:00:00.000Z';
    deliver('INBOX', {
      raw: raw('<out-of-range@example.com>'),
      date: '2026-02-28T23:59:59.999Z',
    });
    for (let index = 1; index <= 300; index += 1) {
      server.folders.get('INBOX')!.uidNext += 2;
      deliver('INBOX', {
        raw: raw(`<baseline-${index}@example.com>`),
        emailId: `BASELINE-${index}`,
        date: boundary,
      });
    }
    // EXISTS was persisted before the baseline and before the history claim.
    await store.markPushSyncPending(accountId, 'already-in-baseline');
    const run = await service().startSync(owner, {
      accountId,
      receivedAfter: boundary,
    });
    await step();
    const logger = { info: vi.fn() };
    vi.useFakeTimers({ toFake: ['Date'] });
    let now = Date.now();
    let readMs = 1000;
    server.onBody = () => {
      now += readMs;
      vi.setSystemTime(now);
    };
    try {
      const startedAt = now;
      await step(adapters, logger);
      expect(now - startedAt).toBe(2000);
      expect(server.bodyReads).toEqual(['INBOX:901', 'INBOX:898']);
      const visible = await service().listMessages(owner, {
        accountIds: [accountId],
      });
      expect(visible.items.map((item) => item.providerMessageId)).toContain(
        'BASELINE-300',
      );
      const checkpoint = (await store.getSyncRun(run.id))!;
      expect(checkpoint).toMatchObject({
        phase: 'catchUp',
        historyComplete: false,
      });
      expect(
        JSON.parse(
          Buffer.from(checkpoint.historyCursor!, 'base64url').toString(),
        ),
      ).toMatchObject({ upperUid: 897 });
      expect(logger.info).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'mail.sync.imap_commands',
          yieldReasons: ['budget'],
        }),
        expect.any(String),
      );
      // A new operation/adapter resumes the saved page. The old push does not
      // force another yield; only the first page has the independent budget.
      // 100 ms per read keeps a 100-message page past the 2-second budget but inside the 60-second sync lease, which reads the same clock.
      readMs = 100;
      await step();
      const before = server.bodyReads.length;
      await step(adapters, logger);
      expect(server.bodyReads.length - before).toBe(100);
      expect((await store.getSyncRun(run.id))!.policy.receivedAfter).toBe(
        boundary,
      );
      while (await step(adapters, logger));
      expect(await store.getSyncRun(run.id)).toMatchObject({
        status: 'completed',
        historyComplete: true,
      });
      expect(await messages()).toHaveLength(300);
      // SINCE includes the preceding day; the exact boundary rejects its one copy.
      expect(new Set(server.bodyReads).size).toBe(301);
      expect(server.bodyReads).toHaveLength(301);
      expect(
        logger.info.mock.calls.filter(
          ([data]) =>
            data.event === 'mail.sync.imap_commands' &&
            data.yieldReasons.includes('budget'),
        ),
      ).toHaveLength(1);
    } finally {
      server.onBody = undefined;
    }
  });

  it.each([false, true])(
    'commits a complete copy before other folders and proves cross-page identity (native: %s)',
    async (native) => {
      if (native) server.capabilities.add('OBJECTID');
      // Preserve the actual server order: INBOX need not be first.
      for (const path of ['Archive', 'INBOX', 'Sent']) folder(path);
      await sync();
      const bytes = raw('<cross-folder-arrival@example.com>', 'Complete body');
      for (const path of ['Archive', 'INBOX', 'Sent'])
        deliver(path, {
          raw: bytes,
          emailId: native ? 'CROSS-FOLDER' : undefined,
        });
      const run = await service().startSync(owner, { accountId });
      await step();
      server.bodyReads.length = 0;
      const logger = { info: vi.fn() };
      const client = await database.connection().client<{
        on(event: string, listener: () => void): void;
        off(event: string, listener: () => void): void;
      }>();
      let sqlQueries = 0;
      const countQuery = () => {
        sqlQueries += 1;
      };
      client.on('query', countQuery);
      try {
        await step(adapters, logger);
      } finally {
        client.off('query', countQuery);
      }
      expect(sqlQueries).toBeLessThanOrEqual(125);
      expect(server.bodyReads).toEqual(['Archive:1']);
      expect(
        logger.info.mock.calls.find(
          ([data]) => data.event === 'mail.sync.imap_commands',
        )![0].imapCommands.total,
      ).toBeLessThanOrEqual(4);
      const first = (
        await service().listMessages(owner, { accountIds: [accountId] })
      ).items;
      expect(first).toHaveLength(1);
      expect(first[0].contentStatus).toBe('complete');
      const cursor = parseSyncCursor(
        (await store.getSyncRun(run.id))!.changeCursor,
      );
      expect(cursor.folders).toMatchObject({
        Archive: { uidNext: 2 },
        INBOX: { uidNext: 1 },
        Sent: { uidNext: 1 },
      });
      await step();
      const second = (
        await service().listMessages(owner, { accountIds: [accountId] })
      ).items;
      expect(second).toHaveLength(1);
      expect(second[0].id).toBe(first[0].id);
      expect((await messages())[0].folders).toEqual(['Archive', 'INBOX']);
      while (await step());
      expect(await store.getSyncRun(run.id)).toMatchObject({
        status: 'completed',
      });
      expect(await messages()).toMatchObject([
        { id: first[0].id, folders: ['Archive', 'INBOX', 'Sent'] },
      ]);
      expect(await messages()).toHaveLength(1);
    },
  );
});

describe('IMAP per-folder top page budgets', () => {
  it('budgets each folder top without reordering stored history folders', async () => {
    server.capabilities.add('OBJECTID');
    for (const path of ['Archive', 'INBOX']) {
      folder(path);
      for (let uid = 1; uid <= 3; uid++)
        deliver(path, {
          raw: raw(`<${path}-${uid}@example.com>`),
          emailId: `${path}-${uid}`,
        });
    }
    const run = await service().startSync(owner, { accountId });
    await step();
    vi.useFakeTimers({ toFake: ['Date'] });
    let now = Date.now();
    server.onBody = () => {
      now += 1000;
      vi.setSystemTime(now);
    };
    const logger = { info: vi.fn() };
    try {
      await step(adapters, logger);
      expect(server.bodyReads).toEqual(['Archive:3', 'Archive:2']);
      await step();
      await step(adapters, logger);
      expect(server.bodyReads).toEqual([
        'Archive:3',
        'Archive:2',
        'Archive:1',
        'INBOX:3',
        'INBOX:2',
      ]);
      expect(
        logger.info.mock.calls.filter(
          ([data]) =>
            data.event === 'mail.sync.imap_commands' &&
            data.yieldReasons.includes('budget'),
        ),
      ).toHaveLength(2);
      while (await step());
      expect((await store.getSyncRun(run.id))!.status).toBe('completed');
      expect(await messages()).toHaveLength(6);
      expect(new Set(server.bodyReads).size).toBe(6);
    } finally {
      server.onBody = undefined;
    }
  });
});

describe('IMAP shared top-page commit budget', () => {
  it.each([2, 3])(
    'shares one budget across %s short folders and resumes without replay',
    async (folderCount) => {
      server.capabilities.add('OBJECTID');
      const paths = ['Archive', 'INBOX', 'Sent'].slice(0, folderCount);
      const boundary = '2026-03-01T00:00:00.000Z';
      for (const path of paths) {
        folder(path);
        deliver(path, {
          raw: raw(`<shared-budget-${path}@example.com>`),
          emailId: `SHARED-${path}`,
          date: boundary,
        });
      }
      // All messages and the pending push precede the baseline/history claim.
      await store.markPushSyncPending(accountId, 'shared-budget-before-claim');
      const run = await service().startSync(owner, {
        accountId,
        receivedAfter: boundary,
      });
      await step();
      const logger = { info: vi.fn() };
      vi.useFakeTimers({ toFake: ['Date'] });
      let now = Date.now();
      server.onBody = () => {
        now += 1500;
        vi.setSystemTime(now);
      };
      try {
        const startedAt = now;
        await step(adapters, logger);
        // The boundary is cooperative: the second complete body takes it to 3s.
        expect(now - startedAt).toBe(3000);
        expect(server.bodyReads).toEqual(['Archive:1', 'INBOX:1']);
        expect(logger.info).toHaveBeenCalledWith(
          expect.objectContaining({
            event: 'mail.sync.imap_commands',
            yieldReasons: ['budget'],
          }),
          expect.any(String),
        );
        const protocol = logger.info.mock.calls.find(
          ([data]) => data.event === 'mail.sync.imap_commands',
        )![0];
        expect(protocol.imapCommands.total).toBeLessThanOrEqual(8);
        const visible = (
          await service().listMessages(owner, { accountIds: [accountId] })
        ).items;
        expect(visible.map((item) => item.providerMessageId).sort()).toEqual([
          'SHARED-Archive',
          'SHARED-INBOX',
        ]);
        expect(visible.every((item) => item.contentStatus === 'complete')).toBe(
          true,
        );
        const checkpoint = (await store.getSyncRun(run.id))!;
        expect(checkpoint.policy.receivedAfter).toBe(boundary);
        if (folderCount === 3) {
          expect(checkpoint.historyComplete).toBe(false);
          expect(
            JSON.parse(
              Buffer.from(checkpoint.historyCursor!, 'base64url').toString(),
            ),
          ).toEqual({ folderIndex: 2 });
        }
        // A fresh operation/adapter uses the stored cursor; the old push cannot
        // force replay of the two already committed folders.
        while (await step());
        expect(await store.getSyncRun(run.id)).toMatchObject({
          status: 'completed',
          historyComplete: true,
        });
        expect(server.bodyReads).toEqual(paths.map((path) => `${path}:1`));
        expect(new Set(server.bodyReads).size).toBe(folderCount);
        const final = (
          await service().listMessages(owner, { accountIds: [accountId] })
        ).items;
        expect(final).toHaveLength(folderCount);
        expect(new Set(final.map((item) => item.id)).size).toBe(folderCount);
      } finally {
        server.onBody = undefined;
      }
    },
  );
});

describe('IMAP synchronized folders', () => {
  async function folderIds(): Promise<string[]> {
    return (await store.listFolders(accountId))
      .map((item) => item.providerFolderId)
      .sort();
  }
  async function settle(): Promise<void> {
    for (let index = 0; index < 50 && (await step()); index += 1);
  }
  async function choose(syncFolderIds: readonly string[] | null) {
    await service().updateAccount(owner, { accountId, syncFolderIds });
    await settle();
    const run = await store.findActiveSyncRun(accountId);
    expect(run).toBeUndefined();
  }

  it('lists folders before the first import, then imports only the chosen folders', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    folder('Spam');
    deliver('INBOX', { raw: raw('<one@example.com>'), emailId: 'M1' });
    deliver('Spam', { raw: raw('<one@example.com>'), emailId: 'M1' });
    deliver('Spam', { raw: raw('<two@example.com>'), emailId: 'M2' });
    deliver('Archive', { raw: raw('<three@example.com>'), emailId: 'M3' });
    await store.updateAccountSyncFolders(accountId, []);

    // A newly connected account waiting for its selection only lists folders.
    await sync();
    expect(await folderIds()).toEqual(['Archive', 'INBOX', 'Spam']);
    expect(await messages()).toEqual([]);

    await choose(['INBOX', 'Archive']);
    expect(await messages()).toMatchObject([
      {
        providerMessageId: 'M1',
        folders: ['INBOX'],
        locations: [{ folder: 'INBOX', status: 'valid' }],
      },
      { providerMessageId: 'M3', folders: ['Archive'] },
    ]);
    // Unselected folders stay in the catalog so they can be chosen again.
    expect(await folderIds()).toEqual(['Archive', 'INBOX', 'Spam']);
    expect(
      (await service().listFolders(owner, accountId)).map(
        (item) => item.providerFolderId,
      ),
    ).not.toContain('Spam');

    // Incremental runs import new mail only from the chosen folders.
    deliver('Spam', { raw: raw('<four@example.com>'), emailId: 'M4' });
    deliver('INBOX', { raw: raw('<five@example.com>'), emailId: 'M5' });
    await sync();
    expect((await messages()).map((item) => item.providerMessageId)).toEqual([
      'M1',
      'M3',
      'M5',
    ]);
  });

  it('deletes local mail of a removed folder, keeps mail still in a chosen folder and widens without duplicates', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    folder('Spam');
    deliver('INBOX', { raw: raw('<one@example.com>'), emailId: 'M1' });
    deliver('Archive', { raw: raw('<one@example.com>'), emailId: 'M1' });
    deliver('Archive', { raw: raw('<two@example.com>'), emailId: 'M2' });
    deliver('Spam', { raw: raw('<three@example.com>'), emailId: 'M3' });
    await sync();
    const before = await messages();
    expect(before.map((item) => item.providerMessageId)).toEqual([
      'M1',
      'M2',
      'M3',
    ]);

    expect(
      await service().previewSyncFolders(owner, accountId, ['INBOX']),
    ).toEqual({ removedMessageCount: 2 });
    await choose(['INBOX']);
    expect(await messages()).toMatchObject([
      {
        id: before[0].id,
        providerMessageId: 'M1',
        folders: ['INBOX'],
        locations: [{ folder: 'INBOX', status: 'valid' }],
      },
    ]);
    expect(await folderIds()).toEqual(['Archive', 'INBOX', 'Spam']);
    // The mail server keeps every message.
    expect(server.folders.get('Archive')!.messages.size).toBe(2);
    expect(server.folders.get('Spam')!.messages.size).toBe(1);

    await choose(['INBOX', 'Archive']);
    const widened = await messages();
    expect(widened).toMatchObject([
      {
        id: before[0].id,
        providerMessageId: 'M1',
        folders: ['Archive', 'INBOX'],
      },
      { providerMessageId: 'M2', folders: ['Archive'] },
    ]);

    // Every folder again: the previously unselected folder is imported as well.
    expect(await service().previewSyncFolders(owner, accountId, null)).toEqual({
      removedMessageCount: 0,
    });
    await choose(null);
    expect((await messages()).map((item) => item.providerMessageId)).toEqual([
      'M1',
      'M2',
      'M3',
    ]);
    expect((await store.getAccount(accountId))?.syncFolderIds).toBeUndefined();
  });

  it('removes a message after it moves from a chosen folder into an unselected one', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    deliver('INBOX', { raw: raw('<one@example.com>'), emailId: 'M1' });
    deliver('INBOX', { raw: raw('<two@example.com>'), emailId: 'M2' });
    await store.updateAccountSyncFolders(accountId, ['INBOX']);
    await sync();
    expect((await messages()).map((item) => item.providerMessageId)).toEqual([
      'M1',
      'M2',
    ]);

    server.folders.get('INBOX')!.messages.delete(1);
    deliver('Archive', { raw: raw('<one@example.com>'), emailId: 'M1' });
    await sync();
    await sync();
    expect((await messages()).map((item) => item.providerMessageId)).toEqual([
      'M2',
    ]);
  });

  it('keeps scheduled drafts and pending moves when their folder is no longer chosen', async () => {
    server.capabilities.add('OBJECTID');
    folder('INBOX');
    folder('Archive');
    deliver('INBOX', { raw: raw('<one@example.com>'), emailId: 'M1' });
    deliver('Archive', { raw: raw('<two@example.com>'), emailId: 'M2' });
    deliver('Archive', { raw: raw('<three@example.com>'), emailId: 'M3' });
    await sync();
    const [, two, three] = await messages();
    await database
      .query()
      .updateTable('mailMessages')
      .set({ scheduledSubmissionId: randomUUID() })
      .where('id', '=', two.id)
      .execute();
    await database
      .query()
      .updateTable('mailMessageImapLocations')
      .set({
        status: 'pending',
        invalidationReason: `move-source:${randomUUID()}`,
      })
      .where('messageId', '=', three.id)
      .execute();

    const protectedBefore = (await messages()).filter((item) =>
      ['M2', 'M3'].includes(item.providerMessageId),
    );
    expect(protectedBefore).toMatchObject([
      { folders: ['Archive'], locations: [{ folder: 'Archive' }] },
      { folders: ['Archive'], locations: [{ folder: 'Archive' }] },
    ]);

    expect(
      await service().previewSyncFolders(owner, accountId, ['INBOX']),
    ).toEqual({ removedMessageCount: 0 });
    await service().updateAccount(owner, {
      accountId,
      syncFolderIds: ['INBOX'],
    });
    // Only the preparing step matters: it prunes before importing.
    await step();
    expect((await messages()).map((item) => item.providerMessageId)).toEqual([
      'M1',
      'M2',
      'M3',
    ]);
    // The scheduled draft and the message being moved keep their folder links and IMAP copies, not just their rows.
    expect(
      (await messages()).filter((item) =>
        ['M2', 'M3'].includes(item.providerMessageId),
      ),
    ).toEqual(protectedBefore);
  });
});
