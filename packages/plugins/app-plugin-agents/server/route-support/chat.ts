import type { ApiResponseObject } from '@nocobase/app-server/router';
import type { OnlineAgentContext } from '../online/agent/types.js';
/** Shared schemas and request helpers for the Agents chat API. */
import {
  apiErrorResponse,
  apiValidator,
  type OpenAPIV3_1,
} from '@nocobase/app-server/router';
import { type Context } from 'hono';
import {
  appUIMessageMetadataSchema,
  appUIToolApprovalInputSchema,
} from '../../shared/online-agent.js';
import {
  REASONING_LEVELS,
  isReasoningLevel,
  type ModelRef,
  type ReasoningLevel,
} from '../../shared/models.js';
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
import { type Agents } from '../composition.js';
import { PageContextSchema } from '../core/conversations/index.js';
import {
  findAgent,
  PANEL_CHAT_SOURCES,
  usableChatAgent,
  usableChatAgents,
} from '../core/agents/index.js';
import { type Agent, mayChat } from '../../shared/agents.js';
import { findConversation } from '../core/conversations/conversation.store.js';
import { forbidden, invalid } from '../kernel/errors.js';
import { type AdminEnv } from './admin.js';
import { ConversationParams } from './schemas.js';
/** noConversation shared by the Agents HTTP routes. */
export const noConversation: ApiResponseObject = apiErrorResponse(
  404,
  'The conversation does not exist or the caller has no access (`CONVERSATION_NOT_FOUND`).',
);

/** conversationConflict shared by the Agents HTTP routes. */
export const conversationConflict: (when: string) => ApiResponseObject = (
  when: string,
) => apiErrorResponse(400, `${when} (\`CONVERSATION_CONFLICT\`).`);

/** MessagePosition shared by the Agents HTTP routes. */
export const MessagePosition: z.ZodObject<
  {
    before: z.ZodNumber;
  },
  z.core.$strip
> = z.object({ before: z.number().int().min(1) });

/** ConfigInput shared by the Agents HTTP routes. */
export const ConfigInput: z.ZodObject<
  {
    agentId: z.ZodOptional<z.ZodString>;
    scope: z.ZodOptional<z.ZodArray<z.ZodString>>;
    thinking: z.ZodOptional<
      z.ZodEnum<{
        high: 'high';
        low: 'low';
        medium: 'medium';
        minimal: 'minimal';
        none: 'none';
        'provider-default': 'provider-default';
        xhigh: 'xhigh';
      }>
    >;
    webSearch: z.ZodOptional<z.ZodBoolean>;
    context: z.ZodOptional<
      z.ZodObject<
        {
          variable: z.ZodOptional<z.ZodJSONSchema>;
        },
        z.core.$strict
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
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

/** ConfigOutput shared by the Agents HTTP routes. */
export const ConfigOutput: z.ZodType<OnlineChatConfigSnapshot> = z.object({
  agentId: z.string().optional(),
  selectedModel: z
    .object({ modelService: z.string(), model: z.string() })
    .nullable(),
  scope: z.array(z.string()),
  model: z.array(z.string()).optional(),
  thinking: z.string().optional(),
  webSearch: z.boolean().optional(),
  tool: z.array(z.string()),
  skill: z.array(z.string()).optional(),
  maxSteps: z.number().int().positive().optional(),
  toolVersions: z.record(z.string(), z.string()),
  systemPrompt: z.string(),
  variable: z.json().optional(),
});

/** SelectedModel shared by the Agents HTTP routes. */
export const SelectedModel: z.ZodObject<
  {
    modelService: z.ZodString;
    model: z.ZodString;
  },
  z.core.$strict
> = z.strictObject({
  modelService: z.string().min(1),
  model: z.string().min(1),
});

/** CreateSchema shared by the Agents HTTP routes. */
export const CreateSchema: z.ZodObject<
  {
    projectId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    effort: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    agentId: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    source: z.ZodOptional<z.ZodString>;
    showInChatList: z.ZodOptional<z.ZodBoolean>;
    config: z.ZodOptional<
      z.ZodObject<
        {
          agentId: z.ZodOptional<z.ZodString>;
          scope: z.ZodOptional<z.ZodArray<z.ZodString>>;
          thinking: z.ZodOptional<
            z.ZodEnum<{
              high: 'high';
              low: 'low';
              medium: 'medium';
              minimal: 'minimal';
              none: 'none';
              'provider-default': 'provider-default';
              xhigh: 'xhigh';
            }>
          >;
          webSearch: z.ZodOptional<z.ZodBoolean>;
          context: z.ZodOptional<
            z.ZodObject<
              {
                variable: z.ZodOptional<z.ZodJSONSchema>;
              },
              z.core.$strict
            >
          >;
        },
        z.core.$strict
      >
    >;
    selectedModel: z.ZodOptional<
      z.ZodObject<
        {
          modelService: z.ZodString;
          model: z.ZodString;
        },
        z.core.$strict
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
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
    .describe(
      'Chat Agent ID for its native model, online for native model selection, or a Runner agent ID.',
    ),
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
}) satisfies z.ZodType<CreateConversationRequest>;

