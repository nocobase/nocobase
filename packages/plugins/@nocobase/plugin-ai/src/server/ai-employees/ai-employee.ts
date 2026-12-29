/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Model, Op, Transaction, UniqueConstraintError } from '@nocobase/database';
import { LLMProvider } from '../llm-providers/provider';
import { Database } from '@nocobase/database';
import PluginAIServer from '../plugin';
import { sendSSEError, parseVariables, buildTool } from '../utils';
import { getSystemPrompt } from './prompts';
import _ from 'lodash';
import { AIChatContext, AIChatConversation, AIMessage, AIMessageInput, AIToolCall, UserDecision } from '../types';
import { createAIChatConversation } from '../manager/ai-chat-conversation';
import { KnowledgeBaseGroup, DocumentSegmentedWithScore, KnowledgeBaseReference } from '../types';
import { EEFeatures } from '../manager/ai-feature-manager';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import type { AIEmployee as AIEmployeeType } from '../../collections/ai-employees';
import {
  getCurrentRoleNames,
  getKnowledgeBaseBackgroundPrompt,
  normalizeKnowledgeBaseRetrievalStrategy,
} from './ai-knowledge-base';
import {
  conversationMiddleware,
  skillToolBindingMiddleware,
  toolCallSanitizerMiddleware,
  toolResultIntegrityMiddleware,
  toolCallStatusMiddleware,
  toolInteractionMiddleware,
  workflowHistoryMiddleware,
} from './middleware';
import { listSystemTools, SkillsEntry, SYSTEM_TOOLS, ToolsEntry, ToolsFilter, ToolsManager } from '@nocobase/ai';
import { AIToolMessage } from '../types/ai-message.type';
import { SequelizeCollectionSaver } from './checkpoints';
import { createAgent as createLangChainAgent } from 'langchain';
import type { AIMessage as LangChainAIMessage } from '@langchain/core/messages';
import { Command } from '@langchain/langgraph';
import { concat } from '@langchain/core/utils/stream';
import { convertAIMessage } from './utils';
import { BaseCallbackHandler } from '@langchain/core/callbacks/base';
import { LLMResult } from '@langchain/core/outputs';
import { Context } from '@nocobase/actions';
import { listAccessibleAIEmployees, serializeEmployeeSummary } from '../../ai/tools/sub-agents/shared';
import { LLMStreamCached } from '../manager/llm-stream-manager';
import { sanitizeAdditionalKwargsForToolCalls } from './tool-call-sanitizer';
import {
  findMessageAttachments,
  getAttachmentSource,
  getMessageAttachmentLookupKey,
  shouldSkipAttachmentSourceLookup,
} from '../attachments';
import { EXECUTE_FRONTEND_TOOL_NAME, LOAD_FRONTEND_TOOL_NAME } from '../../common/frontend-tools';
import {
  listCurrentFrontendTools,
  prepareToolsForFrontendConversation,
  shouldAutoExecuteFrontendTool,
} from '../frontend-tools';
import { isReasoningFinishChunk, ReasoningStreamState, StreamConversation } from './reasoning-stream-state';

function getNestedRangeErrorStack(error: unknown) {
  if (!(error instanceof Error) || error.name !== 'RangeError') {
    return;
  }

  const seen = new Set<Error>([error]);
  let cause = error;
  let causeDepth = 0;
  while (cause.cause instanceof Error && !seen.has(cause.cause) && causeDepth < 16) {
    cause = cause.cause;
    seen.add(cause);
    causeDepth++;
  }

  // The system logger already records the error and its immediate cause.
  if (causeDepth < 2 || typeof cause.stack !== 'string') {
    return;
  }

  // Skip the entire V8 error header, including multiline provider messages.
  const header = Error.prototype.toString.call(cause) + '\n';
  if (cause.stack.startsWith(header)) {
    const stackFrames = cause.stack
      .slice(header.length)
      .split('\n', 20)
      .filter((line) => /^\s+at /.test(line));
    if (stackFrames.length) {
      return { causeDepth, stackFrames };
    }
  }
}

export interface ModelRef {
  llmService: string;
  model: string;
}

export interface AIEmployeeOptions {
  ctx: Context;
  employee: Model;
  sessionId: string;
  systemMessage?: string;
  skillSettings?: Record<string, any>;
  webSearch?: boolean;
  model?: ModelRef;
  legacy?: boolean;
  from?: 'main-agent' | 'sub-agent';
  tools?: { name: string }[];
}

type InterruptPayload = {
  actionRequests: { name: string; args: unknown; description: string }[];
  reviewConfigs: { actionName: string; allowedDecisions: string[] }[];
};

type InterruptAction = {
  order: number;
  description: string;
  allowedDecisions: string[];
  toolCall?: { id: string; name: string };
  currentConversation?: {
    sessionId: string;
    from: string;
    username: string;
  };
};

type KnowledgeBaseContext = {
  prompt?: string;
  backgroundPrompt?: string;
  documents: KnowledgeBaseReference[];
};

export type PersistAIMessageOptions = {
  values: AIMessageInput;
  langChainMessageId: string;
  toolCalls: AIToolCall[];
  knownMessageId?: string;
};

export type PersistAIMessageResult = {
  message: AIMessage;
  initializedToolCalls: Model<AIToolMessage>[];
  created: boolean;
};

const ABORTED_TOOL_CALL_CONTENT = 'The tool call was interrupted because the conversation was aborted.';

export class AIEmployee {
  sessionId: string;
  from = 'main-agent';
  employee: Model;
  aiChatConversation: AIChatConversation;
  skillSettings?: Record<string, any>;
  userMessageCount = 0;
  private plugin: PluginAIServer;
  private db: Database;

  private ctx: Context;
  private systemMessage?: string;
  private protocol: ChatStreamProtocol;
  private webSearch?: boolean;
  private model?: ModelRef;
  private legacy?: boolean;
  private tools: { name: string }[];
  private inWorkflow?: boolean;
  private streamCached: LLMStreamCached;
  private static conversationPersistenceQueues = new WeakMap<Database, Map<string, Promise<void>>>();

  constructor({
    ctx,
    employee,
    sessionId,
    systemMessage,
    skillSettings,
    webSearch,
    model,
    legacy,
    from = 'main-agent',
    tools = [],
  }: AIEmployeeOptions) {
    this.employee = employee;
    this.ctx = ctx;
    this.plugin = ctx.app.pm.get('ai') as PluginAIServer;
    this.db = ctx.db;
    this.sessionId = sessionId;
    this.systemMessage = systemMessage;
    this.aiChatConversation = createAIChatConversation(this.ctx, this.sessionId);
    this.skillSettings = skillSettings;
    this.model = model;
    this.legacy = legacy;
    this.from = from;
    this.tools = tools;
    this.streamCached = this.plugin.llmStreamCachedManager.getCached(sessionId);

    const builtInManager = this.plugin.builtInManager;
    builtInManager.setupBuiltInInfo(ctx, this.employee as unknown as AIEmployeeType);
    this.webSearch = webSearch;
    this.protocol = ChatStreamProtocol.fromContext(ctx, async (chunk) => {
      try {
        await this.streamCached.append(chunk);
      } catch (error) {
        this.logger.warn('Failed to append LLM stream cache', { sessionId: this.sessionId, error });
      }
    });
  }

  private get chatSettings() {
    return (this.employee?.get?.('chatSettings') ?? (this.employee as any)?.chatSettings ?? {}) as {
      systemPromptMode?: 'default' | 'raw' | 'none';
      enableSkills?: boolean;
      enableTools?: boolean;
    };
  }

  private get systemPromptMode() {
    return this.chatSettings.systemPromptMode ?? 'default';
  }

  private areSkillsEnabled() {
    const { skillsVersion, skills } = this.skillSettings ?? {};
    // An empty legacy selection leaves the employee's skills unrestricted.
    const disabledByTask = skillsVersion && Array.isArray(skills) && skills.length === 0;
    return this.areToolsEnabled() && this.chatSettings.enableSkills !== false && !disabledByTask;
  }

  private areToolsEnabled() {
    return this.chatSettings.enableTools !== false;
  }

  private getAIEmployeeRecord(): AIEmployeeType {
    return this.employee.toJSON() as AIEmployeeType;
  }
  async getFormatMessages(userMessages: AIMessageInput[]) {
    const { provider } = await this.plugin.aiManager.getLLMService(
      {
        ...this.model,
      },
      { sessionId: this.sessionId },
    );
    const { messages } = await this.aiChatConversation.getChatContext({
      userMessages,
      formatMessages: (messages) => this.formatMessages({ messages, provider }),
    });
    return messages;
  }

  async isInWorkflow() {
    if (this.inWorkflow !== undefined) {
      return this.inWorkflow;
    }
    const conversation = await this.aiConversationsRepo.findByTargetKey(this.sessionId);
    this.inWorkflow = conversation?.category === 'task';
    return this.inWorkflow;
  }

  // === Chat flow ===
  private buildState(messages: AIMessage[]) {
    const toolCallMessage = messages.findLast((message) => message.toolCalls?.length);
    return {
      messageId: toolCallMessage?.messageId,
      lastMessageIndex: {
        lastHumanMessageIndex: messages.filter((m) => m.role === 'user').length,
        lastAIMessageIndex: messages.filter((m) => m.role === this.employee.username).length,
        lastToolMessageIndex: messages.filter((m) => m.role === 'tool').length,
        lastMessageIndex: messages.length,
      },
    };
  }

