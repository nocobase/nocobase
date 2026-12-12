import { randomUUID } from 'node:crypto';

import type { SecretsService } from '@nocobase/app-server/secrets';
import {
  isUniqueConstraintViolation,
  type DatabaseConnection,
} from '@nocobase/db';

import { ConnectionsError, errorMessage } from '../errors.js';
import type {
  ConnectionCapabilityCheck,
  ConnectionChange,
  ConnectionInput,
  IntegrationDefinition,
  IntegrationRegistry,
  ConnectionRecord,
  ConnectionRunKind,
  ConnectionRunOutcome,
  ConnectionRunResult,
  ConnectionsService,
  IncomingWebhook,
  OpenConnection,
  StoredWebhookEvent,
  WebhookReceipt,
} from '../tokens.js';
import {
  boolValue,
  dateValue,
  jsonText,
  jsonValue,
  nullableString,
  numberValue,
  stringValue,
  type Row,
} from './rows.js';
import { secretPurpose } from './secrets-store.js';

/** How long consecutive failures pause a connection, and an inbox event waits before its next attempt. */
export const BACKOFF_MINUTES: readonly number[] = [1, 5, 15, 60];
/** Attempts an inbox event gets: the first and one after each backoff step. */
export const MAX_WEBHOOK_ATTEMPTS: number = BACKOFF_MINUTES.length + 1;
/** Runs, and handled inbox events, are kept this long. */
export const RETENTION_DAYS = 30;
/** A run still `running` after this long is taken for one whose process died. */
const STALE_RUN_MS = 60 * 60_000;
/** How long a claimed inbox event is left to its handler before another drain may take it. */
const CLAIM_MS = 5 * 60_000;
const DRAIN_BATCH = 20;

export interface ConnectionsLogger {
  warn(message: string, details?: unknown): void;
}

export interface ConnectionsServiceOptions {
  readonly connection: () => DatabaseConnection;
  readonly secrets: SecretsService;
  readonly integrations: IntegrationRegistry;
  readonly logger?: ConnectionsLogger;
  readonly now?: () => Date;
}

/** One recorded run, as the settings page lists it. */
/** A connection's webhook inbox at a glance (`inbox`). */
export interface ConnectionInboxSummary {
  readonly lastReceivedAt: Date | null;
  /** Received and not handled yet, retries included. */
  readonly pending: number;
  /** Given up on after its retries. */
  readonly failed: number;
  /** Why the latest failed one failed. */
  readonly lastError: string | null;
}

export interface ConnectionRunRecord {
  readonly id: string;
  readonly connectionId: string;
  readonly kind: string;
  readonly state: 'running' | 'succeeded' | 'failed' | 'skipped';
  readonly startedAt: Date;
  readonly finishedAt: Date | null;
  readonly error: string | null;
  readonly counts: Readonly<Record<string, number>> | null;
}

export type { WebhookReceipt } from '../tokens.js';

export interface DrainResult {
  readonly handled: number;
  readonly failed: number;
  readonly retried: number;
}

const minutes = (count: number) => count * 60_000;

export function backoffMs(failures: number): number {
  const step = Math.min(Math.max(failures, 1), BACKOFF_MINUTES.length) - 1;
  return minutes(BACKOFF_MINUTES[step] ?? 60);
}

/** The capabilities a connection has until someone chooses: those its integration declares on by default. */
export function defaultCapabilities(
  integration: Pick<IntegrationDefinition, 'capabilities'> | undefined,
): readonly string[] {
  return (integration?.capabilities ?? [])
    .filter((capability) => capability.default !== false)
    .map((capability) => capability.id);
}

