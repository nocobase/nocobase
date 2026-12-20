/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/server';
import { MCPLoader } from '@nocobase/ai';
import { AIManager } from './manager/ai-manager';
import { AIPluginFeatureManagerImpl } from './manager/ai-feature-manager';
import { openaiResponsesProviderOptions } from './llm-providers/openai';
import { openaiCompletionsProviderOptions } from './llm-providers/openai';
import { deepseekProviderOptions } from './llm-providers/deepseek';
import aiResource from './resource/ai';
import PluginWorkflowServer from '@nocobase/plugin-workflow';
import { LLMInstruction } from './workflow/nodes/llm';
import aiConversations from './resource/aiConversations';
import aiWorkflowTasks from './resource/aiWorkflowTasks';
import aiTools from './resource/aiTools';
import aiSkills from './resource/aiSkills';
import { AIEmployeesManager } from './ai-employees/ai-employees-manager';
import { AIConversationsManager, registerAIConversationReadNotification } from './ai-employees/ai-conversations';
import Snowflake from './snowflake';
import * as aiEmployeeActions from './resource/aiEmployees';
import * as llmServiceActions from './resource/llmServices';
import { googleGenAIProviderOptions } from './llm-providers/google-genai';
import { AIEmployeeTrigger } from './workflow/triggers/ai-employee';
import { getWorkflowCallers, createDocsSearchTool, type DocsFsCache } from './tools';
import { Model, Transaction } from '@nocobase/database';
import { anthropicProviderOptions } from './llm-providers/anthropic';
import aiSettings from './resource/aiSettings';
import { dashscopeProviderOptions } from './llm-providers/dashscope';
import { ollamaProviderOptions } from './llm-providers/ollama';
import { BuiltInManager } from './manager/built-in-manager';
import { AIContextDatasourceManager } from './manager/ai-context-datasource-manager';
import { aiContextDatasources } from './resource/aiContextDatasources';
import aiMcpClients from './resource/aiMcpClients';
import { createWorkContextHandler } from './manager/work-context-handler';
import { AICodingManager } from './manager/ai-coding-manager';
import { kimiProviderOptions } from './llm-providers/kimi';
import { xaiProviderOptions } from './llm-providers/xai';
import { DocumentLoaders } from './document-loader';
import type PluginFileManagerServer from '@nocobase/plugin-file-manager';
import { CheckpointCleaner, SequelizeCollectionSaver } from './ai-employees/checkpoints';
import { mimoProviderOptions } from './llm-providers/mimo';
import { mistralProviderOptions } from './llm-providers/mistral';
import { orcarouterProviderOptions } from './llm-providers/orcarouter';
import { shengsuanyunProviderOptions } from './llm-providers/shengsuanyun';
import { SubAgentsDispatcher } from './ai-employees/sub-agents';
import {
  AIEmployeeInstruction,
  registerAIEmployeeTaskNotification,
  registerOnJobAbortedHandler,
  getWorkflowTasks,
} from './workflow/nodes/employee';
import { KnowledgeBaseManager } from './ai-employees/ai-knowledge-base';
import { LLMStreamCachedManager } from './manager/llm-stream-manager';
import { appendAIFileAttachmentSource } from './attachments';
import { withDefaultKnowledgeBaseRetrievalStrategy } from './ai-employees/ai-knowledge-base';
type MCPClientModel = Model<{ name: string; useUserContext?: boolean }>;
type TransactionOptions = {
  transaction?: Transaction;
};

export class PluginAIServer extends Plugin {
  features = new AIPluginFeatureManagerImpl();
  aiManager = new AIManager(this);
  aiEmployeesManager = new AIEmployeesManager(this);
  aiConversationsManager = new AIConversationsManager(this);
  llmStreamCachedManager = new LLMStreamCachedManager(this);
  builtInManager = new BuiltInManager(this);
  aiContextDatasourceManager = new AIContextDatasourceManager(this);
  aiCodingManager = new AICodingManager(this);
  workContextHandler = createWorkContextHandler(this);
  documentLoaders = new DocumentLoaders(this);
  subAgentsDispatcher = new SubAgentsDispatcher(this);
  knowledgeBaseManager = new KnowledgeBaseManager(this);
  docsFsCache: DocsFsCache = null;
  snowflake: Snowflake;

  /**
   * Check if the AI employee is a builder/admin-only type (e.g., Nathan, Orin).
   * These employees have powerful capabilities (coding, schema modification) and should be restricted to admins.
   */
  isBuilderAI(username: string) {
    const BUILDER_AI_USERNAMES = ['nathan', 'orin', 'dara'];
    return BUILDER_AI_USERNAMES.includes(username);
  }