  private async initSession({ messageId, provider, model, providerName, llmService }) {
    const { tools, baseToolNames } = await this.getAgentTools();
    const resolvedTools = provider.resolveTools(tools.map(buildTool));
    if (!messageId && this.legacy !== true) {
      return {
        historyMessages: [],
        tools,
        resolvedTools,
        middleware: await this.getMiddleware({ tools, baseToolNames, model, providerName, provider, llmService }),
        config: undefined,
        state: undefined,
      };
    }

    const agentThread = await this.forkCurrentThread(provider);

    const historyMessages = await this.aiChatConversation.listMessages({
      messageId,
    });

    return {
      historyMessages,
      tools,
      resolvedTools,
      middleware: await this.getMiddleware({
        tools,
        baseToolNames,
        model,
        providerName,
        provider,
        llmService,
        messageId,
        agentThread,
      }),
      config: {
        configurable: {
          thread_id: agentThread.threadId,
        },
      },
      state: this.buildState(historyMessages),
    };
  }

  private async buildChatContext({
    messageId,
    userMessages,
    userDecisions,
  }: {
    messageId?: string;
    userMessages?: AIMessageInput[];
    userDecisions?: {
      interruptId?: string;
      decisions: UserDecision[];
    };
  }) {
    const { provider, model, service } = await this.plugin.aiManager.getLLMService(
      {
        ...this.model,
      },
      { sessionId: this.sessionId },
    );
    this.userMessageCount = (userMessages ?? []).filter((message) => message.role === 'user').length;
    const { historyMessages, tools, resolvedTools, middleware, config, state } = await this.initSession({
      messageId,
      provider,
      model,
      providerName: service.provider,
      llmService: service.get?.('name') || (service as any).name,
    });

    const contextMessages = [...historyMessages, ...(userMessages ?? [])];
    const knowledgeBaseContext = await this.retrieveKnowledgeBase(contextMessages);

    const chatContext = await this.aiChatConversation.getChatContext({
      userMessages: contextMessages,
      userDecisions,
      tools: resolvedTools,
      middleware,
      getSystemPrompt: (userMessages) => this.getSystemPrompt(userMessages, knowledgeBaseContext),
      formatMessages: (messages) => this.formatMessages({ messages, provider }),
    });

    return {
      providerName: service.provider,
      llmService: service.get?.('name') || (service as any).name,
      model,
      provider,
      chatContext,
      config,
      state,
      knowledgeBaseDocuments: knowledgeBaseContext.documents,
    };
  }

  async stream({
    messageId,
    userMessages = [],
    userDecisions,
  }: {
    messageId?: string;
    userMessages?: AIMessageInput[];
    userDecisions?: {
      interruptId?: string;
      decisions: UserDecision[];
    };
  }) {
    await this.streamCached.clear();
    await this.aiConversationsRepo.update({
      values: { llmActiveState: 'streaming' },
      filter: {
        sessionId: this.sessionId,
      },
    });
    try {
      const { providerName, llmService, model, provider, chatContext, config, state, knowledgeBaseDocuments } =
        await this.buildChatContext({
          messageId,
          userMessages,
          userDecisions,
        });

      const responseMetadata = new Map<string, any>();
      const responseMetadataCollector = new ResponseMetadataCollector(provider, responseMetadata);

      const { stream, signal } = await this.prepareChatStream({
        chatContext,
        provider,
        config: { ...config, callbacks: [responseMetadataCollector] } as any,
        state,
      });
      await this.processChatStream(stream, {
        signal,
        providerName,
        llmService,
        model,
        provider,
        responseMetadata,
        knowledgeBaseDocuments,
      });

      return true;
    } catch (err) {
      this.ctx.log.error(err);
      this.sendErrorResponse(err.message || 'Chat error warning');
      return false;
    } finally {
      await this.aiConversationsRepo.update({
        values: { llmActiveState: 'idle', read: false },
        filter: {
          sessionId: this.sessionId,
        },
      });
      await this.streamCached.clear();
    }
  }

  async invoke({
    messageId,
    userMessages = [],
    userDecisions,
    writer,
    context,
    signal,
  }: {
    messageId?: string;
    userMessages?: AIMessageInput[];
    userDecisions?: {
      interruptId?: string;
      decisions: UserDecision[];
    };
    writer?: (chunk: any) => void;
    context?: any;
    signal?: AbortSignal;
  }) {
    await this.aiConversationsRepo.update({
      values: { llmActiveState: 'invoking' },
      filter: {
        sessionId: this.sessionId,
      },
    });
    try {
      const { provider, chatContext, config, state } = await this.buildChatContext({
        messageId,
        userMessages,
        userDecisions,
      });

      const { threadId } = await this.getCurrentThread();
      const invokeConfig = {
        context: { ctx: this.ctx, decisions: chatContext.decisions, ...context },
        recursionLimit: 200,
        configurable: this.from === 'main-agent' ? { thread_id: threadId } : undefined,
        writer,
        signal,
        ...config,
      };

      const invokeResult = await this.agentInvoke(provider, chatContext, invokeConfig, state);

      await this.handleInterruptedToolCalls(invokeResult?.__interrupt__?.[0], () => invokeResult?.messageId);

      return invokeResult;
    } catch (err) {
      if (err.name === 'GraphInterrupt') {
        throw err;
      }
      this.ctx.log.error(err);
      throw err;
    } finally {
      await this.aiConversationsRepo.update({
        values: { llmActiveState: 'idle' },
        filter: {
          sessionId: this.sessionId,
        },
      });
    }
  }

  // === Agent wiring & execution ===
  async createAgent({
    provider,
    systemPrompt,
    tools,
    middleware,
  }: {
    provider: LLMProvider;
    systemPrompt?: string;
    tools?: any[];
    middleware?: any[];
  }) {
    const model = provider.createModel();
    const allTools = tools ?? [];
    if (this.from === 'main-agent') {
      const checkpointer = new SequelizeCollectionSaver(() => this.ctx.app.mainDataSource);
      return createLangChainAgent({ model, tools: allTools, middleware, systemPrompt, checkpointer });
    } else {
      return createLangChainAgent({ model, tools: allTools, middleware, systemPrompt });
    }
  }

  private getAgentInput(context: AIChatContext, state?: any) {
    if (context.decisions?.decisions?.length) {
      return new Command({
        resume: context.decisions.interruptId
          ? {
              [context.decisions.interruptId]: {
                decisions: context.decisions.decisions,
              },
            }
          : {
              decisions: context.decisions.decisions,
            },
      });
    }
    if (context.messages) {
      return { messages: context.messages, ...state };
    }
    return null;
  }

  async agentStream(provider: LLMProvider, context: AIChatContext, config?: any, state?: any) {
    const { systemPrompt, tools, middleware } = context;
    const agent = await this.createAgent({ provider, systemPrompt, tools, middleware });
    const input = this.getAgentInput(context, state);
    if (this.from === 'sub-agent') {
      delete config.configurable;
    }
    // The agent wrapper can spread a Command from another LangGraph installation into ordinary input. Resume the graph
    // directly so it keeps the command and continues the interrupted tool call.
    const runner = input instanceof Command ? agent.graph : agent;
    return runner.stream(input, this.withRunMetadata(config));
  }

  async agentInvoke(provider: LLMProvider, context: AIChatContext, config?: any, state?: any): Promise<any> {
    const { systemPrompt, tools, middleware } = context;
    const agent = await this.createAgent({ provider, systemPrompt, tools, middleware });
    const input = this.getAgentInput(context, state);
    if (this.from === 'sub-agent') {
      delete config.configurable;
    }
    const runner = input instanceof Command ? agent.graph : agent;
    return runner.invoke(input, this.withRunMetadata(config));
  }

  async prepareChatStream({
    chatContext,
    provider,
    config,
    state,
  }: {
    chatContext: AIChatContext;
    provider: LLMProvider;
    config?: { configurable?: any };
    state?: any;
  }) {
    const controller = new AbortController();
    const { signal } = controller;

    try {
      const { threadId } = await this.getCurrentThread();
      const stream = await this.agentStream(
        provider,
        chatContext,
        {
          signal,
          streamMode: ['updates', 'messages', 'custom'],
          configurable: this.from === 'main-agent' ? { thread_id: threadId } : undefined,
          context: { ctx: this.ctx, decisions: chatContext.decisions },
          recursionLimit: 200,
          ...config,
        },
        state,
      );
      this.plugin.aiEmployeesManager.conversationController.set(this.sessionId, controller);
      return { stream, controller, signal };
    } catch (error) {
      throw error;
    }
  }

