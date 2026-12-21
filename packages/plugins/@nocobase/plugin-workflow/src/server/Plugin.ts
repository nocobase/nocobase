/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import path from 'path';

import { Snowflake } from 'nodejs-snowflake';
import { col, fn, Transactionable } from 'sequelize';
import type { Sequelize } from 'sequelize';
import { LRUCache } from 'lru-cache';

import { Op } from '@nocobase/database';
import { Plugin } from '@nocobase/server';
import { Registry, uid } from '@nocobase/utils';
import { SequelizeCollectionManager } from '@nocobase/data-source-manager';
import { Logger, LoggerOptions } from '@nocobase/logger';

import Dispatcher, { EventOptions } from './Dispatcher';
import Processor, { ProcessorRerunOptions } from './Processor';
import ExecutionTimeoutManager from './ExecutionTimeoutManager';
import RunningExecutionRegistry from './RunningExecutionRegistry';
import initActions from './actions';
import { NodeValidationError } from './actions/nodes';
import { WorkflowValidationError } from './actions/workflows';
import { EXECUTION_STATUS } from './constants';
import initFunctions, { CustomFunction } from './functions';
import Trigger from './triggers';
import CollectionTrigger from './triggers/CollectionTrigger';
import ScheduleTrigger from './triggers/ScheduleTrigger';
import { Instruction, InstructionInterface } from './instructions';
import CalculationInstruction from './instructions/CalculationInstruction';
import ConditionInstruction from './instructions/ConditionInstruction';
import EndInstruction from './instructions/EndInstruction';
import OutputInstruction from './instructions/OutputInstruction';
import CreateInstruction from './instructions/CreateInstruction';
import DestroyInstruction from './instructions/DestroyInstruction';
import QueryInstruction from './instructions/QueryInstruction';
import UpdateInstruction from './instructions/UpdateInstruction';
import MultiConditionsInstruction from './instructions/MultiConditionsInstruction';

import type { ExecutionModel, JobModel, WorkflowModel } from './types';
import WorkflowRepository from './repositories/WorkflowRepository';
import type { Transaction } from '@nocobase/database';
import { NAMESPACE } from '../common/constants';

type ID = number | string;
type DetailsTree = { use?: string; subModels?: { grid?: { use?: string } } };
type TransactionWithSequelize = Transaction & { sequelize?: Sequelize };
type TaskStats = { pending: number; all: number };
export type TaskStatsRow = {
  userId: number;
  workflowKey: string;
  type: string;
  pending: number;
  all: number;
};
export type RepairTaskStatsOptions = {
  userIds?: number[];
  workflowKeys?: string[];
  types?: string[];
  transaction?: Transaction;
  silent?: boolean;
};
export type TaskStatsProvider = {
  collectTaskStats: (
    options: RepairTaskStatsOptions,
    context: { plugin: PluginWorkflowServer },
  ) => Promise<TaskStatsRow[]>;
};

export const WORKER_JOB_WORKFLOW_PROCESS = 'workflow:process';

export default class PluginWorkflowServer extends Plugin {
  instructions: Registry<InstructionInterface> = new Registry();
  triggers: Registry<Trigger> = new Registry();
  functions: Registry<CustomFunction> = new Registry();
  enabledCache: Map<number, WorkflowModel> = new Map();
  snowflake: Snowflake;

  private dispatcher = new Dispatcher(this);
  public readonly timeoutManager = new ExecutionTimeoutManager(this);
  public readonly runningExecutionRegistry = new RunningExecutionRegistry();

  public get channelPendingExecution() {
    return `${this.name}.pendingExecution`;
  }

  private loggerCache: LRUCache<string, Logger>;
  private meter = null;
  private checker: NodeJS.Timeout | null = null;
  private taskStatsProviders = new Map<string, TaskStatsProvider>();