  async afterAdd() {}

  async beforeLoad() {
    const pluginRecord = await this.db.getRepository('applicationPlugins').findOne({
      filter: {
        name: this.name,
      },
    });
    this.snowflake = new Snowflake(pluginRecord?.createdAt.getTime());
    this.app.cronJobManager.addJob({
      cronTime: '0 0 2 * * *',
      onTick: async () => {
        try {
          const checkpointSaver = new SequelizeCollectionSaver(() => this.app.mainDataSource);
          const checkpointCleaner = new CheckpointCleaner(() => this.app.mainDataSource, checkpointSaver);
          const expiredAt = new Date(Date.now() - 48 * 60 * 60 * 1000);
          await checkpointCleaner.cleanOutdated(expiredAt);
        } catch (e) {
          this.app.log.error('langChain checkpoint clean job fail', e);
        }
      },
    });
    this.app.on('afterStart', async () => {
      await this.ai.skillsManager.init();
      await this.ai.employeeManager.init();
      await new MCPLoader(this.ai.mcpManager, { log: this.log }).load();
      await this.ai.mcpManager.init();
    });
    this.app.on('afterUpgrade', async () => {
      await this.resetConversationThreadsWhenCheckpointsEmpty();
    });
    this.db.on('aiEmployees.beforeCreate', (employee: Model) => {
      employee.set('knowledgeBase', withDefaultKnowledgeBaseRetrievalStrategy(employee.get('knowledgeBase')));
    });
  }
  private async resetConversationThreadsWhenCheckpointsEmpty() {
    const [checkpointCount, checkpointWriteCount, checkpointBlobCount, conversationsWithThreadCount] =
      await Promise.all([
        this.db.getRepository('lcCheckpoints').count(),
        this.db.getRepository('lcCheckpointWrites').count(),
        this.db.getRepository('lcCheckpointBlobs').count(),
        this.db.getRepository('aiConversations').count({
          filter: {
            thread: {
              $gt: 0,
            },
          },
        }),
      ]);

    if (
      checkpointCount > 0 ||
      checkpointWriteCount > 0 ||
      checkpointBlobCount > 0 ||
      conversationsWithThreadCount <= 1
    ) {
      return;
    }

    await this.db.getRepository('aiConversations').update({
      filter: {
        thread: {
          $gt: 0,
        },
      },
      values: {
        thread: 0,
      },
    });
    this.app.logger.info(`Reset ${conversationsWithThreadCount} AI conversation threads after empty checkpoints`);
  }

  async load() {
    this.registerLLMProviders();
    this.registerTools();
    this.defineResources();
    this.registerMcpClientEvents();
    this.setPermissions();
    this.registerAIFileAccessAuthorizer();
    this.registerWorkflow();
    this.registerWorkContextResolveStrategy();
    registerAIEmployeeTaskNotification(this);
    registerAIConversationReadNotification(this);
    registerOnJobAbortedHandler(this);
  }

  registerLLMProviders() {
    this.aiManager.registerLLMProvider('google-genai', googleGenAIProviderOptions);
    this.aiManager.registerLLMProvider('openai', openaiResponsesProviderOptions);
    this.aiManager.registerLLMProvider('anthropic', anthropicProviderOptions);
    this.aiManager.registerLLMProvider('deepseek', deepseekProviderOptions);
    this.aiManager.registerLLMProvider('dashscope', dashscopeProviderOptions);
    this.aiManager.registerLLMProvider('kimi', kimiProviderOptions);
    this.aiManager.registerLLMProvider('mimo', mimoProviderOptions);
    this.aiManager.registerLLMProvider('mistral', mistralProviderOptions);
    this.aiManager.registerLLMProvider('ollama', ollamaProviderOptions);
    this.aiManager.registerLLMProvider('openai-completions', openaiCompletionsProviderOptions);
    this.aiManager.registerLLMProvider('kimi', kimiProviderOptions);
    this.aiManager.registerLLMProvider('xai', xaiProviderOptions);
    this.aiManager.registerLLMProvider('orcarouter', orcarouterProviderOptions);
    this.aiManager.registerLLMProvider('shengsuanyun', shengsuanyunProviderOptions);
  }

  registerTools() {
    const toolsManager = this.ai.toolsManager;

    toolsManager.registerTools([createDocsSearchTool(this)]);

    toolsManager.registerDynamicTools(getWorkflowCallers(this, 'workflowCaller'));
    toolsManager.registerDynamicTools(getWorkflowTasks(this));

    // Register MCP tools dynamically
    toolsManager.registerDynamicTools(this.ai.mcpManager.getMCPToolsProvider());
  }