  async processChatStream(
    stream: any,
    options: {
      signal: AbortSignal;
      providerName: string;
      llmService?: string;
      model: string;
      provider: LLMProvider;
      allowEmpty?: boolean;
      responseMetadata: Map<string, any>;
      knowledgeBaseDocuments?: KnowledgeBaseReference[];
    },
  ) {
    const aiMessageIdMap = new Map<string, string>();
    const persistedAIMessageIdMap = new Map<string, string>();
    const {
      signal,
      providerName,
      llmService,
      model,
      provider,
      responseMetadata,
      allowEmpty = false,
      knowledgeBaseDocuments = [],
    } = options;
    const knowledgeBaseReferences = new Map<string, KnowledgeBaseReference>();
    const collectKnowledgeBaseReferences = (documents: KnowledgeBaseReference[]) => {
      for (const document of documents) {
        knowledgeBaseReferences.set(String(document.id), document);
      }
    };
    let lastAIMessageId: string | undefined;
    const pendingInterrupts: { id?: string; value?: InterruptPayload }[] = [];

    const reasoningState = new ReasoningStreamState();
    const stopReasoning = async (conversation: StreamConversation) => {
      if (reasoningState.stop(conversation)) {
        await this.protocol.with(conversation).stopReasoning();
      }
    };
    const stopAllReasoning = async () => {
      for (const conversation of reasoningState.drain()) {
        await this.protocol.with(conversation).stopReasoning();
      }
    };
    let gathered: any;
    let abortFinalization: Promise<void> | undefined;
    signal.addEventListener(
      'abort',
      () => {
        abortFinalization = (async () => {
          try {
            await stopAllReasoning();
            if (gathered?.type === 'ai') {
              const result = await this.finalizeAbortedAIMessage({
                aiMessage: gathered,
                providerName,
                provider,
                llmService,
                model,
                knownMessageId: persistedAIMessageIdMap.get(gathered.id),
              });
              if (result) {
                lastAIMessageId = result.message.messageId;
              }
            }
          } catch (e) {
            this.logger.error('Fail to save message after conversation abort', gathered);
          } finally {
            await this.aiConversationsRepo.update({
              values: { llmActiveState: 'idle', read: true },
              filter: {
                sessionId: this.sessionId,
              },
            });
            await this.streamCached.clear();
          }
        })();
      },
      { once: true },
    );

    try {
      const aiEmployeeConversation = {
        sessionId: this.sessionId,
        from: this.from,
        username: this.employee.username,
      };
      await this.protocol.with(aiEmployeeConversation).startStream();
      if (knowledgeBaseDocuments.length) {
        collectKnowledgeBaseReferences(knowledgeBaseDocuments);
        await this.protocol.with(aiEmployeeConversation).knowledgeBaseReferences({ documents: knowledgeBaseDocuments });
      }
      for await (const [mode, chunks] of stream) {
        if (mode === 'messages') {
          const [chunk, metadata] = chunks;
          const { currentConversation } = metadata;
          if (chunk.type === 'ai') {
            gathered = gathered !== undefined ? concat(gathered, chunk) : chunk;

            const reasoningContent = provider.parseReasoningContent(chunk);
            if (reasoningContent) {
              reasoningState.start(currentConversation);
              await this.protocol.with(currentConversation).reasoning(reasoningContent);
            }

            const parsedContent = chunk.content ? provider.parseResponseChunk(chunk.content) : null;
            if (parsedContent) {
              await stopReasoning(currentConversation);
              await this.protocol.with(currentConversation).content(parsedContent);
            }

            if (chunk.tool_call_chunks?.length) {
              await stopReasoning(currentConversation);
              await this.protocol.with(currentConversation).toolCallChunks(chunk.tool_call_chunks);
            }

            const webSearch = provider.parseWebSearchAction(chunk);
            if (webSearch?.length) {
              await stopReasoning(currentConversation);
              await this.protocol.with(currentConversation).webSearch(webSearch);
            }

            if (isReasoningFinishChunk(chunk)) {
              await stopReasoning(currentConversation);
            }
          }
        } else if (mode === 'updates') {
          const interrupt = chunks?.__interrupt__?.[0];
          if (interrupt) {
            pendingInterrupts.push(interrupt);
          }
        } else if (mode === 'custom') {
          const { currentConversation } = chunks;
          if (chunks.action === 'AfterAIMessageSaved') {
            await this.streamCached.skipped();
            aiMessageIdMap.set(currentConversation.sessionId, chunks.body.messageId);
            persistedAIMessageIdMap.set(chunks.body.id, chunks.body.messageId);
            if (currentConversation.sessionId === this.sessionId) {
              lastAIMessageId = chunks.body.messageId;
            }

            const data = responseMetadata.get(chunks.body.id);
            if (data) {
              const savedMessage = await this.aiMessagesModel.findOne({
                where: {
                  messageId: chunks.body.messageId,
                },
              });
              if (savedMessage) {
                await this.aiMessagesModel.update(
                  {
                    metadata: {
                      ...savedMessage.metadata,
                      response_metadata: {
                        ...savedMessage.metadata.response_metadata,
                        ...data,
                      },
                    },
                  },
                  {
                    where: {
                      messageId: chunks.body.messageId,
                    },
                  },
                );
              }
            }
          } else if (chunks.action === 'initToolCalls') {
            await stopReasoning(currentConversation);
            await this.protocol.with(currentConversation).toolCalls(chunks.body);
          } else if (chunks.action === 'beforeToolCall') {
            const toolsMap = await this.getToolsMap();
            const willInterrupt = this.shouldInterruptToolCall(toolsMap.get(chunks.body?.toolCall?.name));
            await this.protocol.with(currentConversation).toolCallStatus({
              toolCall: {
                messageId: chunks.body?.toolCall?.messageId,
                id: chunks.body?.toolCall?.id,
                name: chunks.body?.toolCall?.name,
                willInterrupt,
              },
              invokeStatus: 'pending',
            });
          } else if (chunks.action === 'afterToolCall') {
            const toolsMap = await this.getToolsMap();
            const willInterrupt = this.shouldInterruptToolCall(toolsMap.get(chunks.body?.toolCall?.name));
            await this.protocol.with(currentConversation).toolCallStatus({
              toolCall: {
                messageId: chunks.body?.toolCall?.messageId,
                id: chunks.body?.toolCall?.id,
                name: chunks.body?.toolCall?.name,
                willInterrupt,
              },
              invokeStatus: 'done',
              status: chunks.body?.toolCallResult?.status,
              invokeStartTime: chunks.body?.toolCallResult?.invokeStartTime,
              invokeEndTime: chunks.body?.toolCallResult?.invokeEndTime,
              content: chunks.body?.toolCallResult?.content,
            });
          } else if (chunks.action === 'beforeSendToolMessage') {
            const { messageId, messages } = chunks.body ?? {};
            if (messages.length) {
              const toolsMap = await this.getToolsMap();
              const toolCallResultMap = await this.getToolCallResultMap(
                messageId,
                messages.map((x) => x.metadata).map((x) => x.toolCallId),
              );
              for (const { metadata } of messages) {
                const tools = toolsMap.get(metadata.toolName);
                const toolCallResult = toolCallResultMap.get(metadata.toolCallId);
                await this.protocol.with(currentConversation).toolCallStatus({
                  toolCall: {
                    messageId,
                    id: metadata.toolCallId,
                    name: metadata.toolName,
                    willInterrupt: this.shouldInterruptToolCall(tools),
                  },
                  invokeStatus: 'confirmed',
                  status: toolCallResult?.status,
                  invokeStartTime: toolCallResult?.invokeStartTime,
                  invokeEndTime: toolCallResult?.invokeEndTime,
                  content: toolCallResult?.content,
                });
              }
            }

            await this.protocol.with(currentConversation).newMessage();
          } else if (chunks.action === 'afterSubAgentInvoke') {
            await this.protocol.with(currentConversation).subAgentCompleted();
          } else if (chunks.action === 'knowledgeBaseRetrieved') {
            const { toolCallId, documents = [] } = chunks.body ?? {};
            collectKnowledgeBaseReferences(documents);
            await this.protocol
              .with({
                ...currentConversation,
                from: currentConversation.sessionId === this.sessionId ? this.from : 'sub-agent',
              })
              .knowledgeBaseReferences({ toolCallId, documents });
          }
        }
      }

      // LangGraph emits interrupts before its asynchronous checkpoint writes finish. Wait for the stream to drain
      // before allowing the frontend to resume, so it reads the checkpoint that contains the interrupted tool call.
      if (!signal.aborted && pendingInterrupts.length) {
        const toolsMap = await this.getToolsMap();
        for (const interrupt of pendingInterrupts) {
          await this.handleInterruptedToolCalls(
            interrupt,
            (sessionId) => aiMessageIdMap.get(sessionId),
            async ({ messageId, interruptAction, toolCall, currentConversation }) => {
              await this.protocol.with(currentConversation).toolCallStatus({
                toolCall: {
                  messageId,
                  id: toolCall.id,
                  name: toolCall.name,
                  willInterrupt: this.shouldInterruptToolCall(toolsMap.get(toolCall.name)),
                },
                invokeStatus: 'interrupted',
                interruptAction,
              });
            },
          );
        }
      }

      await stopAllReasoning();
      if (this.protocol.statistics.sent === 0 && !signal.aborted && !allowEmpty) {
        this.sendErrorResponse('Empty message');
        return;
      }

      await this.protocol.with(aiEmployeeConversation).endStream();
    } catch (err) {
      await stopAllReasoning();
      this.ctx.log.error(err);
      const nestedStack = getNestedRangeErrorStack(err);
      if (nestedStack) {
        this.ctx.log.error('AI employee stream nested RangeError stack', nestedStack);
      }
      if (err.name === 'GraphRecursionError') {
        this.sendSpecificError({ name: err.name, message: err.message });
      } else {
        this.sendErrorResponse(provider.parseResponseError(err));
      }
    } finally {
      await abortFinalization;
      await this.saveKnowledgeBaseReferences(lastAIMessageId, Array.from(knowledgeBaseReferences.values()));
      if (this.from === 'main-agent') {
        this.ctx.res.end();
      }
    }
  }