function toRecord(
  row: Row,
  integration: IntegrationDefinition | undefined,
): ConnectionRecord {
  const state = stringValue(row.state);
  const stored = jsonValue<string[]>(row.capabilities);
  const declared = new Set(
    (integration?.capabilities ?? []).map((capability) => capability.id),
  );
  return {
    id: stringValue(row.id),
    integration: stringValue(row.platform),
    name: stringValue(row.name),
    enabled: boolValue(row.enabled),
    settings: jsonValue<Record<string, unknown>>(row.settings) ?? {},
    identity: jsonValue<Record<string, unknown>>(row.identity),
    // A capability the integration no longer declares is dropped; one never chosen is the integration's default.
    capabilities: Array.isArray(stored)
      ? stored.filter((id) => declared.has(id))
      : defaultCapabilities(integration),
    capabilityChecks:
      jsonValue<Record<string, ConnectionCapabilityCheck>>(
        row.capabilityChecks,
      ) ?? null,
    state: state === 'ok' || state === 'error' ? state : 'off',
    lastError: nullableString(row.lastError),
    checkedAt: dateValue(row.checkedAt),
    failures: numberValue(row.failures),
    pausedUntil: dateValue(row.pausedUntil),
    createdAt: dateValue(row.createdAt) ?? new Date(0),
    updatedAt: dateValue(row.updatedAt) ?? new Date(0),
  };
}

function toRun(row: Row): ConnectionRunRecord {
  return {
    id: stringValue(row.id),
    connectionId: stringValue(row.connectionId),
    kind: stringValue(row.kind),
    state: stringValue(row.state) as ConnectionRunRecord['state'],
    startedAt: dateValue(row.startedAt) ?? new Date(0),
    finishedAt: dateValue(row.finishedAt),
    error: nullableString(row.error),
    counts: jsonValue<Record<string, number>>(row.counts),
  };
}

function toEvent(row: Row): StoredWebhookEvent {
  return {
    id: stringValue(row.id),
    connectionId: stringValue(row.connectionId),
    externalId: nullableString(row.externalId),
    headers: jsonValue<Record<string, string>>(row.headers) ?? {},
    body: stringValue(row.body),
    attempts: numberValue(row.attempts),
    receivedAt: dateValue(row.receivedAt) ?? new Date(0),
  };
}

/**
 * The connections, their sealed secrets, runs and webhook inbox. It also starts and stops integrations that hold a
 * long-lived connection: `startAll()` on application start, `stopAll()` on shutdown, and again around every change.
 */
export class DefaultConnectionsService implements ConnectionsService {
  private readonly listeners = new Set<(change: ConnectionChange) => void>();
  /** Connections with a run in this process. */
  private readonly inFlight = new Set<string>();
  /** Connections whose integration `start` succeeded in this process. */
  private readonly started = new Set<string>();
  private lifecycleActive = false;
  private readonly now: () => Date;

  public constructor(private readonly options: ConnectionsServiceOptions) {
    this.now = options.now ?? (() => new Date());
  }

  private db(): DatabaseConnection {
    return this.options.connection();
  }

  private toRecord(row: Row): ConnectionRecord {
    return toRecord(
      row,
      this.options.integrations.get(stringValue(row.platform)),
    );
  }

  public get canSeal(): boolean {
    return this.options.secrets.ready;
  }

  // Reading

  public async list(
    integration?: string,
  ): Promise<readonly ConnectionRecord[]> {
    let query = this.db()
      .query.selectFrom('connections')
      .selectAll()
      .orderBy('platform')
      .orderBy('createdAt');
    if (integration) query = query.where('platform', '=', integration);
    return (await query.execute<Row>()).map((row) => this.toRecord(row));
  }

  public async get(id: string): Promise<ConnectionRecord | undefined> {
    const row = await this.row(id);
    return row ? this.toRecord(row) : undefined;
  }

  /** The names of the secret fields that hold a value. Opens the secrets; empty when they cannot be opened. */
  public async secretsSet(id: string): Promise<readonly string[]> {
    const row = await this.row(id);
    if (!row || row.secrets === null || row.secrets === undefined) return [];
    try {
      return Object.keys(this.unseal(row)).sort();
    } catch {
      return [];
    }
  }

  public async open(id: string): Promise<OpenConnection | undefined> {
    const row = await this.row(id);
    if (!row) return undefined;
    return { ...this.toRecord(row), secrets: this.unseal(row) };
  }

  public async runs(
    id: string,
    limit = 20,
    options: {
      readonly exceptKinds?: readonly string[];
      /** How many of the newest to pass over first, for a later page. */
      readonly offset?: number;
    } = {},
  ): Promise<readonly ConnectionRunRecord[]> {
    let query = this.db()
      .query.selectFrom('connectionRuns')
      .selectAll()
      .where('connectionId', '=', id);
    if (options.exceptKinds?.length)
      query = query.where('kind', 'not in', [...options.exceptKinds]);
    const rows = await query
      .orderBy('startedAt', 'desc')
      .orderBy('id', 'desc')
      .limit(limit)
      .offset(options.offset ?? 0)
      .execute<Row>();
    return rows.map(toRun);
  }

