import { randomUUID } from 'node:crypto';

import {
  summarizeConfigNodes,
  type AppConfigAccessor,
  type ConfigChangeNotifier,
  type ConfigClusterStatus,
  type ConfigNodeStatus,
  type ConfigNodeStatusReader,
  type ConfigRestartScope,
  type RestartOrchestrator,
} from '@nocobase/app-server/config';
import type { DatabaseConnection } from '@nocobase/db';

export const configNodesTable: string = 'configNodes';
export const heartbeatIntervalMs: number = 60_000;
/** A node row without a heartbeat for this long is deleted. */
export const nodeRetentionMs: number = 24 * 60 * 60_000;

type Config = AppConfigAccessor &
  Required<
    Pick<
      AppConfigAccessor,
      'items' | 'revisions' | 'status' | 'recordAudit' | 'setRuntimeHooks'
    >
  >;

interface Row {
  readonly nodeId: string;
  readonly storeRevision: string;
  readonly deploymentRevision: string;
  readonly envRevision: string;
  readonly pendingRestart: readonly string[] | null;
  readonly pendingRestartAll: readonly string[] | null;
  readonly shadowed: readonly string[] | null;
  readonly errors: ConfigNodeStatus['errors'] | null;
  readonly startedAt: string | Date;
  readonly reconciledAt: string | Date;
  readonly heartbeatAt: string | Date;
}

/** Reads `configMeta` and `configNodes` directly, without a running instance. */
export function createNodeStatusReader(
  connection: () => DatabaseConnection,
): ConfigNodeStatusReader {
  return {
    async storeRevision() {
      const meta = await connection()
        .query.selectFrom('configMeta')
        .select(['revision'])
        .where('id', '=', 'store')
        .executeTakeFirst<{ revision: number }>();
      return String(meta?.revision ?? 0);
    },
    async nodes() {
      const rows = await connection()
        .query.selectFrom(configNodesTable)
        .selectAll()
        .execute<Row>();
      return rows.map((row): ConfigNodeStatus => ({
        nodeId: row.nodeId,
        storeRevision: row.storeRevision,
        deploymentRevision: row.deploymentRevision,
        envRevision: row.envRevision,
        pendingRestart: row.pendingRestart ?? [],
        pendingRestartAll: row.pendingRestartAll ?? [],
        shadowed: row.shadowed ?? [],
        errors: row.errors ?? [],
        startedAt: isoTime(row.startedAt),
        reconciledAt: isoTime(row.reconciledAt),
        heartbeatAt: isoTime(row.heartbeatAt),
      }));
    },
  };
}

export class ConfigRestartError extends Error {
  public constructor(
    public readonly code:
      'CONFIG_RESTART_UNAVAILABLE' | 'CONFIG_RESTART_NOT_NEEDED',
    message: string,
  ) {
    super(message);
    this.name = 'ConfigRestartError';
  }
}

export interface ConfigSyncOptions {
  readonly config: Config;
  readonly connection: () => DatabaseConnection;
  readonly notifier: () => ConfigChangeNotifier;
  readonly orchestrator: () => RestartOrchestrator | undefined;
  readonly nodeId?: string;
  /** `0` turns the revision poll off. */
  readonly pollIntervalMs: number;
  readonly logger?: {
    warn(message: string): void;
    debug(object: object, message: string): void;
  };
}

/**
 * Keeps this instance in step with the shared configuration store: it announces its own writes, reconciles after
 * another instance's announcement or a changed revision at the poll, and records its state in `configNodes`.
 */
export class ConfigSyncService {
  public readonly nodeId: string;
  private readonly startedAt = new Date().toISOString();
  private reconciledAt = this.startedAt;
  /** The store, deployment and environment revisions this node's row last recorded. */
  private recordedRevisions?: string;
  private readonly reader: ConfigNodeStatusReader;
  private timers: ReturnType<typeof setInterval>[] = [];
  private unsubscribe?: () => void;
  private reconciling = false;
  private stopped = false;