  private async saveKnowledgeBaseReferences(messageId: string | undefined, documents: KnowledgeBaseReference[]) {
    if (!messageId || !documents.length) {
      return;
    }
    try {
      const savedMessage = await this.aiMessagesModel.findOne({
        where: { sessionId: this.sessionId, messageId },
      });
      if (!savedMessage) {
        return;
      }
      const metadata = savedMessage.get('metadata') ?? {};
      await this.aiMessagesModel.update(
        { metadata: { ...metadata, knowledgeBaseReferences: documents } },
        { where: { sessionId: this.sessionId, messageId } },
      );
    } catch (error) {
      this.logger.error('Failed to save knowledge base references', { sessionId: this.sessionId, messageId, error });
    }
  }

  private async handleInterruptedToolCalls(
    interrupt: { id?: string; value?: InterruptPayload } | undefined,
    getMessageId: (sessionId: string) => string | undefined,
    onInterrupted?: (params: {
      messageId: string;
      interruptId: string;
      interruptAction: InterruptAction;
      toolCall: { id: string; name: string };
      currentConversation: { sessionId: string; from: string; username: string };
    }) => Promise<void> | void,
  ) {
    const interruptId = interrupt?.id;
    const interruptActions = this.toInterruptActions(interrupt?.value);
    if (!interruptId || !interruptActions.size) {
      return;
    }

    for (const interruptAction of interruptActions.values()) {
      const currentConversation = interruptAction.currentConversation;
      const toolCall = interruptAction.toolCall;
      if (!currentConversation || !toolCall) {
        this.logger.warn('currentConversation or toolCall not exist in __interrupt__', interruptAction);
        continue;
      }

      const messageId = getMessageId(currentConversation.sessionId);
      if (!messageId) {
        continue;
      }

      await this.updateToolCallInterrupted(
        currentConversation.sessionId,
        messageId,
        toolCall.id,
        interruptId,
        interruptAction,
      );
      await onInterrupted?.({
        messageId,
        interruptId,
        interruptAction,
        toolCall,
        currentConversation,
      });
    }
  }

  // === Prompts & knowledge base ===
  // Notice: employee.dataSourceSettings is not used in the current version.
  getEmployeeDataSourceContext() {
    const dataSourceSettings: {
      collections?: {
        collection: string;
      }[];
    } = this.employee.dataSourceSettings;

    if (!dataSourceSettings) {
      return null;
    }

    const collections = dataSourceSettings.collections || [];
    const names = collections.map((collection) => collection.collection);
    let message = '';

    for (const name of names) {
      let [dataSourceName, collectionName] = name.split(':');
      let db: Database;
      if (!collectionName) {
        collectionName = dataSourceName;
        dataSourceName = 'main';
        db = this.db;
      } else {
        const dataSource = this.ctx.app.dataSourceManager.dataSources.get(dataSourceName);
        db = dataSource?.collectionManager.db;
      }
      if (!db) {
        continue;
      }
      const collection = db.getCollection(collectionName);
      if (!collection || collection.options.hidden) {
        continue;
      }
      message += `\nDatabase type: ${db.sequelize.getDialect()}, Collection: ${collectionName}, Title: ${
        collection.options.title
      }`;
      const fields = collection.getFields();
      for (const field of fields) {
        if (field.options.hidden) {
          continue;
        }
        message += `\nField: ${field.name}, Title: ${field.options.uiSchema?.title}, Type: ${field.type}, Interface: ${
          field.options.interface
        }, Options: ${JSON.stringify(field.options)}`;
      }
    }

    return message;
  }

  async retrieveKnowledgeBase(userMessages: AIMessageInput[]): Promise<KnowledgeBaseContext> {
    if (this.systemPromptMode !== 'default') {
      return { documents: [] };
    }
    const employee = this.getAIEmployeeRecord();
    const knowledgeBaseManager = this.plugin.knowledgeBaseManager;
    const knowledgeBaseEnabled = await knowledgeBaseManager.isEnabledKnowledgeBase(employee);
    const roleNames = getCurrentRoleNames(this.ctx.state);
    const hasAccessibleKnowledgeBase = knowledgeBaseEnabled
      ? await knowledgeBaseManager.hasAccessibleKnowledgeBase({ employee, roleNames })
      : false;
    const knowledgeBaseAccessDenied = knowledgeBaseEnabled && !hasAccessibleKnowledgeBase;
    const knowledgeBaseOnDemand =
      knowledgeBaseEnabled &&
      hasAccessibleKnowledgeBase &&
      normalizeKnowledgeBaseRetrievalStrategy(employee.knowledgeBase?.retrievalStrategy) === 'onDemand';

    let prompt: string | undefined;
    let documents: KnowledgeBaseReference[] = [];
    if (knowledgeBaseEnabled && hasAccessibleKnowledgeBase && !knowledgeBaseOnDemand && userMessages?.length) {
      const lastUserMessage = userMessages.filter((x) => x.role === 'user').at(-1);
      if (lastUserMessage) {
        ({ prompt, documents } = await knowledgeBaseManager.retrievePrompt({
          employee,
          query: lastUserMessage.content.content as string,
          roleNames,
        }));
      }
    }
    const backgroundPrompt = getKnowledgeBaseBackgroundPrompt({
      accessDenied: knowledgeBaseAccessDenied,
      onDemand: knowledgeBaseOnDemand,
      preRetrieved: Boolean(prompt),
    });
    return { prompt, backgroundPrompt, documents };
  }

  async getSystemPrompt(userMessages: AIMessageInput[], knowledgeBaseContext?: KnowledgeBaseContext) {
    if (this.systemPromptMode === 'none') {
      return '';
    }

    const about = await parseVariables(this.ctx, this.employee.about ?? this.employee.defaultPrompt ?? '');
    if (this.systemPromptMode === 'raw') {
      return about;
    }
    const userConfig = await this.db.getRepository('usersAiEmployees').findOne({
      filter: {
        userId: this.ctx.auth?.user.id ?? 0,
        aiEmployee: this.employee.username,
      },
    });

    let background = '';
    if (this.systemMessage) {
      background = await parseVariables(this.ctx, this.systemMessage);
    }
    const dataSourceMessage = this.getEmployeeDataSourceContext();
    if (dataSourceMessage) {
      background = `${background}\n${dataSourceMessage}`;
    }

    const aiMessages = await this.aiChatConversation.listMessages();
    const workContextBackground = await this.plugin.workContextHandler.background(this.ctx, aiMessages);
    if (workContextBackground?.length) {
      background = `${background}\n${workContextBackground.join('\n')}`;
    }
    const addSystemPrompt = userMessages?.filter((it) => it.role == 'system');
    if (addSystemPrompt.length) {
      background = `${background}\n${addSystemPrompt.map((it) => it.content).join('\n')}`;
    }

    if (knowledgeBaseContext?.backgroundPrompt) {
      background = `${background}\n${knowledgeBaseContext.backgroundPrompt}`;
    }
    const availableSkills = await this.getAvailableSkills();
    const availableAIEmployees = await this.getAvailableAIEmployees();

    const systemPrompt = getSystemPrompt({
      aiEmployee: {
        nickname: this.employee.nickname,
        about,
      },
      task: {
        background,
      },
      personal: userConfig?.prompt,
      environment: {
        database: this.db.sequelize.getDialect(),
        locale: this.ctx.getCurrentLocale?.() || 'en-US',
        currentDateTime: getCurrentDateTimeForPrompt(
          await this.aiChatConversation.getCreatedAt(),
          this.ctx.getCurrentLocale?.(),
          getCurrentTimezone(this.ctx),
        ),
        timezone: getCurrentTimezone(this.ctx),
      },
      knowledgeBase: knowledgeBaseContext?.prompt,
      availableSkills,
      availableAIEmployees,
      webSearch: this.webSearch,
    });

    const { important } = this.ctx.action?.params?.values || {};
    if (important === 'GraphRecursionError') {
      const importantPrompt = `<Important>You have already called tools multiple times and gathered sufficient information.
First, provide a summary based on the existing information. Do not call additional tools.
If information is missing, clearly state it in the summary.</Important>`;
      return importantPrompt + '\n\n' + systemPrompt;
    } else {
      return systemPrompt;
    }
  }

