/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This program is offered under a commercial license.
 * For more information, see <https://www.nocobase.com/agreement>
 */

import Joi from 'joi';
import PluginErrorHandler from '@nocobase/plugin-error-handler';
import WorkflowPluginServer, {
  EventOptions,
  EXECUTION_STATUS,
  Trigger,
  validateCollectionField,
  WorkflowModel,
  getWorkflowExecutionLogMeta,
} from '@nocobase/plugin-workflow';
import { joinCollectionName, parseCollectionName } from '@nocobase/data-source-manager';
import Application from '@nocobase/server';
import { get, pick } from 'lodash';
import { Next } from '@nocobase/actions';
import { CONTEXT_TYPE, EVENT_TYPE, NAMESPACE } from '../common/constants';
import { ResourcerContext } from '@nocobase/resourcer';

type CustomActionTriggerEvent = [WorkflowModel, Record<string, any>];

const ASYNC_WORKFLOW_TRIGGER_DELAY_MS = 200;

class CustomActionInterceptionError extends Error {
  status = 400;
  messages: any[] = [];
  constructor(message: string) {
    super(message);
    this.name = 'CustomActionInterceptionError';
  }
}

export default class CustomActionTrigger extends Trigger {
  static TYPE = EVENT_TYPE;

  configSchema = Joi.object({
    type: Joi.number().valid(CONTEXT_TYPE.SINGLE_RECORD, CONTEXT_TYPE.MULTIPLE_RECORDS, CONTEXT_TYPE.GLOBAL).required(),
    collection: Joi.when('type', {
      is: Joi.valid(CONTEXT_TYPE.SINGLE_RECORD, CONTEXT_TYPE.MULTIPLE_RECORDS),
      then: Joi.string().required().messages({ 'any.required': 'Collection is required for record-based context' }),
      otherwise: Joi.string().allow(null, ''),
    }),
    appends: Joi.array().items(Joi.string()).optional(),
    triggerRoles: Joi.array().items(Joi.string().trim().strict()).unique(),
  });

  validateConfig(config: Record<string, any>) {
    const errors = super.validateConfig(config);
    if (errors) {
      return errors;
    }
    if (config.collection) {
      return validateCollectionField(config.collection, this.workflow.app.dataSourceManager);
    }
    return null;
  }

  private assertTriggerRole(context: ResourcerContext, workflow: WorkflowModel) {
    const triggerRoles: unknown = workflow.config?.triggerRoles;
    if (triggerRoles === undefined || (Array.isArray(triggerRoles) && triggerRoles.length === 0)) {
      return;
    }

    const currentRoles: string[] = context.state.currentRoles ?? [];
    if (
      currentRoles.includes('root') ||
      (Array.isArray(triggerRoles) && currentRoles.some((role) => triggerRoles.includes(role)))
    ) {
      return;
    }
    context.throw(403, context.t('You do not have permission to trigger this workflow.', { ns: NAMESPACE }));
  }

  async globalTriggerAction(context: ResourcerContext, next: Next) {
    const { triggerWorkflows, values = {} } = context.action.params;

    const { currentUser, currentRole } = context.state;
    const { model: UserModel } = this.workflow.db.getCollection('users');
    const userInfo = {
      user: UserModel.build(currentUser).desensitize(),
      roleName: currentRole,
    };

    const triggerWorkflowsMap = new Map();
    const triggerWorkflowsArray = [];
    for (const trigger of triggerWorkflows.split(',')) {
      if (!trigger.trim()) {
        continue;
      }
      const [key, path] = trigger.split('!');
      triggerWorkflowsMap.set(key, path);
      triggerWorkflowsArray.push(key);
    }

    const enabledWorkflows = Array.from(this.workflow.enabledCache.values());
    const workflows = [];
    for (const key of triggerWorkflowsArray) {
      const workflow = enabledWorkflows.find((item) => item.key === key);
      if (
        workflow &&
        workflow.type === (<typeof CustomActionTrigger>this.constructor).TYPE &&
        (workflow.config?.type === CONTEXT_TYPE.GLOBAL || workflow.config?.type == null)
      ) {
        this.assertTriggerRole(context, workflow);
        workflows.push(workflow);
      }
    }

    const syncGroup: CustomActionTriggerEvent[] = [];
    const asyncGroup: CustomActionTriggerEvent[] = [];
    for (const workflow of workflows) {
      const event: CustomActionTriggerEvent = [workflow, { data: values, ...userInfo }];
      (workflow.sync ? syncGroup : asyncGroup).push(event);
    }

    await this.processEvents({
      events: [syncGroup, asyncGroup],
      context,
      next,
    });
  }