  defineResources() {
    this.app.resourceManager.define(aiResource);
    this.app.resourceManager.define(aiConversations);
    this.app.resourceManager.define(aiWorkflowTasks);
    this.app.resourceManager.define(aiTools);
    this.app.resourceManager.define(aiSkills);
    this.app.resourceManager.define(aiSettings);
    this.app.resourceManager.define(aiContextDatasources);
    this.app.resourceManager.define(aiMcpClients);

    this.app.resourceManager.use(
      async (ctx, next) => {
        const { resourceName, actionName } = ctx.action;
        if (resourceName === 'aiFiles' && actionName === 'create') {
          const settings = await this.db.getRepository('aiSettings').findOne();
          const collection = ctx.db.getCollection('aiFiles');
          collection.options.storage = settings?.options?.storage;
        }
        await next();
      },
      { before: 'createMiddleware' },
    );

    this.app.resourceManager.use(
      async (ctx, next) => {
        const { resourceName, actionName } = ctx.action;
        if (resourceName === 'aiFiles' && actionName === 'create') {
          appendAIFileAttachmentSource(ctx.action.params.values);
        }
        await next();
        if (resourceName === 'aiFiles' && actionName === 'create') {
          appendAIFileAttachmentSource(ctx.body);
        }
      },
      { after: 'createMiddleware' },
    );

    Object.entries(aiEmployeeActions).forEach(([name, action]) => {
      this.app.resourceManager.registerActionHandler(`aiEmployees:${name}`, action);
    });
    Object.entries(llmServiceActions).forEach(([name, action]) => {
      this.app.resourceManager.registerActionHandler(`llmServices:${name}`, action);
    });
  }

  registerMcpClientEvents() {
    const clearClientState = async (model: MCPClientModel, { transaction }: TransactionOptions = {}) => {
      // Cover overrides committed during the framework cascade and names reused after a hookless delete.
      await this.db.getModel('aiMcpToolPermissions').destroy({ where: { serverName: model.get('name') }, transaction });
      if (model.get('useUserContext') === true) {
        this.clearMcpUserContextCacheAfterCommit(transaction);
      }
    };

    this.db.on('aiMcpClients.afterCreate', clearClientState);
    this.db.on('aiMcpClients.afterDestroy', clearClientState);
    this.db.on('aiMcpClients.afterUpdate', (model: MCPClientModel, { transaction }: TransactionOptions = {}) => {
      if (model.get('useUserContext') === true || model.previous('useUserContext') === true) {
        this.clearMcpUserContextCacheAfterCommit(transaction);
      }
    });
  }

  private clearMcpUserContextCacheAfterCommit(transaction?: Transaction) {
    const clearCache = () => {
      this.ai.mcpManager.clearUserContextCache().catch((error) => {
        this.app.log.warn('fail to clear user-bound mcp client cache', error);
      });
    };

    if (transaction) {
      transaction.afterCommit(clearCache);
      return;
    }

    clearCache();
  }

