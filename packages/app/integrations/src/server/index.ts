/**
 * What a plugin registers its integrations through on the server, and what it reads their connections with. The tokens
 * are bound by `@nocobase/app-plugin-integrations`: an application without that plugin has none of them, so a plugin
 * checks `container.has(integrationsToken)` and registers nothing otherwise.
 */
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { ZodType } from 'zod';

/** A connection's state as its settings page shows it. */
export type ConnectionState = 'off' | 'ok' | 'error';

/** A connection as server code reads it: settings, never secrets. */
export interface ConnectionRecord {
  readonly id: string;
  readonly integration: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly settings: Readonly<Record<string, unknown>>;
  /** What the last successful test found, such as the bot's id and name. */
  readonly identity: Readonly<Record<string, unknown>> | null;
  /**
   * The capabilities switched on, of those the integration declares (`IntegrationDefinition.capabilities`); empty for a
   * integration that declares none. A connection saved before its integration declared them has the integration's defaults.
   */
  readonly capabilities: readonly string[];
  /** What the last test found of each capability switched on then; null before a test has checked them. */
  readonly capabilityChecks: Readonly<
    Record<string, ConnectionCapabilityCheck>
  > | null;
  readonly state: ConnectionState;
  readonly lastError: string | null;
  readonly checkedAt: Date | null;
  readonly failures: number;
  readonly pausedUntil: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Whether a connection has a capability switched on; an integration that declares none has none to switch. */
export function hasCapability(
  connection: Pick<ConnectionRecord, 'capabilities'>,
  capability: string,
): boolean {
  return connection.capabilities.includes(capability);
}

/** A connection with its secrets unsealed. Server code only; never sent to a browser. */
export interface OpenConnection extends ConnectionRecord {
  readonly secrets: Readonly<Record<string, string>>;
}

/** What an integration's test answers: who the credentials are, as the integration says. */
export interface ConnectionTestResult {
  readonly identity: Readonly<Record<string, unknown>>;
}

/**
 * Something a connection to the integration can be used for that a person switches on or off, such as following pull
 * requests or reading code, because each asks the integration for its own permissions. The id is the purpose the
 * integration's settings form tags its cards with (`issues`, `pullRequests`, `code`).
 */
export interface ConnectionCapability {
  readonly id: string;
  /** Whether a new connection has it switched on; true when left out. */
  readonly default?: boolean;
}

/** What a test found of one capability. */
export interface ConnectionCapabilityCheck {
  /**
   * `ok` when the credentials have what it needs, `missing` when the integration refused for want of a permission,
   * `unverified` when the test could not tell, such as a write permission no test may try, or nothing to try it on.
   */
  readonly state: 'ok' | 'missing' | 'unverified';
  /** The permissions it lacks, as the integration names them in its own settings, such as `Contents: Read-only`. */
  readonly missing?: readonly string[];
}

/** A webhook request as the inbox stored it. */
export interface StoredWebhookEvent {
  readonly id: string;
  readonly connectionId: string;
  readonly externalId: string | null;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
  readonly attempts: number;
  readonly receivedAt: Date;
}

/** A webhook request as it arrived, before it is stored. */
export interface IncomingWebhook {
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
  readonly url: string;
}

/**
 * What the integration answers a webhook request it accepted: the delivery id that makes a redelivery a duplicate, and,
 * for an integration that expects one, the response body to answer with at once (such as a URL verification challenge).
 */
export interface WebhookAcceptance {
  readonly externalId?: string | null;
  readonly respond?: { readonly status?: number; readonly body: unknown };
  /** True for a request that only answers the integration, such as a challenge: answered and not stored. */
  readonly skip?: boolean;
}

/** What receiving a webhook request came to: stored once, a redelivery, or answered only. */
export interface WebhookReceipt {
  readonly stored: boolean;
  readonly duplicate: boolean;
  readonly eventId: string | null;
  readonly respond?: { readonly status?: number; readonly body: unknown };
}

export interface ConnectionWebhookHandler {
  /** Checks the signature, timestamp or one-time state; throws to refuse the request. */
  verify(
    request: IncomingWebhook,
    connection: OpenConnection,
  ): Promise<WebhookAcceptance>;
  /** Handles a stored event later, from the inbox; a throw retries it with backoff. */
  handle(event: StoredWebhookEvent, connection: OpenConnection): Promise<void>;
}

/**
 * Where an integration's saved connections live in the application configuration (`app.config`). A connection saved on
 * the page is laid over the configuration files at once, so whatever reads `app.config` sees it without a restart;
 * environment variables still win over it. Every value the page writes carries `enabled`, `true` or `false`: a disabled
 * connection keeps its entry, with its settings and secrets, as `enabled: false`, and whatever reads the configuration
 * treats `enabled: false` as not configured (and an entry without `enabled`, as one written by hand, as enabled). The
 * application's rules for the section must accept `enabled` on every entry.
 */
export interface IntegrationConfigDefinition {
  /** The configuration key, such as `mail.providers`; dot-separated segments of letters, digits, `_` and `-`. */
  readonly path: string;
  /**
   * `single` (the default): one connection, its value at `path`. `named`: any number, each under a name chosen when it
   * is created and never changed afterwards, its value at `<path>.<name>`.
   */
  readonly entries?: 'single' | 'named';
  /** The name a new connection of a `named` integration is offered, such as `google`. */
  readonly defaultName?: string;
  /**
   * Values every connection of this integration carries in the configuration, such as `{ type: 'gmail' }`. An entry the
   * configuration files hold under `path` belongs to this integration when it has these values. Never `enabled`, which
   * is each connection's own: registering one that names it throws.
   */
  readonly fixed?: Readonly<Record<string, unknown>>;
}

/** One problem a configuration value has, at a path relative to the value, such as `imap.port`. */
export interface IntegrationConfigIssue {
  readonly path: string;
  readonly message: string;
}

/** What an integration plugin registers. */
export interface IntegrationDefinition {
  /** Stable id stored on every connection, such as `discord`. */
  readonly id: string;
  /**
   * The external service whose card it is on, such as `google` for `mail-gmail`: the integrations of one family, from
   * any plugin, share one card on the page, titled by the plugin manifest entries whose `id` is the family, and its
   * page has a tab for each. It may change; the `id` connections are saved under may not.
   */
  readonly family?: string;
  /** The names of the secret fields, sealed together; write-only in settings. */
  readonly secretFields: readonly string[];
  /** Validates the non-secret settings before they are saved. */
  readonly settingsSchema?: ZodType<Record<string, unknown>>;
  /**
   * Keeps the connections in the application configuration. Without it the integration keeps its connections to itself,
   * read through `connectionsToken`, as before.
   */
  readonly config?: IntegrationConfigDefinition;
  /**
   * Validates the whole configuration value a connection becomes (`{ ...fixed, ...settings, ...secrets }`, without the
   * `enabled` the page adds) before it is saved, enabled or not, answering its problems, such as a secret it cannot work
   * without. Only for an integration with `config`.
   */
  validateConfig?(
    value: Readonly<Record<string, unknown>>,
  ): readonly IntegrationConfigIssue[];
  /**
   * How many records of the application depend on each named configuration entry, such as the mail accounts connected
   * through a mail service; the page shows the counts and warns before disabling or deleting an entry in use.
   */
  usage?(names: readonly string[]): Promise<Readonly<Record<string, number>>>;
  /**
   * What the integration's settings form needs to know from the server and nothing secret, such as the OAuth callback
   * address to enter in a provider's console. `origin` is the address the browser asking is at.
   */
  clientContext?(request: {
    readonly origin: string;
  }):
    | Readonly<Record<string, unknown>>
    | Promise<Readonly<Record<string, unknown>>>;
  /**
   * Checks the credentials against the integration; also run before every scheduled run. Without it the integration
   * has nothing to test: its connections show as configured once saved.
   */
  test?(connection: OpenConnection): Promise<ConnectionTestResult>;
  readonly webhook?: ConnectionWebhookHandler;
  /** What a connection can be switched to be used for, each with the permissions it asks of the integration. */
  readonly capabilities?: readonly ConnectionCapability[];
  /**
   * Checks each capability switched on against the integration, after a successful test that a person asked for (not
   * before scheduled runs). `connection.identity` is what that test found. A capability left out of the answer is
   * `unverified`; a throw leaves them all so.
   */
  checkCapabilities?(
    connection: OpenConnection,
    capabilities: readonly string[],
  ): Promise<Readonly<Record<string, ConnectionCapabilityCheck>>>;
  /** Opens a long-lived connection for an enabled connection, such as a gateway. */
  start?(connection: OpenConnection): Promise<void>;
  /** Closes what `start` opened. Called on shutdown, disable, change and delete. */
  stop?(connectionId: string): Promise<void>;
}

export interface IntegrationRegistry {
  register(integration: IntegrationDefinition): void;
  get(id: string): IntegrationDefinition | undefined;
  list(): readonly IntegrationDefinition[];
}

export type ConnectionRunKind = string;

export interface ConnectionRunResult {
  readonly counts?: Readonly<Record<string, number>>;
}

export interface ConnectionRunOutcome {
  readonly state: 'succeeded' | 'failed' | 'skipped';
  readonly runId: string;
  readonly error?: string;
}

export interface ConnectionChange {
  readonly id: string;
  readonly integration: string;
  readonly type: 'created' | 'updated' | 'deleted';
}

export interface ConnectionInput {
  readonly integration: string;
  /** What the connection is called in code, logs and messages; the integration's id when left out. The settings page names a connection by its integration and account instead. */
  readonly name?: string;
  readonly enabled?: boolean;
  readonly settings?: Readonly<Record<string, unknown>>;
  /** Secret fields to set; a field left out keeps its value, `null` clears it. */
  readonly secrets?: Readonly<Record<string, string | null>>;
  /** The capabilities to switch on, of those the integration declares; the integration's defaults when left out on create. */
  readonly capabilities?: readonly string[];
  /** For data migrated from an application's own table, which keeps its id. */
  readonly id?: string;
}

export interface ConnectionsService {
  list(integration?: string): Promise<readonly ConnectionRecord[]>;
  get(id: string): Promise<ConnectionRecord | undefined>;
  /** The connection with its secrets unsealed; throws `SECRET_UNAVAILABLE` when they cannot be opened. */
  open(id: string): Promise<OpenConnection | undefined>;
  create(input: ConnectionInput): Promise<ConnectionRecord>;
  update(
    id: string,
    input: Partial<Omit<ConnectionInput, 'integration' | 'id'>>,
  ): Promise<ConnectionRecord>;
  remove(id: string): Promise<boolean>;
  /** Runs the integration's test, records it as a run and keeps the identity it found. */
  test(id: string): Promise<ConnectionRunOutcome>;
  /**
   * Records `work` as a run of `kind`. One run per connection at a time: a second is recorded as skipped, and so is a
   * run while the connection is disabled or paused. Consecutive failures pause the connection with backoff.
   */
  run(
    id: string,
    kind: ConnectionRunKind,
    work: (connection: OpenConnection) => Promise<ConnectionRunResult | void>,
  ): Promise<ConnectionRunOutcome>;
  /**
   * Verifies a webhook request with the connection's integration and stores it in the inbox, as the public webhook route
   * does; a redelivery is stored once. For an application that keeps an older address an integration was configured with and
   * forwards it here. Throws `ConnectionsError` `CONNECTION_NOT_FOUND` (no enabled connection), `WEBHOOK_NOT_SUPPORTED` or
   * `WEBHOOK_REFUSED`.
   */
  receive(
    connectionId: string,
    request: IncomingWebhook,
  ): Promise<WebhookReceipt>;
  /** Whether the secrets service can seal and open now. */
  readonly canSeal: boolean;
  onChange(listener: (change: ConnectionChange) => void): () => void;
}

export const integrationsToken: ServiceToken<IntegrationRegistry> =
  createServiceToken<IntegrationRegistry>(
    '@nocobase/integrations/server/integrations',
  );

export const connectionsToken: ServiceToken<ConnectionsService> =
  createServiceToken<ConnectionsService>(
    '@nocobase/integrations/server/connections',
  );

/**
 * Where the connections of integrations that keep their settings in the application configuration are stored. This
 * release stores them in the `connections` table, secrets sealed by the secrets service; a later one can write the
 * configuration files instead behind the same contract. Nothing it answers a browser carries a secret's value: a
 * connection's record names which secret fields hold one (`secretsSet`).
 */
export interface IntegrationConfigStore {
  list(integration?: string): Promise<readonly ConnectionRecord[]>;
  get(id: string): Promise<ConnectionRecord | undefined>;
  /** The secret fields that hold a value. */
  secretsSet(id: string): Promise<readonly string[]>;
  /** The connection with its secrets, for the server's own use: the configuration value it becomes. */
  open(id: string): Promise<OpenConnection | undefined>;
  create(input: ConnectionInput): Promise<ConnectionRecord>;
  update(
    id: string,
    input: Partial<Omit<ConnectionInput, 'integration' | 'id'>>,
  ): Promise<ConnectionRecord>;
  remove(id: string): Promise<boolean>;
  /** Remembers a connection as it is now; the function answered puts it back, for a change the configuration refused. */
  checkpoint(id: string): Promise<() => Promise<void>>;
}

export const integrationConfigStoreToken: ServiceToken<IntegrationConfigStore> =
  createServiceToken<IntegrationConfigStore>(
    '@nocobase/integrations/server/config-store',
  );
