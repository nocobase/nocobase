/**
 * The chat API, mounted at `/api/agents` (`CHAT_ROUTES` in `shared/conversations`). Every route is behind the guard (a
 * signed-in person and their authorization context). Only its owner writes a conversation. Named recipients read
 * bounded snapshots; everyone else receives 404. Changing the team's default chat agent needs `agents.agents` manage.
 * An agent may limit who chats with it to roles (`Agent.chatRoles`): it is left out of `chatAgents`, and creating a
 * conversation with it, sending to it, switching to it or making it one's default answers 403 to anyone else.
 */
import { limitBytes, fileTooLarge } from '@nocobase/app-plugin-file/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
  emptyResponse,
  listResponse,
  type CliRouteOptions,
  type OpenAPIV3_1,
} from '@nocobase/app-server/router';
import type { Context, Hono, MiddlewareHandler } from 'hono';
import { type UserModelMessage, createUIMessageStreamResponse } from 'ai';
import {
  appUIMessageMetadataSchema,
  appUIToolApprovalInputSchema,
} from '../../shared/online-agent.js';
import { REASONING_LEVELS } from '../../shared/models.js';
import { cleanTitle } from '../core/conversations/titles.js';
import { jsonSafe } from '../online/agent/messages/json.js';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';

import {
  CHAT_ATTACHMENTS_PER_MESSAGE_MAX,
  CONVERSATION_SOURCE_PATTERN,
  CONVERSATION_TITLE_MAX,
  MESSAGE_CONTENT_MAX,
  type ConversationPatch,
  type CreateConversationRequest,
  type MessageAttachment,
  type OnlineChatConfigSnapshot,
} from '../../shared/conversations.js';
import type { Agents } from '../composition.js';
import {
  ChatPreferencesPatchSchema,
  ChatSettingsPatchSchema,
  PageContextSchema,
} from '../core/conversations/index.js';
import { RUN_SELF_ACTION } from '../core/callers/index.js';
import {
  findAgent,
  PANEL_CHAT_SOURCES,
  usableChatAgent,
  usableChatAgents,
} from '../core/agents/index.js';
import type { Agent } from '../../shared/agents.js';
import {
  isReasoningLevel,
  type ModelRef,
  type ReasoningLevel,
} from '../../shared/models.js';
import { CHAT_AGENT_SCOPE } from '../online/agent/chat-agent-scope.js';
import { findConversation } from '../core/conversations/conversation.store.js';
import { mayChat } from '../../shared/agents.js';
import { forbidden, invalid } from '../kernel/errors.js';
import {
  decodePageToken,
  domainRouter,
  encodePageToken,
} from '../kernel/http.js';
import type { AdminEnv } from './admin.js';
import { personOrRunSecurity, tags } from './openapi.js';
import {
  OnlineAgentResendSchema,
  ChatAgentSchema,
  ChatSettingsSchema,
  ChatAttachmentContentQuery,
  ChatAttachmentParams,
  ChatDefaultAgentSchema,
  ConversationAttentionSchema,
  ConversationDetailSchema,
  ConversationLinkParams,
  ConversationLinkSchema,
  ConversationListQuerySchema,
  ConversationParams,
  ConversationMessageParams,
  ConversationSummarySchema,
  ConversationUsageSchema,
  MessageAttachmentSchema,
  MessageListQuerySchema,
  modelFailureDetailsSchema,
  PageTokenMetaSchema,
  ChatAgentsMetaSchema,
  SeqPageMetaSchema,
} from './schemas.js';

const noConversation = apiErrorResponse(
  404,
  'The conversation does not exist or the caller has no access (`CONVERSATION_NOT_FOUND`).',
);
const conversationConflict = (when: string) =>
  apiErrorResponse(400, `${when} (\`CONVERSATION_CONFLICT\`).`);

const MessagePosition = z.object({ before: z.number().int().min(1) });

const ConfigInput = z.strictObject({
  agentId: z.string().min(1).max(64).optional(),
  scope: z.array(z.string()).optional(),
  thinking: z
    .enum(REASONING_LEVELS)
    .optional()
    .describe(
      'The thinking level, passed to the AI SDK unchanged; omitted keeps the current one.',
    ),
  webSearch: z.boolean().optional(),
  context: z
    .strictObject({
      variable: z.json().optional(),
    })
    .optional(),
});
const ConfigOutput: z.ZodType<OnlineChatConfigSnapshot> = z.object({
  agentId: z.string().optional(),
  selectedModel: z
    .object({ modelService: z.string(), model: z.string() })
    .nullable(),
  scope: z.array(z.string()),
  model: z.array(z.string()).optional(),
  thinking: z.string().optional(),
  webSearch: z.boolean().optional(),
  tool: z.array(z.string()),
  toolVersions: z.record(z.string(), z.string()),
  systemPrompt: z.string(),
  variable: z.json().optional(),
});
const SelectedModel = z.strictObject({
  modelService: z.string().min(1),
  model: z.string().min(1),
});
const UpdateConfigSchema = z.strictObject({
  config: ConfigInput.extend({
    refreshModels: z
      .literal(true)
      .optional()
      .describe(
        'Refresh an idle native conversation’s model list when it was recorded as scope-derived. Send alone in config, with optional top-level selectedModel.',
      ),
  }).superRefine((config, context) => {
    if (config.refreshModels && Object.keys(config).length > 1)
      context.addIssue({
        code: 'custom',
        path: ['refreshModels'],
        message: 'A model refresh must be the only configuration option.',
      });
  }),
  selectedModel: SelectedModel.optional(),
});
const CreateSchema: z.ZodType<CreateConversationRequest> = z.strictObject({
  projectId: z
    .string()
    .min(1)
    .max(64)
    .nullable()
    .optional()
    .describe(
      'Optional project workspace for a Runner conversation; null selects no project. Frozen after the first user message.',
    ),
  effort: z
    .string()
    .min(1)
    .max(40)
    .nullable()
    .optional()
    .describe('Runner reasoning effort; null restores the Agent default.'),
  agentId: z
    .string()
    .min(1)
    .max(64)
    .optional()
    .describe('The agent to start the conversation with.'),
  title: z
    .string()
    .max(CONVERSATION_TITLE_MAX * 2)
    .optional()
    .describe('The conversation title.'),
  source: z
    .string()
    .regex(CONVERSATION_SOURCE_PATTERN)
    .optional()
    .describe('The source context associated with this conversation.'),
  showInChatList: z
    .boolean()
    .optional()
    .describe(
      'Include this conversation in the default chat list (default true).',
    ),
  config: ConfigInput.optional().describe(
    'Explicit ordinary OnlineAgent configuration overrides for the new conversation.',
  ),
  selectedModel: SelectedModel.optional().describe(
    'Native model selection as modelService and model; omit for a Runner agent.',
  ),
});

const PatchSchema: z.ZodType<ConversationPatch> = z.strictObject({
  projectId: z
    .string()
    .min(1)
    .max(64)
    .nullable()
    .optional()
    .describe(
      'Optional project workspace for a Runner conversation; null selects no project. Frozen after the first user message.',
    ),
  title: z
    .string()
    .max(CONVERSATION_TITLE_MAX * 2)
    .optional()
    .describe('The conversation title.'),
  archived: z
    .boolean()
    .optional()
    .describe('Whether to archive the conversation.'),
});