  /** How many runs a connection has, those of `exceptKinds` left out. */
  public async countRuns(
    id: string,
    options: { readonly exceptKinds?: readonly string[] } = {},
  ): Promise<number> {
    let query = this.db()
      .query.selectFrom('connectionRuns')
      .select((eb) => [eb.fn.countAll<number>().as('count')])
      .where('connectionId', '=', id);
    if (options.exceptKinds?.length)
      query = query.where('kind', 'not in', [...options.exceptKinds]);
    const row = await query.executeTakeFirst<Row>();
    return numberValue(row?.count);
  }

  /** What the webhook inbox holds for a connection: when it last received, and what waits or failed. */
  public async inbox(id: string): Promise<ConnectionInboxSummary> {
    const rows = await this.db()
      .query.selectFrom('connectionWebhookEvents')
      .select((eb) => [
        'state',
        eb.fn.countAll<number>().as('count'),
        eb.fn.max('receivedAt').as('last'),
      ])
      .where('connectionId', '=', id)
      .groupBy('state')
      .execute<Row>();
    const count = (state: string) =>
      numberValue(rows.find((row) => row.state === state)?.count);
    const lastReceivedAt = rows
      .map((row) => dateValue(row.last))
      .filter((date): date is Date => date !== null)
      .reduce<Date | null>(
        (latest, date) => (!latest || date > latest ? date : latest),
        null,
      );
    const failed = count('failed');
    const lastFailure = failed
      ? await this.db()
          .query.selectFrom('connectionWebhookEvents')
          .select(['lastError'])
          .where('connectionId', '=', id)
          .where('state', '=', 'failed')
          .orderBy('receivedAt', 'desc')
          .limit(1)
          .executeTakeFirst<Row>()
      : undefined;
    return {
      lastReceivedAt,
      pending: count('pending'),
      failed,
      lastError:
        typeof lastFailure?.lastError === 'string'
          ? lastFailure.lastError
          : null,
    };
  }

  private async row(id: string): Promise<Row | undefined> {
    return this.db()
      .query.selectFrom('connections')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst<Row>();
  }

  private sealOptions(integration: string, id: string) {
    return { purpose: secretPurpose(integration), aad: [id] };
  }

  private unseal(row: Row): Record<string, string> {
    const sealed = row.secrets;
    if (sealed === null || sealed === undefined || sealed === '') return {};
    if (!this.canSeal)
      throw new ConnectionsError(
        'SECRET_UNAVAILABLE',
        'The secrets service has no keys configured, so the connection secrets cannot be opened.',
      );
    try {
      const plaintext = this.options.secrets.open(
        stringValue(sealed),
        this.sealOptions(stringValue(row.platform), stringValue(row.id)),
      );
      return jsonValue<Record<string, string>>(plaintext) ?? {};
    } catch (error) {
      throw new ConnectionsError(
        'SECRET_UNAVAILABLE',
        `The secrets of connection ${stringValue(row.id)} cannot be opened: ${errorMessage(error)}`,
      );
    }
  }

  private seal(
    integration: string,
    id: string,
    secrets: Readonly<Record<string, string>>,
  ): string | null {
    if (Object.keys(secrets).length === 0) return null;
    if (!this.canSeal)
      throw new ConnectionsError(
        'SECRETS_NOT_CONFIGURED',
        'The secrets service has no keys configured: set SECRETS_KEYS before saving connection secrets.',
      );
    return this.options.secrets.seal(
      JSON.stringify(secrets),
      this.sealOptions(integration, id),
    );
  }

  // Writing

  private integrationOf(id: string): IntegrationDefinition {
    const integration = this.options.integrations.get(id);
    if (!integration)
      throw new ConnectionsError(
        'UNKNOWN_INTEGRATION',
        `No connection integration "${id}" is registered.`,
        { integration: id },
      );
    return integration;
  }