  // === Tool calls ===
  private async withLockedConversation<T>(
    callback: (conversation: AIChatConversation, transaction: Transaction) => Promise<T>,
  ): Promise<T> {
    const persistenceQueues = AIEmployee.conversationPersistenceQueues.get(this.db) ?? new Map();
    AIEmployee.conversationPersistenceQueues.set(this.db, persistenceQueues);
    const previous = persistenceQueues.get(this.sessionId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    persistenceQueues.set(this.sessionId, current);
    await previous;

    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return await this.aiChatConversation.withTransaction(async (conversation, transaction) => {
            const lockedConversation = await this.aiConversationsModel.findOne({
              where: { sessionId: this.sessionId },
              transaction,
              lock: transaction.LOCK.UPDATE,
            });
            if (!lockedConversation) {
              throw new Error(`AI conversation ${this.sessionId} not found`);
            }
            return await callback(conversation, transaction);
          });
        } catch (error) {
          if (!(error instanceof UniqueConstraintError) || attempt === 1) {
            throw error;
          }
        }
      }
      throw new Error(`Failed to persist AI conversation ${this.sessionId}`);
    } finally {
      release();
      if (persistenceQueues.get(this.sessionId) === current) {
        persistenceQueues.delete(this.sessionId);
      }
    }
  }

  private async findPersistedAIMessage(
    transaction: Transaction,
    langChainMessageId: string,
    knownMessageId?: string,
  ): Promise<Model<AIMessage> | undefined> {
    if (knownMessageId) {
      const knownMessage = await this.aiMessagesModel.findOne({
        where: { sessionId: this.sessionId, messageId: knownMessageId },
        transaction,
      });
      if (knownMessage?.get('metadata')?.id === langChainMessageId) {
        return knownMessage;
      }
    }

    const messages = await this.aiMessagesModel.findAll({
      where: { sessionId: this.sessionId, role: this.employee.username },
      order: [['messageId', 'DESC']],
      transaction,
    });
    return messages.find((message) => message.get('metadata')?.id === langChainMessageId);
  }

  private async persistAIMessageInTransaction(
    conversation: AIChatConversation,
    transaction: Transaction,
    options: PersistAIMessageOptions,
  ): Promise<PersistAIMessageResult> {
    const existingMessage = await this.findPersistedAIMessage(
      transaction,
      options.langChainMessageId,
      options.knownMessageId,
    );
    if (existingMessage) {
      const message = existingMessage.toJSON() as AIMessage;
      const initializedToolCalls = await this.aiToolMessagesModel.findAll<Model<AIToolMessage>>({
        where: { sessionId: this.sessionId, messageId: message.messageId },
        transaction,
      });
      return { message, initializedToolCalls, created: false };
    }

    const message = await conversation.addMessages(options.values);
    const initializedToolCalls = options.toolCalls.length
      ? await this.initToolCall(transaction, message.messageId, options.toolCalls)
      : [];
    return { message, initializedToolCalls, created: true };
  }

  async persistAIMessage(options: PersistAIMessageOptions): Promise<PersistAIMessageResult> {
    return await this.withLockedConversation(async (conversation, transaction) => {
      return await this.persistAIMessageInTransaction(conversation, transaction, options);
    });
  }

  async finalizeAbortedAIMessage({
    aiMessage,
    providerName,
    provider,
    llmService,
    model,
    knownMessageId,
  }: {
    aiMessage: LangChainAIMessage;
    providerName: string;
    provider: LLMProvider;
    llmService?: string;
    model: string;
    knownMessageId?: string;
  }): Promise<PersistAIMessageResult | undefined> {
    const values = convertAIMessage({
      aiEmployee: this,
      providerName,
      provider,
      llmService,
      model,
      aiMessage,
    });
    if (!values) {
      return;
    }
    values.metadata = { ...values.metadata, interrupted: true };
    const toolCalls = (aiMessage.tool_calls ?? []) as AIToolCall[];

    return await this.withLockedConversation(async (conversation, transaction) => {
      const result = await this.persistAIMessageInTransaction(conversation, transaction, {
        values,
        langChainMessageId: aiMessage.id,
        toolCalls,
        knownMessageId,
      });

      const unfinishedToolCalls = result.initializedToolCalls
        .map((toolCall) => toolCall.toJSON() as AIToolMessage)
        .filter((toolCall) => toolCall.invokeStatus !== 'confirmed');

      if (
        !result.created &&
        (!result.initializedToolCalls.length || unfinishedToolCalls.length) &&
        !result.message.metadata?.interrupted
      ) {
        const metadata = { ...result.message.metadata, interrupted: true };
        await this.aiMessagesModel.update(
          { metadata },
          { where: { sessionId: this.sessionId, messageId: result.message.messageId }, transaction },
        );
        result.message.metadata = metadata;
      }

      if (!unfinishedToolCalls.length) {
        return result;
      }

      const persistedToolCalls = result.message.toolCalls ?? toolCalls;
      const toolCallMap = new Map(persistedToolCalls.map((toolCall) => [toolCall.id, toolCall]));
      const now = new Date();
      await conversation.addMessages(
        unfinishedToolCalls.map((toolCall) => ({
          role: 'tool',
          content: { type: 'text', content: ABORTED_TOOL_CALL_CONTENT },
          metadata: {
            id: `aborted-tool:${aiMessage.id}:${toolCall.toolCallId}`,
            model,
            provider: providerName,
            llmService,
            messageId: result.message.messageId,
            toolCallId: toolCall.toolCallId,
            toolName: toolCall.toolName,
            toolCall: toolCallMap.get(toolCall.toolCallId),
            autoCall: toolCall.auto,
          },
        })),
      );

      for (const toolCall of unfinishedToolCalls) {
        await this.aiToolMessagesModel.update(
          {
            invokeStatus: 'confirmed',
            status: 'error',
            content: ABORTED_TOOL_CALL_CONTENT,
            invokeStartTime: toolCall.invokeStartTime ?? now,
            invokeEndTime: now,
          },
          {
            where: {
              id: toolCall.id,
              invokeStatus: { [Op.ne]: 'confirmed' },
            },
            transaction,
          },
        );
      }

      return result;
    });
  }

  async initToolCall(
    transaction: Transaction,
    messageId: string,
    toolCalls: {
      id: string;
      name: string;
      args: unknown;
    }[],
  ): Promise<Model<AIToolMessage>[]> {
    const nowTime = new Date();
    const toolMap = await this.getToolsMap();
    const currentFrontendTools = toolCalls.some((toolCall) => toolCall.name === EXECUTE_FRONTEND_TOOL_NAME)
      ? await listCurrentFrontendTools(this.ctx, this.sessionId)
      : [];
    return await this.aiToolMessagesRepo.create({
      values: toolCalls.map((toolCall) => {
        const toolsExisted = toolMap.has(toolCall.name);
        const tools = toolMap.get(toolCall.name);
        const auto =
          toolCall.name === EXECUTE_FRONTEND_TOOL_NAME
            ? toolsExisted && shouldAutoExecuteFrontendTool(currentFrontendTools, toolCall.args)
            : this.isAutoCall(tools);
        return {
          id: this.plugin.snowflake.generate(),
          sessionId: this.sessionId,
          messageId: messageId,
          toolCallId: toolCall.id,
          toolName: toolCall.name,
          status: toolsExisted ? null : 'error',
          content: toolsExisted ? null : `Tool ${toolCall.name} not found`,
          invokeStatus: toolsExisted ? 'init' : 'done',
          invokeStartTime: toolsExisted ? null : nowTime,
          invokeEndTime: toolsExisted ? null : nowTime,
          auto,
          execution: tools?.execution ?? 'backend',
        };
      }),
      transaction,
    });
  }

  async updateToolCallInterrupted(
    sessionId: string,
    messageId: string,
    toolCallId: string,
    interruptId: string,
    interruptAction: {
      order: number;
      description?: string;
      allowed_decisions?: string[];
    },
  ) {
    return await this.db.sequelize.transaction(async (transaction) => {
      const [updated] = await this.aiToolMessagesModel.update(
        {
          invokeStatus: 'interrupted',
          interruptActionOrder: interruptAction.order,
          interruptAction,
        },
        {
          where: {
            sessionId,
            messageId,
            toolCallId,
            invokeStatus: 'init',
          },
          transaction,
        },
      );

      if (!updated) {
        return updated;
      }

      const message = await this.aiMessagesModel.findOne({
        where: {
          messageId,
          sessionId,
        },
        transaction,
      });

      if (!message) {
        return updated;
      }

      await this.aiMessagesModel.update(
        {
          metadata: {
            ...(message.get('metadata') ?? {}),
            interruptId,
          },
        },
        {
          where: {
            messageId,
            sessionId,
          },
          transaction,
        },
      );

      return updated;
    });
  }

  async updateToolCallPending(messageId: string, toolCallId: string) {
    const [updated] = await this.aiToolMessagesModel.update(
      {
        invokeStatus: 'pending',
        invokeStartTime: new Date(),
      },
      {
        where: {
          sessionId: this.sessionId,
          messageId,
          toolCallId,
          invokeStatus: {
            [Op.in]: ['init', 'waiting'],
          },
        },
      },
    );
    return updated;
  }

  async updateToolCallDone(messageId: string, toolCallId: string, result: any) {
    const [updated] = await this.aiToolMessagesModel.update(
      {
        invokeStatus: 'done',
        invokeEndTime: new Date(),
        status: result?.status ?? 'success',
        content: result?.content ?? result,
      },
      {
        where: {
          sessionId: this.sessionId,
          messageId,
          toolCallId,
          invokeStatus: 'pending',
        },
      },
    );
    return updated;
  }

  async confirmToolCall(transaction: Transaction, messageId: string, toolCallIds: string[]) {
    const [updated] = await this.aiToolMessagesModel.update(
      {
        invokeStatus: 'confirmed',
      },
      {
        where: {
          sessionId: this.sessionId,
          messageId,
          toolCallId: {
            [Op.in]: toolCallIds,
          },
        },
        transaction,
      },
    );
    return updated;
  }

  async getToolCallResult(messageId: string, toolCallId: string): Promise<AIToolMessage> {
    return (
      await this.aiToolMessagesModel.findOne({
        where: {
          messageId,
          toolCallId,
        },
      })
    )?.toJSON();
  }

  async getToolCallResultMap(messageId: string, toolCallIds: string[]): Promise<Map<string, AIToolMessage>> {
    const list: AIToolMessage[] = (
      await this.aiToolMessagesModel.findAll({
        where: {
          messageId,
          toolCallId: {
            [Op.in]: toolCallIds,
          },
        },
      })
    ).map((it) => it.toJSON());
    return new Map(list.map((it) => [it.toolCallId, it]));
  }

  async getToolCallResults(toolCallIds: string[]): Promise<Map<string, AIToolMessage>> {
    if (!toolCallIds.length) {
      return new Map();
    }
    type PersistedToolResult = AIToolMessage & { updatedAt?: string | Date };
    const list = (
      await this.aiToolMessagesModel.findAll<Model<PersistedToolResult>>({
        where: {
          sessionId: this.sessionId,
          toolCallId: {
            [Op.in]: toolCallIds,
          },
        },
      })
    ).map((item) => item.toJSON() as PersistedToolResult);
    const invokeStatusPriority = { confirmed: 2, done: 1 } as const;
    const results = new Map<string, PersistedToolResult>();

    for (const item of list) {
      if (item.invokeStatus !== 'confirmed' && item.invokeStatus !== 'done') {
        continue;
      }
      const existing = results.get(item.toolCallId);
      if (!existing) {
        results.set(item.toolCallId, item);
        continue;
      }
      const priority = invokeStatusPriority[item.invokeStatus];
      const existingPriority = invokeStatusPriority[existing.invokeStatus as 'confirmed' | 'done'];
      const updatedAt = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
      const existingUpdatedAt = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
      if (priority > existingPriority || (priority === existingPriority && updatedAt > existingUpdatedAt)) {
        results.set(item.toolCallId, item);
      }
    }

    return results;
  }

  async cancelToolCall() {
    let messageId;
    const historyMessages = await this.db.getRepository('aiConversations.messages', this.sessionId).find({
      sort: ['-messageId'],
    });
    const [lastMessage] = historyMessages;
    if (lastMessage?.toolCalls?.length ?? 0 > 0) {
      messageId = lastMessage.messageId;
    } else {
      return;
    }
    const toolMessages: AIToolMessage[] = (
      await this.aiToolMessagesModel.findAll<Model<AIToolMessage>>({
        where: {
          messageId,
          invokeStatus: {
            [Op.ne]: 'confirmed',
          },
        },
      })
    ).map((it) => it.toJSON());
    if (!toolMessages || _.isEmpty(toolMessages)) {
      return;
    }

    const { model, service } = await this.plugin.aiManager.getLLMService(
      {
        ...this.model,
      },
      { sessionId: this.sessionId },
    );
    const toolCallMap = await this.getToolCallMap(messageId);
    const now = new Date();
    const toolMessageContent = 'The user ignored the application for tools usage and will continued to ask questions';
    return await this.db.sequelize.transaction(async (transaction) => {
      for (const toolMessage of toolMessages) {
        await this.aiToolMessagesModel.update(
          {
            invokeStatus: 'confirmed',
            status: 'success',
            content: toolMessageContent,
            invokeStartTime: toolMessage.invokeStartTime ?? now,
            invokeEndTime: toolMessage.invokeEndTime ?? now,
          },
          {
            where: {
              id: toolMessage.id,
              invokeStatus: toolMessage.invokeStatus,
            },
            transaction,
          },
        );
      }
      return await this.db.getRepository('aiConversations.messages', this.sessionId).create({
        values: toolMessages.map((toolMessage) => ({
          messageId: this.plugin.snowflake.generate(),
          role: 'tool',
          content: {
            type: 'text',
            content: toolMessageContent,
          },
          metadata: {
            model,
            provider: service.provider,
            toolCall: toolCallMap.get(toolMessage.toolCallId),
            toolCallId: toolMessage.toolCallId,
            autoCall: toolMessage.auto,
          },
          transaction,
        })),
      });
    });
  }

  get logger() {
    return this.ctx.logger;
  }

  sendErrorResponse(errorMessage: string) {
    sendSSEError(this.ctx, errorMessage);
  }

  sendSpecificError({ name, message }: { name: string; message: string }) {
    sendSSEError(this.ctx, message, name);
  }

  // === Conversation/thread helpers ===
  async updateThread(transaction: Transaction, { sessionId, thread }: { sessionId: string; thread: number }) {
    await this.aiConversationsRepo.update({
      values: { thread },
      filter: {
        sessionId,
        thread: {
          $lt: thread,
        },
      },
      transaction,
    });
  }

  removeAbortController() {
    this.plugin.aiEmployeesManager.conversationController.delete(this.sessionId);
  }

  shouldInterruptToolCall(tools: ToolsEntry): boolean {
    return tools?.execution === 'frontend' || !this.isAutoCall(tools);
  }

  isAutoCall(tools: ToolsEntry): boolean {
    if (!tools) {
      return false;
    }
    const isAutoCall = tools.defaultPermission === 'ALLOW';
    if (tools.scope !== 'CUSTOM') {
      return isAutoCall;
    }
    const employeeTools = this.employee.skillSettings?.tools ?? [];
    const presetTools = employeeTools.find((s) => s.name === tools.definition.name);
    return presetTools ? presetTools.autoCall : isAutoCall;
  }

  private async normalizeMessageAttachments(messages: AIMessageInput[]): Promise<AIMessageInput[]> {
    const attachments = messages
      .filter((message) => Array.isArray(message.attachments))
      .flatMap((message) => message.attachments);

    if (!attachments.length) {
      return messages;
    }

    const attachmentsByLookup = await findMessageAttachments(this.ctx, attachments);
    return messages.map((message) => {
      if (!Array.isArray(message.attachments) || !message.attachments.length) {
        return message;
      }
      return {
        ...message,
        attachments: message.attachments.flatMap((attachment) => {
          const source = getAttachmentSource(attachment);
          if (!source || shouldSkipAttachmentSourceLookup(source)) {
            return [attachment];
          }
          const lookupKey = getMessageAttachmentLookupKey(attachment);
          const verifiedAttachment = lookupKey ? attachmentsByLookup.get(lookupKey) : null;
          if (!verifiedAttachment) {
            return [];
          }
          return [{ ...verifiedAttachment, source }];
        }),
      };
    });
  }

  private async formatMessages({ messages, provider }: { messages: AIMessageInput[]; provider: LLMProvider }) {
    const formattedMessages = [];
    const workContextHandler = this.plugin.workContextHandler;
    const normalizedMessages = await this.normalizeMessageAttachments(messages);

    // 截断过长的内容
    const truncate = (text: string, maxLen = 50000) => {
      if (!text || text.length <= maxLen) return text;
      return text.slice(0, maxLen) + '\n...[truncated]';
    };

    for (const msg of normalizedMessages) {
      const attachments = msg.attachments;
      const workContext = msg.workContext;
      const userContent = msg.content;
      let { content } = userContent ?? {};

      // Handle array content from providers like Anthropic web search (backward compat)
      if (Array.isArray(content)) {
        const textBlocks = content.filter((block: any) => block.type === 'text');
        content = textBlocks.map((block: any) => block.text).join('') || '';
      }

      // 截断消息内容
      if (typeof content === 'string') {
        content = truncate(content);
      }
      if (msg.role === 'user') {
        if (typeof content === 'string') {
          content = `<user_query>${content}</user_query>`;
          if (workContext?.length) {
            const workContextStr = (await workContextHandler.resolve(this.ctx, workContext))
              .map((x) => `<work_context>${x}</work_context>`)
              .join('\n');
            content = workContextStr + '\n' + content;
          }
        }
        const contentBlocks = [];
        if (attachments?.length) {
          for (const attachment of attachments) {
            const parsed = await provider.parseAttachment(this.ctx, attachment as any);
            if (parsed.placement === 'system') {
              formattedMessages.push({
                role: 'system',
                content: parsed.content,
              });
            } else {
              contentBlocks.push(parsed.content);
            }
          }
          if (content && contentBlocks.length > 0) {
            contentBlocks.push({
              type: 'text',
              text: content,
            });
          }
        }
        const role = 'user';
        const additional_kwargs = { userContent, attachments, workContext };
        if (contentBlocks.length) {
          formattedMessages.push({
            role,
            additional_kwargs,
            contentBlocks,
          });
        } else {
          formattedMessages.push({
            role,
            additional_kwargs,
            content,
          });
        }

        continue;
      }
      if (msg.role === 'tool') {
        formattedMessages.push({
          id: msg.metadata?.id,
          role: 'tool',
          content,
          name: msg.metadata?.toolName,
          tool_call_id: msg.metadata?.toolCallId,
        });
        continue;
      }
      const additionalKwargs = sanitizeAdditionalKwargsForToolCalls(msg.metadata?.additional_kwargs, msg.toolCalls, {
        onDiscard: (info) => {
          this.logger.warn('Discard malformed raw tool calls from AI message', {
            phase: 'formatMessages',
            messageId: msg.metadata?.id,
            ...info,
          });
        },
      }).additionalKwargs;
      formattedMessages.push({
        role: 'assistant',
        content,
        tool_calls: msg.toolCalls,
        additional_kwargs: provider.prepareStoredAssistantAdditionalKwargs(additionalKwargs),
      });
    }

    return formattedMessages;
  }

  private async getToolCallMap(messageId: string): Promise<
    Map<
      string,
      {
        id: string;
        args: unknown;
        name: string;
        type: string;
      }
    >
  > {
    const result = new Map();
    const { toolCalls } = await this.aiMessagesRepo.findById(messageId);
    if (!toolCalls) {
      return result;
    }
    for (const toolCall of toolCalls) {
      result.set(toolCall.id, toolCall);
    }
    return result;
  }

  private toInterruptActions(interrupt?: InterruptPayload): Map<string, InterruptAction> {
    const result = new Map<string, InterruptAction>();
    const { actionRequests = [], reviewConfigs = [] } = interrupt ?? {};
    if (!actionRequests.length) {
      return result;
    }
    let order = 0;
    const actionRequestsMap = new Map(actionRequests.map((x) => [x.name, x]));
    const reviewConfigsMap = new Map(reviewConfigs.map((x) => [x.actionName, x]));

    for (const [name, actionRequest] of actionRequestsMap.entries()) {
      const payload = actionRequest.description ? JSON.parse(actionRequest.description) : null;
      result.set(name, {
        order: order++,
        description: actionRequest.description,
        allowedDecisions: reviewConfigsMap.get(name)?.allowedDecisions,
        toolCall: {
          id: payload.toolCallId,
          name: payload.toolCallName,
        },
        currentConversation: {
          sessionId: payload.sessionId,
          from: payload.from,
          username: payload.username,
        },
      });
    }
    return result;
  }

  private async getKnowledgeBaseRetrieveTool(): Promise<ToolsEntry | undefined> {
    const employee = this.getAIEmployeeRecord();
    const knowledgeBaseManager = this.plugin.knowledgeBaseManager;
    if (!(await knowledgeBaseManager.isEnabledKnowledgeBase(employee))) {
      return undefined;
    }
    const hasAccessibleKnowledgeBase = await knowledgeBaseManager.hasAccessibleKnowledgeBase({
      employee,
      roleNames: getCurrentRoleNames(this.ctx.state),
    });
    if (!hasAccessibleKnowledgeBase) {
      return undefined;
    }
    return await this.toolsManager.getTools(SYSTEM_TOOLS.KNOWLEDGE_BASE, { ctx: this.ctx });
  }

  private async getAIEmployeeTools() {
    if (!this.areToolsEnabled()) {
      return [];
    }
    const currentFrontendTools = await listCurrentFrontendTools(this.ctx, this.sessionId);
    const tools: ToolsEntry[] = await this.listTools({ scope: 'GENERAL' });
    if (this.areSkillsEnabled()) {
      const getSkill = await this.toolsManager.getTools(SYSTEM_TOOLS.GET_SKILL, { ctx: this.ctx });
      if (getSkill) {
        // Tool entries are shared across employees. Bind the resolver to this invocation only.
        tools.push({
          ...getSkill,
          invoke: (ctx, args, runtime) =>
            getSkill.invoke(ctx, args, {
              ...runtime,
              resolveSkill: async (name) => (await this.getAvailableSkills([name]))[0],
            }),
        });
      }
    }
    if (this.webSearch === true) {
      const subAgentWebSearch = await this.toolsManager.getTools(SYSTEM_TOOLS.WEB_SEARCH, { ctx: this.ctx });
      tools.push(subAgentWebSearch);
    }
    const generalToolsNameSet = new Set(tools.map((x) => x.definition.name));
    const toolMap = await this.getToolsMap();
    const settingsTools = this.employee.skillSettings?.tools ?? [];
    const employeeTools = [...settingsTools, ...this.tools];
    const knowledgeBaseRetrieveTool = await this.getKnowledgeBaseRetrieveTool();
    if (knowledgeBaseRetrieveTool) {
      employeeTools.push({ name: SYSTEM_TOOLS.KNOWLEDGE_BASE });
    }
    for (const toolSetting of employeeTools) {
      if (toolSetting.name === SYSTEM_TOOLS.GET_SKILL || generalToolsNameSet.has(toolSetting.name)) {
        continue;
      }
      const tool = toolMap.get(toolSetting.name);
      if (!tool) {
        continue;
      }
      tools.push(tool);
    }
    const systemTools = [...listSystemTools(), LOAD_FRONTEND_TOOL_NAME, EXECUTE_FRONTEND_TOOL_NAME];
    if (!this.skillSettings) {
      return prepareToolsForFrontendConversation(tools, currentFrontendTools);
    } else if (!this.skillSettings.toolsVersion) {
      const toolFilter = this.skillSettings.tools ?? [];
      return prepareToolsForFrontendConversation(
        tools.filter(
          (t) =>
            toolFilter.length === 0 ||
            systemTools.includes(t.definition.name) ||
            toolFilter.includes(t.definition.name),
        ),
        currentFrontendTools,
      );
    } else {
      const toolFilter = this.skillSettings.tools;
      if (_.isArray(toolFilter)) {
        return prepareToolsForFrontendConversation(
          tools.filter((t) => systemTools.includes(t.definition.name) || toolFilter.includes(t.definition.name)),
          currentFrontendTools,
        );
      } else {
        return prepareToolsForFrontendConversation(tools, currentFrontendTools);
      }
    }
  }

  private async getAvailableSkills(requestedNames?: string[]): Promise<SkillsEntry[]> {
    if (!this.areSkillsEnabled() || !this.toolsManager.isToolsExisted(SYSTEM_TOOLS.GET_SKILL)) {
      return [];
    }
    const { skillsManager } = this.plugin.ai;
    const assigned = this.employee.skillSettings?.skills;
    const assignedNames: string[] = Array.isArray(assigned) ? assigned : [];
    const taskSkills = this.skillSettings?.skills;
    let skills: SkillsEntry[];
    if (requestedNames) {
      skills = await skillsManager.getSkills(requestedNames);
    } else {
      const assignedSkills = assignedNames.length ? await skillsManager.getSkills(assignedNames) : [];
      const generalSkills = await skillsManager.listSkills({ scope: 'GENERAL' });
      skills = _.uniqBy([...assignedSkills, ...generalSkills], 'name');
    }

    return skills.filter((skill) => {
      const selected = !Array.isArray(taskSkills) || !taskSkills.length || taskSkills.includes(skill.name);
      if (skill.scope === 'GENERAL') {
        // A report task can dynamically load general query and metadata skills omitted from its prompt.
        return requestedNames !== undefined || selected;
      }
      return (
        (skill.scope === 'SPECIFIED' || skill.scope === 'CUSTOM') && assignedNames.includes(skill.name) && selected
      );
    });
  }

  private async getAgentTools(): Promise<{
    tools: ToolsEntry[];
    baseToolNames: Set<string>;
  }> {
    if (!this.areToolsEnabled()) {
      return {
        tools: [],
        baseToolNames: new Set(),
      };
    }
    const baseTools = await this.getAIEmployeeTools();
    const toolMap = await this.getToolsMap();
    if (!this.areSkillsEnabled()) {
      toolMap.delete(SYSTEM_TOOLS.GET_SKILL);
    }
    for (const tool of baseTools) {
      toolMap.set(tool.definition.name, tool);
    }
    const availableSkills = await this.getAvailableSkills();
    const skillOwnedToolNames = new Set(availableSkills.flatMap((it) => it.tools ?? []));
    const baseToolNames = new Set(
      baseTools
        .map((it) => it.definition.name)
        .filter((name) => name === SYSTEM_TOOLS.GET_SKILL || !skillOwnedToolNames.has(name)),
    );

    return {
      tools: Array.from(toolMap.values()),
      baseToolNames,
    };
  }

  async getLoadedSkillNames(): Promise<string[]> {
    const list = (await this.aiToolMessagesModel.findAll({
      where: {
        sessionId: this.sessionId,
        toolName: SYSTEM_TOOLS.GET_SKILL,
        status: 'success',
      },
      order: [['id', 'ASC']],
    })) as Model<AIToolMessage>[];
    const result = new Set<string>();
    for (const item of list) {
      const { content } = item.toJSON();
      if (_.isPlainObject(content) && typeof content['skillName'] === 'string') {
        result.add(content['skillName']);
        continue;
      }
      if (typeof content === 'string') {
        try {
          const parsed = JSON.parse(content);
          if (_.isPlainObject(parsed) && typeof parsed['skillName'] === 'string') {
            result.add(parsed['skillName']);
          }
        } catch (e) {
          // ignore unexpected plain-string content
        }
      }
    }
    return Array.from(result.values());
  }

  async getActivatedSkillToolNames(): Promise<Set<string>> {
    const loadedSkillNames = await this.getLoadedSkillNames();
    if (!loadedSkillNames.length) {
      return new Set<string>();
    }
    const loadedSkills = await this.getAvailableSkills(loadedSkillNames);
    return new Set(loadedSkills.flatMap((skill) => skill.tools ?? []));
  }

  private async getAvailableAIEmployees() {
    const specifiedToolNames: string[] =
      this.employee.skillSettings?.tools?.map(({ name }: { name: string }) => name) ?? [];
    if (!specifiedToolNames.includes('dispatch-sub-agent-task')) {
      return [];
    }
    const availableAIEmployees = (await listAccessibleAIEmployees(this.ctx))
      .map((employee) => serializeEmployeeSummary(this.ctx, employee))
      .filter((it) => it.username !== this.employee.username);
    return availableAIEmployees;
  }

  private async getMiddleware(options: {
    providerName: string;
    provider: LLMProvider;
    llmService?: string;
    model: string;
    tools: any[];
    baseToolNames: Set<string>;
    messageId?: string;
    agentThread?: AgentThread;
  }) {
    const { providerName, provider, llmService, model, tools, baseToolNames, messageId, agentThread } = options;
    const inWorkflow = await this.isInWorkflow();
    return [
      skillToolBindingMiddleware(this, {
        baseToolNames: Array.from(baseToolNames.values()),
      }),
      toolInteractionMiddleware(this, tools),
      toolCallStatusMiddleware(this),
      ...(inWorkflow ? [workflowHistoryMiddleware(this, this.db)] : []),
      conversationMiddleware(this, { providerName, provider, llmService, model, messageId, agentThread }),
      toolCallSanitizerMiddleware({ logger: this.logger }),
      toolResultIntegrityMiddleware({
        sessionId: this.sessionId,
        logger: this.logger,
        loadToolResults: async (toolCallIds) => {
          try {
            return await this.getToolCallResults(toolCallIds);
          } catch (error) {
            this.logger.warn('Failed to load persisted tool results before model call', {
              sessionId: this.sessionId,
              error,
            });
            return new Map();
          }
        },
      }),
    ];
  }

  private async getCurrentThread(): Promise<AgentThread> {
    const aiConversation = await this.aiConversationsRepo.findByTargetKey(this.sessionId);
    if (!aiConversation) {
      throw new Error('Conversation not existed');
    }
    return AgentThread.newThread(aiConversation.sessionId, aiConversation.thread);
  }

  private async forkCurrentThread(provider: LLMProvider): Promise<AgentThread> {
    let retTry = 3;
    const agent = await this.createAgent({ provider });
    let currentThread = await this.getCurrentThread();
    do {
      currentThread = currentThread.fork();
      const existedState = await agent.graph.getState({ configurable: { thread_id: currentThread.threadId } });
      if (!existedState.config.configurable?.checkpoint_id) {
        return currentThread;
      }
    } while (retTry-- > 0);
    throw new Error('Fail to create new agent thread');
  }

  async getToolsMap() {
    const tools = await this.listTools({
      sessionId: this.sessionId,
    });
    return new Map(tools.map((tool) => [tool.definition.name, tool]));
  }

  private listTools(filter?: ToolsFilter) {
    return this.toolsManager.listTools({
      ...filter,
      ctx: this.ctx,
    });
  }

  private withRunMetadata(config?: any) {
    return {
      ...config,
      metadata: {
        ...(config?.metadata ?? {}),
        currentConversation: {
          sessionId: this.sessionId,
          from: this.from,
          username: this.employee.get('username'),
        },
      },
    };
  }

  private get toolsManager(): ToolsManager {
    return this.ctx.app.aiManager.toolsManager;
  }

  private get aiConversationsRepo() {
    return this.ctx.db.getRepository('aiConversations');
  }

  private get aiMessagesRepo() {
    return this.ctx.db.getRepository('aiMessages');
  }

  private get aiConversationsModel() {
    return this.ctx.db.getModel('aiConversations');
  }

  private get aiMessagesModel() {
    return this.ctx.db.getModel('aiMessages');
  }

  private get aiToolMessagesRepo() {
    return this.ctx.db.getRepository('aiToolMessages');
  }

  private get aiToolMessagesModel() {
    return this.ctx.db.getModel('aiToolMessages');
  }

  private get aiFilesModel() {
    return this.ctx.db.getModel('aiFiles');
  }
}

