import { fileURLToPath } from 'node:url';

import {
  createSecretsService,
  type SecretsService,
} from '@nocobase/app-server/secrets';
import type { DatabaseConnection } from '@nocobase/db';
import { z } from 'zod';

import { DefaultConnectionsService } from '../../server/services/connections.js';
import { DefaultConnectionPlatformRegistry } from '../../server/services/registry.js';
import type {
  ConnectionPlatform,
  OpenConnection,
  StoredWebhookEvent,
} from '../../server/tokens.js';

export const migrations = [
  {
    packageName: '@nocobase/app-plugin-connections',
    directory: fileURLToPath(
      new URL('../../database/migrations', import.meta.url),
    ),
  },
];

export function testSecrets(): SecretsService {
  return createSecretsService({
    keys: [{ version: 1, key: 'a'.repeat(64) }],
  });
}

/** A platform that records what it is asked, and fails while `failing` is set. */
export class FakePlatform implements ConnectionPlatform {
  public readonly id: string = 'fake';
  public readonly secretFields: readonly string[] = ['token', 'signingSecret'];
  public readonly settingsSchema: z.ZodType<Record<string, unknown>> =
    z.strictObject({ team: z.string().min(1) });
  /** `read` is on for a new connection, `write` only when switched on. */
  public readonly capabilities = [
    { id: 'read' },
    { id: 'write', default: false },
  ] as const;
  /** The capabilities whose check finds a permission missing. */
  public readonly lacking = new Set<string>();
  public readonly checked: (readonly string[])[] = [];
  public failing: string | null = null;
  public failHandle = false;
  public readonly handled: StoredWebhookEvent[] = [];
  public readonly startedWith: OpenConnection[] = [];
  public readonly stopped: string[] = [];

  public test(connection: OpenConnection) {
    if (this.failing) return Promise.reject(new Error(this.failing));
    return Promise.resolve({
      identity: { bot: `bot-of-${connection.secrets.token ?? 'nobody'}` },
    });
  }

  public checkCapabilities(
    _connection: OpenConnection,
    capabilities: readonly string[],
  ) {
    this.checked.push(capabilities);
    return Promise.resolve(
      Object.fromEntries(
        capabilities.map((id) => [
          id,
          this.lacking.has(id)
            ? { state: 'missing' as const, missing: [`${id} permission`] }
            : { state: 'ok' as const },
        ]),
      ),
    );
  }

  public readonly webhook = {
    verify: (
      request: { readonly headers: Readonly<Record<string, string>> },
      connection: OpenConnection,
    ) => {
      if (request.headers['x-signature'] !== connection.secrets.signingSecret)
        return Promise.reject(new Error('Bad signature'));
      if (request.headers['x-challenge'])
        return Promise.resolve({
          skip: true,
          respond: { body: { challenge: request.headers['x-challenge'] } },
        });
      return Promise.resolve({
        externalId: request.headers['x-delivery'] ?? null,
      });
    },
    handle: (event: StoredWebhookEvent) => {
      if (this.failHandle) return Promise.reject(new Error('Handler failed'));
      this.handled.push(event);
      return Promise.resolve();
    },
  };

  public start(connection: OpenConnection): Promise<void> {
    this.startedWith.push(connection);
    return Promise.resolve();
  }

  public stop(connectionId: string): Promise<void> {
    this.stopped.push(connectionId);
    return Promise.resolve();
  }
}

export interface ServiceFixture {
  readonly service: DefaultConnectionsService;
  readonly platform: FakePlatform;
  readonly registry: DefaultConnectionPlatformRegistry;
  readonly secrets: SecretsService;
  readonly clock: { now: Date };
}

export function createService(connection: DatabaseConnection): ServiceFixture {
  const registry = new DefaultConnectionPlatformRegistry();
  const platform = new FakePlatform();
  registry.register(platform);
  const secrets = testSecrets();
  const clock = { now: new Date('2026-12-01T00:00:00.000Z') };
  const service = new DefaultConnectionsService({
    connection: () => connection,
    secrets,
    platforms: registry,
    now: () => clock.now,
  });
  return { service, platform, registry, secrets, clock };
}