  private validSettings(
    integration: IntegrationDefinition,
    settings: Readonly<Record<string, unknown>> | undefined,
  ): Record<string, unknown> {
    const value = { ...settings };
    if (!integration.settingsSchema) return value;
    const result = integration.settingsSchema.safeParse(value);
    if (!result.success)
      throw new ConnectionsError(
        'INVALID_SETTINGS',
        `The settings are not valid for ${integration.id}.`,
        {
          issues: result.error.issues.map((issue) => ({
            path: issue.path.map(String).join('.'),
            message: issue.message,
          })),
        },
      );
    return result.data;
  }

  private validCapabilities(
    integration: IntegrationDefinition,
    capabilities: readonly string[],
  ): string[] {
    const declared = (integration.capabilities ?? []).map(
      (capability) => capability.id,
    );
    for (const id of capabilities)
      if (!declared.includes(id))
        throw new ConnectionsError(
          'UNKNOWN_CAPABILITY',
          `${integration.id} has no capability "${id}".`,
          { capability: id },
        );
    // Kept in the order the integration declares them, once each.
    return declared.filter((id) => capabilities.includes(id));
  }

  private mergeSecrets(
    integration: IntegrationDefinition,
    current: Readonly<Record<string, string>>,
    changes: Readonly<Record<string, string | null>> | undefined,
  ): Record<string, string> {
    const next: Record<string, string> = { ...current };
    for (const [field, value] of Object.entries(changes ?? {})) {
      if (!integration.secretFields.includes(field))
        throw new ConnectionsError(
          'UNKNOWN_SECRET_FIELD',
          `${integration.id} has no secret field "${field}".`,
          { field },
        );
      if (value === null || value === '') delete next[field];
      else next[field] = value;
    }
    return next;
  }

  public async create(input: ConnectionInput): Promise<ConnectionRecord> {
    const integration = this.integrationOf(input.integration);
    const id = input.id ?? randomUUID();
    const settings = this.validSettings(integration, input.settings);
    const secrets = this.mergeSecrets(integration, {}, input.secrets);
    const capabilities =
      input.capabilities === undefined
        ? null
        : this.validCapabilities(integration, input.capabilities);
    const now = this.now();
    try {
      await this.db()
        .query.insertInto('connections')
        .values({
          id,
          platform: integration.id,
          name: input.name ?? integration.id,
          enabled: input.enabled ?? false,
          settings: jsonText(settings),
          secrets: this.seal(integration.id, id, secrets),
          identity: null,
          capabilities: capabilities === null ? null : jsonText(capabilities),
          capabilityChecks: null,
          state: 'off',
          lastError: null,
          checkedAt: null,
          failures: 0,
          pausedUntil: null,
          createdAt: now,
          updatedAt: now,
        })
        .execute();
    } catch (error) {
      if (isUniqueConstraintViolation(error))
        throw new ConnectionsError(
          'CONNECTION_ALREADY_EXISTS',
          `A connection with id ${id} already exists.`,
        );
      throw error;
    }
    this.emit({ id, integration: integration.id, type: 'created' });
    await this.restart(id);
    return this.require(id);
  }

  public async update(
    id: string,
    input: Partial<Omit<ConnectionInput, 'integration' | 'id'>>,
  ): Promise<ConnectionRecord> {
    const row = await this.row(id);
    if (!row) throw this.notFound(id);
    const record = this.toRecord(row);
    const integration = this.integrationOf(record.integration);
    const changes: Row = { updatedAt: this.now() };
    let reconfigured = false;
    if (input.name !== undefined) changes.name = input.name;
    if (input.settings !== undefined) {
      changes.settings = jsonText(
        this.validSettings(integration, input.settings),
      );
      reconfigured = true;
    }
    if (input.secrets !== undefined && Object.keys(input.secrets).length > 0) {
      const current = this.unseal(row);
      const next = this.mergeSecrets(integration, current, input.secrets);
      changes.secrets = this.seal(integration.id, id, next);
      reconfigured = true;
    }
    if (input.capabilities !== undefined) {
      const next = this.validCapabilities(integration, input.capabilities);
      if (next.join() !== record.capabilities.join()) {
        changes.capabilities = jsonText(next);
        // What the last test found was for other capabilities.
        changes.capabilityChecks = null;
        reconfigured = true;
      }
    }
    if (input.enabled !== undefined && input.enabled !== record.enabled) {
      changes.enabled = input.enabled;
      reconfigured = true;
      if (!input.enabled) changes.state = 'off';
    }
    // New credentials or settings, or switching it on, deserve a fresh try rather than the old pause.
    if (reconfigured) {
      changes.failures = 0;
      changes.pausedUntil = null;
    }
    await this.db()
      .query.updateTable('connections')
      .set(changes)
      .where('id', '=', id)
      .execute();
    this.emit({ id, integration: integration.id, type: 'updated' });
    if (reconfigured) await this.restart(id);
    return this.require(id);
  }