const NativeSendSchema = z.strictObject({
  message: z
    .strictObject({
      id: z.string().min(1).max(64),
      role: z.literal('user'),
      parts: z
        .array(
          z.strictObject({
            type: z.literal('text'),
            text: z.string().max(MESSAGE_CONTENT_MAX * 2),
          }),
        )
        .max(20),
    })
    .describe(
      'The current SDK user message with id, role user and text parts.',
    ),
  attachmentIds: z
    .array(z.string().min(1).max(64))
    .max(CHAT_ATTACHMENTS_PER_MESSAGE_MAX)
    .optional(),
  context: PageContextSchema.optional(),
  selectedModel: SelectedModel.optional(),
});
const SendSchema = NativeSendSchema.extend({
  runnerId: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .optional()
    .describe(
      'Select an eligible runtime when sending an idle Runner message. Binding and message are committed together; unpushed files remain on the previous runtime.',
    ),
  effort: z
    .string()
    .min(1)
    .max(40)
    .nullable()
    .optional()
    .describe(
      'Runner reasoning effort; omit or null uses the Agent default. If the runtime cannot report or support that default, use the tool default. Only explicit non-default selections are saved.',
    ),
  agentId: z
    .string()
    .min(1)
    .max(128)
    .optional()
    .describe(
      'Final Runner agent selection. Only an idle Runner conversation can change agents; binding, notice and message are committed together. Omit to keep the current agent.',
    ),
});
const NativeMessageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant', 'system']),
  metadata: appUIMessageMetadataSchema,
  parts: z.array(z.json()),
});
const ApprovalSchema = appUIToolApprovalInputSchema;

/** A multipart body of one file, as `file`. */
const singleFileBody: OpenAPIV3_1.RequestBodyObject = {
  required: true,
  content: {
    'multipart/form-data': {
      schema: {
        type: 'object',
        required: ['file'],
        properties: {
          file: {
            type: 'string',
            format: 'binary',
            description: 'The file to upload for the conversation.',
          },
        },
      },
    },
  },
};

/** Room for the multipart envelope around one file. */
const ENVELOPE = 64 * 1024;