  private onBeforeSave = async (instance: WorkflowModel, { transaction, cycling }) => {
    if (cycling) {
      return;
    }
    const Model = <typeof WorkflowModel>instance.constructor;

    if (!instance.key) {
      instance.set('key', uid());
    }

    if (instance.enabled) {
      instance.set('current', true);
    }

    const previous = await Model.findOne({
      where: {
        key: instance.key,
        current: true,
        id: {
          [Op.ne]: instance.id,
        },
      },
      transaction,
    });
    if (!previous) {
      instance.set('current', true);
    } else if (instance.current) {
      // NOTE: set to `null` but not `false` will not violate the unique index
      // @ts-ignore
      await previous.update(
        { enabled: false, current: null },
        {
          transaction,
          cycling: true,
        },
      );

      this.toggle(previous, false, { transaction });
    }
  };

  private onAfterCreate = async (model: WorkflowModel, { transaction }) => {
    const WorkflowStatsModel = this.db.getModel('workflowStats');
    let stats = await WorkflowStatsModel.findOne({
      where: { key: model.key },
      transaction,
    });
    if (!stats) {
      stats = await model.createStats({ executed: 0 }, { transaction });
    }
    model.stats = stats;
    model.versionStats = await model.createVersionStats({ id: model.id }, { transaction });
    if (model.enabled) {
      this.toggle(model, true, { transaction });
    }
  };

  private onAfterUpdate = async (model: WorkflowModel, { transaction }) => {
    model.stats = await model.getStats({ transaction });
    model.versionStats = await model.getVersionStats({ transaction });
    this.toggle(model, model.enabled, { transaction });
  };

  private onAfterDestroy = async (model: WorkflowModel, { transaction }) => {
    this.toggle(model, false, { transaction });

    const TaskRepo = this.db.getRepository('workflowTasks');
    await TaskRepo.destroy({
      filter: {
        workflowId: model.id,
      },
      transaction,
    });
  };

  // [Life Cycle]:
  //   * load all workflows in db
  //   * add all hooks for enabled workflows
  //   * add hooks for create/update[enabled]/delete workflow to add/remove specific hooks
  private onAfterStart = async () => {
    const collection = this.db.getCollection('workflows');
    const workflows = await collection.repository.find({
      appends: ['versionStats'],
    });

    for (const workflow of workflows) {
      // NOTE: workflow stats may not be created in migration (for compatibility)
      if (workflow.current) {
        workflow.stats = await workflow.getStats();
        if (!workflow.stats) {
          workflow.stats = await workflow.createStats({ executed: 0 });
        }
      }
      // NOTE: workflow stats may not be created in migration (for compatibility)
      if (!workflow.versionStats) {
        workflow.versionStats = await workflow.createVersionStats({ executed: 0 });
      }

      if (workflow.enabled) {
        this.toggle(workflow, true, { silent: true });
      }
    }

    this.checker = setInterval(() => {
      this.dispatcher.recover({ gracePeriod: 60_000 });
    }, 300_000);

    await this.timeoutManager.load();

    this.app.on('workflow:recover', () => {
      this.app.logger.info('workflow:recover');
      this.dispatcher.recover();
    });

    this.dispatcher.setReady(true);

    // check for queueing executions
    this.getLogger('dispatcher').info('(starting) check for queueing executions');
    this.dispatcher.recover();
  };

  private onBeforeStop = async () => {
    if (this.checker) {
      clearInterval(this.checker);
    }
    await this.timeoutManager.unload();

    await this.dispatcher.beforeStop();

    this.app.logger.info(`stopping workflow plugin before app (${this.app.name}) shutdown...`);
    for (const workflow of this.enabledCache.values()) {
      this.toggle(workflow, false, { silent: true });
    }

    this.loggerCache.clear();
  };

  async handleSyncMessage(message) {
    if (message.type === 'statusChange') {
      if (message.enabled) {
        let workflow = this.enabledCache.get(message.workflowId);
        if (workflow) {
          await workflow.reload();
        } else {
          workflow = await this.db.getRepository('workflows').findOne({
            filterByTk: message.workflowId,
          });
        }
        if (workflow) {
          this.toggle(workflow, true, { silent: true });
        }
      } else {
        const workflow = this.enabledCache.get(message.workflowId);
        if (workflow) {
          this.toggle(workflow, false, { silent: true });
        }
      }
    }
  }

  public serving() {
    return this.app.serving(WORKER_JOB_WORKFLOW_PROCESS);
  }