  triggerAction = async (context: ResourcerContext, next: Next) => {
    const {
      resourceName,
      params: { filterByTk, values, triggerWorkflows = '', associatedIndex },
    } = context.action;

    if (!triggerWorkflows) {
      return context.throw(400, 'parameter "triggerWorkflows" is required');
    }

    if (resourceName === 'workflows') {
      return this.globalTriggerAction(context, next);
    }

    const { currentUser, currentRole } = context.state;
    const { model: UserModel } = this.workflow.db.getCollection('users');
    const userInfo = {
      user: UserModel.build(currentUser).desensitize(),
      roleName: currentRole,
    };

    const dataSourceHeader = context.get('x-data-source') || 'main';

    const { collectionManager } = (<Application>context.app).dataSourceManager.dataSources.get(dataSourceHeader) ?? {};
    if (!collectionManager) {
      return context.throw(400, 'Data source not found');
    }
    const repository = collectionManager.getRepository(resourceName, associatedIndex);
    const jointCollectionName = joinCollectionName(dataSourceHeader, repository.collection.name);

    const triggerWorkflowsMap = new Map();
    const triggerWorkflowsArray = [];
    for (const trigger of triggerWorkflows.split(',')) {
      if (!trigger.trim()) {
        continue;
      }
      const [key, path] = trigger.split('!');
      triggerWorkflowsMap.set(key, path);
      triggerWorkflowsArray.push(key);
    }

    const enabledWorkflows = Array.from(this.workflow.enabledCache.values());
    const workflows = [];
    for (const key of triggerWorkflowsArray) {
      const workflow = enabledWorkflows.find((item) => item.key === key);
      if (
        workflow &&
        workflow.type === (<typeof CustomActionTrigger>this.constructor).TYPE &&
        workflow.config?.collection === jointCollectionName
      ) {
        this.assertTriggerRole(context, workflow);
        workflows.push(workflow);
      }
    }

    // Extract ACL scope filter (e.g., from "own data" scope configuration)
    const scopeFilter = context.permission?.parsedParams?.filter;

    const syncGroup: CustomActionTriggerEvent[] = [];
    const asyncGroup: CustomActionTriggerEvent[] = [];
    for (const workflow of workflows) {
      const event: CustomActionTriggerEvent = [workflow, {}];
      const { appends = [] } = workflow.config;
      const dataPath = triggerWorkflowsMap.get(workflow.key);
      const formData = dataPath ? get(values, dataPath) : values;
      let data = formData;
      if (filterByTk != null) {
        if (Array.isArray(filterByTk)) {
          data = (await repository.find({ filterByTk, appends, context, filter: scopeFilter })).map((item) =>
            Object.assign(item.toJSON(), formData),
          );
        } else {
          data = await repository.findOne({ filterByTk, appends, context, filter: scopeFilter });
          if (!data) {
            if (scopeFilter) {
              return context.throw(403, 'No permissions');
            }
            continue;
          }
          if (typeof data.toJSON === 'function') {
            data = data.toJSON();
            // NOTE: for edit form
            Object.assign(data, formData);
          }
        }
      }
      event[1] = { data, ...userInfo };
      (workflow.sync ? syncGroup : asyncGroup).push(event);
    }

    await this.processEvents({
      events: [syncGroup, asyncGroup],
      context,
      next,
    });
  };