/** PatchSchema shared by the Agents HTTP routes. */
export const PatchSchema: z.ZodObject<
  {
    projectId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    title: z.ZodOptional<z.ZodString>;
    archived: z.ZodOptional<z.ZodBoolean>;
  },
  z.core.$strict
> = z.strictObject({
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
}) satisfies z.ZodType<ConversationPatch>;

/** NativeSendSchema shared by the Agents HTTP routes. */
export const NativeSendSchema: z.ZodObject<
  {
    message: z.ZodObject<
      {
        id: z.ZodString;
        role: z.ZodLiteral<'user'>;
        parts: z.ZodArray<
          z.ZodObject<
            {
              type: z.ZodLiteral<'text'>;
              text: z.ZodString;
            },
            z.core.$strict
          >
        >;
      },
      z.core.$strict
    >;
    attachmentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    context: z.ZodOptional<
      z.ZodType<import('../../shared/conversations.js').PageContext>
    >;
    selectedModel: z.ZodOptional<
      z.ZodObject<
        {
          modelService: z.ZodString;
          model: z.ZodString;
        },
        z.core.$strict
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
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

/** SendSchema shared by the Agents HTTP routes. */
export const SendSchema: z.ZodObject<
  typeof NativeSendSchema.shape & {
    runnerId: z.ZodOptional<z.ZodString>;
    effort: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    agentId: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = NativeSendSchema.extend({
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

/** NativeMessageSchema shared by the Agents HTTP routes. */
export const NativeMessageSchema: z.ZodObject<
  {
    id: z.ZodString;
    role: z.ZodEnum<{
      assistant: 'assistant';
      system: 'system';
      user: 'user';
    }>;
    metadata: z.ZodType<
      import('../../shared/ui-message.js').AppUIMessageMetadata
    >;
    parts: z.ZodArray<z.ZodJSONSchema>;
  },
  z.core.$strip
> = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant', 'system']),
  metadata: appUIMessageMetadataSchema,
  parts: z.array(z.json()),
});

/** ApprovalSchema shared by the Agents HTTP routes. */
export const ApprovalSchema: typeof appUIToolApprovalInputSchema =
  appUIToolApprovalInputSchema;

/** A multipart body of one file, as `file`. */
export const singleFileBody: OpenAPIV3_1.RequestBodyObject = {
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
export const ENVELOPE: number = 64 * 1024;

/** `filename*` per RFC 5987, so any name survives; the plain `filename` is an ASCII fallback. */
export function contentDisposition(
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

/** MIME shared by the Agents HTTP routes. */
export const MIME: RegExp =
  /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/iu;

/** The headers a file is served with: inline only for a safe image, unless a download is asked for. */
export function contentHeaders(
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

/** noAttachment shared by the Agents HTTP routes. */
export const noAttachment: ApiResponseObject = apiErrorResponse(
  404,
  'The file does not exist, or the caller may not read it (`NOT_FOUND`).',
);
/** Shared request helpers for chat endpoints. */
export function chatRequestHelpers(services: Agents): {
  conversations: Agents['conversations'];
  chat: Agents['chat'];
  me: (context: Context<AdminEnv>) => string;
  trusted: (context: Context<AdminEnv>) => OnlineAgentContext;
  mayChatWith: (
    context: Context<AdminEnv>,
    agentId: string | null | undefined,
  ) => Promise<Agent | null>;
  chatAgentFor: (
    context: Context<AdminEnv>,
    ref: ModelRef | null | undefined,
  ) => Promise<Agent>;
  requireConversationChatAgent: (
    context: Context<AdminEnv>,
    id: string,
    selected: ModelRef | undefined,
    requested?: {
      readonly thinking?: string | undefined;
    },
  ) => Promise<{
    thinking?: ReasoningLevel;
    webSearch?: false;
  } | null>;
  conversationAgentId: (id: string) => Promise<string | null>;
  conversationParam: ReturnType<
    typeof apiValidator<typeof ConversationParams, 'param'>
  >;
  conversationId: (context: Context<AdminEnv>) => string;
  ShareSchema: z.ZodObject<
    {
      userId: z.ZodString;
      name: z.ZodNullable<z.ZodString>;
      cutoffSeq: z.ZodNumber;
      snapshotAt: z.ZodString;
      updatedAt: z.ZodString;
    },
    z.core.$strip
  >;
  ShareParams: z.ZodObject<
    {
      conversationId: z.ZodString;
      userId: z.ZodString;
    },
    z.core.$strip
  >;
} {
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
  ): Promise<Agent | null> => {
    if (!agentId || agentId === 'online') return null;
    const agent = await findAgent(services.tx.read(), agentId);
    if (
      agent?.chatRoles?.length &&
      !mayChat(agent, await context.get('caller').chatAudience())
    )
      throw forbidden('You may not chat with this agent.');
    return agent;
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
      throw invalid('No enabled chat model is configured.', {
        reason: 'NO_CHAT_MODEL',
      });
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
  const ShareSchema = z.object({
    userId: z.string(),
    name: z.string().nullable(),
    cutoffSeq: z.number().int(),
    snapshotAt: z.string(),
    updatedAt: z.string(),
  });
  const ShareParams = z.object({
    conversationId: z.string().min(1).max(64),
    userId: z.string().min(1).max(64),
  });
  return {
    conversations,
    chat,
    me,
    trusted,
    mayChatWith,
    chatAgentFor,
    requireConversationChatAgent,
    conversationAgentId,
    conversationParam,
    conversationId,
    ShareSchema,
    ShareParams,
  };
}

export { limitBytes } from '@nocobase/app-plugin-file/server';
export { fileTooLarge } from '@nocobase/app-plugin-file/server';
export type { UserModelMessage } from 'ai';
export { createUIMessageStreamResponse } from 'ai';
export { cleanTitle } from '../core/conversations/titles.js';
export { jsonSafe } from '../online/agent/messages/json.js';
export { bodyLimit } from 'hono/body-limit';
export { CONVERSATION_TITLE_MAX } from '../../shared/conversations.js';
export { MESSAGE_CONTENT_MAX } from '../../shared/conversations.js';
export type { Agents } from '../composition.js';
export { ChatPreferencesPatchSchema } from '../core/conversations/index.js';
export { ChatSettingsPatchSchema } from '../core/conversations/index.js';
export { RUN_SELF_ACTION } from '../core/callers/index.js';
export { PANEL_CHAT_SOURCES } from '../core/agents/index.js';
export { isReasoningLevel } from '../../shared/models.js';
export {
  chatAgentOptions,
  CHAT_AGENT_SCOPE,
} from '../online/agent/chat-agent-scope.js';
export { forbidden } from '../kernel/errors.js';
export { invalid } from '../kernel/errors.js';
export { decodePageToken } from '../kernel/http.js';
export { domainRouter } from '../kernel/http.js';
export { encodePageToken } from '../kernel/http.js';
export type { AdminEnv } from './admin.js';
export { personOrRunSecurity } from './openapi.js';
export { tags } from './openapi.js';
export { OnlineAgentResendSchema } from './schemas.js';
export { ChatAgentSchema, ConversationRunnerChoiceSchema } from './schemas.js';
export { ChatSettingsSchema } from './schemas.js';
export { ChatAttachmentContentQuery } from './schemas.js';
export { ChatAttachmentParams } from './schemas.js';
export { ChatDefaultAgentSchema } from './schemas.js';
export { ConversationAttentionSchema } from './schemas.js';
export { ConversationDetailSchema } from './schemas.js';
export { ConversationLinkParams } from './schemas.js';
export { ConversationLinkSchema } from './schemas.js';
export { ConversationListQuerySchema } from './schemas.js';
export { ConversationMessageParams } from './schemas.js';
export { ConversationSummarySchema } from './schemas.js';
export { ConversationUsageSchema } from './schemas.js';
export { MessageAttachmentSchema } from './schemas.js';
export { MessageListQuerySchema } from './schemas.js';
export { modelFailureDetailsSchema } from './schemas.js';
export { PageTokenMetaSchema } from './schemas.js';
export { ChatAgentsMetaSchema } from './schemas.js';
export { SeqPageMetaSchema } from './schemas.js';

export { ChatDirectoryEntrySchema, ChatDefaultSchema } from './schemas.js';