function getCurrentTimezone(ctx: Context): string | undefined {
  const value =
    ctx.get?.('x-timezone') ||
    ctx.request?.get?.('x-timezone') ||
    ctx.request?.header?.['x-timezone'] ||
    ctx.req?.headers?.['x-timezone'] ||
    Intl.DateTimeFormat().resolvedOptions().timeZone;

  if (Array.isArray(value)) {
    return value[0];
  }

  return typeof value === 'string' ? value : undefined;
}

function getCurrentDateTimeForPrompt(now: Date | undefined, locale: string | undefined, timezone?: string) {
  if (!now) {
    return undefined;
  }
  const normalizedLocale = locale || 'en-US';

  try {
    const formatter = new Intl.DateTimeFormat(normalizedLocale, {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return `${formatter.format(now)}${timezone ? ` (${timezone})` : ''}`;
  } catch (error) {
    return `${now.toISOString()}${timezone ? ` (${timezone})` : ''}`;
  }
}

class AgentThread {
  constructor(
    private readonly _sessionId: string,
    private readonly _thread: number,
  ) {}

  static newThread(sessionId: string, thread: number) {
    return new AgentThread(sessionId, thread);
  }

  get sessionId() {
    return this._sessionId;
  }

  get thread() {
    return this._thread;
  }

  get threadId() {
    return `${this._sessionId}:${this._thread}`;
  }

  fork(): AgentThread {
    return new AgentThread(this._sessionId, this._thread + 1);
  }
}

export class ChatStreamProtocol {
  private _statistics = {
    sent: 0,
    addSent: (s: number) => {
      this._statistics.sent += s;
    },
    reset: () => {
      this._statistics.sent = 0;
    },
  };

  constructor(
    private readonly streamConsumer: StreamConsumer,
    private readonly onWrite?: (chunk: string) => Promise<void>,
  ) {}

  static fromContext(ctx: Context, onWrite?: (chunk: string) => Promise<void>) {
    return new ChatStreamProtocol(ctx.res, onWrite);
  }

  with(conversation: { sessionId: string; from: string; username: string }) {
    const write = async ({ type, body }: { type: string; body?: any }) => {
      const { sessionId, from, username } = conversation;
      const data = `data: ${JSON.stringify({ sessionId, from, username, type, body })}\n\n`;
      await this.onWrite?.(data);
      this.streamConsumer.write(data);
      this._statistics.addSent(data.length);
    };

    return {
      startStream: async () => {
        this._statistics.reset();
        await write({ type: 'stream_start' });
      },

      endStream: async () => {
        await write({ type: 'stream_end' });
      },

      subAgentCompleted: async () => {
        await write({ type: 'sub_agent_completed' });
      },

      knowledgeBaseReferences: async (body: { toolCallId?: string; documents: KnowledgeBaseReference[] }) => {
        await write({ type: 'knowledge_base_references', body });
      },

      newMessage: async (content?: unknown) => {
        await write({ type: 'new_message', body: content });
      },

      content: async (content: string): Promise<void> => {
        await write({ type: 'content', body: content });
      },

      webSearch: async (content: { type: string; query: string }[]) => {
        await write({ type: 'web_search', body: content });
      },

      reasoning: async (content: { status: string; content: string }) => {
        await write({ type: 'reasoning', body: content });
      },

      stopReasoning: async () => {
        await write({
          type: 'reasoning',
          body: {
            status: 'stop',
            content: '',
          },
        });
      },

      toolCallChunks: async (content: unknown) => {
        await write({ type: 'tool_call_chunks', body: content });
      },

      toolCalls: async (content: unknown) => {
        await write({ type: 'tool_calls', body: content });
      },

      toolCallStatus: async ({
        toolCall,
        invokeStatus,
        status,
        invokeStartTime,
        invokeEndTime,
        content,
        interruptAction,
      }: {
        toolCall: { messageId: string; id: string; name: string; willInterrupt: boolean };
        invokeStatus: string;
        status?: string;
        invokeStartTime?: string | Date | null;
        invokeEndTime?: string | Date | null;
        content?: unknown;
        interruptAction?: {
          order: number;
          description: string;
          allowedDecisions: string[];
        };
      }) => {
        await write({
          type: 'tool_call_status',
          body: {
            toolCall,
            invokeStatus,
            status,
            invokeStartTime,
            invokeEndTime,
            content,
            interruptAction,
          },
        });
      },
    };
  }

  get statistics() {
    return {
      sent: this._statistics.sent,
    };
  }
}

class ResponseMetadataCollector extends BaseCallbackHandler {
  name = 'ResponseMetadataCollector';
  constructor(
    private readonly llmProvider: LLMProvider,
    private readonly responseMetadata: Map<string, any>,
  ) {
    super();
  }

  handleLLMEnd(output: LLMResult, runId: string) {
    const [id, metadata] = this.llmProvider.parseResponseMetadata(output);
    if (id && metadata) {
      this.responseMetadata.set(id, metadata);
    }
  }

  getResponseMetadata(id: string) {
    return this.responseMetadata.get(id);
  }
}

export type StreamConsumer = {
  write: (chunk: any) => void;
};
