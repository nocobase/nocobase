import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  findConfigReferences,
  namedEntryConfig,
  sectionSettings,
  type NamedEntryInspection,
} from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';

import { exampleAccess } from '../shared/access.js';
import {
  exampleServiceToken,
  type ExamplePreviewResult,
  type ExampleRuntimeSnapshot,
} from './provider.js';

const TAGS = ['ConfigExample'];
const PROVIDERS_GROUP = 'example.providers';
const READ_FIELDS = [
  'timeoutMs',
  'enabled',
  'pageSize',
  'apiSecret',
  'defaultProvider',
] as const;
const WRITE_FIELDS = [
  'enabled',
  'pageSize',
  'apiSecret',
  'defaultProvider',
] as const;

const allow =
  (action: 'read' | 'manage'): MiddlewareHandler<AuthorizationEnv> =>
  async (context, next) => {
    await context.get('authz').require(exampleAccess(action));
    await next();
  };

const SettingsItemSchema = z.object({
  path: z.string(),
  value: z.unknown(),
  source: z.string(),
  editable: z.boolean(),
  readonlyReason: z.string().optional(),
  shadowedBy: z.string().optional(),
  actions: z.array(z.enum(['set', 'reset'])),
});

const ProviderInspectionSchema = z.object({
  name: z.string(),
  path: z.string(),
  variant: z.string().optional(),
  inDeployment: z.boolean(),
  stored: z.boolean(),
  protected: z.boolean(),
  editable: z.boolean(),
  readonlyReason: z.string().optional(),
  deletable: z.boolean(),
  readonlyFields: z.array(z.string()),
  pendingRestart: z.boolean(),
  endpoint: z
    .string()
    .describe('Provider origin without credentials, path, query or fragment.')
    .optional(),
  prefix: z.string().optional(),
  enabled: z.boolean().optional(),
  hasSecret: z.boolean(),
});

const RuntimeSnapshotSchema = z.object({
  enabled: z.boolean(),
  pageSize: z.number(),
  timeoutMs: z.number(),
  defaultProvider: z.string().optional(),
  hasApiSecret: z.boolean(),
  activeProviders: z.array(z.string()),
});

const SettingsViewSchema = z.object({
  revision: z.string(),
  storeEnabled: z.boolean(),
  storeName: z.string(),
  canManage: z.boolean(),
  items: z.array(SettingsItemSchema),
  providers: z.array(ProviderInspectionSchema),
  runtime: RuntimeSnapshotSchema,
});

const SettingsUpdateResponseSchema = SettingsViewSchema.extend({
  takesEffect: z.string(),
  hint: z.string().optional(),
});

const PreviewResultSchema = z.object({
  query: z.string(),
  enabled: z.boolean(),
  pageSize: z.number(),
  timeoutMs: z.number(),
  provider: z.string(),
  totalMatched: z.number(),
  items: z.array(
    z.object({
      id: z.string(),
      category: z.string(),
      title: z.string(),
      summary: z.string(),
    }),
  ),
});

const PatchSettingsInput = z.strictObject({
  revision: z.string(),
  enabled: z.boolean().nullable().optional(),
  pageSize: z.number().int().nullable().optional(),
  apiSecret: z.string().nullable().optional(),
  defaultProvider: z.string().nullable().optional(),
});

const UpsertProviderInput = z.discriminatedUnion('type', [
  z.strictObject({
    revision: z.string(),
    type: z.literal('local'),
    enabled: z.boolean().optional(),
    prefix: z.string().optional(),
  }),
  z.strictObject({
    revision: z.string(),
    type: z.literal('http'),
    enabled: z.boolean().optional(),
    endpoint: z.string(),
    apiKey: z.string().nullable().optional(),
  }),
]);

const DeleteProviderInput = z.strictObject({
  revision: z.string(),
});

const PreviewQueryInput = z.strictObject({
  query: z.string().max(200).default(''),
});

