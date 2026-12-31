import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { Context } from 'hono';

import {
  auditDefaults,
  isAuditName,
  validateAuditConfig,
  type AuditConfig,
} from './config.js';
import { createFileAuditDriver } from './file-transport.js';
import type { AuditActor, AuditEvent } from './index.js';

export interface AuditTransportContext {
  readonly name: string;
  readonly paths: { readonly storageDir: string };
  /** Report a destination warning without including event contents. */
  readonly report?: (message: string) => void;
}

export interface AuditTransport {
  /** Honor cancellation and settle the write when it is finished. */
  write(
    event: AuditEvent,
    options: { readonly signal: AbortSignal },
  ): void | Promise<void>;
  close?(): void | Promise<void>;
}

export interface AuditTransportDriver {
  readonly name: string;
  createTransport(
    options: Readonly<Record<string, unknown>>,
    context: AuditTransportContext,
  ): AuditTransport;
}

/** Classify a session already selected by the authentication middleware. */
export type AuditActorResolver = (context: Context) => AuditActor | undefined;

export interface AuditService {
  registerDriver(driver: AuditTransportDriver): void;
  registerActorResolver(resolver: AuditActorResolver): void;
}

export const auditServiceToken: ServiceToken<AuditService> =
  createServiceToken<AuditService>('@nocobase/audit');

/** Facts about a delivery problem; never the event or a credential. */
export interface AuditReportDetails {
  readonly level?: 'error' | 'warn';
  /** The latest failure's machine-readable code, such as `EACCES`, or `UNKNOWN`. */
  readonly code?: string;
  /** Events dropped since the previous warning. */
  readonly dropped?: number;
  /** Writes that failed since the previous report. */
  readonly failed?: number;
}

type Report = (
  message: string,
  destination?: string,
  details?: AuditReportDetails,
) => void;

/** Repeated problems of one kind at one destination, reported at most once per interval with their count. */
interface Occurrences {
  count: number;
  code?: string;
  reportedAt?: number;
  timer?: ReturnType<typeof setTimeout>;
}

interface Destination {
  readonly name: string;
  readonly transport: AuditTransport;
  readonly pending: Map<AbortController, Promise<void>>;
  readonly dropped: Occurrences;
  readonly failed: Occurrences;
}