  public async remove(id: string): Promise<boolean> {
    const record = await this.get(id);
    if (!record) return false;
    await this.stopOne(id, record.integration);
    await this.db().transaction(async (trx) => {
      await trx.query
        .deleteFrom('connectionWebhookEvents')
        .where('connectionId', '=', id)
        .execute();
      await trx.query
        .deleteFrom('connectionRuns')
        .where('connectionId', '=', id)
        .execute();
      await trx.query.deleteFrom('connections').where('id', '=', id).execute();
    });
    this.emit({ id, integration: record.integration, type: 'deleted' });
    return true;
  }

  /** The stored row as it is, for putting a connection back after a change the configuration refused. */
  public async snapshot(id: string): Promise<Row | undefined> {
    const row = await this.row(id);
    return row ? { ...row } : undefined;
  }

  /**
   * Puts a connection back as `snapshot` read it: removes one that did not exist then, and writes back the columns of
   * one that did, recreating it when it was removed meanwhile.
   */
  public async restore(id: string, snapshot: Row | undefined): Promise<void> {
    if (!snapshot) {
      await this.remove(id);
      return;
    }
    const columns = Object.fromEntries(
      Object.entries(snapshot).filter(([column]) => column !== 'id'),
    );
    const updated = await this.db()
      .query.updateTable('connections')
      .set(columns)
      .where('id', '=', id)
      .execute();
    if ((updated.updatedCount ?? 0) === 0)
      await this.db()
        .query.insertInto('connections')
        .values({ ...snapshot, id })
        .execute();
    const integration = stringValue(snapshot.platform);
    this.emit({ id, integration, type: 'updated' });
    await this.restart(id);
  }

  private async require(id: string): Promise<ConnectionRecord> {
    const record = await this.get(id);
    if (!record) throw this.notFound(id);
    return record;
  }

  private notFound(id: string): ConnectionsError {
    return new ConnectionsError(
      'CONNECTION_NOT_FOUND',
      `Connection ${id} was not found.`,
      { id },
    );
  }

