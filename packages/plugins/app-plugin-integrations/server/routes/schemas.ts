import { z } from 'zod';

/** A connection as the settings API answers it: never a secret, only which secret fields hold a value. */
export interface ConnectionView {
  readonly id: string;
  readonly integration: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly settings: Record<string, unknown>;
  readonly identity: Record<string, unknown> | null;
  readonly capabilities: string[];
  readonly capabilityChecks: Record<
    string,
    ConnectionCapabilityCheckView
  > | null;
  readonly state: 'off' | 'ok' | 'error';
  readonly lastError: string | null;
  readonly checkedAt: string | null;
  readonly failures: number;
  readonly pausedUntil: string | null;
  readonly secretsSet: string[];
  readonly integrationRegistered: boolean;
  /** How many records depend on it, for an integration that counts them; null otherwise. */
  readonly usage: number | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** What a connection's last test found of one capability. */
export interface ConnectionCapabilityCheckView {
  readonly state: 'ok' | 'missing' | 'unverified';
  readonly missing?: string[] | undefined;
}

export interface ConnectionCapabilityView {
  readonly id: string;
  readonly default: boolean;
}

export interface ConnectionRunView {
  readonly id: string;
  readonly kind: string;
  readonly state: 'running' | 'succeeded' | 'failed' | 'skipped';
  readonly startedAt: string;
  readonly finishedAt: string | null;
  readonly error: string | null;
  readonly counts: Record<string, number> | null;
}

export interface IntegrationView {
  readonly id: string;
  readonly family: string | null;
  readonly secretFields: string[];
  readonly capabilities: ConnectionCapabilityView[];
  readonly webhook: boolean;
  readonly longLived: boolean;
  readonly testable: boolean;
  readonly context: Record<string, unknown> | null;
  readonly config: IntegrationConfigView | null;
}

/** Where an integration keeps its connections in the application configuration, and what is there besides them. */
export interface IntegrationConfigView {
  readonly path: string;
  readonly entries: 'single' | 'named';
  readonly defaultName: string | null;
  readonly applied: boolean;
  readonly staticEntries: IntegrationStaticEntryView[];
  readonly environmentLocks: IntegrationEnvironmentLockView[];
}

/** An entry the configuration files or code hold, shown read-only; its secret fields are named, never answered. */
export interface IntegrationStaticEntryView {
  readonly name: string;
  readonly source: 'config' | 'code';
  readonly enabled: boolean;
  readonly settings: Record<string, unknown>;
  readonly secretsSet: string[];
  readonly usage: number | null;
}

export interface IntegrationEnvironmentLockView {
  readonly variable: string;
  readonly path: string;
}

export interface ConnectionRunOutcomeView {
  readonly state: 'succeeded' | 'failed' | 'skipped';
  readonly runId: string;
  readonly error: string | null;
  readonly connection: ConnectionView;
}

export interface ConnectionWebhookView {
  readonly supported: boolean;
  readonly path: string;
  readonly lastReceivedAt: string | null;
  readonly pending: number;
  readonly failed: number;
  readonly lastError: string | null;
}

export interface WebhookReceiptView {
  readonly received: boolean;
  readonly duplicate: boolean;
}

const jsonObject = z.record(z.string(), z.unknown());

const CapabilityCheckSchema: z.ZodType<ConnectionCapabilityCheckView> = z
  .object({
    state: z.enum(['ok', 'missing', 'unverified']).meta({
      description:
        '`missing` when the credentials lack a permission the capability needs, `unverified` when the test could not tell.',
    }),
    missing: z.array(z.string()).optional().meta({
      description: 'The permissions the integration names as missing.',
    }),
  })
  .meta({ ref: 'IntegrationsCapabilityCheck' });

const CapabilitiesInput = z.array(z.string().min(1).max(64)).max(20).meta({
  description:
    'The capabilities to switch on, from those the integration declares. Left out, a new connection has the integration defaults.',
});

export const ConnectionSchema: z.ZodType<ConnectionView> = z
  .object({
    id: z.string(),
    integration: z
      .string()
      .meta({ description: 'The integration id, such as `discord`.' }),
    name: z.string(),
    enabled: z.boolean(),
    settings: jsonObject.meta({
      description: 'The non-secret settings the integration validates.',
    }),
    identity: jsonObject.nullable().meta({
      description: 'What the last successful test found, such as the bot.',
    }),
    capabilities: z.array(z.string()).meta({
      description:
        'What the connection is switched on for, such as `issues` or `code`.',
    }),
    capabilityChecks: z
      .record(z.string(), CapabilityCheckSchema)
      .nullable()
      .meta({
        description:
          'What the last test found of each capability; null before one has checked them.',
      }),
    state: z.enum(['off', 'ok', 'error']),
    lastError: z.string().nullable(),
    checkedAt: z.string().nullable(),
    failures: z
      .number()
      .int()
      .meta({ description: 'Consecutive failed scheduled runs.' }),
    pausedUntil: z.string().nullable().meta({
      description: 'Scheduled runs are skipped until then after failures.',
    }),
    secretsSet: z.array(z.string()).meta({
      description:
        'The secret fields that hold a value. Values are never answered.',
    }),
    integrationRegistered: z.boolean().meta({
      description:
        'Whether the integration plugin is registered in this application.',
    }),
    usage: z.number().int().nonnegative().nullable().meta({
      description:
        'How many records of the application depend on the connection, such as the mail accounts connected through a mail service; null for an integration that does not count them.',
    }),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({ ref: 'IntegrationsConnection' });

export const ConnectionRunSchema: z.ZodType<ConnectionRunView> = z
  .object({
    id: z.string(),
    kind: z.string().meta({ description: 'Such as `test`, `sync` or `pull`.' }),
    state: z.enum(['running', 'succeeded', 'failed', 'skipped']),
    startedAt: z.string(),
    finishedAt: z.string().nullable(),
    error: z.string().nullable().meta({
      description:
        'The failure, or why the run was skipped: `DISABLED`, `PAUSED` or `BUSY`.',
    }),
    counts: z.record(z.string(), z.number()).nullable(),
  })
  .meta({ ref: 'IntegrationsRun' });

const IntegrationConfigSchema: z.ZodType<IntegrationConfigView> = z
  .object({
    path: z.string().meta({
      description: 'The configuration key, such as `mail.providers`.',
    }),
    entries: z.enum(['single', 'named']).meta({
      description:
        '`single`: one connection at `path`. `named`: one per name, at `<path>.<name>`.',
    }),
    defaultName: z.string().nullable(),
    applied: z.boolean().meta({
      description:
        'Whether the application applies saved connections to its configuration at once (`attachIntegrationsConfig` in `server/config.ts`).',
    }),
    staticEntries: z
      .array(
        z.object({
          name: z.string(),
          source: z.enum(['config', 'code']).meta({
            description:
              '`config`: the configuration files, such as `config.yml`. `code`: the defaults the application declares.',
          }),
          enabled: z.boolean(),
          settings: jsonObject.meta({
            description: 'Its values other than secret fields.',
          }),
          secretsSet: z.array(z.string()),
          usage: z.number().int().nonnegative().nullable(),
        }),
      )
      .meta({
        description:
          'Entries the configuration holds that the page did not save: shown, not changed.',
      }),
    environmentLocks: z
      .array(z.object({ variable: z.string(), path: z.string() }))
      .meta({
        description:
          'Fields below `path` an environment variable sets, which win over anything saved.',
      }),
  })
  .meta({ ref: 'IntegrationsConfig' });

export const IntegrationSchema: z.ZodType<IntegrationView> = z
  .object({
    id: z.string(),
    secretFields: z.array(z.string()),
    capabilities: z
      .array(z.object({ id: z.string(), default: z.boolean() }))
      .meta({
        description:
          'What a connection can be switched on for, and whether a new one is by default.',
      }),
    family: z.string().nullable().meta({
      description:
        'The external service whose card it is on, shared with the other integrations of that family, such as `google`.',
    }),
    webhook: z.boolean().meta({ description: 'Whether it takes webhooks.' }),
    longLived: z.boolean().meta({
      description: 'Whether it holds a connection open while enabled.',
    }),
    testable: z.boolean().meta({
      description:
        'Whether its connections can be tested; one that cannot shows as configured once saved.',
    }),
    context: jsonObject.nullable().meta({
      description:
        'What its settings form needs from the server, such as an OAuth callback address; never a secret.',
    }),
    config: IntegrationConfigSchema.nullable().meta({
      description:
        'Where it keeps its connections in the application configuration; null for one that keeps them to itself.',
    }),
  })
  .meta({ ref: 'IntegrationsIntegration' });

export const ConnectionRunOutcomeSchema: z.ZodType<ConnectionRunOutcomeView> = z
  .object({
    state: z.enum(['succeeded', 'failed', 'skipped']),
    runId: z.string(),
    error: z.string().nullable(),
    connection: ConnectionSchema,
  })
  .meta({ ref: 'IntegrationsRunOutcome' });

export const ConnectionWebhookSchema: z.ZodType<ConnectionWebhookView> = z
  .object({
    supported: z
      .boolean()
      .meta({ description: 'Whether the integration takes webhooks.' }),
    path: z.string().meta({
      description:
        'The webhook address below the application origin, with its base path: `/<base>/api/integrations/connections/{id}/webhook`.',
    }),
    lastReceivedAt: z.string().nullable(),
    pending: z.number().int().nonnegative().meta({
      description: 'Received and not handled yet, retries included.',
    }),
    failed: z
      .number()
      .int()
      .nonnegative()
      .meta({ description: 'Given up on after its retries.' }),
    lastError: z
      .string()
      .nullable()
      .meta({ description: 'Why the latest failed event failed.' }),
  })
  .meta({ ref: 'IntegrationsWebhook' });

export const WebhookReceiptSchema: z.ZodType<WebhookReceiptView> = z.object({
  received: z.boolean(),
  duplicate: z.boolean().meta({
    description: 'The event was delivered before and is stored once.',
  }),
});

export interface ConnectionParamsInput {
  readonly connectionId: string;
}
export interface ListConnectionsQueryInput {
  readonly integration?: string | undefined;
}
export interface ListRunsQueryInput {
  readonly page: number;
  readonly pageSize: number;
}
export interface CreateConnectionBody {
  readonly integration: string;
  readonly name?: string | undefined;
  readonly enabled?: boolean | undefined;
  readonly settings?: Record<string, unknown> | undefined;
  readonly secrets?: Record<string, string | null> | undefined;
  readonly capabilities?: string[] | undefined;
}
export interface UpdateConnectionBody {
  readonly name?: string | undefined;
  readonly enabled?: boolean | undefined;
  readonly settings?: Record<string, unknown> | undefined;
  readonly secrets?: Record<string, string | null> | undefined;
  readonly capabilities?: string[] | undefined;
}

export const ConnectionParams: z.ZodType<ConnectionParamsInput> =
  z.strictObject({
    connectionId: z.string().min(1).max(64),
  });

export const ListConnectionsQuery: z.ZodType<ListConnectionsQueryInput> =
  z.strictObject({
    integration: z.string().min(1).max(64).optional().meta({
      description: 'Only the connections of this integration.',
    }),
  });

export const ListRunsQuery: z.ZodType<ListRunsQueryInput, unknown> =
  z.strictObject({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  });

/** Where a page of runs sits among all of them. */
export interface RunsPageMetaView {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}
export const RunsPageMeta: z.ZodType<RunsPageMetaView> = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});

const SecretsInput = z
  .record(z.string(), z.string().max(8192).nullable())
  .meta({
    description:
      'Secret fields to set. A field left out keeps its value; `null` clears it.',
  });

export const CreateConnectionInput: z.ZodType<CreateConnectionBody> =
  z.strictObject({
    integration: z.string().min(1).max(64),
    name: z.string().trim().min(1).max(255).optional(),
    enabled: z.boolean().optional(),
    settings: jsonObject.optional(),
    secrets: SecretsInput.optional(),
    capabilities: CapabilitiesInput.optional(),
  });

export const UpdateConnectionInput: z.ZodType<UpdateConnectionBody> =
  z.strictObject({
    name: z.string().trim().min(1).max(255).optional(),
    enabled: z.boolean().optional(),
    settings: jsonObject.optional(),
    secrets: SecretsInput.optional(),
    capabilities: CapabilitiesInput.optional(),
  });

const LocalizedTextSchema = z.union([
  z.string(),
  z.record(z.string(), z.string()),
]);

/** One integration card a plugin manifest declares, as `GET /api/integrations/catalog` answers it. */
export interface IntegrationCatalogEntryView {
  readonly id: string;
  readonly packageName: string;
  readonly title: string | Readonly<Record<string, string>>;
  readonly description: string | Readonly<Record<string, string>> | null;
  readonly icon: string | null;
  readonly purposes: readonly string[];
  readonly enabled: boolean;
  readonly registrationUnknown: boolean;
  readonly register: readonly string[];
  readonly prompt: Readonly<Record<string, string>> | null;
}

export const IntegrationCatalogEntrySchema: z.ZodType<IntegrationCatalogEntryView> =
  z
    .object({
      id: z.string().meta({
        description:
          'The integration it stands for: a runtime integration with this id, or of this family, takes it over.',
      }),
      packageName: z.string(),
      title: LocalizedTextSchema.meta({
        description: 'One text, or one per locale.',
      }),
      description: LocalizedTextSchema.nullable(),
      icon: z.string().nullable().meta({
        description: 'The SVG document the manifest names, shown as an image.',
      }),
      purposes: z.array(z.string()),
      enabled: z.boolean().meta({
        description: 'Whether the application registers the plugin.',
      }),
      registrationUnknown: z.boolean(),
      register: z.array(z.string()).meta({
        description:
          'The packages `pnpm nocobase plugin register` takes to enable it, the plugins it needs first; empty once enabled.',
      }),
      prompt: z.record(z.string(), z.string()).nullable().meta({
        description:
          'The prompt for a development agent, by locale, for a plugin that takes code to enable.',
      }),
    })
    .meta({ ref: 'IntegrationsCatalogEntry' });

export interface IntegrationCatalogMetaView {
  readonly total: number;
  readonly deployed: boolean;
  readonly publicOrigin: string | null;
  readonly publicBasePath: string;
}

export const IntegrationCatalogMetaSchema: z.ZodType<IntegrationCatalogMetaView> =
  z.object({
    total: z.number().int(),
    deployed: z.boolean().meta({
      description:
        'The application runs from a build, so enabling a plugin takes a new build and deployment.',
    }),
    publicOrigin: z.string().nullable().meta({
      description: '`app.publicOrigin`, when it is configured.',
    }),
    publicBasePath: z.string(),
  });

export interface CatalogQueryInput {
  readonly client?: string | string[] | undefined;
}

export const CatalogQuery: z.ZodType<CatalogQueryInput> = z.object({
  client: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .meta({
      description:
        'A package the browser application registers; repeat it for each.',
    }),
});