const deliveryTimeout = 1_000;
const maxPendingPerDestination = 64;
const reportInterval = 60_000;
const machineCode = /^(?:[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*|\d+)$/u;

/** A driver's error code only when it has the shape of a machine code; never its message or other text. */
function errorCode(error: unknown): string {
  const code: unknown =
    error && typeof error === 'object'
      ? (error as { readonly code?: unknown }).code
      : undefined;
  const text =
    typeof code === 'number' && Number.isInteger(code) ? String(code) : code;
  return typeof text === 'string' && text.length <= 32 && machineCode.test(text)
    ? text
    : 'UNKNOWN';
}

export class AuditCoordinator implements AuditService {
  private readonly fileDriver = createFileAuditDriver();
  private readonly drivers = new Map<string, AuditTransportDriver>([
    [this.fileDriver.name, this.fileDriver],
  ]);
  private readonly actorResolvers: AuditActorResolver[] = [];
  private readonly destinations: Destination[] = [];
  private started = false;
  private closed = false;

  constructor(private readonly report: Report) {}

  registerDriver(driver: AuditTransportDriver): void {
    if (this.started)
      throw new Error('Register audit drivers before routes are installed.');
    if (
      !isAuditName(driver.name) ||
      typeof driver.createTransport !== 'function'
    )
      throw new Error('An audit driver requires a valid name and a factory.');
    if (this.drivers.has(driver.name))
      throw new Error(`Audit driver "${driver.name}" is already registered.`);
    this.drivers.set(driver.name, driver);
  }

  registerActorResolver(resolver: AuditActorResolver): void {
    this.actorResolvers.push(resolver);
  }

  resolveActor(context: Context): AuditActor | undefined {
    for (const resolve of this.actorResolvers) {
      const actor = resolve(context);
      if (actor) return actor;
    }
    return undefined;
  }

  async start(
    config: AuditConfig | undefined,
    paths: AuditTransportContext['paths'],
  ): Promise<boolean> {
    this.started = true;
    if (config === undefined) return false;
    validateAuditConfig(config, (path, message) => {
      throw new Error(`audit${path ? `.${path}` : ''} ${message}`);
    });
    if (!(config.enabled ?? auditDefaults.enabled)) return false;
    const definitions = Object.entries(config.transports ?? {});
    for (const [name, definition] of definitions) {
      if (!this.drivers.has(definition.driver))
        throw new Error(
          `Audit destination "${name}" uses unregistered driver "${definition.driver}".`,
        );
    }
    try {
      for (const [name, definition] of definitions) {
        const { driver, options: configured = {} } = definition;
        const options =
          driver === this.fileDriver.name &&
          configured.retentionDays === undefined
            ? {
                ...configured,
                retentionDays:
                  config.retentionDays ?? auditDefaults.retentionDays,
              }
            : configured;
        try {
          const transport = this.drivers.get(driver)!.createTransport(options, {
            name,
            paths,
            report: (message) => this.report(message, name),
          });
          if (!transport || typeof transport.write !== 'function')
            throw new Error();
          this.destinations.push({
            name,
            transport,
            pending: new Map(),
            dropped: { count: 0 },
            failed: { count: 0 },
          });
        } catch {
          throw new Error(
            `Invalid configuration for audit destination "${name}" (driver "${driver}").`,
          );
        }
      }
      await this.fileDriver.prepare();
    } catch (error) {
      await this.close();
      throw error;
    }

    return this.destinations.length > 0;
  }

  async record(event: AuditEvent): Promise<void> {
    if (this.closed) return;
    await Promise.all(
      this.destinations.map((destination) => this.deliver(destination, event)),
    );
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    await Promise.all(
      this.destinations.map(async (destination) => {
        const { name, transport, pending } = destination;
        for (const controller of pending.keys()) controller.abort();
        await this.withDeadline(Promise.allSettled(pending.values()), () =>
          this.report('Audit writes did not settle during shutdown.', name),
        );
        await this.withDeadline(
          Promise.resolve()
            .then(() => transport.close?.())
            .catch(() => {
              this.report('Could not close audit destination.', name);
            }),
          () => this.report('Audit destination shutdown timed out.', name),
        );
        // Report what the last interval held back, so no count is lost at shutdown.
        this.flushDropped(destination);
        this.flushFailed(destination);
      }),
    );
    this.destinations.length = 0;
  }

  private async deliver(
    destination: Destination,
    event: AuditEvent,
  ): Promise<void> {
    const { transport, pending } = destination;
    if (pending.size >= maxPendingPerDestination) {
      this.occur(destination.dropped, () => this.flushDropped(destination));
      return;
    }
    const controller = new AbortController();
    const write = Promise.resolve()
      .then(() =>
        transport.write(structuredClone(event), { signal: controller.signal }),
      )
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          this.occur(
            destination.failed,
            () => this.flushFailed(destination),
            errorCode(error),
          );
      })
      .finally(() => pending.delete(controller));
    pending.set(controller, write);
    await this.withDeadline(write, () => {
      controller.abort();
      this.occur(
        destination.failed,
        () => this.flushFailed(destination),
        'TIMEOUT',
      );
    });
  }

  /** Count an occurrence; report at once when the interval has passed, otherwise when it ends. */
  private occur(
    occurrences: Occurrences,
    flush: () => void,
    code?: string,
  ): void {
    occurrences.count += 1;
    if (code) occurrences.code = code;
    const now = Date.now();
    const since =
      occurrences.reportedAt === undefined
        ? reportInterval
        : now - occurrences.reportedAt;
    if (since >= reportInterval) flush();
    else if (!occurrences.timer && !this.closed) {
      occurrences.timer = setTimeout(flush, reportInterval - since);
      occurrences.timer.unref?.();
    }
  }

  private take(occurrences: Occurrences): Occurrences | undefined {
    clearTimeout(occurrences.timer);
    occurrences.timer = undefined;
    if (occurrences.count === 0) return undefined;
    const taken = { ...occurrences };
    occurrences.count = 0;
    occurrences.code = undefined;
    occurrences.reportedAt = Date.now();
    return taken;
  }

  private flushDropped(destination: Destination): void {
    const taken = this.take(destination.dropped);
    if (taken)
      this.report(
        'Audit destination has too many pending writes; events were dropped.',
        destination.name,
        { level: 'warn', dropped: taken.count },
      );
  }

  private flushFailed(destination: Destination): void {
    const taken = this.take(destination.failed);
    if (taken)
      this.report('Could not write audit event.', destination.name, {
        code: taken.code,
        failed: taken.count,
      });
  }

  private async withDeadline(
    operation: Promise<unknown>,
    onTimeout: () => void,
  ): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        operation,
        new Promise<void>((resolve) => {
          timer = setTimeout(() => {
            resolve();
            onTimeout();
          }, deliveryTimeout);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
}
