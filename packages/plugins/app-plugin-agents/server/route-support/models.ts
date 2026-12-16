import type { ApiResponseObject } from '@nocobase/app-server/router';
/** Shared schemas and request helpers for the Agents models API. */
import { apiErrorResponse, apiValidator } from '@nocobase/app-server/router';
import { type MiddlewareHandler } from 'hono';
import { type SettingsAction } from '../../shared/access.js';
import { newChatAgent } from '../../shared/agents.js';
import {
  type ModelOption,
  type ModelServiceSaved,
  type ModelServiceView,
  type ServiceChatAgents,
} from '../../shared/models.js';
import { type Agents } from '../composition.js';
import { forbidden, ProtocolError } from '../kernel/errors.js';
import { type AdminCaller, type AdminEnv } from './admin.js';
import { ServiceParams } from './schemas.js';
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
/** Shared request helpers for models endpoints. */
export function modelsRequestHelpers(
  agents: Agents,
  options: ModelRoutesOptions = {},
): {
  online: Agents['models'];
  allow: (
    item: 'agents.services' | 'agents.agents',
    action: SettingsAction,
  ) => MiddlewareHandler<AdminEnv>;
  serviceParam: ReturnType<typeof apiValidator<typeof ServiceParams, 'param'>>;
  addChatAgents: (
    caller: AdminCaller,
    added: readonly ModelOption[],
    saved: ModelServiceView,
  ) => Promise<ModelServiceSaved>;
  invalidConnection: ApiResponseObject;
  noService: ApiResponseObject;
} {
  const logger = options.logger ?? {
    error: (details, message) => console.error(message, details),
  };
  const online = agents.models;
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
  return {
    online,
    allow,
    serviceParam,
    addChatAgents,
    invalidConnection,
    noService,
  };
}

export type { Agents } from '../composition.js';
export { chatAgentModels } from '../core/agents/index.js';
export { usableChatAgents } from '../core/agents/index.js';
export { domainRouter } from '../kernel/http.js';
export type { AdminEnv } from './admin.js';
export { tags } from './openapi.js';
export { ModelCatalogQuery } from './schemas.js';
export { ModelCatalogServiceSchema } from './schemas.js';
export { ModelCheckSchema } from './schemas.js';
export { ModelProviderSchema } from './schemas.js';
export { ModelServiceSavedSchema } from './schemas.js';
export { ModelServiceViewSchema } from './schemas.js';
export { ProviderModelsSchema } from './schemas.js';
export { ConnectionCheckSchema } from '../online/services.js';
export { ConnectionSchema } from '../online/services.js';
export { CreateServiceSchema } from '../online/services.js';
export { ModelRefSchema } from '../online/services.js';
export { UpdateServiceSchema } from '../online/services.js';

export { ChatModelServiceSchema } from './schemas.js';
