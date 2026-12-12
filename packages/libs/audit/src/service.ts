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
  /** The failure's machine-readable code, such as `EACCES`. */
  readonly code?: string;
  /** Events dropped since the previous warning. */
  readonly dropped?: number;
}

type Report = (
  message: string,
  destination?: string,
  details?: AuditReportDetails,
) => void;

interface Destination {
  readonly name: string;
  readonly transport: AuditTransport;
  readonly pending: Map<AbortController, Promise<void>>;
  dropped: number;
  droppedReportedAt?: number;
}

const deliveryTimeout = 1_000;
const maxPendingPerDestination = 64;
const overflowReportInterval = 60_000;

function errorCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const code: unknown = Reflect.get(error, 'code');
  if (typeof code === 'string' || typeof code === 'number') return String(code);
  const name: unknown = Reflect.get(error, 'name');
  return typeof name === 'string' && name !== 'Error' ? name : undefined;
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
        const { driver, options = {} } = definition;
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
            dropped: 0,
          });
        } catch {
          throw new Error(
            `Invalid configuration for audit destination "${name}" (driver "${driver}").`,
          );
        }
      }
    } catch (error) {
      await this.close();
      throw error;
    }
    await this.fileDriver.prepare();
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
      this.destinations.map(async ({ name, transport, pending }) => {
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
      }),
    );
    this.destinations.length = 0;
  }

  private async deliver(
    destination: Destination,
    event: AuditEvent,
  ): Promise<void> {
    const { transport, pending, name } = destination;
    if (pending.size >= maxPendingPerDestination) {
      destination.dropped += 1;
      const now = Date.now();
      // One warning per interval, carrying the count, so a stalled destination cannot flood the log.
      if (
        destination.droppedReportedAt === undefined ||
        now - destination.droppedReportedAt >= overflowReportInterval
      ) {
        this.report(
          'Audit destination has too many pending writes; events were dropped.',
          name,
          { level: 'warn', dropped: destination.dropped },
        );
        destination.droppedReportedAt = now;
        destination.dropped = 0;
      }
      return;
    }
    const controller = new AbortController();
    const write = Promise.resolve()
      .then(() =>
        transport.write(structuredClone(event), { signal: controller.signal }),
      )
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          this.report('Could not write audit event.', name, {
            code: errorCode(error),
          });
      })
      .finally(() => pending.delete(controller));
    pending.set(controller, write);
    await this.withDeadline(write, () => {
      controller.abort();
      this.report('Audit destination write timed out.', name);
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
