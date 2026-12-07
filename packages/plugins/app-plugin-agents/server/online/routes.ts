/**
 * The model endpoints under `/api/agents` (`shared/models.ts` lists them): the catalog and a model check for whoever
 * picks a model for the application's own model calls (a knowledge base's embeddings, say), and the model services as
 * an administrator manages them, behind `agents.services` (read lists them; manage writes, reaches a provider or uses a
 * key). Keys are never answered.
 */
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
  emptyResponse,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import type { SettingsAction } from '../../shared/access.js';
import { newChatAgent } from '../../shared/agents.js';
import type {
  ModelOption,
  ModelServiceSaved,
  ModelServiceView,
  ServiceChatAgents,
} from '../../shared/models.js';
import type { Agents } from '../composition.js';
import { chatAgentModels, usableChatAgents } from '../core/agents/index.js';
import { forbidden, ProtocolError } from '../kernel/errors.js';
import { domainRouter } from '../kernel/http.js';
import type { AdminCaller, AdminEnv } from '../routes/admin.js';
import { tags } from '../routes/openapi.js';
import {
  ModelCatalogQuery,
  ModelCatalogServiceSchema,
  ModelCheckSchema,
  ModelProviderSchema,
  ModelServiceSavedSchema,
  ModelServiceViewSchema,
  ProviderModelsSchema,
  ServiceParams,
} from '../routes/schemas.js';
import {
  ConnectionCheckSchema,
  ConnectionSchema,
  CreateServiceSchema,
  ModelRefSchema,
  UpdateServiceSchema,
} from './services.js';

/**
 * `guard` authenticates the request and sets `caller`; `scoped` does too, and lets a scoped API key through (the
 * services, whose every operation is a settings check).
 */
export interface ModelRoutesOptions {
  /** Where an unexpected failure to add a Chat Agent is recorded; without one, the console. */
  readonly logger?: {
    error(details: Readonly<Record<string, unknown>>, message: string): void;
  };
}