  public async abortExecutionIfExpired(execution: ExecutionModel, options: { transaction?: Transaction } = {}) {
    return this.timeoutManager.abortExecutionIfExpired(execution, options);
  }

  public registerRunningExecution(executionId: number | string, abort: (reason?: string) => void) {
    return this.runningExecutionRegistry.register(executionId, { abort });
  }

  public unregisterRunningExecution(executionId: number | string) {
    this.runningExecutionRegistry.unregister(executionId);
  }

  public abortRunningExecution(executionId: number | string, reason?: string) {
    return this.runningExecutionRegistry.abort(executionId, reason);
  }

  /**
   * @experimental
   */
  getLogger(workflowId: ID = 'dispatcher'): Logger {
    const now = new Date();
    const date = `${now.getFullYear()}-${`0${now.getMonth() + 1}`.slice(-2)}-${`0${now.getDate()}`.slice(-2)}`;
    const key = `${date}-${workflowId}`;
    if (this.loggerCache.has(key)) {
      return this.loggerCache.get(key) as Logger;
    }

    const logger = this.createLogger({
      dirname: path.join('workflows', String(workflowId)),
      filename: '%DATE%.log',
    } as LoggerOptions);

    this.loggerCache.set(key, logger);

    return logger;
  }

  /**
   * @experimental
   * @param {WorkflowModel} workflow
   * @returns {boolean}
   */
  isWorkflowSync(workflow: WorkflowModel): boolean {
    const trigger = this.triggers.get(workflow.type);
    if (!trigger) {
      throw new Error(`invalid trigger type ${workflow.type} of workflow ${workflow.id}`);
    }
    return trigger.sync ?? workflow.sync;
  }

  public registerTrigger<T extends Trigger>(type: string, trigger: T | { new (p: Plugin): T }) {
    if (typeof trigger === 'function') {
      this.triggers.register(type, new trigger(this));
    } else if (trigger) {
      this.triggers.register(type, trigger);
    } else {
      throw new Error('invalid trigger type to register');
    }
  }

  public registerInstruction(
    type: string,
    instruction: InstructionInterface | { new (p: Plugin): InstructionInterface },
  ) {
    if (typeof instruction === 'function') {
      this.instructions.register(type, new instruction(this));
    } else if (instruction) {
      this.instructions.register(type, instruction);
    } else {
      throw new Error('invalid instruction type to register');
    }
  }

  private initTriggers<T extends Trigger>(more: { [key: string]: T | { new (p: Plugin): T } } = {}) {
    this.registerTrigger('collection', CollectionTrigger);
    this.registerTrigger('schedule', ScheduleTrigger);

    for (const [name, trigger] of Object.entries(more)) {
      this.registerTrigger(name, trigger);
    }
  }

  private initInstructions<T extends Instruction>(more: { [key: string]: T | { new (p: Plugin): T } } = {}) {
    this.registerInstruction('calculation', CalculationInstruction);
    this.registerInstruction('condition', ConditionInstruction);
    this.registerInstruction('multi-conditions', MultiConditionsInstruction);
    this.registerInstruction('end', EndInstruction);
    this.registerInstruction('output', OutputInstruction);
    this.registerInstruction('create', CreateInstruction);
    this.registerInstruction('destroy', DestroyInstruction);
    this.registerInstruction('query', QueryInstruction);
    this.registerInstruction('update', UpdateInstruction);

    for (const [name, instruction] of Object.entries({ ...more })) {
      this.registerInstruction(name, instruction);
    }
  }

  private registerErrorHandlers() {
    const PluginErrorHandler = this.app.pm.get('error-handler') as any;
    if (PluginErrorHandler?.errorHandler) {
      PluginErrorHandler.errorHandler.register(
        (err) => err instanceof NodeValidationError || err.name === 'NodeValidationError',
        (err, ctx) => {
          ctx.status = err.status;
          ctx.body = {
            errors: Object.values(err.errors).map((message) => ({ message })),
          };
        },
      );
      PluginErrorHandler.errorHandler.register(
        (err) => err instanceof WorkflowValidationError || err.name === 'WorkflowValidationError',
        (err, ctx) => {
          ctx.status = err.status;
          ctx.body = {
            errors: Object.values(err.errors).map((message) => ({ message })),
          };
        },
      );
    }
  }