  constructor(workflow: WorkflowPluginServer) {
    super(workflow);

    this.workflow.app.dataSourceManager.afterAddDataSource((dataSource) => {
      dataSource.resourceManager.registerActionHandler('trigger', this.triggerAction);
      dataSource.acl.setAvailableAction('trigger', {
        displayName: `{{t("Trigger workflow", { ns: "${NAMESPACE}" })}}`,
      });
      dataSource.acl.setAvailableAction('triggerNew', {
        displayName: `{{t("Trigger workflow", { ns: "${NAMESPACE}" })}}`,
        onNewRecord: true,
      });

      // When a `:trigger` request has no filterByTk, it targets a not-yet-persisted record.
      // Rewrite actionName to `triggerNew` so ACL evaluates the new-data permission, then
      // restore it before the handler runs so everything downstream sees the real action.
      // Handler dispatch uses the immutable Action.name, so the rewrite never affects it.
      dataSource.resourceManager.use(
        async (ctx, next) => {
          const { resourceName, actionName, params } = ctx.action ?? {};
          if (actionName === 'trigger' && resourceName !== 'workflows' && params?.filterByTk == null) {
            ctx.action.actionName = 'triggerNew';
            ctx.state.__customActionTriggerRenamed = true;
          }
          await next();
        },
        { tag: 'customActionTriggerRename', before: 'acl', after: 'auth' },
      );
      dataSource.resourceManager.use(
        async (ctx, next) => {
          if (ctx.state.__customActionTriggerRenamed) {
            ctx.action.actionName = 'trigger';
          }
          await next();
        },
        { tag: 'customActionTriggerRestore', after: 'acl' },
      );

      // The trigger handler checks each matching workflow's role restrictions before executing any of them.
      dataSource.acl.allow('workflows', ['trigger'], 'loggedIn');
    });

    (workflow.app.pm.get(PluginErrorHandler) as PluginErrorHandler).errorHandler.register(
      (err) => err.name === 'CustomActionInterceptionError',
      async (err, ctx) => {
        ctx.body = {
          errors: err.messages,
        };
        ctx.status = err.status;
      },
    );
  }

  private async processEvents({
    events: [syncGroup = [], asyncGroup = []],
    context,
    next,
  }: {
    events: [CustomActionTriggerEvent[], CustomActionTriggerEvent[]];
    context: ResourcerContext;
    next: Next;
  }) {
    if (!syncGroup.length && !asyncGroup.length) {
      context.logger.warn('No workflow triggered');
      return context.throw(500, 'No action done, please contact the administrator');
    }

    const { resourceName, actionName } = context.action;

    for (const [index, event] of syncGroup.entries()) {
      const workflow = event[0];
      const syncLogMeta = {
        workflowId: workflow.id,
        workflowKey: workflow.key,
        workflowTitle: workflow.title,
        resourceName,
        actionName,
        currentSyncOrder: index + 1,
        totalSyncWorkflows: syncGroup.length,
        remainingSyncWorkflows: syncGroup.length - index - 1,
        pendingAsyncWorkflows: asyncGroup.length,
      };

      context.logger.debug('[Workflow custom-action]: executing sync workflow', syncLogMeta);

      const processor = await this.workflow.trigger(workflow, event[1], { httpContext: context });
      // NOTE: workflow trigger failed
      if (!processor) {
        context.logger.error(
          '[Workflow custom-action]: sync workflow trigger failed before execution created',
          syncLogMeta,
        );
        return context.throw(500);
      }

      const { lastSavedJob, nodesMap } = processor;
      const lastNode = nodesMap.get(lastSavedJob?.nodeId);
      // NOTE: passthrough
      if (processor.execution.status === EXECUTION_STATUS.RESOLVED) {
        if (lastNode?.type === 'end') {
          context.logger.debug('[Workflow custom-action]: sync workflow ended request chain on end node', {
            ...syncLogMeta,
            ...getWorkflowExecutionLogMeta(workflow, processor),
          });
          // NOTE: response will be set in data-wrapper middleware
          return;
        }
        context.logger.debug('[Workflow custom-action]: sync workflow finished successfully', {
          ...syncLogMeta,
          ...getWorkflowExecutionLogMeta(workflow, processor),
        });
        continue;
      }
      // NOTE: intercept
      if (processor.execution.status < EXECUTION_STATUS.STARTED) {
        if (lastNode?.type !== 'end') {
          context.logger.error('[Workflow custom-action]: sync workflow failed', {
            ...syncLogMeta,
            ...getWorkflowExecutionLogMeta(workflow, processor),
          });
          return context.throw(500, 'Workflow on your action failed, please contact the administrator');
        }

        context.logger.warn('[Workflow custom-action]: sync workflow intercepted request on end node', {
          ...syncLogMeta,
          ...getWorkflowExecutionLogMeta(workflow, processor),
        });
        const err = new CustomActionInterceptionError('Request is intercepted by workflow');
        err.status = 400;
        err.messages = context.state.messages;
        return context.throw(err.status, err);
      }
      // NOTE: should not be pending
      context.logger.error('[Workflow custom-action]: sync workflow is still pending after trigger', {
        ...syncLogMeta,
        ...getWorkflowExecutionLogMeta(workflow, processor),
      });
      return context.throw(500, 'Workflow on your action hangs, please contact the administrator');
    }

    await next();

    this.scheduleAsyncWorkflowTriggers(context, asyncGroup);
  }