/** `filename*` per RFC 5987, so any name survives; the plain `filename` is an ASCII fallback. */
function contentDisposition(
  kind: 'inline' | 'attachment',
  filename: string,
): string {
  const ascii = filename.replace(/[^\x20-\x7e]|["\\]/gu, '_') || 'file';
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/gu,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

const MIME = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/iu;

/** The headers a file is served with: inline only for a safe image, unless a download is asked for. */
function contentHeaders(
  attachment: MessageAttachment,
  download: boolean,
): Record<string, string> {
  const inline = attachment.previewable && !download;
  const type = attachment.mimeType.split(';')[0]?.trim() ?? '';
  return {
    'Content-Type': MIME.test(type) ? type : 'application/octet-stream',
    'Content-Length': String(attachment.size),
    'Content-Disposition': contentDisposition(
      inline ? 'inline' : 'attachment',
      attachment.filename,
    ),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "sandbox; default-src 'none'",
    'Cache-Control': 'private, no-store',
  };
}

const noAttachment = apiErrorResponse(
  404,
  'The file does not exist, or the caller may not read it (`NOT_FOUND`).',
);

/**
 * `guard` authenticates the request and sets `caller`; the route contribution passes the real one, tests a fake.
 * `personOrRun` also takes a run token (setting `caller.run`), for reading a conversation's files; `guard` by default.
 */
export function createChatRoutes(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  personOrRun: MiddlewareHandler<AdminEnv> = guard,
  personOrOnlineAgent: MiddlewareHandler<AdminEnv> = guard,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  const { conversations, chat } = services;
  const me = (context: Context<AdminEnv>) => context.get('caller').userId;
  const trusted = (context: Context<AdminEnv>) => {
    const value = context.get('caller').onlineContext;
    if (!value) throw forbidden('Trusted entry credentials are required.');
    return value;
  };
  /**
   * Refuses (403) chatting with an agent that limits who may chat with it to roles the caller has none of. One read of
   * the agent; the caller's permission sets only when the agent names roles. The native online agent (`online`) and an
   * unknown id pass, for the service to answer as it does.
   */
  const mayChatWith = async (
    context: Context<AdminEnv>,
    agentId: string | null | undefined,
  ): Promise<void> => {
    if (!agentId || agentId === 'online') return;
    const agent = await findAgent(services.tx.read(), agentId);
    if (!agent?.chatRoles?.length) return;
    if (!mayChat(agent, await context.get('caller').chatAudience()))
      throw forbidden('You may not chat with this agent.');
  };
  /**
   * The Chat Agent a chat-panel conversation answers with: the usable Chat Agent of `ref`, the model it names; without
   * one, the system default chat model's, else the first the caller may use. 400 `CHAT_AGENT_UNAVAILABLE` when the
   * model has none the caller may use now (removed, disabled, limited to other roles, or its service is unavailable),
   * `NO_CHAT_AGENT` when there is none at all.
   */
  const chatAgentFor = async (
    context: Context<AdminEnv>,
    ref: ModelRef | null | undefined,
  ): Promise<Agent> => {
    const usable = usableChatAgents(
      await services.agents.list(),
      services.models.enabled ? await services.models.services.list() : [],
      await context.get('caller').chatAudience(),
    );
    if (ref) {
      const agent = usableChatAgent(usable, ref);
      if (!agent)
        throw invalid(
          'This conversation’s agent is no longer available: you can read the conversation, but not continue it. Start a new one with another agent.',
          { reason: 'CHAT_AGENT_UNAVAILABLE' },
        );
      return agent;
    }
    const catalog = services.models.enabled
      ? await services.models.gateway.catalog('chat')
      : null;
    const fallback = catalog?.defaultModel ?? null;
    const agent =
      (fallback ? usableChatAgent(usable, fallback) : null) ?? usable[0];
    // With no chat model at all, the answer stays what it was before Chat Agents.
    if (!agent && !catalog?.services.some((service) => service.models.length))
      throw invalid('No enabled chat model is configured.');
    if (!agent)
      throw invalid(
        'No Chat Agent is available to you: ask an administrator to add one on the Agent page.',
        { reason: 'NO_CHAT_AGENT' },
      );
    return agent;
  };
  const scopedModel = (record: { metadata?: unknown }): boolean => {
    const model = (
      record.metadata as
        { onlineAgent?: { config?: { model?: unknown } } } | null | undefined
    )?.onlineAgent?.config?.model;
    return Array.isArray(model) && model.length > 0;
  };
  /**
   * A chat-panel online conversation continues only while its own Chat Agent is usable: a conversation whose agent is
   * gone stays readable, and choosing another model does not reopen it. A model it switches to needs a usable Chat
   * Agent too. Answers what the agent it goes on with brings to its configuration: web search off when the agent does
   * not allow it, and, after a switch, the agent's thinking level unless the request names one. Null for a
   * conversation Chat Agents do not govern.
   */
  const requireConversationChatAgent = async (
    context: Context<AdminEnv>,
    id: string,
    selected: ModelRef | undefined,
    requested: { readonly thinking?: string | undefined } = {},
  ): Promise<{ thinking?: ReasoningLevel; webSearch?: false } | null> => {
    const record = await findConversation(services.tx.read(), id);
    if (
      !record ||
      record.mode !== 'online' ||
      !PANEL_CHAT_SOURCES.has(record.source ?? '') ||
      // A Scope the application registered chose the model, not the person.
      scopedModel(record)
    )
      return null;
    const own = await chatAgentFor(context, {
      modelService: record.modelService ?? '',
      model: record.model ?? '',
    });
    const switched =
      selected &&
      (selected.modelService !== record.modelService ||
        selected.model !== record.model)
        ? await chatAgentFor(context, selected)
        : null;
    const agent = switched ?? own;
    return {
      ...(switched && requested.thinking === undefined
        ? {
            thinking: isReasoningLevel(switched.chat?.effort)
              ? switched.chat.effort
              : 'provider-default',
          }
        : {}),
      ...(agent.chat?.webSearch ? {} : { webSearch: false }),
    };
  };

  /** The agent of a conversation the caller owns, read after the service checked the owner. */
  const conversationAgentId = async (id: string): Promise<string | null> =>
    (await findConversation(services.tx.read(), id))?.agentId ?? null;

  const conversationParam = apiValidator('param', ConversationParams);
  const conversationId = (context: Context<AdminEnv>): string =>
    context.req.param('conversationId') ?? '';

  router.get(
    '/conversations',
    personOrOnlineAgent,
    describeRoute({
      tags,
      security: personOrRunSecurity,
      summary: "List the caller's conversations",
      operationId: 'agentsListConversations',
      ...cliRoute({
        command: 'conversation list',
        identities: ['person'],
        flags: {
          q: { name: 'query' },
          agentId: { name: 'agent' },
          pageSize: { name: 'limit' },
        },
        columns: ['id', 'title', 'agent.name', 'lastMessageAt', 'read'],
      }),
      description:
        "The conversations the caller started, newest message first, a page at a time; a conversation is its owner's alone. The runToken scheme accepts OnlineAgent execution credentials, or other issued credentials admitted by the application. Other scoped credentials are refused.",
      responses: {
        200: listResponse(ConversationSummarySchema, PageTokenMetaSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ConversationListQuerySchema),
    async (context) => {
      const query = context.req.valid('query');
      const page = await conversations.list(me(context), {
        archived: query.archived === 'all' ? 'all' : query.archived === 'true',
        ...(query.q ? { q: query.q } : {}),
        ...(query.agentId ? { agentId: query.agentId } : {}),
        ...(query.mode ? { mode: query.mode } : {}),
        ...(query.source ? { source: query.source } : {}),
        ...(query.linkKind ? { linkKind: query.linkKind } : {}),
        ...(query.linkTargetId ? { linkTargetId: query.linkTargetId } : {}),
        ...(query.pageToken ? { pageToken: query.pageToken } : {}),
        pageSize: query.pageSize,
      });
      return context.json({
        data: page.items,
        meta: page.nextCursor ? { nextPageToken: page.nextCursor } : {},
      });
    },
  );
  router.post(
    '/conversations',
    guard,
    describeRoute({
      tags,
      summary: 'Create a conversation',
      operationId: 'agentsCreateConversation',
      ...cliRoute({
        command: 'conversation create',
        flags: {
          agentId: { name: 'agent' },
          showInChatList: { name: 'show-in-chat-list' },
        },
      }),
      description:
        'Creates an OnlineAgent session without sending input. Configuration defaults are resolved once; original model columns remain authoritative. 403 when the agent (named, or the default it goes to) is limited to roles the caller has none of.',
      responses: {
        201: dataResponse(ConversationDetailSchema, 'Created.'),
        400: conversationConflict('No chat agent is available'),
        404: apiErrorResponse(
          404,
          'The agent does not exist (`AGENT_NOT_FOUND`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', CreateSchema),
    async (context) =>
      context.json(
        {
          data: await (async () => {
            const request = context.req.valid('json');
            const title =
              request.title === undefined
                ? undefined
                : cleanTitle(request.title);
            if (title && title.length > CONVERSATION_TITLE_MAX)
              throw invalid('The conversation title is too long.');
            if (
              request.source &&
              request.source !== 'panel' &&
              !conversations.sources.has(request.source)
            )
              throw invalid('Unknown conversation source.');
            if (
              request.projectId &&
              (request.agentId ?? request.config?.agentId ?? 'online') ===
                'online'
            )
              throw invalid('Only Runner conversations can select a project.');
            const requested = request.agentId ?? request.config?.agentId;
            if (requested) await mayChatWith(context, requested);
            else {
              // The default it will go to: the caller's own, else the team's.
              const own = await chat.preferences(me(context));
              await mayChatWith(
                context,
                own.defaultAgentId ?? (await chat.settings()).defaultAgentId,
              );
            }
            const source = request.source ?? 'panel';
            const online =
              (request.agentId ?? request.config?.agentId ?? 'online') ===
              'online';
            // A chat-panel chat answers with a Chat Agent: its model, thinking level, web search and the default
            // skills. An application's own chats (other sources) and a chat whose scope gives its models pick their
            // models themselves, as they continue.
            const chatAgent =
              online &&
              PANEL_CHAT_SOURCES.has(source) &&
              !(await services.onlineAgent.scopesModel(
                trusted(context),
                { ...request.config, source },
                'http',
              ))
                ? await chatAgentFor(context, request.selectedModel)
                : null;
            const chatConfig = chatAgent?.chat
              ? {
                  ...(request.config?.thinking === undefined &&
                  isReasoningLevel(chatAgent.chat.effort)
                    ? { thinking: chatAgent.chat.effort }
                    : {}),
                  ...(chatAgent.chat.webSearch ? {} : { webSearch: false }),
                  // The team's default skills, through a scope: a request cannot name skills itself.
                  extraScope: [CHAT_AGENT_SCOPE],
                }
              : {};
            const agent = await services.onlineAgent.realtime(
              trusted(context),
              {
                ...request.config,
                ...chatConfig,
                ...(request.agentId ? { agentId: request.agentId } : {}),
                selectedModel: chatAgent?.chat
                  ? {
                      modelService: chatAgent.chat.modelService,
                      model: chatAgent.chat.model,
                    }
                  : request.selectedModel,
                projectId: request.projectId,
                effort: request.effort,
                source: request.source ?? 'panel',
                title: title?.text || undefined,
                showInChatList: request.showInChatList,
              },
              'http',
            );
            return conversations.get(me(context), agent.sessionId);
          })(),
        },
        201,
      ),
  );
  router.get(
    '/conversations/:conversationId',
    personOrOnlineAgent,
    describeRoute({
      tags,
      security: personOrRunSecurity,
      description:
        'The owner reads the live conversation; a named recipient reads only snapshot metadata. The runToken scheme accepts OnlineAgent execution credentials, or other issued credentials admitted by the application. Other scoped credentials are refused.',
      summary: 'Get a conversation',
      operationId: 'agentsGetConversation',
      ...cliRoute({
        command: 'conversation get',
        identities: ['person'],
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      responses: {
        200: dataResponse(ConversationDetailSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) => {
      context.header('Cache-Control', 'private, no-store');
      return context.json({
        data: await conversations.get(
          me(context),
          context.req.valid('param').conversationId,
        ),
      });
    },
  );
  const ShareSchema = z.object({
    userId: z.string(),
    name: z.string().nullable(),
    cutoffSeq: z.number().int(),
    snapshotAt: z.string(),
    updatedAt: z.string(),
  });
  router.get(
    '/conversations/:conversationId/shareCandidates',
    guard,
    describeRoute({
      tags,
      summary: 'List snapshot recipients available to the owner',
      operationId: 'agentsConversationShareCandidates',
      ...cliRoute(false),
      responses: {
        200: listResponse(z.object({ id: z.string(), name: z.string() })),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (c) =>
      c.json({
        data: await conversations.shares.candidates(me(c), conversationId(c)),
      }),
  );
  router.get(
    '/conversations/:conversationId/shares',
    guard,
    describeRoute({
      tags,
      summary: 'List conversation snapshots as the owner',
      operationId: 'agentsListConversationShares',
      ...cliRoute(false),
      responses: {
        200: listResponse(ShareSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (c) => {
      c.header('Cache-Control', 'private, no-store');
      return c.json({
        data: await conversations.shares.list(me(c), conversationId(c)),
      });
    },
  );
  const ShareParams = z.object({
    conversationId: z.string().min(1).max(64),
    userId: z.string().min(1).max(64),
  });
  router.put(
    '/conversations/:conversationId/shares/:userId',
    guard,
    describeRoute({
      tags,
      summary: 'Share the latest finished conversation snapshot',
      operationId: 'agentsGrantConversationShare',
      ...cliRoute(false),
      description:
        'Owner only. Repeating advances the cutoff to the latest finished turn. The recipient must belong to the application-provided scope.',
      responses: {
        200: dataResponse(ShareSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ShareParams),
    async (c) => {
      const { conversationId: id, userId } = c.req.valid('param');
      return c.json({
        data: await conversations.shares.grant(me(c), id, userId),
      });
    },
  );
  router.delete(
    '/conversations/:conversationId/shares/:userId',
    guard,
    describeRoute({
      tags,
      summary: 'Revoke a conversation snapshot',
      operationId: 'agentsRevokeConversationShare',
      ...cliRoute(false),
      description:
        'Owner only. The next recipient read, including attachment download, returns 404.',
      responses: {
        204: emptyResponse(),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ShareParams),
    async (c) => {
      const { conversationId: id, userId } = c.req.valid('param');
      await conversations.shares.revoke(me(c), id, userId);
      return c.body(null, 204);
    },
  );
  router.patch(
    '/conversations/:conversationId',
    personOrOnlineAgent,
    describeRoute({
      tags,
      security: personOrRunSecurity,
      description:
        'Owner-only update. The runToken scheme accepts OnlineAgent execution credentials, or other issued credentials admitted by the application. Other scoped credentials are refused.',
      summary: 'Rename or archive a conversation',
      operationId: 'agentsUpdateConversation',
      ...cliRoute({
        command: 'conversation update',
        bodyFile: 'file',
        identities: ['person'],
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      responses: {
        200: dataResponse(ConversationDetailSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', PatchSchema),
    async (context) =>
      context.json({
        data: await conversations.update(
          me(context),
          context.req.valid('param').conversationId,
          context.req.valid('json'),
        ),
      }),
  );
  router.delete(
    '/conversations/:conversationId',
    guard,
    describeRoute({
      tags,
      summary: 'Delete a conversation',
      operationId: 'agentsDeleteConversation',
      ...cliRoute({
        command: 'conversation delete',
        identities: ['person'],
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      description:
        "Owner-only, for good: the conversation's open runs are cancelled, its messages, files, links and kept sessions are deleted, its inbox notices are settled, and runners remove its working directories and session files on their next report.",
      responses: {
        204: emptyResponse(),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) => {
      await conversations.delete(me(context), conversationId(context));
      return context.body(null, 204);
    },
  );
  router.get(
    '/conversations/:conversationId/messages',
    guard,
    describeRoute({
      tags,
      summary: "List a conversation's messages",
      operationId: 'agentsListConversationMessages',
      ...cliRoute({
        command: 'conversation message list',
        args: ['conversationId'],
        flags: {
          conversationId: { name: 'conversation' },
          pageSize: { name: 'limit' },
        },
        columns: ['metadata.seq', 'role', 'parts', 'metadata.createdAt'],
      }),
      description:
        'Newest page first, each page in order; after reads newly inserted sequences and pageToken reads older pages. Native ids rereads current messages after revision notifications, including updates at unchanged sequences.',
      responses: {
        200: listResponse(NativeMessageSchema, SeqPageMetaSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('query', MessageListQuerySchema),
    async (context) => {
      const { after, pageSize, pageToken, ids } = context.req.valid('query');
      const before =
        pageToken === undefined
          ? undefined
          : decodePageToken(pageToken, MessagePosition).before;
      const wanted = ids?.split(',');
      if (
        wanted &&
        (wanted.length > 100 || wanted.some((id) => !id || id.length > 100))
      )
        throw invalid('Select at most 100 valid message IDs.');
      const query = {
        ids: wanted,
        before,
        after: before === undefined ? after : undefined,
        limit: pageSize,
      };
      const snapshot = await conversations.snapshotMessages(
        me(context),
        conversationId(context),
        query,
      );
      const page =
        snapshot ??
        (await (
          await services.onlineAgent.realtime(trusted(context), {
            sessionId: conversationId(context),
          })
        ).messages(query));
      context.header('Cache-Control', 'private, no-store');
      return context.json({
        data: page.items,
        meta: {
          lastSeq: page.lastSeq,
          ...(page.nextAfter !== undefined
            ? { nextAfter: page.nextAfter }
            : {}),
          ...(page.hasMore && after === undefined && page.items[0]
            ? {
                nextPageToken: encodePageToken({
                  before: page.items[0].metadata!.seq!,
                }),
              }
            : {}),
        },
      });
    },
  );
  router.get(
    '/conversations/:conversationId/messages/:messageId/modelFailure',
    guard,
    async (context, next) => {
      if (!(await context.get('caller').can('agents.services', 'manage')))
        throw forbidden('This needs agents.services manage permission.');
      await next();
    },
    describeRoute({
      tags,
      summary: 'Read the model failure details for a conversation message',
      operationId: 'agentsGetConversationModelFailure',
      ...cliRoute(false),
      description:
        'Requires agents.services manage permission and ownership of the conversation. Only the HTTP status and known provider error codes are returned.',
      responses: {
        200: dataResponse(modelFailureDetailsSchema),
        404: apiErrorResponse(
          404,
          'The caller does not own the conversation or the message has no saved model failure details.',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ConversationMessageParams),
    async (context) => {
      const { conversationId, messageId } = context.req.valid('param');
      const data = await conversations.modelFailureDetails(
        me(context),
        conversationId,
        messageId,
      );
      context.header('Cache-Control', 'private, no-store');
      return context.json({ data });
    },
  );
  router.post(
    '/conversations/:conversationId/messages',
    guard,
    describeRoute({
      tags,
      summary: 'Send a message',
      operationId: 'agentsSendConversationMessage',
      ...cliRoute({
        command: 'conversation message send',
        bodyFile: 'file',
        args: ['conversationId'],
        flags: {
          conversationId: { name: 'conversation' },
          message: { alias: 'm' },
          context: { hidden: true },
          selectedModel: { hidden: true },
        },
        uploads: {
          attach: {
            upload: 'agentsUploadChatAttachment',
            field: 'attachmentIds',
            multiple: true,
            maxBytes: limitBytes(services.chatAttachments.uploadLimit),
            description: 'A file to send with the message (repeatable).',
          },
        },
        examples: [
          'conversation message send <conversation> --file current-user-message.json',
          'conversation message send <conversation> --file current-user-message.json --attach build.log',
        ],
      }),
      description:
        'Native input accepts only the current SDK user message with text parts and authorized attachmentIds, returning a standard UI message stream. 403 when the conversation’s agent is limited to roles the caller has none of. Server metadata, history, tools and config are not writable here. Runner uses the same input and standard stream; only saved source records are projected. Busy input is refused. A timeout means outcome unknown: reconcile history and execution, never automatically resend.',
      responses: {
        200: {
          description:
            'Native AI SDK UI message stream. Finish closes this response; query execution for durable business state.',
          content: { 'text/event-stream': { schema: { type: 'string' } } },
        },
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', SendSchema),
    async (context) => {
      const id = context.req.valid('param').conversationId;
      const request = context.req.valid('json');
      const text = request.message.parts.map((part) => part.text).join('\n');
      if ([...text].length > MESSAGE_CONTENT_MAX)
        throw invalid('The message is too long.');
      if (!text.trim() && !request.attachmentIds?.length)
        throw invalid('A message or attachment is required.');
      const workContext = request.context
        ? await conversations.contextKinds.resolve(
            services.tx.read(),
            me(context),
            request.context,
          )
        : undefined;
      const actor = trusted(context);
      const agent = await services.onlineAgent.realtime(
        {
          ...actor,
          ...(workContext ? { business: jsonSafe(workContext) } : {}),
        },
        { sessionId: id },
      );
      const parts: Exclude<UserModelMessage['content'], string> =
        request.message.parts;
      if (request.runnerId && agent.backend !== 'runner')
        throw invalid(
          'Only Runner conversations can select a runtime when sending.',
        );
      if (request.agentId && agent.backend !== 'runner')
        throw invalid(
          'Only Runner conversations can select an agent when sending.',
        );
      if (request.effort !== undefined && agent.backend !== 'runner')
        throw invalid(
          'Chat Agents do not support conversation reasoning effort.',
          { reason: 'EFFORT_UNSUPPORTED' },
        );
      await mayChatWith(
        context,
        request.agentId ?? (await conversationAgentId(id)),
      );
      const chatAgentConfig = await requireConversationChatAgent(
        context,
        id,
        request.selectedModel,
      );
      await agent.send([{ role: 'user', content: parts }], {
        ...(chatAgentConfig && Object.keys(chatAgentConfig).length
          ? { overrides: chatAgentConfig }
          : {}),
        agentId: request.agentId,
        runnerId: request.runnerId,
        effort: request.effort,
        attachmentIds: [[...(request.attachmentIds ?? [])]],
        clientId: request.message.id,
        messageId: request.message.id,
        selectedModel: request.selectedModel,
        workContext,
      });
      const stream = await agent.receive();
      if (!stream)
        throw invalid('The accepted response requires history reconciliation.');
      return createUIMessageStreamResponse({
        stream,
        headers: {
          'Cache-Control': 'private, no-store',
          'x-online-agent-recovery': services.onlineAgent.recovery,
        },
      });
    },
  );
  router.post(
    '/conversations/:conversationId/queue',
    guard,
    describeRoute({
      tags,
      summary: 'Queue a message while the agent works',
      operationId: 'agentsQueueConversationMessage',
      ...cliRoute({
        command: 'conversation message queue',
        bodyFile: 'file',
        args: ['conversationId'],
        flags: {
          conversationId: { name: 'conversation' },
          message: { alias: 'm' },
          context: { hidden: true },
          selectedModel: { hidden: true },
        },
        uploads: {
          attach: {
            upload: 'agentsUploadChatAttachment',
            field: 'attachmentIds',
            multiple: true,
            maxBytes: limitBytes(services.chatAttachments.uploadLimit),
            description: 'A file to send with the message (repeatable).',
          },
        },
      }),
      description:
        'Runner only. The same input as sending a message, while the agent is working on the conversation: the message joins that work, the runner steering it into the running turn when its tool can and taking it as the next turn otherwise. Answers the saved user message; the current response keeps streaming. Refused (`409`) when the agent is not working on the conversation: send it instead.',
      responses: {
        200: dataResponse(NativeMessageSchema),
        404: noConversation,
        409: apiErrorResponse(
          409,
          'The agent is not working on the conversation.',
        ),
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', NativeSendSchema),
    async (context) => {
      const id = context.req.valid('param').conversationId;
      const request = context.req.valid('json');
      const text = request.message.parts.map((part) => part.text).join('\n');
      if ([...text].length > MESSAGE_CONTENT_MAX)
        throw invalid('The message is too long.');
      if (!text.trim() && !request.attachmentIds?.length)
        throw invalid('A message or attachment is required.');
      const workContext = request.context
        ? await conversations.contextKinds.resolve(
            services.tx.read(),
            me(context),
            request.context,
          )
        : undefined;
      const actor = trusted(context);
      const agent = await services.onlineAgent.realtime(
        {
          ...actor,
          ...(workContext ? { business: jsonSafe(workContext) } : {}),
        },
        { sessionId: id },
      );
      await mayChatWith(context, await conversationAgentId(id));
      await requireConversationChatAgent(context, id, request.selectedModel);
      const seq = await agent.queue(
        [{ role: 'user', content: request.message.parts }],
        {
          attachmentIds: [[...(request.attachmentIds ?? [])]],
          clientId: request.message.id,
          messageId: request.message.id,
          selectedModel: request.selectedModel,
          workContext,
        },
      );
      const page = await agent.messages({ after: seq - 1, limit: 1 });
      const message = page.items.find(
        (item) => item.role === 'user' && item.metadata?.seq === seq,
      );
      // Saved but not readable now: the server's fault, not the request's; history has it once readable.
      if (!message)
        throw new Error(
          'The queued message was saved but could not be read back.',
        );
      return context.json({ data: message });
    },
  );
  router.post(
    '/conversations/:conversationId/messages/:messageId/withdraw',
    guard,
    describeRoute({
      tags,
      summary: 'Withdraw a queued message',
      operationId: 'agentsWithdrawConversationMessage',
      ...cliRoute({
        command: 'conversation message withdraw',
        args: ['conversationId', 'messageId'],
        flags: {
          conversationId: { name: 'conversation' },
          messageId: { name: 'message' },
        },
      }),
      description:
        'Takes back a queued message or an initial queued turn, as long as its runner has not claimed it: it stays in the history, marked withdrawn, and the agent never sees it. Once the runner has it: `400` `CONVERSATION_CONFLICT` with `metadata.reason` `messageTaken`.',
      responses: {
        204: emptyResponse(),
        400: apiErrorResponse(
          400,
          'The agent already has the message (`CONVERSATION_CONFLICT`, `messageTaken`).',
        ),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ConversationMessageParams),
    async (context) => {
      const { conversationId: id, messageId } = context.req.valid('param');
      await conversations.withdraw(me(context), id, messageId);
      return context.body(null, 204);
    },
  );
  router.post(
    '/conversations/:conversationId/resend',
    guard,
    describeRoute({
      tags,
      summary: 'Resend an existing user message',
      operationId: 'agentsResendConversationMessage',
      ...cliRoute(false),
      description:
        'Native only. Updates the user input in place and permanently deletes all later messages in the admission transaction. Retains original attachments and context. Business effects are not reversed. Unknown responses must not be automatically retried.',
      responses: {
        200: {
          description: 'Standard SDK UI message stream.',
          content: { 'text/event-stream': { schema: { type: 'string' } } },
        },
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', OnlineAgentResendSchema),
    async (context) => {
      await requireConversationChatAgent(
        context,
        conversationId(context),
        undefined,
      );
      const agent = await services.onlineAgent.realtime(trusted(context), {
        sessionId: conversationId(context),
      });
      await agent.resend(context.req.valid('json'));
      const stream = await agent.receive();
      if (!stream)
        throw invalid('The accepted response requires history reconciliation.');
      return createUIMessageStreamResponse({
        stream,
        headers: {
          'Cache-Control': 'private, no-store',
          'x-online-agent-recovery': services.onlineAgent.recovery,
        },
      });
    },
  );
  router.post(
    '/conversations/:conversationId/approval',
    guard,
    describeRoute({
      tags,
      summary: 'Respond to a native SDK tool approval',
      operationId: 'agentsRespondConversationApproval',
      ...cliRoute(false),
      description:
        'Only the SDK approval response is accepted. The server binds it to the owner, execution, message and real pending tool call. Duplicate, expired and concurrent responses are rejected without executing tools again.',
      responses: {
        200: {
          description: 'Standard SDK UI message continuation stream.',
          content: { 'text/event-stream': { schema: { type: 'string' } } },
        },
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', ApprovalSchema),
    async (context) => {
      const agent = await services.onlineAgent.realtime(trusted(context), {
        sessionId: conversationId(context),
      });
      await agent.approve(context.req.valid('json'));
      const stream = await agent.receive();
      if (!stream)
        throw invalid(
          'The accepted continuation requires history reconciliation.',
        );
      return createUIMessageStreamResponse({
        stream,
        headers: {
          'Cache-Control': 'private, no-store',
          'x-online-agent-recovery': services.onlineAgent.recovery,
        },
      });
    },
  );
  router.post(
    '/conversations/:conversationId/finalize',
    guard,
    describeRoute({
      tags,
      summary: 'Retry response persistence without executing again',
      operationId: 'agentsFinalizeConversation',
      ...cliRoute(false),
      responses: {
        200: dataResponse(ConversationDetailSchema),
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', z.strictObject({})),
    async (context) => {
      const id = conversationId(context);
      const agent = await services.onlineAgent.realtime(trusted(context), {
        sessionId: id,
      });
      await agent.retryFinalization();
      return context.json({ data: await conversations.get(me(context), id) });
    },
  );
  router.post(
    '/conversations/:conversationId/switchAgent',
    guard,
    describeRoute({
      tags,
      summary: 'Change a Runner conversation’s agent',
      operationId: 'agentsSwitchConversationAgent',
      ...cliRoute(false),
      description:
        'Owner only. Select an enabled, callable Runner Agent the caller may chat with (403 otherwise) once all pending work has ended. History and task links stay; the next message starts a fresh tool session with the new agent. No run is cancelled or automatically started.',
      responses: {
        200: dataResponse(ConversationDetailSchema),
        409: conversationConflict(
          'The conversation has pending work or has been archived.',
        ),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator(
      'json',
      z.strictObject({ agentId: z.string().trim().min(1).max(64) }),
    ),
    async (context) => {
      const { agentId } = context.req.valid('json');
      await mayChatWith(context, agentId);
      return context.json({
        data: await conversations.switchAgent(
          me(context),
          conversationId(context),
          agentId,
        ),
      });
    },
  );
  router.get(
    '/conversations/:conversationId/runners',
    guard,
    describeRoute({
      tags,
      summary: 'List eligible conversation runtimes',
      operationId: 'agentsConversationRunners',
      ...cliRoute(false),
      description:
        'Owner only. Online runtimes allowed to run this conversation’s current Agent and project.',
      responses: {
        200: dataResponse(
          z.array(
            z.object({
              id: z.string(),
              name: z.string().nullable(),
              status: z.enum(['online', 'offline', 'revoked', 'missing']),
            }),
          ),
        ),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) =>
      context.json({
        data: await conversations.runners(me(context), conversationId(context)),
      }),
  );
  const acts: Record<
    'markRead' | 'stop' | 'switchRunner',
    {
      readonly act: (userId: string, id: string) => Promise<unknown>;
      readonly operationId: string;
      /** The command, or false for a UI-only one. */
      readonly cli: CliRouteOptions | false;
      readonly summary: string;
      readonly description: string;
      readonly conflict?: string;
    }
  > = {
    switchRunner: {
      act: (userId, id) => conversations.switchRunner(userId, id),
      operationId: 'agentsSwitchConversationRunner',
      cli: {
        command: 'conversation switch-runner',
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      },
      summary: 'Unbind a conversation from its runner',
      description:
        "Owner only. The next run goes to whichever eligible runner takes it first, which binds the conversation and starts a fresh session with the conversation's history; queued runs wait for it. The old working directory is left to the old runner's cleanup.",
    },
    markRead: {
      act: (userId, id) => conversations.markRead(userId, id),
      operationId: 'agentsMarkConversationRead',
      // UI-only: the chat panel marks what the person saw.
      cli: false,
      summary: 'Mark a conversation read',
      description: "Marks the conversation's messages read for the caller.",
    },
    stop: {
      act: async () => {
        throw invalid('Use the authenticated OnlineAgent stop handler.');
      },
      operationId: 'agentsStopConversation',
      cli: {
        command: 'conversation stop',
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      },
      summary: "Stop a conversation's agent",
      description:
        'Processes a cancellation request. The returned execution may remain running until actual termination and canonical history synchronization; request success does not mean the agent has stopped.',
    },
  };
  for (const [verb, item] of Object.entries(acts))
    router.post(
      `/conversations/:conversationId/${verb}`,
      guard,
      describeRoute({
        tags,
        summary: item.summary,
        operationId: item.operationId,
        description: item.description,
        ...cliRoute(item.cli),
        responses: {
          200: dataResponse(ConversationDetailSchema),
          ...(item.conflict
            ? { 400: conversationConflict(item.conflict) }
            : {}),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (context) =>
        context.json({
          data:
            verb === 'stop'
              ? await (async () => {
                  const id = conversationId(context);
                  const detail = await conversations.get(me(context), id);
                  if (!detail.execution)
                    return conversations.stop(me(context), id);
                  const agent = await services.onlineAgent.realtime(
                    trusted(context),
                    { sessionId: id },
                  );
                  await agent.abort();
                  return conversations.get(me(context), id);
                })()
              : await item.act(me(context), conversationId(context)),
        }),
    );

  router.post(
    '/conversations/:conversationId/markSeen',
    guard,
    describeRoute({
      tags,
      summary: 'Mark a conversation seen up to a message',
      operationId: 'agentsMarkConversationSeen',
      // UI-only: the chat panel marks what the person saw.
      ...cliRoute(false),
      description:
        'Owner only. Moves the read position forward to `seq` (never back): a reply or failure waiting for the owner up to there is settled, a question waits until they write.',
      responses: {
        200: dataResponse(ConversationDetailSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator(
      'json',
      z.strictObject({
        seq: z
          .number()
          .int()
          .min(0)
          .meta({ description: 'The message seq seen up to.' }),
      }),
    ),
    async (context) =>
      context.json({
        data: await conversations.markSeen(
          me(context),
          conversationId(context),
          context.req.valid('json').seq,
        ),
      }),
  );
  router.get(
    '/conversations/:conversationId/links',
    guard,
    describeRoute({
      tags,
      summary: "List a conversation's links",
      operationId: 'agentsListConversationLinks',
      ...cliRoute({
        command: 'conversation link list',
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
        columns: ['id', 'kind', 'targetId', 'view.key', 'view.title'],
      }),
      description:
        'Owner only. What the conversation is tied to, oldest first, as the application resolves each record for the caller; a bounded list.',
      responses: {
        200: listResponse(
          ConversationLinkSchema,
          z.object({ total: z.number().int() }),
        ),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) => {
      context.header('Cache-Control', 'private, no-store');
      const items = await conversations.links.list(
        me(context),
        conversationId(context),
      );
      return context.json({ data: items, meta: { total: items.length } });
    },
  );
  router.post(
    '/conversations/:conversationId/links',
    guard,
    describeRoute({
      tags,
      summary: 'Tie a record to a conversation',
      operationId: 'agentsCreateConversationLink',
      ...cliRoute({
        command: 'conversation link add',
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      description:
        'Owner only. Ties a record of a kind the application registered, which the caller may see; tying it again answers the existing link.',
      responses: {
        200: dataResponse(ConversationLinkSchema, 'Already tied.'),
        201: dataResponse(ConversationLinkSchema, 'Created.'),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator(
      'json',
      z.strictObject({
        kind: z
          .string()
          .min(1)
          .max(64)
          .meta({ description: 'A link kind the application registered.' }),
        targetId: z
          .string()
          .min(1)
          .max(255)
          .meta({ description: 'The id of the record of that kind.' }),
      }),
    ),
    async (context) => {
      const target = context.req.valid('json');
      const id = conversationId(context);
      // Tying it again answers the existing link, as 200 rather than 201.
      const existed = (await conversations.links.list(me(context), id)).some(
        (link) =>
          link.kind === target.kind && link.targetId === target.targetId,
      );
      const data = await conversations.links.add(me(context), id, target);
      return context.json({ data }, existed ? 200 : 201);
    },
  );
  router.delete(
    '/conversations/:conversationId/links/:linkId',
    guard,
    describeRoute({
      tags,
      summary: 'Untie a record from a conversation',
      operationId: 'agentsDeleteConversationLink',
      ...cliRoute({
        command: 'conversation link remove',
        args: ['conversationId', 'linkId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      description: 'Owner only.',
      responses: {
        204: emptyResponse(),
        404: apiErrorResponse(
          404,
          "The conversation or the link does not exist, or is not the caller's.",
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ConversationLinkParams),
    async (context) => {
      const { conversationId: id, linkId } = context.req.valid('param');
      await conversations.links.remove(me(context), id, linkId);
      return context.body(null, 204);
    },
  );
  router.get(
    '/conversations/:conversationId/usage',
    guard,
    describeRoute({
      tags,
      summary: "Get a conversation's token usage and estimated cost",
      operationId: 'agentsGetConversationUsage',
      ...cliRoute({
        command: 'conversation usage',
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      description:
        'Owner only. Returns token totals, including cache writes, an estimate at the current USD model prices, and the latest reported context window.',
      responses: {
        200: dataResponse(ConversationUsageSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) =>
      context.json({
        data: await conversations.usage(me(context), conversationId(context)),
      }),
  );
  router.get(
    '/conversationAttention',
    guard,
    describeRoute({
      tags,
      summary: "Count the caller's conversations that wait for them",
      operationId: 'agentsGetConversationAttention',
      ...cliRoute(false),
      description:
        "Of the caller's open conversations in the chat list: how many are unread, and how many need them (a reply, a failure, a question).",
      responses: {
        200: dataResponse(ConversationAttentionSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) =>
      context.json({ data: await conversations.attention(me(context)) }),
  );
  router.get(
    '/conversations/:conversationId/events',
    guard,
    describeRoute({
      tags,
      summary: 'Resume the current OnlineAgent UI stream',
      operationId: 'agentsConversationEvents',
      ...cliRoute(false),
      description:
        'Returns a full standard SDK replay and subsequent chunks when optional shared Redis recovery is configured. Without it, only an unclaimed local live response is available. Execution is never restarted. Missing streams return 204, which does not mean idle or successful: reconcile execution and persisted history. Disconnect never invokes Stop.',
      responses: {
        200: {
          description: 'Standard SDK UI message stream for Native and Runner.',
          content: { 'text/event-stream': { schema: { type: 'string' } } },
        },
        204: { description: 'No current stream; read saved history.' },
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) => {
      const agent = await services.onlineAgent.realtime(trusted(context), {
        sessionId: conversationId(context),
      });
      context.header('Cache-Control', 'private, no-store');
      context.header('x-online-agent-recovery', services.onlineAgent.recovery);
      const events = await agent.receive();
      if (!events) return context.body(null, 204);
      return createUIMessageStreamResponse({
        stream: events,
        headers: {
          'Cache-Control': 'private, no-store',
          'x-online-agent-recovery': services.onlineAgent.recovery,
        },
      });
    },
  );
  router.get(
    '/conversations/:conversationId/config',
    guard,
    describeRoute({
      tags,
      summary: 'Read the saved OnlineAgent configuration',
      operationId: 'agentsGetConversationConfig',
      ...cliRoute(false),
      responses: {
        200: dataResponse(ConfigOutput),
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) => {
      const config = await services.onlineAgent.configuration(
        trusted(context),
        conversationId(context),
      );
      return context.json({ data: config });
    },
  );
  router.patch(
    '/conversations/:conversationId/config',
    guard,
    describeRoute({
      tags,
      summary: 'Update idle OnlineAgent configuration',
      operationId: 'agentsUpdateConversationConfig',
      ...cliRoute(false),
      description:
        'Running configuration is frozen. An explicit model refresh updates only the allowed model list and the selected model, atomically.',
      responses: { 200: dataResponse(ConfigOutput), ...apiErrorResponses },
    }),
    conversationParam,
    apiValidator('json', UpdateConfigSchema),
    async (context) => {
      const input = context.req.valid('json');
      const id = conversationId(context);
      const { refreshModels, ...overrides } = input.config;
      // The native backend checks that the saved model list came from scopes.
      const options = refreshModels
        ? { refreshModels }
        : {
            ...overrides,
            ...(await requireConversationChatAgent(
              context,
              id,
              input.selectedModel,
              overrides,
            )),
          };
      const config = await services.onlineAgent.configure(
        trusted(context),
        id,
        options,
        input.selectedModel,
        'http',
      );
      return context.json({ data: config });
    },
  );
  router.get(
    '/chatAgents',
    guard,
    describeRoute({
      tags,
      summary: 'List the agents the caller may chat with',
      operationId: 'agentsListChatAgents',
      // UI-only: the chat panel's agent picker; `agent list` lists the same agents.
      ...cliRoute(false),
      description:
        'With whether each can answer now. Agents limited to roles the caller has none of are left out (`Agent.chatRoles`). `meta.chatAgentsAvailable` says whether the caller can start a Chat Agent conversation.',
      responses: {
        200: listResponse(ChatAgentSchema, ChatAgentsMetaSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      // Agents limited to roles the caller has none of are left out; the roles are read only when one is limited.
      const data = await services.conversations.chatAgents(me(context), () =>
        context.get('caller').chatAudience(),
      );
      return context.json({
        data,
        meta: {
          total: data.length,
          chatAgentsAvailable: data.some((agent) => agent.mode === 'online'),
        },
      });
    },
  );
  router.get(
    '/chatPreferences',
    guard,
    describeRoute({
      tags,
      summary: "Get the caller's chat preferences",
      operationId: 'agentsGetChatPreferences',
      ...cliRoute({ command: 'conversation preferences get' }),
      responses: {
        200: dataResponse(ChatDefaultAgentSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) =>
      context.json({ data: await chat.preferences(me(context)) }),
  );
  router.patch(
    '/chatPreferences',
    guard,
    describeRoute({
      tags,
      summary: "Update the caller's chat preferences",
      operationId: 'agentsUpdateChatPreferences',
      ...cliRoute({
        command: 'conversation preferences update',
        flags: {
          defaultAgentId: { name: 'default-agent' },
          runnerPreference: { name: 'runner-preference' },
        },
      }),
      description:
        "Sets the caller's own default chat agent, one they may chat with (403 otherwise), and which kind of runner their runs go to first. The runner preference applies to runs queued after the change.",
      responses: {
        200: dataResponse(ChatDefaultAgentSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', ChatPreferencesPatchSchema),
    async (context) => {
      const patch = context.req.valid('json');
      // A person's default is an agent they may chat with.
      await mayChatWith(context, patch.defaultAgentId);
      return context.json({
        data: await chat.updatePreferences(me(context), patch),
      });
    },
  );
  router.get(
    '/chatSettings',
    guard,
    describeRoute({
      tags,
      summary: "Get the team's chat settings",
      operationId: 'agentsGetChatSettings',
      ...cliRoute({ command: 'conversation settings get' }),
      responses: {
        200: dataResponse(ChatSettingsSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => context.json({ data: await chat.settings() }),
  );
  router.patch(
    '/chatSettings',
    guard,
    async (context, next) => {
      if (!(await context.get('caller').can('agents.agents', 'manage')))
        throw forbidden('This needs agents.agents manage permission.');
      await next();
    },
    describeRoute({
      tags,
      summary: "Update the team's chat settings",
      operationId: 'agentsUpdateChatSettings',
      ...cliRoute({
        command: 'conversation settings update',
        flags: {
          defaultAgentId: { name: 'default-agent' },
        },
      }),
      description:
        "Sets the team's default chat agent, an enabled agent everyone may chat with (400 `AGENT_CHAT_LIMITED` for one limited to roles). Needs `agents.agents` manage.",
      responses: {
        200: dataResponse(ChatSettingsSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', ChatSettingsPatchSchema),
    async (context) =>
      context.json({
        data: await chat.updateSettings(me(context), context.req.valid('json')),
      }),
  );

  router.post(
    '/chatAttachments',
    personOrRun,
    describeRoute({
      tags,
      summary: 'Upload a file to send in chat',
      operationId: 'agentsUploadChatAttachment',
      // Hosts admit run credentials together with their upload action; keep the default personal upload policy.
      ...cliRoute({
        command: 'conversation attachment upload',
      }),
      description: `One file as the \`file\` field of a multipart body, at most ${services.chatAttachments.uploadLimit.maxFileSizeMb} MB. With an application-admitted conversation run token, immediately sends the file in that run's reply and retains it with the conversation; no Markdown link is needed. Otherwise it is the caller's alone until sent with a message (\`attachmentIds\`); one never sent is purged after a day.`,
      requestBody: singleFileBody,
      responses: {
        201: dataResponse(MessageAttachmentSchema, 'Stored.'),
        413: apiErrorResponse(
          413,
          `The file is over ${services.chatAttachments.uploadLimit.maxFileSizeMb} MB (\`FILE_TOO_LARGE\`).`,
        ),
        503: apiErrorResponse(
          503,
          'The application stores no files (`NOT_IMPLEMENTED`).',
        ),
        ...apiErrorResponses,
      },
    }),
    bodyLimit({
      maxSize: limitBytes(services.chatAttachments.uploadLimit) + ENVELOPE,
      onError: () => {
        throw fileTooLarge(services.chatAttachments.uploadLimit);
      },
    }),
    async (context) => {
      let body: Record<string, unknown>;
      try {
        body = await context.req.parseBody();
      } catch {
        throw invalid('Send one file as multipart form data, as `file`.');
      }
      const file = body.file;
      if (!(file instanceof File))
        throw invalid('Send one file as multipart form data, as `file`.');
      const attachment = await services.chatAttachments.upload(
        me(context),
        file,
      );
      const run = context.get('caller').run;
      if (run) await conversations.attachFromRun(run.id, attachment.id);
      return context.json({ data: attachment }, 201);
    },
  );
  router.delete(
    '/chatAttachments/:attachmentId',
    guard,
    describeRoute({
      tags,
      summary: 'Discard a file not sent yet',
      operationId: 'agentsDeleteChatAttachment',
      // The composer removes a file before sending; a file sent with a message stays with it.
      ...cliRoute(false),
      description:
        "The caller's own upload that was not sent with a message; any other file answers 404.",
      responses: {
        204: emptyResponse(),
        404: noAttachment,
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ChatAttachmentParams),
    async (context) => {
      await services.chatAttachments.remove(
        me(context),
        context.req.valid('param').attachmentId,
      );
      return context.body(null, 204);
    },
  );
  router.get(
    '/chatAttachments/:attachmentId/content',
    personOrRun,
    describeRoute({
      tags,
      summary: 'Download a file sent in chat',
      operationId: 'agentsDownloadChatAttachment',
      security: personOrRunSecurity,
      ...cliRoute({
        command: 'conversation attachment download',
        flags: {
          attachmentId: {
            name: 'file',
            description: 'The file id, as the message lists it.',
          },
          download: { hidden: true },
        },
        action: RUN_SELF_ACTION,
        examples: ['conversation attachment download <file-id>'],
      }),
      description:
        "The bytes of a file sent with a message, for the conversation's owner, or a run of its agent on that conversation (by its run token); an upload not sent yet, for its uploader. A safe raster image is served inline unless `download=true`; anything else, SVG and HTML included, as a download. Always with `X-Content-Type-Options: nosniff`, `Content-Security-Policy: sandbox` and `Cache-Control: private, no-store`.",
      responses: {
        200: {
          description:
            'The bytes, with the type the uploader declared (`application/octet-stream` when it is not a valid media type) and a `Content-Disposition` naming the file.',
          content: {
            'application/octet-stream': {
              schema: { type: 'string', format: 'binary' },
            },
          },
        },
        404: noAttachment,
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ChatAttachmentParams),
    apiValidator('query', ChatAttachmentContentQuery),
    async (context) => {
      const who = context.get('caller');
      const { attachment, body } = await services.chatAttachments.content(
        { userId: who.userId, run: who.run ?? null },
        context.req.valid('param').attachmentId,
      );
      return new Response(body, {
        status: 200,
        headers: contentHeaders(
          attachment,
          context.req.valid('query').download,
        ),
      });
    },
  );

  return router;
}