  async beforeLoad() {
    this.db.registerRepositories({
      WorkflowRepository,
    });

    const PluginRepo = this.db.getRepository<any>('applicationPlugins');
    const pluginRecord = await PluginRepo.findOne({
      filter: { name: this.name },
    });
    this.snowflake = new Snowflake({
      custom_epoch: pluginRecord?.createdAt.getTime(),
      instance_id: this.app.instanceId,
    });
  }

  /**
   * @internal
   */
  async load() {
    const { db, options } = this;

    initActions(this);
    this.initTriggers(options.triggers);
    this.initInstructions(options.instructions);
    initFunctions(this, options.functions);
    this.registerErrorHandlers();
    this.functions.register('instanceId', () => this.app.instanceId);
    this.functions.register('epoch', () => 1605024000);
    this.functions.register('genSnowflakeId', () => this.app.snowflakeIdGenerator.generate());

    this.loggerCache = new LRUCache({
      max: 20,
      updateAgeOnGet: true,
      dispose(logger) {
        const cachedLogger = logger as Logger | undefined;
        if (!cachedLogger) {
          return;
        }

        cachedLogger.silent = true;
        if (typeof cachedLogger.close === 'function') {
          cachedLogger.close();
        }
      },
    });

    this.meter = this.app.telemetry.metric.getMeter();
    if (this.meter) {
      const counter = this.meter.createObservableGauge('workflow.events.counter');
      counter.addCallback((result) => {
        result.observe(this.dispatcher.getEventsCount());
      });
    }

    this.app.acl.registerSnippet({
      name: `pm.${this.name}.workflows`,
      actions: [
        'workflows:*',
        'workflows.nodes:*',
        'executions:list',
        'executions:get',
        'executions.jobs:list',
        'executions:cancel',
        'executions:destroy',
        'flow_nodes:update',
        'flow_nodes:destroy',
        'flow_nodes:destroyBranch',
        'flow_nodes:duplicate',
        'flow_nodes:move',
        'flow_nodes:test',
        'jobs:get',
        'workflowCategories:*',
      ],
    });

    this.app.acl.registerSnippet({
      name: 'ui.workflows',
      actions: ['workflows:list'],
    });

    this.app.acl.allow('userWorkflowTasks', 'listMine', 'loggedIn');
    this.app.acl.allow('userWorkflowTaskStats', 'listMine', 'loggedIn');

    db.on('workflows.beforeSave', this.onBeforeSave);
    db.on('workflows.afterCreate', this.onAfterCreate);
    db.on('workflows.afterUpdate', this.onAfterUpdate);
    db.on('workflows.afterDestroy', this.onAfterDestroy);

    // A late layout-only save must not recreate a deleted details block without its field grid.
    db.on('flowModels.beforeInsertTree', (model: DetailsTree, { context }) => {
      if ((model.use === 'NodeDetailsModel' || model.use === 'ApprovalDetailsModel') && !model.subModels?.grid?.use) {
        const message = 'The workflow details block or its grid is missing. Refresh the page before saving again.';
        throw Object.assign(new Error(context?.t?.(message, { ns: NAMESPACE }) ?? this.t(message)), {
          status: 409,
          logLevel: 'warn',
        });
      }
    });

    this.app.on('afterStart', this.onAfterStart);
    this.app.on('beforeStop', this.onBeforeStop);

    this.app.eventQueue.subscribe(this.channelPendingExecution, {
      idle: () => this.serving() && this.dispatcher.idle,
      process: this.dispatcher.onQueueTask,
    });
  }