  public constructor(private readonly options: ConfigSyncOptions) {
    this.nodeId = options.nodeId ?? randomUUID();
    this.reader = createNodeStatusReader(options.connection);
  }

  public async start(): Promise<void> {
    this.options.config.setRuntimeHooks({
      afterUpdate: (event) => this.afterUpdate(event),
      afterReload: () => this.afterReload(),
    });
    await this.record();
    this.unsubscribe = this.options.notifier().subscribe(async (event) => {
      // An event never carries values; it only says that another instance wrote.
      if (event.nodeId === this.nodeId) return;
      await this.reconcile('notify');
    });
    const every = (ms: number, run: () => Promise<void>) => {
      const timer = setInterval(() => {
        run().catch(() => undefined);
      }, ms);
      timer.unref();
      this.timers.push(timer);
    };
    if (this.options.pollIntervalMs > 0)
      every(this.options.pollIntervalMs, () => this.poll());
    every(heartbeatIntervalMs, () => this.heartbeat());
  }

  /**
   * Runs after every committed update of this instance's configuration, whoever called it: records the node's new
   * state, and announces a write that changed the store. An update that changed nothing announces nothing.
   */
  public async afterUpdate(event: {
    readonly revision: string;
    readonly changed: readonly string[];
  }): Promise<void> {
    if (this.stopped) return;
    await this.record().catch(() => undefined);
    if (event.changed.length === 0) return;
    await this.options
      .notifier()
      .publish({ revision: event.revision, nodeId: this.nodeId })
      .catch(() => {
        // The other instances still apply the change at their next poll.
        this.options.logger?.warn(
          'Could not announce a configuration change; other instances apply it at their next poll.',
        );
      });
  }

  /** Runs after an external `config.reload()`, such as a Host config publish, so node status reflects new deployment state. */
  public async afterReload(): Promise<void> {
    if (this.stopped || this.reconciling) return;
    this.reconciledAt = new Date().toISOString();
    await this.record().catch(() => undefined);
  }

  /** Reads the store again after another instance's write. A refused snapshot is recorded as this node's errors. */
  public async reconcile(reason: 'notify' | 'poll'): Promise<void> {
    if (this.stopped) return;
    this.reconciling = true;
    try {
      await this.options.config.reload();
    } catch {
      // The configuration keeps its running values and reports the issues through status().errors.
    } finally {
      this.reconciling = false;
    }
    this.reconciledAt = new Date().toISOString();
    this.options.logger?.debug(
      { reason, revision: this.options.config.status().revision },
      'Configuration reconciled',
    );
    await this.record();
  }

  public async status(): Promise<ConfigClusterStatus> {
    const notifier = this.options.notifier();
    return summarizeConfigNodes({
      storeRevision: await this.reader.storeRevision(),
      nodes: await this.reader.nodes(),
      notifier: { adapter: notifier.adapter, sharing: notifier.sharing },
    });
  }

  public async restart(request: {
    readonly scope: ConfigRestartScope;
    readonly force?: boolean;
    readonly actor?: string;
  }): Promise<{
    readonly scope: Exclude<ConfigRestartScope, 'auto'>;
    readonly paths: readonly string[];
  }> {
    const orchestrator = this.options.orchestrator();
    if (!orchestrator)
      throw new ConfigRestartError(
        'CONFIG_RESTART_UNAVAILABLE',
        'No restart orchestrator is registered. Restart the application instances by hand.',
      );
    const status = await this.status();
    const online = status.items.filter((node) => node.online);
    const local = this.options.config.status();
    const restart = new Set([
      ...local.pendingRestart,
      ...online.flatMap((node) => node.pendingRestart),
    ]);
    const restartAll = new Set([
      ...local.pendingRestartAll,
      ...online.flatMap((node) => node.pendingRestartAll),
    ]);
    const paths = [...new Set([...restart, ...restartAll])].sort();
    if (paths.length === 0 && !request.force)
      throw new ConfigRestartError(
        'CONFIG_RESTART_NOT_NEEDED',
        'No instance has settings waiting for a restart. Pass force to restart anyway.',
      );
    const scope =
      request.scope === 'auto'
        ? restartAll.size > 0
          ? 'all'
          : 'rolling'
        : request.scope;
    await this.options.config.recordAudit({
      action: 'restart',
      paths,
      actor: request.actor,
      metadata: { scope, force: request.force === true },
    });
    await orchestrator.restart({
      scope,
      reason: 'Configuration settings are waiting for a restart.',
      paths,
    });
    return { scope, paths };
  }