  private scheduleAsyncWorkflowTriggers(context: ResourcerContext, events: CustomActionTriggerEvent[]) {
    if (!events.length) {
      return;
    }

    const triggerAsyncWorkflows = () => {
      const triggerAsyncWorkflow = async (workflow: WorkflowModel, values: Record<string, any>) => {
        await this.workflow.trigger(workflow, values);
      };

      setTimeout(() => {
        for (const [workflow, values] of events) {
          triggerAsyncWorkflow(workflow, values).catch((error) => {
            context.logger.error('[Workflow custom-action]: async workflow trigger failed', {
              error,
              workflowId: workflow.id,
              workflowKey: workflow.key,
              workflowTitle: workflow.title,
            });
          });
        }
      }, ASYNC_WORKFLOW_TRIGGER_DELAY_MS);
    };

    if (context.res.writableEnded) {
      triggerAsyncWorkflows();
      return;
    }

    context.res.once('finish', triggerAsyncWorkflows);
  }

  validateContext(values: any, workflow: WorkflowModel) {
    const { type } = workflow.config;
    if (type === CONTEXT_TYPE.SINGLE_RECORD) {
      if (!values.data) {
        return {
          data: 'Data is required',
        };
      }
    }
    if (type === CONTEXT_TYPE.MULTIPLE_RECORDS) {
      if (!values.filterByTk?.length) {
        return {
          filterByTk: 'filterByTk is required',
        };
      }
    }
    return null;
  }

  async execute(workflow: WorkflowModel, values: Record<string, any>, options: EventOptions) {
    const { userId } = values;
    if (userId == null) {
      throw new Error('user is not provided');
    }
    const UserRepo = this.workflow.app.db.getRepository('users');
    const actor = await UserRepo.findOne({
      filterByTk: typeof userId === 'object' ? userId['id'] : userId,
      appends: ['roles'],
    });
    if (!actor) {
      throw new Error('user not found');
    }
    const { roles, ...user } = actor.desensitize().get();
    const userInfo = {
      user,
      roleName: values.roleName || roles?.[0]?.name,
    };

    let { data, filterByTk } = values;
    const { type, collection: jointCollectionName, appends } = workflow.config;
    if (!type) {
      return this.workflow.trigger(
        workflow,
        {
          data,
          ...userInfo,
        },
        options,
      );
    }

    const [dataSourceName, collectionName] = parseCollectionName(jointCollectionName);
    const dataSource = this.workflow.app.dataSourceManager.dataSources.get(dataSourceName);
    if (!dataSource) {
      throw new Error(`Data source ${dataSourceName} not found`);
    }
    const collection = dataSource.collectionManager.getCollection(collectionName);
    if (!collection) {
      throw new Error(`Collection ${collectionName} not found`);
    }
    const { filterTargetKey, repository } = collection;

    if (type === CONTEXT_TYPE.MULTIPLE_RECORDS) {
      data = (await repository.find({ filterByTk, appends })).map((item) => item.toJSON());
    } else {
      let loadNeeded = false;
      if (data && typeof data === 'object') {
        filterByTk = collection.isMultiFilterTargetKey()
          ? pick(
              data,
              collection.filterTargetKey.sort((a: string, b: string) => a.localeCompare(b)),
            )
          : get(data, collection.filterTargetKey);
      } else {
        filterByTk = data;
        loadNeeded = true;
      }
      if (loadNeeded || appends?.length) {
        data = await repository.findOne({
          filterByTk,
          appends,
        });
      }
    }

    return this.workflow.trigger(
      workflow,
      {
        data,
        ...userInfo,
      },
      options,
    );
  }
}