  private toggle(
    workflow: WorkflowModel,
    enable?: boolean,
    { silent, transaction }: { silent?: boolean } & Transactionable = {},
  ) {
    const type = workflow.get('type');
    const trigger = this.triggers.get(type);
    if (!trigger) {
      this.getLogger(workflow.id).error(`trigger type ${workflow.type} of workflow ${workflow.id} is not implemented`, {
        workflowId: workflow.id,
      });
      return;
    }
    const next = enable ?? workflow.get('enabled');
    if (next) {
      // NOTE: remove previous listener if config updated
      const prev = workflow.previous();
      if (prev.config) {
        trigger.off({ ...workflow.get(), ...prev });
        this.getLogger(workflow.id).info(`toggle OFF workflow ${workflow.id} based on configuration before updated`, {
          workflowId: workflow.id,
        });
      }
      trigger.on(workflow);
      this.getLogger(workflow.id).info(`toggle ON workflow ${workflow.id}`, {
        workflowId: workflow.id,
      });

      this.enabledCache.set(workflow.id, workflow);
    } else {
      trigger.off(workflow);
      this.getLogger(workflow.id).info(`toggle OFF workflow ${workflow.id}`, {
        workflowId: workflow.id,
      });

      this.enabledCache.delete(workflow.id);
    }
    if (!silent) {
      this.sendSyncMessage(
        {
          type: 'statusChange',
          workflowId: workflow.id,
          enabled: next,
        },
        { transaction },
      );
    }
  }

  public trigger(
    workflow: WorkflowModel,
    context: object,
    options: EventOptions = {},
  ): void | Promise<Processor | null | void> {
    return this.dispatcher.trigger(workflow, context, options);
  }

  public async rerun(execution: ExecutionModel | ID, rerun?: ProcessorRerunOptions): Promise<void> {
    return this.dispatcher.enqueue({ executionId: this.getModelId(execution), rerun: rerun ?? {} });
  }

  public recover() {
    return this.dispatcher.recover();
  }

  /**
   * Persist the current job state and publish a poke that evaluates that state.
   *
   * PENDING resume calls are valid for instructions such as delay and sequential approval.
   * Callers that aggregate multiple user actions must only call this method when their
   * atomic update changes the job from PENDING to a terminal status.
   * Persistence and queue publication failures are logged and rethrown to awaiting callers.
   */
  public async resume(job: JobModel): Promise<void> {
    const executionId = job.executionId ?? job.execution?.id;
    if (executionId == null) {
      this.getLogger('dispatcher').warn(`execution id of job (${job.id}) not found, resume ignored`);
      return;
    }

    try {
      if (job.changed()) {
        await job.save();
      }
    } catch (error) {
      this.getLogger('dispatcher').error(
        `persisting job (${job.id}) before resuming execution (${executionId}) failed`,
        { error, executionId, jobId: job.id },
      );
      throw error;
    }

    try {
      await this.dispatcher.enqueue({ executionId, jobId: job.id });
      this.getLogger('dispatcher').info(`execution (${executionId}) resuming from job (${job.id}) published to queue`);
    } catch (error) {
      this.getLogger('dispatcher').error(
        `publishing resume task for execution (${executionId}) from job (${job.id}) failed`,
        { error, executionId, jobId: job.id },
      );
      throw error;
    }
  }

  /**
   * Start a deferred execution
   * @experimental
   */
  public async start(execution: ExecutionModel | ID): Promise<void> {
    if (typeof execution !== 'string' && typeof execution !== 'number') {
      if (
        execution.status !== EXECUTION_STATUS.QUEUEING &&
        execution.status !== EXECUTION_STATUS.STARTED &&
        execution.status != null
      ) {
        return;
      }
      if (execution.status === EXECUTION_STATUS.STARTED && execution.startedAt) {
        return;
      }
    }
    return this.dispatcher.enqueue({ executionId: this.getModelId(execution) });
  }

  public createProcessor(execution: ExecutionModel, options = {}): Processor {
    return new Processor(execution, { ...options, plugin: this });
  }

  private getModelId(input: ExecutionModel | ID): ID {
    return typeof input === 'string' || typeof input === 'number' ? input : input.id;
  }

  async execute(workflow: WorkflowModel, values, options: EventOptions = {}) {
    const trigger = this.triggers.get(workflow.type);
    if (!trigger) {
      throw new Error(`trigger type "${workflow.type}" of workflow ${workflow.id} is not registered`);
    }
    if (!trigger.execute) {
      throw new Error(`"execute" method of trigger ${workflow.type} is not implemented`);
    }
    return trigger.execute(workflow, values, options);
  }