export interface ExampleProviderView extends NamedEntryInspection {
  readonly endpoint?: string;
  readonly prefix?: string;
  readonly enabled?: boolean;
  readonly hasSecret: boolean;
}

export interface ExampleSettingsView {
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly storeName: string;
  readonly canManage: boolean;
  readonly items: readonly {
    readonly path: string;
    readonly value: unknown;
    readonly source: string;
    readonly editable: boolean;
    readonly readonlyReason?: string;
    readonly shadowedBy?: string;
    readonly actions: readonly ('set' | 'reset')[];
  }[];
  readonly providers: readonly ExampleProviderView[];
  readonly runtime: ExampleRuntimeSnapshot;
}

export type ExamplePreviewResponse = ExamplePreviewResult;

export const settingsRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    ) {
      return new Hono();
    }

    const config = app.config;
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const exampleService = container.resolve(exampleServiceToken);
    const readFacade = sectionSettings(config, 'example', {
      fields: READ_FIELDS,
    });
    const writeFacade = sectionSettings(config, 'example', {
      fields: WRITE_FIELDS,
    });
    const providers = namedEntryConfig(config, PROVIDERS_GROUP);

    const read = (canManage: boolean): ExampleSettingsView => {
      const snapshot = readFacade.read({ canUpdate: canManage });
      const storeName = config.status?.().store.name ?? 'none';
      const rawProviders =
        config.get<Record<string, Record<string, unknown>>>(PROVIDERS_GROUP) ??
        {};
      return {
        revision: snapshot.revision,
        storeEnabled: snapshot.storeEnabled,
        storeName,
        canManage,
        items: READ_FIELDS.flatMap((field) => {
          const entry = snapshot.items[field];
          if (!entry.item) return [];
          const { item, actions } = entry;
          return [
            {
              path: item.path,
              value: item.value,
              source: item.source,
              editable: snapshot.storeEnabled && canManage && item.editable,
              ...(item.readonlyReason === undefined
                ? {}
                : { readonlyReason: item.readonlyReason }),
              ...(item.shadowedBy === undefined
                ? {}
                : { shadowedBy: item.shadowedBy }),
              actions,
            },
          ];
        }),
        providers: providers.inspect().map((inspection) => {
          const raw = rawProviders[inspection.name] ?? {};
          const endpoint =
            typeof raw.endpoint === 'string'
              ? URL.parse(raw.endpoint)?.origin
              : undefined;
          const prefix =
            typeof raw.prefix === 'string' ? raw.prefix : undefined;
          const enabled =
            typeof raw.enabled === 'boolean' ? raw.enabled : undefined;
          const hasSecret =
            typeof raw.apiKey === 'string' && raw.apiKey.trim().length > 0;
          return {
            ...inspection,
            ...(endpoint === undefined ? {} : { endpoint }),
            ...(prefix === undefined ? {} : { prefix }),
            ...(enabled === undefined ? {} : { enabled }),
            hasSecret,
          };
        }),
        runtime: exampleService.snapshot(),
      };
    };

    const router = new Hono<AuthorizationEnv>()
      .onError(async (error, context) =>
        apiErrorHandler((await config.toApiError?.(error)) ?? error, context),
      )
      .use(
        '/example/*',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
      )
      .get(
        '/example/settings',
        allow('read'),
        describeRoute({
          tags: TAGS,
          summary: 'Read example configuration and live runtime state',
          operationId: 'exampleGetSettings',
          'x-agent-read-opt-out':
            'Deployment configuration metadata belongs to administrators.',
          responses: {
            200: dataResponse(SettingsViewSchema),
            ...apiErrorResponses,
          },
        }),
        async (context) =>
          context.json({
            data: read(await context.get('authz').can(exampleAccess('manage'))),
          }),
      )
      .patch(
        '/example/settings',
        allow('manage'),
        describeRoute({
          tags: TAGS,
          summary: 'Update writable example settings',
          operationId: 'exampleUpdateSettings',
          responses: {
            200: dataResponse(SettingsUpdateResponseSchema),
            400: apiErrorResponse(400),
            409: apiErrorResponse(409),
            ...apiErrorResponses,
          },
        }),
        describeAudit(false),
        apiValidator('json', PatchSettingsInput),
        async (context) => {
          const { revision, ...values } = context.req.valid('json');
          const result = await writeFacade.update(values, {
            expectedRevision: revision,
            actor: context.get('authz').identity.principal.id,
          });
          return context.json({
            data: {
              ...read(true),
              takesEffect: result.takesEffect,
              ...(result.hint === undefined ? {} : { hint: result.hint }),
            },
          });
        },
      )
      .put(
        '/example/providers/:name',
        allow('manage'),
        describeRoute({
          tags: TAGS,
          summary: 'Create or update a named example provider',
          operationId: 'exampleUpsertProvider',
          responses: {
            200: dataResponse(SettingsUpdateResponseSchema),
            400: apiErrorResponse(400),
            409: apiErrorResponse(409),
            ...apiErrorResponses,
          },
        }),
        describeAudit(false),
        apiValidator('json', UpsertProviderInput),
        async (context) => {
          const name = context.req.param('name');
          const { revision, ...values } = context.req.valid('json');
          const existing = providers.inspectOne(name);
          const plan = existing
            ? providers.planPatch(name, values)
            : providers.planCreate(name, values);
          const result = await providers.commit(plan, {
            expectedRevision: revision,
            actor: context.get('authz').identity.principal.id,
          });
          return context.json({
            data: {
              ...read(true),
              takesEffect: result.takesEffect,
              ...(result.hint === undefined ? {} : { hint: result.hint }),
            },
          });
        },
      )
      .delete(
        '/example/providers/:name',
        allow('manage'),
        describeRoute({
          tags: TAGS,
          summary: 'Delete a named example provider',
          operationId: 'exampleDeleteProvider',
          responses: {
            200: dataResponse(SettingsUpdateResponseSchema),
            400: apiErrorResponse(400),
            404: apiErrorResponse(404),
            409: apiErrorResponse(409),
            ...apiErrorResponses,
          },
        }),
        describeAudit(false),
        apiValidator('json', DeleteProviderInput),
        async (context) => {
          const name = context.req.param('name');
          const { revision } = context.req.valid('json');
          const references = findConfigReferences(
            config,
            PROVIDERS_GROUP,
            name,
          );
          if (references.length > 0) {
            throw new ApiError({
              status: 'FAILED_PRECONDITION',
              reason: 'EXAMPLE_PROVIDER_IN_USE',
              domain: 'example',
              message: `Provider "${name}" is referenced by ${references.map((ref) => ref.path).join(', ')}.`,
            });
          }
          const plan = providers.planDelete(name);
          if (!plan.ok) {
            throw new ApiError({
              status:
                plan.reason === 'notFound'
                  ? 'NOT_FOUND'
                  : 'FAILED_PRECONDITION',
              reason: `EXAMPLE_PROVIDER_${plan.reason.toUpperCase()}`,
              domain: 'example',
              message: `Cannot delete provider "${name}": ${plan.reason}.`,
            });
          }
          const result = await providers.commit(plan, {
            expectedRevision: revision,
            actor: context.get('authz').identity.principal.id,
          });
          return context.json({
            data: {
              ...read(true),
              takesEffect: result.takesEffect,
              ...(result.hint === undefined ? {} : { hint: result.hint }),
            },
          });
        },
      )
      .post(
        '/example/preview',
        allow('read'),
        describeRoute({
          tags: TAGS,
          summary:
            'Run an in-memory preview against the effective example config',
          operationId: 'examplePreviewItems',
          responses: {
            200: dataResponse(PreviewResultSchema),
            ...apiErrorResponses,
          },
        }),
        describeAudit(false),
        apiValidator('json', PreviewQueryInput),
        async (context) => {
          const { query } = context.req.valid('json');
          return context.json({
            data: exampleService.previewItems(query),
          });
        },
      );

    return new Hono().route('/', router);
  });