  public onChange(listener: (change: ConnectionChange) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(change: ConnectionChange): void {
    for (const listener of this.listeners) {
      try {
        listener(change);
      } catch (error) {
        this.options.logger?.warn('A connections change listener failed.', {
          error: errorMessage(error),
        });
      }
    }
  }

  // Runs

  public async test(id: string): Promise<ConnectionRunOutcome> {
    const record = await this.get(id);
    if (record && !this.options.integrations.get(record.integration)?.test)
      throw new ConnectionsError(
        'TEST_NOT_SUPPORTED',
        `${record.integration} connections have nothing to test.`,
      );
    return this.record(id, 'test', { manual: true }, async () => undefined);
  }

  public async run(
    id: string,
    kind: ConnectionRunKind,
    work: (connection: OpenConnection) => Promise<ConnectionRunResult | void>,
  ): Promise<ConnectionRunOutcome> {
    return this.record(id, kind, { manual: false }, work);
  }

  private async insertRun(
    id: string,
    kind: string,
    state: ConnectionRunRecord['state'],
    error: string | null = null,
  ): Promise<string> {
    const runId = randomUUID();
    const now = this.now();
    await this.db()
      .query.insertInto('connectionRuns')
      .values({
        id: runId,
        connectionId: id,
        kind,
        state,
        startedAt: now,
        finishedAt: state === 'running' ? null : now,
        error,
        counts: null,
      })
      .execute();
    return runId;
  }

  private async skip(
    id: string,
    kind: string,
    reason: string,
  ): Promise<ConnectionRunOutcome> {
    const runId = await this.insertRun(id, kind, 'skipped', reason);
    return { state: 'skipped', runId, error: reason };
  }

  /** Whether another process has a run of this connection under way. */
  private async runningElsewhere(id: string): Promise<boolean> {
    const since = new Date(this.now().getTime() - STALE_RUN_MS);
    const running = await this.db()
      .query.selectFrom('connectionRuns')
      .select('id')
      .where('connectionId', '=', id)
      .where('state', '=', 'running')
      .where('startedAt', '>', since)
      .executeTakeFirst<Row>();
    return Boolean(running);
  }

  private async record(
    id: string,
    kind: string,
    { manual }: { readonly manual: boolean },
    work: (connection: OpenConnection) => Promise<ConnectionRunResult | void>,
  ): Promise<ConnectionRunOutcome> {
    const row = await this.row(id);
    if (!row) throw this.notFound(id);
    const record = this.toRecord(row);
    const integration = this.integrationOf(record.integration);
    // A test is asked for by a person and runs on a disabled or paused connection; a scheduled run does not.
    if (!manual && !record.enabled) return this.skip(id, kind, 'DISABLED');
    if (
      !manual &&
      record.pausedUntil &&
      record.pausedUntil.getTime() > this.now().getTime()
    )
      return this.skip(id, kind, 'PAUSED');
    if (this.inFlight.has(id) || (await this.runningElsewhere(id)))
      return this.skip(id, kind, 'BUSY');

    this.inFlight.add(id);
    let runId: string | undefined;
    try {
      runId = await this.insertRun(id, kind, 'running');
      let result: ConnectionRunResult | void;
      let identity: Readonly<Record<string, unknown>>;
      let checks: Readonly<Record<string, ConnectionCapabilityCheck>> | null =
        record.capabilityChecks;
      try {
        const connection: OpenConnection = {
          ...record,
          secrets: this.unseal(row),
        };
        // The credential check before every run; for a test it is the whole run.
        identity = integration.test
          ? (await integration.test(connection)).identity
          : (record.identity ?? {});
        // A person's test also checks what each switched-on capability needs; a scheduled run does not pay for it.
        if (manual)
          checks = await this.checkCapabilities(integration, {
            ...connection,
            identity,
          });
        result = await work({ ...connection, identity });
      } catch (error) {
        const message = errorMessage(error);
        await this.finishRun(runId, 'failed', message, null);
        await this.failed(record, message, manual);
        return { state: 'failed', runId, error: message };
      }
      await this.finishRun(runId, 'succeeded', null, result?.counts ?? null);
      await this.db()
        .query.updateTable('connections')
        .set({
          identity: jsonText(identity),
          capabilityChecks: jsonText(checks),
          state: 'ok',
          lastError: null,
          checkedAt: this.now(),
          failures: 0,
          pausedUntil: null,
        })
        .where('id', '=', id)
        .execute();
      return { state: 'succeeded', runId };
    } finally {
      this.inFlight.delete(id);
    }
  }

  private async checkCapabilities(
    integration: IntegrationDefinition,
    connection: OpenConnection,
  ): Promise<Readonly<Record<string, ConnectionCapabilityCheck>> | null> {
    if (!integration.checkCapabilities || connection.capabilities.length === 0)
      return null;
    try {
      return await integration.checkCapabilities(
        connection,
        connection.capabilities,
      );
    } catch (error) {
      this.options.logger?.warn(
        `Could not check the capabilities of connection ${connection.id}.`,
        { error: errorMessage(error) },
      );
      return Object.fromEntries(
        connection.capabilities.map((id) => [id, { state: 'unverified' }]),
      );
    }
  }

  private async finishRun(
    runId: string,
    state: 'succeeded' | 'failed',
    error: string | null,
    counts: Readonly<Record<string, number>> | null,
  ): Promise<void> {
    await this.db()
      .query.updateTable('connectionRuns')
      .set({
        state,
        error,
        counts: jsonText(counts),
        finishedAt: this.now(),
      })
      .where('id', '=', runId)
      .execute();
  }

  /** A failed test shows its error; only failed scheduled runs count towards the pause. */
  private async failed(
    record: ConnectionRecord,
    message: string,
    manual: boolean,
  ): Promise<void> {
    const changes: Row = {
      state: 'error',
      lastError: message,
      checkedAt: this.now(),
    };
    if (!manual) {
      const failures = record.failures + 1;
      changes.failures = failures;
      changes.pausedUntil = new Date(
        this.now().getTime() + backoffMs(failures),
      );
    }
    await this.db()
      .query.updateTable('connections')
      .set(changes)
      .where('id', '=', record.id)
      .execute();
  }

  // Long-lived integration connections

  /** Starts every enabled connection whose integration holds a long-lived connection. */
  public async startAll(): Promise<void> {
    this.lifecycleActive = true;
    for (const record of await this.list()) {
      if (record.enabled) await this.startOne(record.id);
    }
  }

  public async stopAll(): Promise<void> {
    this.lifecycleActive = false;
    const ids = [...this.started];
    for (const id of ids) {
      const record = await this.get(id).catch(() => undefined);
      await this.stopOne(id, record?.integration);
    }
  }

  private async restart(id: string): Promise<void> {
    if (!this.lifecycleActive) return;
    const record = await this.get(id);
    await this.stopOne(id, record?.integration);
    if (record?.enabled) await this.startOne(id);
  }

  private async startOne(id: string): Promise<void> {
    const record = await this.get(id);
    if (!record) return;
    const integration = this.options.integrations.get(record.integration);
    if (!integration?.start) return;
    try {
      const connection = await this.open(id);
      if (!connection) return;
      await integration.start(connection);
      this.started.add(id);
    } catch (error) {
      const message = errorMessage(error);
      this.options.logger?.warn('A connection failed to start.', {
        connectionId: id,
        integration: record.integration,
        error: message,
      });
      await this.db()
        .query.updateTable('connections')
        .set({ state: 'error', lastError: message, checkedAt: this.now() })
        .where('id', '=', id)
        .execute();
    }
  }

  private async stopOne(id: string, integrationId?: string): Promise<void> {
    if (!this.started.delete(id)) return;
    const integration = integrationId
      ? this.options.integrations.get(integrationId)
      : undefined;
    try {
      await integration?.stop?.(id);
    } catch (error) {
      this.options.logger?.warn('A connection failed to stop.', {
        connectionId: id,
        error: errorMessage(error),
      });
    }
  }

  // Webhook inbox

  /** Verifies a webhook request with its integration and stores it; a redelivery is stored once. */
  public async receive(
    connectionId: string,
    request: IncomingWebhook,
  ): Promise<WebhookReceipt> {
    const row = await this.row(connectionId);
    if (!row || !boolValue(row.enabled)) throw this.notFound(connectionId);
    const record = this.toRecord(row);
    const integration = this.options.integrations.get(record.integration);
    if (!integration?.webhook)
      throw new ConnectionsError(
        'WEBHOOK_NOT_SUPPORTED',
        `${record.integration} connections take no webhooks.`,
      );
    const connection: OpenConnection = { ...record, secrets: this.unseal(row) };
    let acceptance;
    try {
      acceptance = await integration.webhook.verify(request, connection);
    } catch (error) {
      throw new ConnectionsError('WEBHOOK_REFUSED', errorMessage(error));
    }
    if (acceptance.skip)
      return {
        stored: false,
        duplicate: false,
        eventId: null,
        respond: acceptance.respond,
      };
    const externalId = acceptance.externalId ?? null;
    if (externalId !== null) {
      const existing = await this.findEvent(connectionId, externalId);
      if (existing)
        return {
          stored: false,
          duplicate: true,
          eventId: existing,
          respond: acceptance.respond,
        };
    }
    const eventId = randomUUID();
    const now = this.now();
    try {
      await this.db()
        .query.insertInto('connectionWebhookEvents')
        .values({
          id: eventId,
          connectionId,
          externalId,
          headers: jsonText(request.headers),
          body: request.body,
          state: 'pending',
          attempts: 0,
          nextAttemptAt: now,
          claimedUntil: null,
          lastError: null,
          receivedAt: now,
          handledAt: null,
        })
        .execute();
    } catch (error) {
      // Two deliveries of one event at once: the other one stored it.
      if (externalId !== null && isUniqueConstraintViolation(error))
        return {
          stored: false,
          duplicate: true,
          eventId: await this.findEvent(connectionId, externalId),
          respond: acceptance.respond,
        };
      throw error;
    }
    return {
      stored: true,
      duplicate: false,
      eventId,
      respond: acceptance.respond,
    };
  }

  private async findEvent(
    connectionId: string,
    externalId: string,
  ): Promise<string | null> {
    const row = await this.db()
      .query.selectFrom('connectionWebhookEvents')
      .select('id')
      .where('connectionId', '=', connectionId)
      .where('externalId', '=', externalId)
      .executeTakeFirst<Row>();
    return row ? stringValue(row.id) : null;
  }

  /** Hands due inbox events to their integrations, retrying failures with backoff until the last step. */
  public async drain(): Promise<DrainResult> {
    const result = { handled: 0, failed: 0, retried: 0 };
    const now = this.now();
    const due = await this.db()
      .query.selectFrom('connectionWebhookEvents')
      .selectAll()
      .where('state', '=', 'pending')
      .where((eb) =>
        eb.and([
          eb.or([
            eb('nextAttemptAt', 'is', null),
            eb('nextAttemptAt', '<=', now),
          ]),
          eb.or([eb('claimedUntil', 'is', null), eb('claimedUntil', '<', now)]),
        ]),
      )
      .orderBy('receivedAt')
      .limit(DRAIN_BATCH)
      .execute<Row>();
    for (const row of due) {
      const outcome = await this.handleEvent(row);
      if (outcome) result[outcome] += 1;
    }
    return result;
  }

  private async claim(row: Row): Promise<boolean> {
    const now = this.now();
    const claimed = await this.db()
      .query.updateTable('connectionWebhookEvents')
      .set({ claimedUntil: new Date(now.getTime() + CLAIM_MS) })
      .where('id', '=', stringValue(row.id))
      .where('state', '=', 'pending')
      .where((eb) =>
        eb.or([eb('claimedUntil', 'is', null), eb('claimedUntil', '<', now)]),
      )
      .execute();
    return (claimed.updatedCount ?? 0) > 0;
  }

  private async handleEvent(
    row: Row,
  ): Promise<'handled' | 'failed' | 'retried' | null> {
    if (!(await this.claim(row))) return null;
    const event = toEvent(row);
    const update = (changes: Row) =>
      this.db()
        .query.updateTable('connectionWebhookEvents')
        .set({ claimedUntil: null, ...changes })
        .where('id', '=', event.id)
        .execute();
    const connectionRow = await this.row(event.connectionId);
    const integration = connectionRow
      ? this.options.integrations.get(stringValue(connectionRow.platform))
      : undefined;
    // A disabled connection, or an integration not registered in this process, keeps its events for later.
    if (
      !connectionRow ||
      !boolValue(connectionRow.enabled) ||
      !integration?.webhook
    ) {
      await update({
        nextAttemptAt: new Date(this.now().getTime() + backoffMs(1)),
      });
      return null;
    }
    const attempts = event.attempts + 1;
    try {
      const connection: OpenConnection = {
        ...this.toRecord(connectionRow),
        secrets: this.unseal(connectionRow),
      };
      await integration.webhook.handle({ ...event, attempts }, connection);
    } catch (error) {
      const message = errorMessage(error);
      if (attempts >= MAX_WEBHOOK_ATTEMPTS) {
        await update({ state: 'failed', attempts, lastError: message });
        return 'failed';
      }
      await update({
        attempts,
        lastError: message,
        nextAttemptAt: new Date(this.now().getTime() + backoffMs(attempts)),
      });
      return 'retried';
    }
    await update({
      state: 'handled',
      attempts,
      lastError: null,
      handledAt: this.now(),
    });
    return 'handled';
  }

  /** Removes runs and handled inbox events older than the retention period. */
  public async prune(): Promise<void> {
    const cutoff = new Date(
      this.now().getTime() - RETENTION_DAYS * 24 * 60 * minutes(1),
    );
    await this.db()
      .query.deleteFrom('connectionRuns')
      .where('startedAt', '<', cutoff)
      .execute();
    await this.db()
      .query.deleteFrom('connectionWebhookEvents')
      .where('state', '=', 'handled')
      .where('handledAt', '<', cutoff)
      .execute();
  }
}