  /**
   * @experimental
   * @param {string} dataSourceName
   * @param {Transaction} transaction
   * @param {boolean} create Create a new transaction when the input transaction does not belong to this data source.
   * @returns {Transaction}
   */
  useDataSourceTransaction(
    dataSourceName?: string,
    transaction?: Transaction | null,
    create?: false,
  ): Transaction | undefined;
  useDataSourceTransaction(
    dataSourceName: string | undefined,
    transaction: Transaction | null | undefined,
    create: true,
  ): Transaction | Promise<Transaction> | undefined;
  useDataSourceTransaction(dataSourceName = 'main', transaction?: Transaction | null, create = false) {
    const dataSource = this.app.dataSourceManager.dataSources.get(dataSourceName);
    if (!dataSource) {
      throw new Error(`data source ${dataSourceName} is not found`);
    }
    const { db } = dataSource.collectionManager as SequelizeCollectionManager;
    if (!db) {
      return;
    }

    if (db.sequelize === (transaction as TransactionWithSequelize | undefined)?.sequelize) {
      return transaction;
    }

    if (create) {
      return db.sequelize.transaction();
    }
  }

  public registerTaskStatsProvider(type: string, provider: TaskStatsProvider) {
    this.taskStatsProviders.set(type, provider);
  }

  public async getWorkflowIdsByKey(workflowKey: string, transaction?: Transaction) {
    const WorkflowRepo = this.db.getRepository('workflows');
    const workflows = await WorkflowRepo.find({
      filter: {
        key: workflowKey,
      },
      fields: ['id'],
      transaction,
    });

    return workflows.map((workflow) => workflow.id);
  }

  private buildTaskStatsFilter(options: RepairTaskStatsOptions) {
    const filter: Record<string, unknown> = {};
    if (options.userIds?.length) {
      filter.userId = options.userIds;
    }
    if (options.workflowKeys?.length) {
      filter.workflowKey = options.workflowKeys;
    }
    if (options.types?.length) {
      filter.type = options.types;
    }
    return filter;
  }

  private normalizeTaskStats(stats: Partial<TaskStats> = {}): TaskStats {
    return {
      pending: Number(stats.pending) || 0,
      all: Number(stats.all) || 0,
    };
  }

  private async upsertTaskStatsRow(row: TaskStatsRow, transaction?: Transaction) {
    const repository = this.db.getRepository('userWorkflowTaskStats');
    const values = {
      userId: row.userId,
      workflowKey: row.workflowKey,
      type: row.type,
      ...this.normalizeTaskStats(row),
    };
    const record = await repository.findOne({
      filter: {
        userId: row.userId,
        workflowKey: row.workflowKey,
        type: row.type,
      },
      transaction,
    });

    if (record) {
      await record.update(values, { transaction });
      return record;
    }

    return repository.create({
      values,
      transaction,
    });
  }

  public async refreshUserWorkflowTaskTypeStats(userId: number, type: string, { transaction }: Transactionable = {}) {
    const repository = this.db.getRepository('userWorkflowTaskStats');
    const rows = await repository.find({
      filter: {
        userId,
        type,
      },
      fields: ['pending', 'all'],
      transaction,
    });
    const stats = rows.reduce(
      (result, row) => ({
        pending: result.pending + (Number(row.pending) || 0),
        all: result.all + (Number(row.all) || 0),
      }),
      { pending: 0, all: 0 },
    );

    await this.updateTasksStats(userId, type, stats, { transaction });
    return stats;
  }

  public async refreshUserWorkflowTaskWorkflowStats(
    userId: number,
    workflowKey: string,
    { transaction }: Transactionable = {},
  ) {
    const repository = this.db.getRepository('userWorkflowTaskStats');
    const rows = await repository.find({
      filter: {
        userId,
        workflowKey,
      },
      fields: ['pending', 'all'],
      transaction,
    });

    return rows.reduce(
      (result, row) => ({
        pending: result.pending + (Number(row.pending) || 0),
        all: result.all + (Number(row.all) || 0),
      }),
      { pending: 0, all: 0 },
    );
  }

  private sendTaskWorkflowStatsUpdated(userId: number, workflowKey: string, stats: TaskStats) {
    if (!userId) {
      return;
    }
    this.app.emit('ws:sendToUser', {
      userId,
      message: {
        type: 'workflow:taskWorkflowStats:updated',
        payload: {
          userId,
          workflowKey,
          stats,
        },
      },
    });
  }