export function createModelRoutes(
  agents: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  scoped: MiddlewareHandler<AdminEnv> = guard,
  options: ModelRoutesOptions = {},
): Hono<AdminEnv> {
  const logger = options.logger ?? {
    error: (details, message) => console.error(message, details),
  };
  const router = domainRouter<AdminEnv>();
  const online = agents.models;
  if (online.enabled === false) return router;

  const allow =
    (
      item: 'agents.services' | 'agents.agents',
      action: SettingsAction,
    ): MiddlewareHandler<AdminEnv> =>
    async (context, next) => {
      if (!(await context.get('caller').can(item, action)))
        throw forbidden(`This needs ${item} ${action} permission.`);
      await next();
    };
  const serviceParam = apiValidator('param', ServiceParams);

  /**
   * A Chat Agent, with the defaults of adding one by checking its model, for each chat model of `added`, the models
   * the save made `saved` offer: one at a time, so one that fails leaves the others added. A model that has an agent
   * already, enabled or disabled, is left as it is; a removed one is added again. A refusal says why; anything else
   * is recorded here and answered as a failure to retry.
   */
  const addChatAgents = async (
    caller: AdminCaller,
    added: readonly ModelOption[],
    saved: ModelServiceView,
  ): Promise<ModelServiceSaved> => {
    const answer = (
      status: ServiceChatAgents['status'],
      result: Omit<ServiceChatAgents, 'status'> = {
        added: [],
        existing: [],
        failed: [],
      },
    ): ModelServiceSaved => ({ ...saved, chatAgents: { status, ...result } });
    if (!saved.enabled) return answer('serviceOff');
    if (!(await caller.can('agents.agents', 'manage')))
      return answer('forbidden');
    const done: string[] = [];
    const existing: string[] = [];
    const failed: { model: string; reason: string | null; message: string }[] =
      [];
    for (const model of added) {
      if (model.kind !== 'chat') continue;
      try {
        await agents.agents.createChatAgents(
          { modelService: saved.name, agents: [newChatAgent(model.value)] },
          caller.userId,
        );
        done.push(model.value);
      } catch (error) {
        if (!(error instanceof ProtocolError)) {
          logger.error(
            { err: error, modelService: saved.name, model: model.value },
            'Agents could not add a Chat Agent while saving a model service.',
          );
          failed.push({
            model: model.value,
            reason: 'UNEXPECTED',
            message: 'The agent could not be added. Try again.',
          });
          continue;
        }
        const reason =
          typeof error.details?.reason === 'string'
            ? error.details.reason
            : error.code;
        if (reason === 'AGENT_EXISTS') existing.push(model.value);
        else
          failed.push({ model: model.value, reason, message: error.message });
      }
    }
    return answer('done', { added: done, existing, failed });
  };
  const invalidConnection = apiErrorResponse(
    400,
    'The connection is incomplete: no provider, or a base URL the provider needs is missing or not a URL (`INVALID_ARGUMENT`).',
  );
  const noService = apiErrorResponse(
    404,
    'No such model service (`MODEL_SERVICE_NOT_FOUND`).',
  );

  // The services and models of one kind (chat, which online agents use, by default); names only, never keys.
  router.get(
    '/models',
    guard,
    describeRoute({
      tags,
      summary: 'List the models of the model services',
      operationId: 'agentsListModels',
      ...cliRoute({
        command: 'model list',
        columns: ['name', 'title', 'provider', 'models'],
      }),
      description:
        'The enabled model services and their models of one kind (`chat` by default), for whoever picks a model; names only, never keys. With `chatAgents`, only the chat models that are enabled Chat Agents the caller may chat with, each labelled with its agent’s name: the chat panel’s list.',
      responses: {
        200: listResponse(ModelCatalogServiceSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ModelCatalogQuery),
    async (context) => {
      const query = context.req.valid('query');
      const { services } = await online.gateway.catalog(query.kind);
      if (!query.chatAgents || query.kind !== 'chat')
        return context.json({
          data: services,
          meta: { total: services.length },
        });
      // The chat panel's list: only the models people added as Chat Agents and the caller may talk to.
      const usable = usableChatAgents(
        await agents.agents.list(),
        await online.services.list(),
        await context.get('caller').chatAudience(),
      );
      const data = chatAgentModels(services, usable);
      return context.json({ data, meta: { total: data.length } });
    },
  );
  router.post(
    '/checkModel',
    guard,
    allow('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: 'Check that a model answers',
      operationId: 'agentsCheckModel',
      ...cliRoute({
        command: 'model check',
        flags: { modelService: { name: 'service' } },
        examples: ['model check --service openai --model gpt-5'],
      }),
      description:
        'Asks a model of a saved model service for a short answer. Needs `agents.agents` read. A model that does not answer is `ok: false` with the reason, not an error.',
      responses: { 200: dataResponse(ModelCheckSchema), ...apiErrorResponses },
    }),
    apiValidator('json', ModelRefSchema),
    async (context) =>
      context.json({
        data: await online.gateway.check(context.req.valid('json')),
      }),
  );

  // The providers "Add service" offers: the built-in ones, then those other plugins registered.
  router.get(
    '/modelProviders',
    scoped,
    allow('agents.services', 'read'),
    describeRoute({
      tags,
      summary: 'List model service providers',
      operationId: 'agentsListModelProviders',
      ...cliRoute({
        command: 'service providers',
        columns: ['name', 'title', 'kinds', 'keyRequired'],
      }),
      description:
        'Needs `agents.services` read. The providers a model service can use: the built-in ones first, then those other plugins registered on the server (`agents.models.providers.register`).',
      responses: {
        200: listResponse(ModelProviderSchema),
        ...apiErrorResponses,
      },
    }),
    (context) => {
      const data = online.providers.list();
      return context.json({ data, meta: { total: data.length } });
    },
  );
  router.get(
    '/services',
    scoped,
    allow('agents.services', 'read'),
    describeRoute({
      tags,
      summary: 'List model services',
      operationId: 'agentsListModelServices',
      ...cliRoute({
        command: 'service list',
        columns: ['name', 'title', 'provider', 'enabled', 'apiKeySet'],
      }),
      description:
        'Needs `agents.services` read. Keys are never answered, only whether one is set.',
      responses: {
        200: listResponse(ModelServiceViewSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const data = await online.services.list();
      return context.json({ data, meta: { total: data.length } });
    },
  );
  router.post(
    '/services',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Create a model service',
      operationId: 'agentsCreateModelService',
      ...cliRoute({
        command: 'service create',
        bodyFile: 'file',
        flags: { apiKey: { prompt: true } },
        examples: ['service create --title OpenAI --provider openai'],
      }),
      description:
        'Needs `agents.services` manage. The key is stored encrypted and never answered. With `addChatAgents`, a Chat Agent is added for each of its chat models (`chatAgents`).',
      responses: {
        201: dataResponse(ModelServiceSavedSchema, 'Created.'),
        400: invalidConnection,
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', CreateServiceSchema),
    async (context) => {
      const { addChatAgents: withAgents, ...input } = context.req.valid('json');
      const saved = await online.services.create(input);
      return context.json(
        {
          data: withAgents
            ? await addChatAgents(context.get('caller'), saved.models, saved)
            : saved,
        },
        201,
      );
    },
  );
  // The models a provider lists over a connection being edited or saved.
  router.post(
    '/discoverModels',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Discover the models a provider lists',
      operationId: 'agentsDiscoverModels',
      ...cliRoute({ command: 'service discover' }),
      description:
        "Asks the provider for its models over a connection being edited, or a saved service's (`service`), whose stored key is used when none is given. Needs `agents.services` manage. A provider that cannot be reached is `ok: false` with the reason, not an error.",
      responses: {
        200: dataResponse(ProviderModelsSchema),
        400: invalidConnection,
        404: noService,
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', ConnectionSchema),
    async (context) =>
      context.json({
        data: await online.services.models(context.req.valid('json')),
      }),
  );
  // Whether a model answers over a connection being edited or saved.
  router.post(
    '/checkConnection',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Check a model over a connection',
      operationId: 'agentsCheckConnection',
      ...cliRoute({ command: 'service check' }),
      description:
        "Asks a model for a short answer (an embedding, a ranking) over a connection being edited, or a saved service's. Needs `agents.services` manage. A model that does not answer is `ok: false` with the reason, not an error.",
      responses: {
        200: dataResponse(ModelCheckSchema),
        400: invalidConnection,
        404: noService,
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', ConnectionCheckSchema),
    async (context) =>
      context.json({
        data: await online.services.check(context.req.valid('json')),
      }),
  );
  router.patch(
    '/services/:serviceName',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Update a model service',
      operationId: 'agentsUpdateModelService',
      ...cliRoute({
        command: 'service update',
        args: ['serviceName'],
        bodyFile: 'file',
        flags: { serviceName: { name: 'service' } },
      }),
      description:
        'Needs `agents.services` manage. An omitted key keeps the stored one; `null` removes it. With `addChatAgents`, a Chat Agent is added for each chat model the update makes it offer (`chatAgents`).',
      responses: {
        200: dataResponse(ModelServiceSavedSchema),
        400: invalidConnection,
        404: noService,
        ...apiErrorResponses,
      },
    }),
    serviceParam,
    apiValidator('json', UpdateServiceSchema),
    async (context) => {
      const name = context.req.valid('param').serviceName;
      const { addChatAgents: withAgents, ...input } = context.req.valid('json');
      if (!withAgents)
        return context.json({
          data: await online.services.update(name, input),
        });
      // The models this update added, against the row it locked: not one another update added meanwhile.
      const { service, added } = await online.services.updateAdding(
        name,
        input,
      );
      return context.json({
        data: await addChatAgents(context.get('caller'), added, service),
      });
    },
  );
  router.delete(
    '/services/:serviceName',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Delete a model service',
      operationId: 'agentsDeleteModelService',
      ...cliRoute({
        command: 'service delete',
        args: ['serviceName'],
        flags: { serviceName: { name: 'service' } },
        confirm: 'Delete this model service? Agents using it stop answering.',
      }),
      description: 'Needs `agents.services` manage.',
      responses: {
        204: emptyResponse(),
        404: noService,
        ...apiErrorResponses,
      },
    }),
    serviceParam,
    async (context) => {
      await online.services.remove(context.req.valid('param').serviceName);
      return context.body(null, 204);
    },
  );
  return router;
}