  setPermissions() {
    this.app.acl.on('role:snippets', (snippets: Set<string>) => {
      if (!snippets.has('!pm.ai')) return;
      // Include registered AI tabs supplied by optional plugins before merging roles.
      for (const name of this.app.acl.snippetManager.snippets.keys()) {
        if (name.startsWith('pm.ai.')) snippets.add('!' + name);
      }
      // The datasource page has no standalone action snippet.
      snippets.add('!pm.ai.datasource');
    });

    this.app.acl.registerSnippet({
      name: `pm.${this.name}.llm-services`,
      actions: ['ai:*', 'llmServices:*'],
    });
    this.app.acl.registerSnippet({
      name: `pm.${this.name}.mcp-settings`,
      actions: ['aiMcpClients:*'],
    });
    this.app.acl.registerSnippet({
      name: `pm.${this.name}.employees`,
      actions: [
        'aiEmployees:*',
        'aiTools:*',
        'aiSkills:*',
        'roles.aiEmployees:*',
        'aiContextDatasources:*',
        'aiSettings:isKnowledgeBaseEnabled',
      ],
    });
    this.app.acl.registerSnippet({
      name: `pm.${this.name}.settings`,
      actions: ['aiSettings:*'],
    });
    // The optional knowledge base plugin registers its own permission during load.
    this.app.on('afterLoad', () => {
      const knowledgeBase = this.app.acl.snippetManager.snippets.get('pm.ai.knowledgeBase');
      if (knowledgeBase && !knowledgeBase.actions.includes('aiSettings:listStorages')) {
        knowledgeBase.actions.push('aiSettings:listStorages');
      }
    });
    this.app.acl.allow('aiConversations', '*', 'loggedIn');
    this.app.acl.allow('aiWorkflowTasks', '*', 'loggedIn');
    this.app.acl.allow('aiContextDatasources', 'get', 'loggedIn');
    this.app.acl.allow('aiContextDatasources', 'list', 'loggedIn');
    this.app.acl.allow('aiContextDatasources', 'preview', 'loggedIn');
    this.app.acl.allow('aiFiles', 'create', 'loggedIn');
    this.app.acl.allow('aiSettings', 'publicGet', 'loggedIn');
    this.app.acl.allow('ai', 'listAllEnabledModels', 'loggedIn');

    this.app.acl.allow('aiEmployees', 'listByUser', 'loggedIn');
    this.app.acl.allow('aiEmployees', 'updateUserPrompt', 'loggedIn');

    this.app.acl.allow('aiTools', 'list', 'loggedIn');
    this.app.acl.allow('aiSkills', 'list', 'loggedIn');

    const workflowSnippet = this.app.acl.snippetManager.snippets.get('pm.workflow.workflows');
    if (workflowSnippet) {
      workflowSnippet.actions.push('ai:listModels');
    }

    this.app.db.on('roles.beforeCreate', async (instance: Model) => {
      instance.set('allowNewAiEmployee', true);
    });
    // 为新角色默认开启 AI 员工
    this.app.db.on('roles.afterCreate', async (instance: Model, { transaction }) => {
      const allAiEmployees = await this.app.db.getRepository('aiEmployees').find({
        transaction,
      });

      const generalAiEmployees = allAiEmployees.filter((ai: { username: string }) => !this.isBuilderAI(ai.username));

      if (generalAiEmployees.length > 0) {
        await instance.addAiEmployees(generalAiEmployees, { transaction });
      }
    });

    this.app.db.on('aiEmployees.afterCreate', async (instance: Model, { transaction }) => {
      const roles = await this.app.db.getRepository('roles').find({
        filter: {
          allowNewAiEmployee: true,
        },
        transaction,
      });

      // 为初始化/新创建的 AI 员工分配角色，builder 类的AI员工默认只对 Admin 角色开启
      let targetRoles = roles;
      if (this.isBuilderAI(instance.username)) {
        targetRoles = roles.filter((role: { name: string }) => role.name === 'admin');
      }

      // @ts-ignore
      await this.app.db.getRepository('aiEmployees.roles', instance.username).add({
        tk: targetRoles.map((role: { name: string }) => role.name),
        transaction,
      });
    });
  }

  registerWorkflow() {
    const workflow = this.app.pm.get('workflow') as PluginWorkflowServer;
    workflow.registerTrigger('ai-employee', AIEmployeeTrigger);
    workflow.registerInstruction('llm', LLMInstruction);
    workflow.registerInstruction('ai-employee', AIEmployeeInstruction);
  }

  registerWorkContextResolveStrategy() {
    this.workContextHandler.registerStrategy('datasource', {
      resolve: this.aiContextDatasourceManager.provideWorkContextResolveStrategy(),
    });
    this.workContextHandler.registerStrategy('code-editor', {
      resolve: this.aiCodingManager.provideWorkContextResolveStrategy(),
    });
  }

  handleSyncMessage(message: any): Promise<void> {
    const { type, payload } = message;
    switch (type) {
      case 'aiEmployees:abortConversation':
        return (async () => {
          this.aiEmployeesManager.onAbortConversation(payload.sessionId);
        })();
    }
  }

  async install() {
    const aiSettings = await this.db.getRepository('aiSettings').findOne();
    if (aiSettings) {
      return;
    }
    await this.db.getRepository('aiSettings').create({});
  }

  async upgrade() {}

  async afterEnable() {}

  async afterDisable() {}

  async remove() {}

  get repositories() {
    return {
      aiContextDatasources: this.repository('aiContextDatasources'),
    };
  }

  private registerAIFileAccessAuthorizer() {
    this.fileManager.registerFileAccessAuthorizer({
      name: 'ai-files',
      authorize: async (ctx, params) => {
        const currentUserId = ctx.state.currentUser?.id;
        if (params.dataSourceKey !== 'main' || params.collectionName !== 'aiFiles' || !currentUserId) {
          return false;
        }

        const file = await ctx.db.getRepository('aiFiles').findOne({
          filter: {
            id: params.id,
            createdById: currentUserId,
          },
          fields: ['id'],
        });
        return Boolean(file);
      },
    });
  }

  get fileManager(): PluginFileManagerServer {
    return this.app.pm.get('file-manager');
  }

  private repository(collectionName: string) {
    return this.app.db.getRepository(collectionName);
  }
}

export default PluginAIServer;