  public async updateTaskStatsByWorkflow(
    input: {
      userId: number;
      workflowKey: string;
      type: string;
      stats: TaskStats;
    },
    { transaction }: Transactionable = {},
  ) {
    await this.upsertTaskStatsRow(
      {
        userId: input.userId,
        workflowKey: input.workflowKey,
        type: input.type,
        ...this.normalizeTaskStats(input.stats),
      },
      transaction,
    );

    await this.refreshUserWorkflowTaskTypeStats(input.userId, input.type, { transaction });
    const workflowStats = await this.refreshUserWorkflowTaskWorkflowStats(input.userId, input.workflowKey, {
      transaction,
    });
    this.sendTaskWorkflowStatsUpdated(input.userId, input.workflowKey, workflowStats);
  }

  public async repairTaskStats(options: RepairTaskStatsOptions = {}) {
    const run = async (transaction: Transaction) => {
      const repository = this.db.getRepository('userWorkflowTaskStats');
      const TaskStatsModel = this.db.getModel('userWorkflowTaskStats');
      const filter = this.buildTaskStatsFilter(options);
      const existedRows = await repository.find({
        filter,
        fields: ['userId', 'workflowKey', 'type'],
        transaction,
      });
      const providers = Array.from(this.taskStatsProviders.entries()).filter(([type]) => {
        return !options.types?.length || options.types.includes(type);
      });
      const legacyRows = providers.length
        ? await this.db.getRepository('userWorkflowTasks').find({
            filter: {
              ...(options.userIds?.length ? { userId: options.userIds } : {}),
              type: providers.map(([type]) => type),
            },
            fields: ['userId', 'type'],
            transaction,
          })
        : [];
      const collectedRows = (
        await Promise.all(
          providers.map(([, provider]) => provider.collectTaskStats({ ...options, transaction }, { plugin: this })),
        )
      ).flat();
      const rows = collectedRows.filter((row) => {
        if (options.userIds?.length && !options.userIds.includes(row.userId)) {
          return false;
        }
        if (options.workflowKeys?.length && !options.workflowKeys.includes(row.workflowKey)) {
          return false;
        }
        if (options.types?.length && !options.types.includes(row.type)) {
          return false;
        }
        return true;
      });

      await repository.destroy({
        filter,
        transaction,
      });

      const batchSize = 1000;
      for (let offset = 0; offset < rows.length; offset += batchSize) {
        await TaskStatsModel.bulkCreate(rows.slice(offset, offset + batchSize), {
          returning: false,
          transaction,
        });
      }

      const typePairs = new Set<string>();
      const workflowPairs = new Set<string>();
      if (options.userIds?.length) {
        for (const userId of options.userIds) {
          for (const [type] of providers) {
            typePairs.add(`${userId}\0${type}`);
          }
          for (const workflowKey of options.workflowKeys ?? []) {
            workflowPairs.add(`${userId}\0${workflowKey}`);
          }
        }
      }
      for (const row of legacyRows) {
        typePairs.add(`${row.userId}\0${row.type}`);
      }
      for (const row of [...existedRows, ...rows]) {
        typePairs.add(`${row.userId}\0${row.type}`);
        workflowPairs.add(`${row.userId}\0${row.workflowKey}`);
      }

      const affectedUserIds = Array.from(typePairs, (pair) => Number(pair.slice(0, pair.indexOf('\0'))));
      const affectedTypes = Array.from(typePairs, (pair) => pair.slice(pair.indexOf('\0') + 1));
      const categorizedRows = typePairs.size
        ? ((await TaskStatsModel.findAll({
            attributes: ['userId', 'type', [fn('SUM', col('pending')), 'pending'], [fn('SUM', col('all')), 'all']],
            where: {
              userId: Array.from(new Set(affectedUserIds)),
              type: Array.from(new Set(affectedTypes)),
            },
            group: ['userId', 'type'],
            raw: true,
            transaction,
          })) as unknown as Array<TaskStatsRow>)
        : [];
      const categorizedMap = new Map(
        categorizedRows.map((row) => [
          `${row.userId}\0${row.type}`,
          this.normalizeTaskStats({ pending: row.pending, all: row.all }),
        ]),
      );
      const categorizedValues = Array.from(typePairs, (pair) => {
        const separatorIndex = pair.indexOf('\0');
        return {
          userId: Number(pair.slice(0, separatorIndex)),
          type: pair.slice(separatorIndex + 1),
          stats: categorizedMap.get(pair) ?? { pending: 0, all: 0 },
        };
      });
      const categorizedUserIds = Array.from(new Set(affectedUserIds));
      const categorizedTypes = Array.from(new Set(affectedTypes));
      if (categorizedUserIds.length && categorizedTypes.length) {
        await this.db.getRepository('userWorkflowTasks').destroy({
          filter: {
            userId: categorizedUserIds,
            type: categorizedTypes,
          },
          transaction,
        });
      }
      const UserTasksModel = this.db.getModel('userWorkflowTasks');
      for (let offset = 0; offset < categorizedValues.length; offset += batchSize) {
        await UserTasksModel.bulkCreate(categorizedValues.slice(offset, offset + batchSize), {
          returning: false,
          transaction,
        });
      }

      if (options.silent) {
        return;
      }

      for (const value of categorizedValues) {
        if (!value.userId) {
          continue;
        }
        this.app.emit('ws:sendToUser', {
          userId: value.userId,
          message: { type: 'workflow:tasks:updated', payload: value },
        });
      }

      const affectedWorkflowUserIds = Array.from(workflowPairs, (pair) => Number(pair.slice(0, pair.indexOf('\0'))));
      const affectedWorkflowKeys = Array.from(workflowPairs, (pair) => pair.slice(pair.indexOf('\0') + 1));
      const workflowRows = workflowPairs.size
        ? ((await TaskStatsModel.findAll({
            attributes: [
              'userId',
              'workflowKey',
              [fn('SUM', col('pending')), 'pending'],
              [fn('SUM', col('all')), 'all'],
            ],
            where: {
              userId: Array.from(new Set(affectedWorkflowUserIds)),
              workflowKey: Array.from(new Set(affectedWorkflowKeys)),
            },
            group: ['userId', 'workflowKey'],
            raw: true,
            transaction,
          })) as unknown as Array<Omit<TaskStatsRow, 'type'>>)
        : [];
      const workflowMap = new Map(
        workflowRows.map((row) => [
          `${row.userId}\0${row.workflowKey}`,
          this.normalizeTaskStats({ pending: row.pending, all: row.all }),
        ]),
      );
      for (const pair of workflowPairs) {
        const separatorIndex = pair.indexOf('\0');
        const userId = Number(pair.slice(0, separatorIndex));
        const workflowKey = pair.slice(separatorIndex + 1);
        this.sendTaskWorkflowStatsUpdated(userId, workflowKey, workflowMap.get(pair) ?? { pending: 0, all: 0 });
      }
    };

    if (options.transaction) {
      await run(options.transaction);
      return;
    }

    await this.db.sequelize.transaction(run);
  }

  /**
   * @experimental
   * @deprecated Use updateTaskStatsByWorkflow() when workflowKey is available.
   */
  public async updateTasksStats(
    userId: number,
    type: string,
    stats: TaskStats = { pending: 0, all: 0 },
    { transaction }: Transactionable,
  ) {
    const { db } = this.app;
    const repository = db.getRepository('userWorkflowTasks');
    const normalizedStats = this.normalizeTaskStats(stats);
    let record = await repository.findOne({
      filter: {
        userId,
        type,
      },
      transaction,
    });
    if (record) {
      await record.update(
        {
          stats: normalizedStats,
        },
        { transaction },
      );
    } else {
      record = await repository.create({
        values: {
          userId,
          type,
          stats: normalizedStats,
        },
        transaction,
      });
    }

    // NOTE:
    // 1. `ws` not works in backend test cases for now.
    // 2. `userId` here for compatibility of no user approvals (deprecated).
    if (userId) {
      this.app.emit('ws:sendToUser', {
        userId,
        message: { type: 'workflow:tasks:updated', payload: record.get() },
      });
    }
  }
}