  public async shutdown(): Promise<void> {
    this.stopped = true;
    for (const timer of this.timers.splice(0)) clearInterval(timer);
    this.unsubscribe?.();
    // A node that stops cleanly leaves no row; an abandoned row ages out as offline and is deleted after a day.
    await this.options
      .connection()
      .query.deleteFrom(configNodesTable)
      .where('nodeId', '=', this.nodeId)
      .execute()
      .catch(() => undefined);
  }

  private async poll(): Promise<void> {
    if (this.stopped) return;
    const revision = await this.reader.storeRevision();
    if (revision !== this.options.config.status().revision)
      await this.reconcile('poll');
    else if (this.revisionKey() !== this.recordedRevisions) await this.record();
  }

  private async heartbeat(): Promise<void> {
    if (this.stopped) return;
    const now = new Date();
    const db = this.options.connection();
    // A row that fell behind this node's configuration is rewritten in full, which also restores a deleted row.
    const updated =
      this.recordedRevisions !== this.revisionKey()
        ? { updatedCount: 0 }
        : await db.query
            .updateTable(configNodesTable)
            .set({ heartbeatAt: now.toISOString() })
            .where('nodeId', '=', this.nodeId)
            .execute();
    if (updated.updatedCount === 0) await this.record();
    await db.query
      .deleteFrom(configNodesTable)
      .where(
        'heartbeatAt',
        '<',
        new Date(now.getTime() - nodeRetentionMs).toISOString(),
      )
      .execute();
  }

  private revisionKey(): string {
    const revisions = this.options.config.revisions();
    return `${revisions.store}:${revisions.deployment}:${revisions.env}`;
  }

  /** Upserts this node's row. Only this node writes it, so an update falling back to an insert cannot race. */
  private async record(): Promise<void> {
    const { config } = this.options;
    const status = config.status();
    const revisions = config.revisions();
    const now = new Date().toISOString();
    const data = {
      storeRevision: revisions.store,
      deploymentRevision: revisions.deployment,
      envRevision: revisions.env,
      pendingRestart: status.pendingRestart,
      pendingRestartAll: status.pendingRestartAll,
      shadowed: config
        .items()
        .filter((item) => item.shadowedBy !== undefined)
        .map((item) => item.path),
      // Only where and why; an issue message can quote a value.
      errors: status.errors.map((issue) => ({
        reason: (issue as { code?: string }).code ?? 'CONFIG_INVALID',
        path: issue.path,
      })),
      reconciledAt: this.reconciledAt,
      heartbeatAt: now,
    };
    const db = this.options.connection();
    const updated = await db.query
      .updateTable(configNodesTable)
      .set(data)
      .where('nodeId', '=', this.nodeId)
      .execute();
    if (updated.updatedCount === 0)
      await db.query
        .insertInto(configNodesTable)
        .values({ nodeId: this.nodeId, startedAt: this.startedAt, ...data })
        .execute();
    this.recordedRevisions = `${revisions.store}:${revisions.deployment}:${revisions.env}`;
  }
}

function isoTime(value: string | Date): string {
  return new Date(value).toISOString();
}
