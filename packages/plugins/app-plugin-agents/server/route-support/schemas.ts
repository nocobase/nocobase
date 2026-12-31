export {
  DistTargetParams,
  DistFileParams,
  DistTargetQuery,
  DownloadTokenSchema,
} from '@nocobase/app-cli-distribution';
/**
 * The path parameters, query strings and small bodies of the plugin's routes. Bodies the services own (an agent, a
 * skill, a model service) keep their schemas beside the service, strict there too.
 */
import { RUNNER_LIST_FIELDS } from '../../shared/runners.js';

import type { QuotaLocation } from '../../shared/quota.js';
import type { RunnerWorkspacePage } from '../../shared/runners.js';

import {
  ACTOR_KINDS,
  AGENT_TOOLS,
  AgentToolSchema,
  FailureReasonSchema,
  PERMISSION_MODES,
  RUN_INPUT_TYPES,
  RUN_EVENT_TYPES,
  RUN_STATUSES,
  RunEventSchema,
  RunnerFeatureSchema,
  RunnerPolicySchema,
  RunStatusSchema,
  ToolInfoSchema,
  ToolLoadSchema,
  ToolSlotsSchema,
  WorkspaceDecisionSchema,
  WorkspaceCleanupResultSchema,
  type AgentTool,
  type RunEvent,
  type RunEventType,
  type RunStatus,
} from '@nocobase/agent-protocol';
import { z } from 'zod';
import type { OnlineAgentResendOptions } from '../../shared/resend.js';

export const OnlineAgentResendSchema: z.ZodObject<
  {
    messageId: z.ZodOptional<z.ZodString>;
    input: z.ZodOptional<
      z.ZodObject<
        {
          text: z.ZodString;
        },
        z.core.$strict
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
  messageId: z.string().min(1).max(64).optional(),
  input: z.strictObject({ text: z.string().max(100_000) }).optional(),
}) satisfies z.ZodType<OnlineAgentResendOptions>;
import { QuotaReportSchema } from '@nocobase/agent-protocol';

import {
  AGENT_ACTION_SCOPES,
  AGENT_CHANGE_ACTIONS,
  AGENT_SOURCES,
  AGENT_STATUSES,
  AGENT_UNUSABLE_REASONS,
  CHAT_SERVICE_PROBLEMS,
  MODEL_AVAILABILITY_STATUSES,
  type Agent,
  type AgentActionScope,
  type ChatRole,
  type AgentActionOption,
  type AgentReach,
  type AgentChange,
  type AgentName,
  type AgentView,
  type AvailableAgent,
  type AvailableModel,
  type AvailableModelGroup,
  type AvailableModelRunners,
  type ModelAvailabilityStatus,
  type RunnerAgentCreateInput,
  type UserRef,
} from '../../shared/agents.js';
import type { BriefPreview, RunBrief } from '../../shared/briefs.js';
import {
  CONSULTATION_STATES,
  CONVERSATION_LINK_KIND_PATTERN,
  CONVERSATION_LINK_ORIGINS,
  CONVERSATION_NEEDS_YOU,
  CONVERSATION_SOURCE_PATTERN,
  MESSAGE_ROLES,
  OFFLINE_REASONS,
  RUNNER_PREFERENCES,
  TITLE_SOURCES,
  type ChatAgent,
  type ChatPreferences,
  type ChatSettings,
  type ConversationAttentionCounts,
  type ConversationUsage,
  type ConversationRunner,
  type ConversationDetail,
  type ConversationLink,
  type ConversationMessage,
  type ConversationNeedsYou,
  type MessageAttachment,
  type ConversationSummary,
  type SendMessageResult,
} from '../../shared/conversations.js';
import type { I18nText } from '../../shared/i18n.js';
import {
  MODEL_CHECK_REASONS,
  MODEL_KINDS,
  type DefaultModels,
  type ModelCheck,
  type ModelCheckFailure,
  type ModelKind,
  type ModelService,
  type ModelProviderOption,
  type ModelServiceSaved,
  type ModelServiceView,
  type ProviderModels,
} from '../../shared/models.js';
import {
  USAGE_AGENT_TYPES,
  USAGE_GROUP_BYS,
  type ModelUsageReport,
  type PricesAnswer,
  type UsageAgentType,
  type UsageGroupBy,
  type UsageReport,
} from '../../shared/reports.js';
import {
  RUNNER_STATUSES,
  RUNNER_TRUST,
  type RegistrationToken,
  type RegistrationTokenSummary,
  type RegistrationTokenInput,
  type Runner,
  type RunnerHeldItem,
  type RunnerRecentRun,
  type RunnerRunsCursor,
  type RunnerRunsPage,
  type RunnerPatch,
  type RunnerSummary,
  type RunnerListItem,
  type RunnerWorkspace,
} from '../../shared/runners.js';
import {
  RUN_REQUEST_STATUSES,
  type Run,
  type RunDetail,
  type RunExecutionSnapshot,
  type RunEffortReport,
  type RunRequest,
  type RunRequestItem,
  type RunRequestStatus,
} from '../../shared/runs.js';
import type {
  Skill,
  SkillDetail,
  SkillUpload,
  SkillVersion,
  SkillShippedUpdate,
  SkillVersionDetail,
  SkillView,
} from '../../shared/skills.js';
import {
  VARIABLE_AUDIT_ACTIONS,
  type Variable,
  type VariableAudit,
  type VariableValue,
} from '../../shared/variables.js';
import type { AgentsVocabulary } from '../../shared/vocabulary.js';

/** `true` or `false` in a query string; anything else is refused. */
const queryBoolean = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');

const id = z.string().min(1).max(200);

const pageToken = z.string().min(1).max(2000).optional();

function pageSize(fallback: number, max: number) {
  return z.coerce.number().int().min(1).max(max).default(fallback);
}

/** A list read a page at a time. */
export interface Paging {
  readonly pageSize: number;
  readonly pageToken?: string | undefined;
}

export const QuotaLocationSchema: z.ZodType<QuotaLocation> = z
  .object({
    runnerId: z.string().describe('The visible runtime with the quota mark.'),
    runnerName: z.string().describe('The runtime display name.'),
    resetsAt: z
      .string()
      .nullable()
      .describe('The known reset time, or null for an unknown reset.'),
  })
  .meta({
    ref: 'AgentsQuotaLocation',
    description: 'A runtime whose quota blocks this agent for the viewer.',
  });

export const AgentParams: z.ZodObject<
  {
    agentId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  agentId: id.describe('The agent identifier.'),
}) satisfies z.ZodType<{ agentId: string }>;
export const RunParams: z.ZodObject<
  {
    runId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  runId: id.describe('The run identifier.'),
}) satisfies z.ZodType<{ runId: string }>;
export const SkillParams: z.ZodObject<
  {
    skillId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  skillId: id.describe('The skill identifier.'),
}) satisfies z.ZodType<{ skillId: string }>;
export const SkillVersionParams: z.ZodObject<
  {
    skillId: z.ZodString;
    version: z.ZodCoercedNumber<unknown>;
  },
  z.core.$strip
> = z.object({
  skillId: id.describe('The skill identifier.'),
  version: z.coerce
    .number()
    .int()
    .min(1)
    .describe('The version to read or restore.'),
}) satisfies z.ZodType<{
  skillId: string;
  version: number;
}>;
export const ScopeParams: z.ZodObject<
  {
    scopeKind: z.ZodString;
    scopeId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  scopeKind: id,
  scopeId: id.describe('The scope identifier.'),
}) satisfies z.ZodType<{ scopeKind: string; scopeId: string }>;
export const VariableParams: z.ZodObject<
  {
    scopeKind: z.ZodString;
    scopeId: z.ZodString;
    variableName: z.ZodString;
  },
  z.core.$strip
> = z.object({
  scopeKind: id,
  scopeId: id.describe('The scope identifier.'),
  variableName: id.describe('The variable name.'),
}) satisfies z.ZodType<{
  scopeKind: string;
  scopeId: string;
  variableName: string;
}>;
export const WorkspaceParams: z.ZodObject<
  {
    subjectKind: z.ZodString;
    subjectId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  subjectKind: id.describe('The kind of subject.'),
  subjectId: id.describe('The subject identifier.'),
}) satisfies z.ZodType<{
  subjectKind: string;
  subjectId: string;
}>;
export const ConversationParams: z.ZodObject<
  {
    conversationId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  conversationId: id.describe('The conversation identifier.'),
}) satisfies z.ZodType<{ conversationId: string }>;
export const ConversationMessageParams: z.ZodObject<
  {
    conversationId: z.ZodString;
    messageId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  conversationId: id.describe('The conversation identifier.'),
  messageId: id.describe('The message identifier.'),
}) satisfies z.ZodType<{
  conversationId: string;
  messageId: string;
}>;
export const ServiceParams: z.ZodObject<
  {
    serviceName: z.ZodString;
  },
  z.core.$strip
> = z.object({
  serviceName: id.describe('The configured model service name.'),
}) satisfies z.ZodType<{ serviceName: string }>;
export const RunnerParams: z.ZodObject<
  {
    runnerId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  runnerId: id.describe('The runner identifier.'),
}) satisfies z.ZodType<{ runnerId: string }>;
export const JobParams: z.ZodObject<
  {
    jobId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  jobId: id.describe('The job identifier.'),
}) satisfies z.ZodType<{ jobId: string }>;
export const RunSkillParams: z.ZodObject<
  {
    runId: z.ZodString;
    slug: z.ZodString;
  },
  z.core.$strip
> = z.object({
  runId: id.describe('The run identifier.'),
  slug: id.describe('The document’s stable URL slug.'),
}) satisfies z.ZodType<{ runId: string; slug: string }>;
export const RunMountParams: z.ZodObject<
  {
    runId: z.ZodString;
    name: z.ZodString;
  },
  z.core.$strip
> = z.object({
  runId: id.describe('The run identifier.'),
  name: id.describe('The name to display.'),
}) satisfies z.ZodType<{ runId: string; name: string }>;
export const CommandParams: z.ZodType<{ commandId: string }> = z.object({
  commandId: id.describe('The command identifier.'),
});
export const AgentListQuery: z.ZodType<{ includeArchived?: boolean }> =
  z.object({ includeArchived: queryBoolean.optional() });

export const AgentHistoryQuery: z.ZodObject<
  {
    afterRevision: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  afterRevision: z.coerce
    .number()
    .int()
    .min(0)
    .optional()
    .describe('Return history after this revision.'),
  pageSize: pageSize(50, 100).describe(
    'The maximum number of records to return.',
  ),
  pageToken: pageToken.describe(
    'The continuation token returned by the previous page.',
  ),
}) satisfies z.ZodType<
  Paging & { readonly afterRevision?: number | undefined }
>;

export const PreviewBriefQuery: z.ZodObject<
  {
    scenario: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  scenario: id.optional().meta({
    description:
      "The subject kind to render the brief for, on a made-up subject (for example, `issue` or `conversation`); the application's first by default.",
  }),
}) satisfies z.ZodType<{
  scenario?: string | undefined;
}>;

export const AuditListQuery: z.ZodObject<
  {
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  pageSize: pageSize(50, 100).describe(
    'The maximum number of records to return.',
  ),
  pageToken: pageToken.describe(
    'The continuation token returned by the previous page.',
  ),
}) satisfies z.ZodType<Paging>;

export const RunAgentsQuery: z.ZodObject<
  {
    subjectKind: z.ZodString;
    subjectId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  subjectKind: id.describe('The kind of subject.'),
  subjectId: id.describe('The subject identifier.'),
}) satisfies z.ZodType<{
  readonly subjectKind: string;
  readonly subjectId: string;
}>;

export const RunListQuery: z.ZodType<
  Paging & {
    readonly subjectKind?: string | undefined;
    readonly subjectId?: string | undefined;
    readonly agentId?: string | undefined;
    readonly status?: RunStatus[] | undefined;
  }
> = z.object({
  subjectKind: id.optional().describe('The kind of subject.'),
  subjectId: id.optional().describe('The subject identifier.'),
  agentId: id.optional().describe('The agent identifier.'),
  status: z
    .string()
    .transform((value) => [...new Set(value.split(','))])
    .pipe(z.array(z.enum(RUN_STATUSES)).min(1).max(RUN_STATUSES.length))
    .optional()
    .describe(
      `One status or a comma-separated list of statuses to filter by. Allowed values: ${RUN_STATUSES.join(', ')}.`,
    ),
  pageSize: pageSize(50, 100).describe(
    'The maximum number of records to return.',
  ),
  pageToken: pageToken.describe(
    'The continuation token returned by the previous page.',
  ),
});

/**
 * A run's transcript after `after` (a `seq`). The run panel reads a transcript whole, so a page holds up to 1000
 * events, beyond the usual cap of 100.
 */
export const RunEventsQuery: z.ZodObject<
  {
    after: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    type: z.ZodOptional<
      z.ZodPreprocess<
        z.ZodArray<
          z.ZodEnum<{
            checkout: 'checkout';
            error: 'error';
            input: 'input';
            permission: 'permission';
            status: 'status';
            text: 'text';
            thinking: 'thinking';
            toolResult: 'toolResult';
            toolUse: 'toolUse';
            usage: 'usage';
          }>
        >,
        unknown
      >
    >;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  after: z.coerce
    .number()
    .int()
    .min(0)
    .optional()
    .describe('Return messages after this cursor.'),
  // Hono represents one query value as a string and repeated values as an array.
  type: z
    .preprocess(
      (value) => (typeof value === 'string' ? [value] : value),
      z.array(z.enum(RUN_EVENT_TYPES)).min(1).max(100),
    )
    .optional()
    .meta({
      type: 'array',
      items: { type: 'string', enum: [...RUN_EVENT_TYPES] },
      description:
        'Only these raw event types (repeat for more). Omit to read every type.',
    }),
  pageSize: pageSize(500, 1000).describe(
    'The maximum number of records to return.',
  ),
  pageToken: pageToken.describe(
    'The continuation token returned by the previous page.',
  ),
}) satisfies z.ZodType<
  Paging & {
    readonly after?: number | undefined;
    readonly type?: RunEventType[] | undefined;
  }
>;

export const UsageQuerySchema: z.ZodObject<
  {
    from: z.ZodOptional<z.ZodString>;
    to: z.ZodOptional<z.ZodString>;
    groupBy: z.ZodDefault<
      z.ZodEnum<{
        agent: 'agent';
        day: 'day';
        group: 'group';
        model: 'model';
        person: 'person';
        subject: 'subject';
        tool: 'tool';
        type: 'type';
      }>
    >;
    groupId: z.ZodOptional<z.ZodString>;
    agentId: z.ZodOptional<z.ZodString>;
    agentType: z.ZodOptional<
      z.ZodEnum<{
        online: 'online';
        runner: 'runner';
      }>
    >;
    userId: z.ZodOptional<z.ZodString>;
    subjectKind: z.ZodOptional<z.ZodString>;
    subjectId: z.ZodOptional<z.ZodString>;
    series: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          false: 'false';
          true: 'true';
        }>,
        z.ZodTransform<boolean, 'false' | 'true'>
      >
    >;
  },
  z.core.$strip
> = z
  .object({
    from: z
      .string()
      .min(1)
      .max(40)
      .optional()
      .describe('The beginning of the reporting period.'),
    to: z
      .string()
      .min(1)
      .max(40)
      .optional()
      .describe('The end of the reporting period.'),
    groupBy: z
      .enum(USAGE_GROUP_BYS)
      .default('agent')
      .describe('The dimension to group usage by.'),
    groupId: id.optional().describe('The group identifier.'),
    agentId: id.optional().describe('The agent identifier.'),
    agentType: z
      .enum(USAGE_AGENT_TYPES)
      .optional()
      .describe(
        'Only Chat Agent turns (`online`) or Coding Agent runs (`runner`).',
      ),
    userId: id.optional().describe('The user identifier.'),
    subjectKind: z
      .string()
      .min(1)
      .max(64)
      .optional()
      .describe('Only runs on subjects of this kind; given with `subjectId`.'),
    subjectId: id
      .optional()
      .describe('Only runs on this subject; given with `subjectKind`.'),
    series: queryBoolean.optional().meta({
      description:
        'Also break each day of `daily` down by the `groupBy` key (`daily[].series`).',
    }),
  })
  .refine((query) => !query.subjectKind === !query.subjectId, {
    message: '`subjectKind` and `subjectId` are given together.',
    path: ['subjectId'],
  }) satisfies z.ZodType<{
  from?: string | undefined;
  to?: string | undefined;
  groupBy: UsageGroupBy;
  groupId?: string | undefined;
  agentId?: string | undefined;
  agentType?: UsageAgentType | undefined;
  userId?: string | undefined;
  subjectKind?: string | undefined;
  subjectId?: string | undefined;
  series?: boolean | undefined;
}>;

export const UsageRangeQuery: z.ZodObject<
  {
    from: z.ZodOptional<z.ZodString>;
    to: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  from: z
    .string()
    .min(1)
    .max(40)
    .optional()
    .describe('The beginning of the reporting period.'),
  to: z
    .string()
    .min(1)
    .max(40)
    .optional()
    .describe('The end of the reporting period.'),
}) satisfies z.ZodType<{
  from?: string | undefined;
  to?: string | undefined;
}>;

export const ConversationListQuerySchema: z.ZodObject<
  {
    linkKind: z.ZodOptional<z.ZodString>;
    linkTargetId: z.ZodOptional<z.ZodString>;
    q: z.ZodOptional<z.ZodString>;
    archived: z.ZodOptional<
      z.ZodEnum<{
        all: 'all';
        false: 'false';
        true: 'true';
      }>
    >;
    agentId: z.ZodOptional<z.ZodString>;
    mode: z.ZodOptional<
      z.ZodEnum<{
        online: 'online';
        runner: 'runner';
      }>
    >;
    source: z.ZodOptional<z.ZodString>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  linkKind: z
    .string()
    .regex(CONVERSATION_LINK_KIND_PATTERN)
    .optional()
    .describe(
      'Only conversations tied to a target of this kind; with linkTargetId.',
    ),
  linkTargetId: z
    .string()
    .min(1)
    .max(255)
    .optional()
    .describe('Only conversations tied to this target; with linkKind.'),
  q: z.string().max(200).optional().describe('Text to search for.'),
  archived: z
    .enum(['true', 'false', 'all'])
    .optional()
    .describe('Filter by archive state.'),
  agentId: id.optional().describe('The agent identifier.'),
  mode: z
    .enum(['online', 'runner'])
    .optional()
    .describe(
      'online: conversations with Chat Agents; runner: conversations with Coding Agents.',
    ),
  source: z
    .string()
    .regex(CONVERSATION_SOURCE_PATTERN)
    .optional()
    .describe('The source context associated with this record.'),
  pageSize: pageSize(30, 100).describe(
    'The maximum number of records to return.',
  ),
  pageToken: pageToken.describe(
    'The continuation token returned by the previous page.',
  ),
}) satisfies z.ZodType<
  Paging & {
    readonly q?: string | undefined;
    readonly archived?: 'true' | 'false' | 'all' | undefined;
    readonly agentId?: string | undefined;
    readonly mode?: 'online' | 'runner' | undefined;
    readonly source?: string | undefined;
    readonly linkKind?: string | undefined;
    readonly linkTargetId?: string | undefined;
  }
>;

/** Messages, newest page first; `after` reads what arrived since a `seq`. Up to 200 for a whole short chat. */
export const MessageListQuerySchema: z.ZodObject<
  {
    ids: z.ZodOptional<z.ZodString>;
    after: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  ids: z
    .string()
    .min(1)
    .max(4000)
    .optional()
    .describe(
      'Comma-separated native UI message IDs to refresh revisions; at most 100.',
    ),
  after: z.coerce
    .number()
    .int()
    .min(0)
    .optional()
    .describe('Return messages after this cursor.'),
  pageSize: pageSize(50, 200).describe(
    'The maximum number of records to return.',
  ),
  pageToken: pageToken.describe(
    'The continuation token returned by the previous page.',
  ),
}) satisfies z.ZodType<
  Paging & {
    readonly after?: number | undefined;
    readonly ids?: string | undefined;
  }
>;

export const ModelCatalogQuery: z.ZodObject<
  {
    kind: z.ZodDefault<
      z.ZodEnum<{
        chat: 'chat';
        embedding: 'embedding';
        rerank: 'rerank';
      }>
    >;
    chatAgents: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          false: 'false';
          true: 'true';
        }>,
        z.ZodTransform<boolean, 'false' | 'true'>
      >
    >;
  },
  z.core.$strip
> = z.object({
  kind: z
    .enum(MODEL_KINDS)
    .default('chat')
    .describe('The model capability: chat, embedding, or rerank.'),
  chatAgents: queryBoolean
    .optional()
    .describe(
      'Only the chat models that are enabled Chat Agents the caller may chat with, each named as its agent.',
    ),
}) satisfies z.ZodType<{
  kind: ModelKind;
  chatAgents?: boolean | undefined;
}>;

export const ClaimQuery: z.ZodObject<
  {
    wait: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          false: 'false';
          true: 'true';
        }>,
        z.ZodTransform<boolean, 'false' | 'true'>
      >
    >;
  },
  z.core.$strip
> = z.object({
  wait: queryBoolean.optional(),
}) satisfies z.ZodType<{ wait?: boolean | undefined }>;

export const VariableValueInput: z.ZodObject<
  {
    value: z.ZodOptional<z.ZodString>;
    teamRunnersOnly: z.ZodOptional<z.ZodBoolean>;
    fromRunner: z.ZodOptional<z.ZodBoolean>;
  },
  z.core.$strict
> = z.strictObject({
  value: z.string().max(100_000).optional().meta({
    description:
      'The value; required for a new variable, left out to keep the value of one that exists.',
  }),
  teamRunnersOnly: z.boolean().optional().meta({
    description:
      'Only shared runners receive it; left out, a new variable is not restricted and an existing one keeps its setting.',
  }),
  fromRunner: z.boolean().optional().meta({
    description:
      'Take it from the runner: no value is kept here, and the runner that takes the run provides it (`nocobase-runner env set NAME`, or `--pass-env NAME`). Leave `value` out.',
  }),
}) satisfies z.ZodType<{
  value?: string;
  teamRunnersOnly?: boolean;
  fromRunner?: boolean;
}>;

export const SkillRestoreInput: z.ZodObject<
  {
    expectedRevision: z.ZodNumber;
  },
  z.core.$strict
> = z.strictObject({
  expectedRevision: z
    .number()
    .int()
    .min(1)
    .describe('The revision last read; reject if the record has changed.'),
}) satisfies z.ZodType<{ expectedRevision: number }>;

const RunnerQuotaLimitsSchema = z.partialRecord(
  AgentToolSchema,
  z.number().int().min(1).max(100),
);

export const RunnerPatchInput: z.ZodObject<
  {
    quotaLimits: z.ZodOptional<
      z.ZodNullable<
        z.ZodRecord<z.ZodType<AgentTool> & z.core.$partial, z.ZodNumber>
      >
    >;
    quotaLimitsPatch: z.ZodOptional<
      z.ZodRecord<
        z.ZodType<AgentTool> & z.core.$partial,
        z.ZodNullable<z.ZodNumber>
      >
    >;
    name: z.ZodOptional<z.ZodString>;
    trust: z.ZodOptional<
      z.ZodEnum<{
        ownerOnly: 'ownerOnly';
        team: 'team';
      }>
    >;
    slots: z.ZodOptional<z.ZodNumber>;
    toolSlots: z.ZodOptional<
      z.ZodNullable<z.ZodType<Readonly<Partial<Record<AgentTool, number>>>>>
    >;
    redetectTools: z.ZodOptional<z.ZodOptional<z.ZodBoolean>>;
    enabledTools: z.ZodOptional<
      z.ZodNullable<z.ZodArray<z.ZodType<AgentTool>>>
    >;
    acceptJobs: z.ZodOptional<z.ZodBoolean>;
  },
  z.core.$strict
> = z
  .strictObject({
    quotaLimits: RunnerQuotaLimitsSchema.nullable().describe(
      'Pause new runs when a reported quota window reaches this percentage used. Replaces every ceiling: omitted tools have none. Running work is unaffected. Not sent together with `quotaLimitsPatch`.',
    ),
    quotaLimitsPatch: z
      .partialRecord(
        AgentToolSchema,
        z.number().int().min(1).max(100).nullable(),
      )
      .describe(
        "Changes the ceilings of the tools named only, merged into the saved ones when the change is written; null removes a tool's ceiling. Not sent together with `quotaLimits`.",
      ),
    name: z.string().trim().min(1).max(200).describe('The name to display.'),
    trust: z
      .enum(RUNNER_TRUST)
      .describe(
        'Usage scope: team is shared across all users; ownerOnly is personal to its owner.',
      ),
    slots: z
      .number()
      .int()
      .min(1)
      .max(64)
      .describe('The maximum number of concurrent runs.'),
    toolSlots: ToolSlotsSchema.nullable().meta({
      description:
        'How many runs of each coding tool it may hold at once, beside `slots`; null, or a tool left out, for no limit of its own.',
    }),
    redetectTools: z
      .boolean()
      .optional()
      .describe('Request a fresh inspection of the selected tools.'),
    enabledTools: z
      .array(AgentToolSchema)
      .max(AGENT_TOOLS.length)
      .nullable()
      .describe('The agent tools this runner accepts.'),
    acceptJobs: z.boolean().describe('Whether the runner accepts new work.'),
  })
  .partial()
  .refine(
    (patch) =>
      patch.quotaLimits === undefined || patch.quotaLimitsPatch === undefined,
    {
      message: 'Send either quotaLimits or quotaLimitsPatch, not both.',
      path: ['quotaLimitsPatch'],
    },
  ) satisfies z.ZodType<RunnerPatch>;

export const RegistrationTokenInputSchema: z.ZodObject<
  {
    trust: z.ZodOptional<
      z.ZodEnum<{
        ownerOnly: 'ownerOnly';
        team: 'team';
      }>
    >;
    enabledTools: z.ZodOptional<
      z.ZodNullable<z.ZodArray<z.ZodType<AgentTool>>>
    >;
    slots: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    toolSlots: z.ZodOptional<
      z.ZodNullable<z.ZodType<Readonly<Partial<Record<AgentTool, number>>>>>
    >;
  },
  z.core.$strict
> = z.strictObject({
  trust: z
    .enum(RUNNER_TRUST)
    .optional()
    .describe(
      'Usage scope: team is shared across all users; ownerOnly is personal to its owner.',
    ),
  enabledTools: z
    .array(AgentToolSchema)
    .min(1)
    .max(AGENT_TOOLS.length)
    .nullable()
    .optional()
    .describe('The agent tools this runner accepts.'),
  slots: z.number().int().min(1).max(64).nullable().optional().meta({
    description:
      'How many runs at once the runner takes from this application; omitted or null registers it with 3. The application keeps this setting and sends it to the runner in heartbeat answers.',
  }),
  toolSlots: ToolSlotsSchema.nullable().optional().meta({
    description:
      'How many runs of each coding tool the runner takes from this application at once; omitted or null for no limits per tool. The application keeps these limits and sends them to the runner in heartbeat answers.',
  }),
}) satisfies z.ZodType<RegistrationTokenInput>;

export const CommandQuery: z.ZodType<{
  arg?: string | string[] | undefined;
}> = z.object({
  /** The command's positional arguments, in order. */
  arg: z.union([z.string(), z.array(z.string())]).optional(),
});

/** A command's flags, checked against its spec by the registry. */
export const CommandFlagsInput: z.ZodType<Record<string, unknown>> = z.record(
  z.string(),
  // Free-form: each command declares its own flags, which the registry checks against the command's spec.
  z.unknown(),
);

// ---------------------------------------------------------------------------------------------------------------------
// Responses: what the handlers answer, annotated with the views the services return.
// ---------------------------------------------------------------------------------------------------------------------

const dateTime = z.string().meta({ format: 'date-time' });

const I18nTextSchema: z.ZodType<I18nText> = z
  .object({ key: z.string(), ns: z.string() })
  .meta({
    ref: 'AgentsI18nText',
    description:
      'Text translated where it is shown: an i18n key in a namespace.',
  });

/** Fields of the tool policy an agent overrides (`DEFAULT_TOOL_POLICY` for the rest). */
const toolPolicyOverrides = z.object({
  permissionMode: z.enum(PERMISSION_MODES).optional(),
  allowedCommands: z.array(z.string()).optional(),
  deniedPatterns: z.array(z.string()).optional(),
  allowedDownloads: z.array(z.string()).optional(),
  maxTurns: z.number().int().optional(),
  idleTimeoutMs: z.number().int().optional(),
});

const RunnerModelEntrySchema = z
  .object({
    tool: AgentToolSchema,
    model: z.string().nullable().meta({
      description: "The tool's model; null for the tool's default.",
    }),
    effort: z.string().nullable().optional().meta({
      description:
        "The reasoning effort, one of the tool's (claude: low, medium, high, xhigh, max; codex: minimal, low, medium, high, xhigh; opencode: minimal, low, medium, high, xhigh, max; pi: off, minimal, low, medium, high, xhigh); null for the tool's default.",
    }),
  })
  .meta({
    ref: 'AgentsRunnerModelEntry',
    description: "An agent's entry: a coding tool and its model.",
  });

const agentObject = z.object({
  id: z.string(),
  name: z.string().meta({
    description:
      'As the model catalog names its tool and model (`Claude · Opus 5.5`), or as the application named its own.',
  }),
  description: z.string().nullable().meta({
    description:
      'What it is good at: the project manager hands it work by this. Null until someone writes it.',
  }),
  nameText: I18nTextSchema.nullable().meta({
    description:
      "An application's own agent: its name as an i18n reference, shown in the viewer's language in place of `name`.",
  }),
  descriptionText: I18nTextSchema.nullable(),
  avatar: z
    .string()
    .nullable()
    .meta({ description: 'An image URL; null shows the bot icon.' }),
  source: z.enum(AGENT_SOURCES).meta({
    description:
      '`runner`: one of the coding tools and models runners report (a Coding Agent); `system`: kept by the application; `service`: a model service’s chat model (a Chat Agent).',
  }),
  chat: z
    .object({
      modelService: z.string().meta({ description: 'Its model service.' }),
      model: z.string().meta({ description: 'The service’s chat model.' }),
      effort: z.string().nullable().meta({
        description:
          "Its default thinking level; null for the provider's default.",
      }),
      webSearch: z
        .boolean()
        .meta({ description: 'Whether it may search the web.' }),
    })
    .nullable()
    .meta({
      description:
        'A Chat Agent: the model it answers with, fixed when it was added; null for any other agent.',
    }),
  status: z.enum(AGENT_STATUSES).meta({
    description: 'Enabled or disabled; only `enabled` agents are offered work.',
  }),
  tool: AgentToolSchema.nullable(),
  model: z.string().nullable().meta({
    description: 'Its model, normalized; null for the application’s own.',
  }),
  modelEntries: z.array(RunnerModelEntrySchema).meta({
    description:
      'The tools and models it works with, in order; a runner takes a run with the first it reports.',
  }),
  instructions: z.string().nullable(),
  actionScope: z.enum(AGENT_ACTION_SCOPES).meta({
    description:
      'How business actions are bounded: `caller_business` follows the waking user’s non-settings, non-human-only business actions; `custom` intersects `actions` with the waking user’s permissions.',
  }),
  actions: z.array(z.string()),
  maxConcurrentRuns: z.number().int(),
  maxAttempts: z.number().int(),
  toolPolicy: toolPolicyOverrides.nullable(),
  chatRoles: z.array(z.string()).nullable().meta({
    description:
      'Who may chat with it: null for every signed-in person, else the keys of the permission sets (roles) whose members may.',
  }),
  lastReportedAt: dateTime.nullable().meta({
    description: 'When a runner last reported its tool and model.',
  }),
  revision: z.number().int().meta({
    description:
      'Raised by every change; an edit names the revision it was made against.',
  }),
  createdAt: dateTime,
  updatedAt: dateTime,
});

export const ChatRoleSchema: z.ZodType<ChatRole> = z
  .object({
    key: z.string().meta({ description: 'The permission set key.' }),
    title: z
      .union([z.string(), I18nTextSchema])
      .nullable()
      .meta({ description: 'Its title, or an i18n reference; null for none.' }),
  })
  .meta({ ref: 'AgentsChatRole' });

export const AgentSchema: z.ZodType<Agent> = agentObject.meta({
  ref: 'AgentsAgent',
});

export const AgentViewSchema: z.ZodType<AgentView> = agentObject
  .extend({
    effort: z.string().nullable().meta({
      description: 'Its default reasoning effort.',
    }),
    efforts: z.array(z.string()).meta({
      description: 'The efforts its tool takes, weakest first.',
    }),
    reported: z.boolean().meta({
      description: 'A runner reported its tool and model in the last 14 days.',
    }),
    runners: z
      .object({
        team: z.number().int(),
        personal: z.number().int(),
        mine: z.number().int(),
        names: z.array(z.string()),
      })
      .meta({
        description:
          'The online runners that have its tool and model: team ones, personal ones, the caller’s own, and a few names.',
      }),
    quota: z
      .array(QuotaLocationSchema)
      .optional()
      .describe(
        'Viewer-visible runtime quota blocks; an empty list means no quota block.',
      ),
    personalOnly: z.boolean().meta({
      description: 'Only personal runners have it.',
    }),
    unusable: z.enum(AGENT_UNUSABLE_REASONS).nullable().meta({
      description:
        'Why it cannot take the caller’s work now; null when it can.',
    }),
    busy: z.number().int(),
    suggestion: z.object({ en: z.string(), zh: z.string() }).nullable().meta({
      description:
        'What the model catalog says it is good at, to start from when enabling it.',
    }),
    canEdit: z.boolean(),
    canDelete: z.boolean().optional().meta({
      description:
        'Whether the caller may remove it: a Chat Agent only; a Coding Agent is disabled instead.',
    }),
    serviceTitle: z.string().nullable().optional().meta({
      description:
        "A Chat Agent's model service title, null when the service is gone; absent for other agents.",
    }),
    serviceProblem: z.enum(CHAT_SERVICE_PROBLEMS).nullable().optional().meta({
      description:
        "Why a Chat Agent's model service cannot answer when `unusable` is `serviceUnavailable`: `gone` (deleted), `off` (turned off) or `noKey` (no API key); null otherwise, absent for other agents.",
    }),
  })
  .meta({ ref: 'AgentsAgentView' });

export const AgentNameSchema: z.ZodType<AgentName> = z
  .object({
    id: z.string(),
    name: z.string(),
    nameText: I18nTextSchema.nullable(),
    type: z
      .enum(['chat', 'coding'])
      .describe('A Chat Agent (`chat`) or a Coding Agent (`coding`).'),
    deleted: z
      .boolean()
      .describe('Whether the agent was removed; its runs still name it.'),
    hasPage: z
      .boolean()
      .describe(
        "Whether it is an agent of its own; false for a model service's model an application's assistant chatted with directly, named by its usage.",
      ),
  })
  .meta({ ref: 'AgentsAgentName' });

export const AvailableAgentSchema: z.ZodType<AvailableAgent> = z
  .object({
    id: z.string(),
    name: z.string(),
    goodAt: z.string().meta({ description: "The agent's description." }),
    tool: AgentToolSchema.nullable(),
    model: z.string().nullable(),
    online: z.boolean().meta({
      description: 'Whether a runner would take the caller’s work now.',
    }),
    quota: z
      .array(QuotaLocationSchema)
      .optional()
      .describe(
        'Viewer-visible runtime quota blocks; an empty list means no quota block.',
      ),
    personalOnly: z.boolean().meta({
      description: 'Only personal runners have it.',
    }),
    busy: z
      .number()
      .int()
      .meta({ description: 'Its runs that have not finished.' }),
  })
  .meta({ ref: 'AgentsAvailableAgent' });

export const ModelAvailabilityStatusSchema: z.ZodType<ModelAvailabilityStatus> =
  z.enum(MODEL_AVAILABILITY_STATUSES);

export const AvailableModelRunnersSchema: z.ZodType<AvailableModelRunners> =
  z.object({
    ready: z.number().int().meta({
      description: 'Runners currently offering exactly this model.',
    }),
    total: z.number().int().meta({
      description: 'Runners that have the tool selected, ready or not.',
    }),
    names: z.array(z.string()).meta({
      description: 'A few of the ready runners’ names.',
    }),
  });

export const AvailableModelGroupSchema: z.ZodType<AvailableModelGroup> = z
  .object({
    tool: AgentToolSchema,
    modelCount: z.number().int().meta({
      description: 'Models matching the search and status filter, if any.',
    }),
    runnerCount: z.number().int().meta({
      description: 'Runners that have this tool selected, ready or not.',
    }),
    status: ModelAvailabilityStatusSchema,
    statusReason: z.string().optional().meta({
      description:
        'The reason behind `status`, when it is not `available` and a runner gave one.',
    }),
    statusDetail: z.string().optional().meta({
      description:
        'A runner’s own words about `statusReason`, redacted and bounded.',
    }),
    recommendedCount: z.number().int(),
  })
  .meta({ ref: 'AgentsAvailableModelGroup' });

export const AvailableModelSchema: z.ZodType<AvailableModel> = z
  .object({
    tool: AgentToolSchema,
    model: z.string().meta({
      description:
        'Normalized; empty for a tool that cannot list models (one entry stands for the whole tool).',
    }),
    displayModel: z.string().optional().meta({
      description:
        'As the tool names it, when known and different from `model`.',
    }),
    agentId: z.string().nullable().meta({
      description: 'The agent already kept for this tool and model, if any.',
    }),
    status: z.enum(AGENT_STATUSES).nullable(),
    recommended: z.boolean().meta({
      description:
        'In the application’s recommended list: a runner reporting it signed in creates and enables it on its own.',
    }),
    suggestion: z.object({ en: z.string(), zh: z.string() }).nullable(),
    availability: ModelAvailabilityStatusSchema.meta({
      description:
        'Its group’s availability; unselectable to create unless `available`.',
    }),
    runners: AvailableModelRunnersSchema,
  })
  .meta({ ref: 'AgentsAvailableModel' });

export const RunnerAgentCreateInputSchema: z.ZodObject<
  {
    tool: z.ZodType<AgentTool>;
    model: z.ZodString;
    displayModel: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    effort: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    actionScope: z.ZodOptional<z.ZodType<AgentActionScope>>;
    actions: z.ZodOptional<z.ZodArray<z.ZodString>>;
  },
  z.core.$strict
> = z.strictObject({
  tool: AgentToolSchema.meta({ description: 'The coding tool.' }),
  model: z.string().max(200).meta({
    description: 'Its model, as the available models list names it.',
  }),
  displayModel: z.string().min(1).max(200).optional().meta({
    description:
      'As the tool names it (`AvailableModel.displayModel`), for the agent’s name; `model` itself when absent.',
  }),
  description: z.string().max(10_000).nullable().optional().meta({
    description:
      'What it is good at, shown to people choosing an agent; optional, empty or absent for none.',
  }),
  effort: z.string().trim().max(32).nullable().optional().meta({
    description:
      "Its default reasoning effort, one of its tool's; the tool's default when absent.",
  }),
  actionScope: z.enum(AGENT_ACTION_SCOPES).optional().meta({
    description:
      'How business actions are bounded; `caller_business` when absent (or `custom` if `actions` is provided).',
  }),
  actions: z.array(z.string().min(1)).optional().meta({
    description:
      'Initial permitted action keys when `actionScope` is `custom`.',
  }),
}) satisfies z.ZodType<RunnerAgentCreateInput>;

export const PageMetaSchema: z.ZodType<{
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}> = z
  .object({
    total: z.number().int().describe('Rows matching the search and filter.'),
    page: z.number().int().min(1).describe('The requested one-based page.'),
    pageSize: z.number().int().min(1).describe('Maximum rows per page.'),
  })
  .meta({ ref: 'AgentsPageMeta', description: 'Paging, within one tool.' });

/**
 * Without `tool`: the group summary, one row per tool. With `tool`: that tool's models, a page at a time (`page`,
 * `pageSize`), both kept to the same shape so one route serves both views of `GET /availableModels`.
 */
export const AvailableModelsQuerySchema: z.ZodObject<
  {
    tool: z.ZodOptional<z.ZodType<AgentTool>>;
    q: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<
      z.ZodType<'available' | 'failed' | 'needsSetup' | 'versionTooOld'>
    >;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
  },
  z.core.$strip
> = z.object({
  tool: AgentToolSchema.optional().describe(
    'Return this tool’s models, a page at a time; omit for the group summary.',
  ),
  q: z
    .string()
    .trim()
    .max(200)
    .optional()
    .describe('Filter by tool or model name, case-insensitive.'),
  status: ModelAvailabilityStatusSchema.optional().describe(
    'Only tools, or models of the given tool, at this availability.',
  ),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1)
    .describe('One-based page, within one tool’s models.'),
  pageSize: pageSize(50, 200).describe(
    'Models per page, from 1 to 200, within one tool.',
  ),
}) satisfies z.ZodType<{
  readonly tool?: AgentTool | undefined;
  readonly q?: string | undefined;
  readonly status?: ModelAvailabilityStatus | undefined;
  readonly page: number;
  readonly pageSize: number;
}>;

export const AgentChangeSchema: z.ZodType<AgentChange> = z.object({
  id: z.string(),
  agentId: z.string(),
  revision: z.number().int(),
  action: z.enum(AGENT_CHANGE_ACTIONS),
  actorUserId: z.string().nullable(),
  actorName: z.string().nullable(),
  changes: z.array(
    z.union([
      z.object({
        field: z.string(),
        before: z.unknown(),
        after: z.unknown(),
      }),
      z.object({
        field: z.literal('variable'),
        name: z.string(),
        change: z.enum(['added', 'changed', 'removed']),
      }),
    ]),
  ),
  createdAt: dateTime,
});

export const AgentActionOptionSchema: z.ZodType<AgentActionOption> = z.object({
  surface: z.string().optional(),
  risk: z.enum(['high', 'sensitive']).optional(),
  key: z.string(),
  group: z.string(),
  title: I18nTextSchema.optional(),
  groupTitle: I18nTextSchema.optional(),
  description: I18nTextSchema.optional(),
  defaultOn: z.boolean().optional(),
  grantable: z.boolean().optional(),
  reason: I18nTextSchema.optional(),
  pages: z.array(z.string()).optional(),
});

export const AgentReachQuery: z.ZodObject<
  {
    userId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  userId: z.string().min(1).describe('The person who would wake the agent.'),
}) satisfies z.ZodType<{ readonly userId: string }>;

export const AgentReachSchema: z.ZodType<AgentReach> = z
  .object({
    userId: z.string(),
    actions: z.array(z.string()).meta({
      description:
        'The business action keys the agent would hold, of those `GET /api/agents/actions` lists.',
    }),
  })
  .meta({ ref: 'AgentsAgentReach' });

export const UserRefSchema: z.ZodType<UserRef> = z.object({
  id: z.string(),
  name: z.string(),
});

export const VocabularySchema: z.ZodType<AgentsVocabulary> = z.object({
  subjects: z.array(
    z.object({
      kind: z.string(),
      title: I18nTextSchema.nullable(),
      groupTitle: I18nTextSchema.nullable(),
      path: z.string().nullable(),
      groupPath: z.string().nullable(),
      triggers: z.record(z.string(), I18nTextSchema),
      preview: z.boolean().meta({
        description:
          'Offered as a scenario of "Preview full prompt", on a made-up subject.',
      }),
    }),
  ),
  sources: z.array(z.object({ key: z.string(), title: I18nTextSchema })),
  scopes: z.array(
    z.object({
      key: z.string(),
      title: I18nTextSchema,
      description: I18nTextSchema.nullable(),
    }),
  ),
});

const briefLayers = z.object({
  system: z.string(),
  task: z.string(),
  context: z.string(),
  agent: z.string(),
});

export const BriefPreviewSchema: z.ZodType<BriefPreview> = z.object({
  scenario: z.string(),
  subject: z.object({ key: z.string(), title: z.string().nullable() }).meta({
    description: 'The made-up subject the brief was rendered on.',
  }),
  platform: z.string().meta({
    description:
      "The system prompt up to the agent's own prompt: the rules, the task, the context and the English lead-in to the agent's prompt. The system prompt is `platform` followed by `agentPrompt`.",
  }),
  agentPrompt: z.string().meta({
    description:
      "The agent's own prompt as written, which ends the system prompt; empty when it has none.",
  }),
  firstMessage: z.string().meta({
    description: 'The first message: the turn, with what woke the agent.',
  }),
});

export const RunBriefSchema: z.ZodType<RunBrief> = z.object({
  runId: z.string(),
  attempt: z.number().int(),
  layers: briefLayers,
  turn: z.string(),
  prompt: z.string(),
  createdAt: dateTime,
});

// Variables.
export const VariableSchema: z.ZodType<Variable> = z
  .object({
    name: z.string(),
    teamRunnersOnly: z.boolean().optional().meta({
      description:
        'Only shared runners receive it: a run that gets it waits for one rather than going to a personal runner.',
    }),
    fromRunner: z.boolean().optional().meta({
      description:
        'Taken from the runner: it has no value here, and the runner that takes the run provides it from its own configuration.',
    }),
    updatedAt: dateTime,
    updatedById: z.string().nullable(),
    updatedByName: z.string().nullable(),
  })
  .meta({ ref: 'AgentsVariable' });

export const VariableValueSchema: z.ZodType<VariableValue> = z.object({
  name: z.string(),
  value: z.string(),
});

export const VariableAuditSchema: z.ZodType<VariableAudit> = z.object({
  id: z.string(),
  at: dateTime,
  action: z.enum(VARIABLE_AUDIT_ACTIONS),
  names: z.array(z.string()),
  userId: z.string().nullable(),
  userName: z.string().nullable(),
  runId: z.string().nullable(),
  jobId: z.string().nullable(),
  runnerId: z.string().nullable(),
});

// Skills.
const skillObject = z.object({
  id: z.string(),
  slug: z.string().meta({
    description:
      "The skill's directory: its front matter's `name`, which renames it.",
  }),
  name: z
    .string()
    .meta({ description: "The front matter's `name`, the same as `slug`." }),
  description: z
    .string()
    .meta({ description: "The front matter's `description`." }),
  compatibility: z.string().nullable().meta({
    description:
      "The front matter's `compatibility`: what the skill needs of its environment.",
  }),
  metadata: z.record(z.string(), z.string()).meta({
    description:
      "The front matter's `metadata`, string keys and values an application may read to classify the skill; empty when it has none.",
  }),
  version: z.number().int().meta({
    description:
      "The current version and the skill's revision: a save names the version it was made against.",
  }),
  fileCount: z.number().int(),
  size: z
    .number()
    .int()
    .meta({ description: 'The bytes of SKILL.md and every file.' }),
  scriptCount: z.number().int().meta({
    description:
      'Files that are scripts (executable, or under `scripts/`); a Chat Agent never runs them.',
  }),
  scripts: z
    .array(z.string())
    .meta({ description: 'The paths of those scripts.' }),
  createdById: z.string().nullable(),
  updatedById: z.string().nullable().meta({
    description:
      'Who wrote the current version: null when the application did (a seed or a plugin).',
  }),
  createdAt: dateTime,
  updatedAt: dateTime,
  shipped: z
    .object({
      app: z.object({ id: z.string(), name: z.string() }),
      version: z.string().nullable().meta({
        description:
          'The application version whose content the skill last took; null when the application added it before declaring it.',
      }),
      modified: z.boolean().meta({
        description:
          'Whether someone changed or renamed it since, so it no longer updates with the application.',
      }),
      update: z
        .object({ version: z.string(), hash: z.string() })
        .nullable()
        .meta({
          description:
            'Newer content the application ships, to compare and take or dismiss by its hash.',
        }),
    })
    .nullable()
    .meta({
      description:
        'Set when an application ships this skill with its code; null for every other skill.',
    }),
});

const skillFile = z.object({
  path: z.string().meta({ description: "Relative to the skill's directory." }),
  hash: z
    .string()
    .meta({ description: 'SHA-256 of its bytes: where they are stored.' }),
  size: z.number().int(),
  executable: z.boolean(),
  content: z.string().nullable().meta({
    description: 'Its text; null for a binary file, which is downloaded.',
  }),
});

export const SkillSchema: z.ZodType<Skill> = skillObject;

const skillDetailObject = skillObject.extend({
  content: z.string().meta({
    description: 'SKILL.md as written: its front matter and body.',
  }),
  files: z.array(skillFile),
  attachments: z.array(
    z.object({
      scope: z.string(),
      scopeId: z.string(),
      name: z.string().nullable(),
      href: z.string().optional(),
    }),
  ),
});

export const SkillDetailSchema: z.ZodType<SkillDetail> = skillDetailObject;

export const SkillViewSchema: z.ZodType<SkillView> = skillDetailObject
  .extend({
    canEdit: z.boolean(),
    canDelete: z.boolean().meta({
      description:
        "Whether the caller may delete it: a manager of skills, unless the application's skill policy protects it.",
    }),
  })
  .meta({ ref: 'AgentsSkillView' });

const skillVersionObject = z.object({
  version: z.number().int(),
  name: z.string(),
  description: z.string(),
  note: z.string().nullable(),
  app: z.object({ name: z.string(), version: z.string() }).nullable().meta({
    description:
      'The application release this content came with; null for a version saved by people.',
  }),
  createdById: z.string().nullable(),
  createdByName: z.string().nullable(),
  createdAt: dateTime,
});

export const SkillShippedUpdateSchema: z.ZodType<SkillShippedUpdate> = z.object(
  {
    app: z.object({ id: z.string(), name: z.string() }),
    version: z.string(),
    hash: z.string(),
    name: z.string(),
    description: z.string(),
    content: z.string(),
    files: z.array(skillFile),
  },
);

export const SkillVersionSchema: z.ZodType<SkillVersion> = skillVersionObject;

export const SkillVersionDetailSchema: z.ZodType<SkillVersionDetail> =
  skillVersionObject.extend({
    content: z.string(),
    files: z.array(skillFile),
  });

export const SkillUploadSchema: z.ZodType<SkillUpload> = z.object({
  id: z.string().meta({
    description:
      "SHA-256 of the bytes: a save's `files[].hash`, or an import's `archive`.",
  }),
  size: z.number().int(),
  text: z.boolean().meta({ description: 'UTF-8 without NUL bytes.' }),
});

export const SkillArchiveQuery: z.ZodObject<
  {
    version: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
  },
  z.core.$strip
> = z.object({
  version: z.coerce.number().int().min(1).optional().meta({
    description: 'The version to export; the current one by default.',
  }),
}) satisfies z.ZodType<{ version?: number | undefined }>;

export const SkillFileQuery: z.ZodObject<
  {
    path: z.ZodString;
  },
  z.core.$strip
> = z.object({
  path: z
    .string()
    .min(1)
    .max(255)
    .meta({ description: "The file's path in the skill, such as `logo.png`." }),
}) satisfies z.ZodType<{ path: string }>;

export const SkillAttachmentsSchema: z.ZodType<{ skillIds: string[] }> =
  z.object({ skillIds: z.array(z.string()) });

// Runs.
const RunEffortReportSchema: z.ZodType<RunEffortReport> = z
  .object({
    effort: z.string().nullable().meta({
      description:
        'A tool-reported effort; null means the tool did not report the current value.',
    }),
    source: z.string().meta({
      description:
        'The tool response that supplied the value, never a request setting.',
    }),
    at: dateTime.meta({ description: 'When this reported value changed.' }),
  })
  .meta({ ref: 'AgentsRunEffortReport' });

export const RunExecutionSnapshotSchema: z.ZodType<RunExecutionSnapshot> = z
  .object({
    quota: QuotaReportSchema.optional(),
    selection: z
      .object({
        reason: z.enum(['preferredQueued', 'preferredUnavailable']),
        preferredTool: z.string(),
        preferredModel: z.string().nullable(),
        queueEnteredAt: dateTime,
        waitedSeconds: z.number(),
      })
      .optional(),
    attempt: z.number().int(),
    runnerId: z.string(),
    runnerName: z.string().nullable(),
    runnerOwnerUserId: z.string().nullable(),
    runnerOwnerName: z.string().nullable(),
    runnerTrust: z.enum(['team', 'ownerOnly']).nullable(),
    tool: z.string().nullable(),
    toolVersion: z.string().nullable(),
    modelService: z.string().nullable(),
    model: z.string().nullable(),
    actualModels: z.array(z.string()),
    effort: z.string().nullable(),
    effortReports: z.array(RunEffortReportSchema).optional(),
    actualEffortObservedAt: dateTime.optional(),
    actualEffort: z.string().nullable().optional(),
    actualEffortSource: z.string().nullable().optional(),
    actualEffortAt: dateTime.nullable().optional(),
    machineHidden: z.boolean().optional(),
    dispatchedAt: dateTime,
    finishedAt: dateTime.nullable(),
    failureReason: z.string().nullable(),
    failureSource: z.literal('sweeper').optional().meta({
      description:
        'The server reclaimed this pre-start attempt; absent on runner-reported failures.',
    }),
  })
  .meta({ ref: 'AgentsRunExecutionSnapshot' });
const runObject = z.object({
  id: z.string(),
  agentId: z.string(),
  agentType: z.enum(['online', 'runner']),
  executions: z.array(RunExecutionSnapshotSchema).optional(),
  runnerName: z.string().nullable().optional(),
  runnerOwnerUserId: z.string().nullable().optional(),
  runnerOwnerName: z.string().nullable().optional(),
  toolVersion: z.string().nullable().optional(),
  actualModels: z.array(z.string()).optional(),
  actualEffort: z.string().nullable().optional(),
  actualEffortSource: z.string().nullable().optional(),
  actualEffortAt: dateTime.nullable().optional(),
  machineHidden: z.boolean().optional(),
  runnerPinId: z
    .string()
    .nullable()
    .optional()
    .describe('The original Runner holding preserved quota work.'),
  sessionId: z
    .string()
    .nullable()
    .optional()
    .describe('The original tool session for strict continuation.'),
  runnerId: z.string().nullable().meta({
    description:
      'The runner holding it; `server:<instance>` for an online run held by an application instance.',
  }),
  tool: AgentToolSchema.nullable().meta({
    description:
      "A runner run's coding tool, the entry of the agent's list the runner took it with; null for an online run or before a claim.",
  }),
  modelService: z.string().nullable().meta({
    description:
      "An online run's model service, set when it is claimed; null for a runner run.",
  }),
  model: z.string().nullable().meta({
    description:
      "The model it works with; null for a runner tool's default, or before a claim.",
  }),
  effort: z.string().nullable().meta({
    description:
      "The entry's reasoning effort; null for the tool's or provider's default, or before a claim.",
  }),
  status: RunStatusSchema,
  priority: z.number().int(),
  attempt: z.number().int(),
  maxAttempts: z.number().int(),
  retryOfRunId: z.string().nullable(),
  freshSession: z.boolean().optional(),
  parentRunId: z.string().nullable().meta({
    description:
      'A consultation: the run whose agent asked this one a question (`ask_agent`); null for every other run.',
  }),
  subject: z.object({ kind: z.string(), id: z.string() }),
  threadScope: z.string(),
  actorUserId: z.string().meta({
    description:
      'The person the run acts as: their permissions bound it, and only their runners (or shared runners) take it.',
  }),
  commentRootRunId: z.string().nullable().optional().meta({
    description: 'Root of this comment run chain; null for independent events.',
  }),
  commentExecution: z.enum(['owner', 'requester']).nullable().optional(),
  commentOwnerKey: z.string().nullable().optional(),
  requestedByUserId: z.string().meta({
    description:
      'Who the chain of work the run belongs to started with; the actor when they started it themselves.',
  }),
  confirmedByUserId: z.string().nullable().meta({
    description:
      'Who confirmed the run request the run was queued from; null for work its actor started.',
  }),
  ownerUserId: z.string().nullable(),
  requires: z.array(RunnerFeatureSchema),
  acceptsInput: z.boolean(),
  availableAt: dateTime.nullable(),
  queueEnteredAt: dateTime.nullable().optional(),
  leaseExpiresAt: dateTime.nullable(),
  dispatchedAt: dateTime.nullable(),
  startedAt: dateTime.nullable(),
  finishedAt: dateTime.nullable(),
  lastActivityAt: dateTime.nullable(),
  cancelRequestedAt: dateTime.nullable(),
  cancelledById: z.string().nullable(),
  failureReason: FailureReasonSchema.nullable(),
  failureDetail: z.string().nullable(),
  failureParams: z.record(z.string(), z.unknown()).nullable().optional(),
  summary: z.string().nullable(),
  createdAt: dateTime,
  updatedAt: dateTime,
});

export const RunSchema: z.ZodType<Run> = runObject.meta({ ref: 'AgentsRun' });

export const RunDetailSchema: z.ZodType<RunDetail> = runObject.extend({
  confirmedByName: z.string().optional().meta({
    description:
      'The person who confirmed personal runner access for this comment chain.',
  }),
  actorName: z
    .string()
    .optional()
    .meta({ description: 'The name of the execution identity.' }),
  requestedByName: z.string().optional().meta({
    description:
      'The name of the user associated with the chain origin; input actors identify individual triggers.',
  }),
  retriedRunId: z.string().nullable().optional(),
  inputs: z.array(
    z.object({
      id: z.string(),
      type: z.enum(RUN_INPUT_TYPES),
      actor: z.object({
        kind: z.enum(ACTOR_KINDS),
        id: z.string(),
        name: z.string(),
      }),
      text: z.string(),
      payload: z.unknown(),
      createdAt: dateTime,
      deliveredAt: dateTime.nullable(),
      handledAt: dateTime.nullable(),
    }),
  ),
  repos: z.array(
    z.object({
      url: z.string(),
      branch: z.string(),
      pushed: z.boolean(),
      headSha: z.string().nullable(),
      failure: z
        .object({ reason: z.string(), message: z.string() })
        .nullable()
        .meta({
          description:
            'Why the runner could not push the repository at the end of the run; null when it pushed or did not try.',
        }),
      updatedAt: dateTime,
    }),
  ),
  usage: z.array(
    z.object({
      tool: z.string(),
      model: z.string().nullable(),
      inputTokens: z.number(),
      outputTokens: z.number(),
      cacheReadTokens: z.number(),
      cacheWriteTokens: z.number(),
      reasoningTokens: z.number(),
    }),
  ),
  children: z
    .array(
      z.object({
        id: z.string(),
        agentId: z.string(),
        agentName: z.string().nullable(),
        status: RunStatusSchema,
        failureReason: FailureReasonSchema.nullable(),
        summary: z.string().nullable().meta({ description: 'Its answer.' }),
        createdAt: dateTime,
        finishedAt: dateTime.nullable(),
      }),
    )
    .meta({
      description:
        'The consultations it made (`ask_agent`), oldest first: each a run of its own, with its own usage.',
    }),
});

export const RunEventItemSchema: z.ZodType<RunEvent> = RunEventSchema;

/** The `meta` of a page read after a `seq`: the highest `seq` returned, and a token for the next page. */
export const SeqPageMetaSchema: z.ZodType<{
  lastSeq: number;
  nextAfter?: number;
  nextPageToken?: string | undefined;
}> = z
  .object({
    nextAfter: z
      .number()
      .int()
      .optional()
      .describe(
        'Continue an incomplete forward page with after=nextAfter; lastSeq is the current conversation watermark.',
      ),
    lastSeq: z.number().int().meta({
      description:
        'The current conversation sequence watermark; when nextAfter is present, drain further pages first.',
    }),
    nextPageToken: z.string().optional(),
  })
  .meta({ ref: 'AgentsSeqPageMeta' });

/** The `meta` of a list read a page at a time: a token for the next page, absent on the last one. */
export const ChatAgentsMetaSchema: z.ZodType<{
  total: number;
  chatAgentsAvailable: boolean;
}> = z
  .object({
    total: z.number().int(),
    chatAgentsAvailable: z
      .boolean()
      .describe(
        "Whether the caller can start a Chat Agent conversation now: a chat model is configured and at least one Chat Agent is usable by them. The chat panel offers Chat Agent conversations only then; they are created with `agentId: 'online'`.",
      ),
  })
  .meta({ ref: 'AgentsChatAgentsMeta' });

export const PageTokenMetaSchema: z.ZodType<{
  nextPageToken?: string | undefined;
}> = z
  .object({ nextPageToken: z.string().optional() })
  .meta({ ref: 'AgentsPageTokenMeta' });

// Usage and prices.
const costs = z.record(z.string(), z.number()).nullable().meta({
  description: 'Estimated cost per currency; null when no price applies.',
});

const usageRow = z.object({
  key: z.string(),
  name: z.string().nullable(),
  runs: z.number().int(),
  durationMs: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  cacheReadTokens: z.number(),
  cacheWriteTokens: z.number(),
  reasoningTokens: z.number(),
  cost: costs,
  pricedRuns: z.number().int(),
});

export const UsageReportSchema: z.ZodType<UsageReport> = z.object({
  from: z.string().meta({ format: 'date' }),
  to: z.string().meta({ format: 'date' }),
  groupBy: z.enum(USAGE_GROUP_BYS),
  rows: z.array(usageRow),
  totals: usageRow,
  daily: z.array(
    z.object({
      day: z.string().meta({ format: 'date' }),
      inputTokens: z.number(),
      outputTokens: z.number(),
      cacheReadTokens: z.number(),
      cacheWriteTokens: z.number(),
      cost: costs,
      series: z
        .array(
          z.object({
            key: z.string(),
            inputTokens: z.number(),
            outputTokens: z.number(),
            cacheReadTokens: z.number(),
            cacheWriteTokens: z.number(),
            cost: costs,
          }),
        )
        .optional(),
    }),
  ),
  unpricedModels: z.array(z.string()),
});

const modelUsageRow = z.object({
  purpose: z.enum(['embedding', 'rerank', 'text']),
  source: z.string(),
  modelService: z.string(),
  model: z.string(),
  calls: z.number().int(),
  units: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  cost: costs,
});

export const ModelUsageReportSchema: z.ZodType<ModelUsageReport> = z.object({
  from: z.string().meta({ format: 'date' }),
  to: z.string().meta({ format: 'date' }),
  rows: z.array(modelUsageRow).meta({
    description:
      "The application's own model calls (embedding, reranking, utility texts) by purpose, caller and model.",
  }),
  daily: z
    .array(
      z.object({
        day: z.string().meta({ format: 'date' }),
        calls: z.number().int(),
        inputTokens: z.number(),
        outputTokens: z.number(),
        cost: costs,
      }),
    )
    .meta({ description: '`rows` day by day, every day of the range.' }),
  legacyChat: z.array(modelUsageRow).meta({
    description:
      'Chat Agent turns recorded before turns became runs, by caller and model; they name no agent, person or conversation.',
  }),
});

const price = z.object({
  id: z.string(),
  tool: z.string(),
  modelService: z.string().nullable(),
  model: z.string(),
  inputPerM: z.number(),
  outputPerM: z.number(),
  cacheReadPerM: z.number(),
  cacheWritePerM: z.number(),
  currency: z.string(),
  note: z.string().nullable(),
  updatedAt: z.string(),
});

export const PricesSchema: z.ZodType<PricesAnswer> = z.object({
  items: z.array(price),
  subscriptions: z.array(z.string()),
  seen: z.array(z.object({ tool: z.string(), model: z.string() })),
  online: z
    .array(
      z.object({
        modelService: z.string(),
        serviceTitle: z.string().nullable(),
        serviceStatus: z.enum(['enabled', 'disabled', 'deleted']),
        model: z.string(),
        kind: z.enum(['chat', 'embedding', 'rerank']),
      }),
    )
    .meta({
      description:
        "The model services' models that can be priced: each one a service offers (enabled or not), and each one used or priced at a service that no longer offers it or is gone.",
    }),
  revision: z.string().meta({
    description:
      "The table's version: pass it back in `PUT` to replace the table only while nobody else changed it.",
  }),
});

// Model services.
const modelKind = z.enum(MODEL_KINDS as [ModelKind, ...ModelKind[]]);

const modelOption = z.object({
  value: z.string(),
  label: z.string(),
  agent: z
    .object({
      id: z.string(),
      description: z.string().nullable(),
      effort: z.string().nullable(),
      webSearch: z.boolean(),
    })
    .optional()
    .meta({
      description:
        'With `chatAgents`, the Chat Agent the model stands for; `label` is then its name.',
    }),
  kind: modelKind,
  dimensions: z.number().int().nullable(),
  capabilities: z.object({
    webSearch: z.boolean(),
    imageMediaTypes: z.array(z.string()).optional().meta({
      description:
        'Code-owned native image MIME types for the selected Provider, endpoint, and model.',
    }),
  }),
});

export const ModelCatalogServiceSchema: z.ZodType<ModelService> = z.object({
  name: z.string(),
  title: z.string(),
  provider: z.string(),
  models: z.array(modelOption),
});

const modelCheckFailure: z.ZodType<ModelCheckFailure> = z
  .object({
    reason: z.enum(MODEL_CHECK_REASONS),
    status: z.number().int().optional().meta({
      description: 'For `httpStatus`: the status the provider answered with.',
    }),
    provider: z.string().optional().meta({
      description:
        'For `providerUnavailable` and `kindUnsupported`: the provider.',
    }),
    size: z.number().int().optional().meta({
      description: 'For `wrongDimensions`: the size of the vectors answered.',
    }),
    dimensions: z.number().int().optional().meta({
      description: 'For `wrongDimensions`: the size asked for.',
    }),
  })
  .meta({
    description:
      'Why it failed, when the provider gave no words of its own; absent when `message` is the provider’s.',
  });

const connectionFailure = z.enum(['auth', 'network']).meta({
  description:
    "Why the request failed, when known: `auth`, the provider refused the API key; `network`, the application's server got no answer from the provider.",
});

export const ModelCheckSchema: z.ZodType<ModelCheck> = z
  .object({
    ok: z.boolean(),
    message: z.string().nullable(),
    failure: modelCheckFailure.optional(),
    looksLike: modelKind.nullable().optional().meta({
      description:
        'When the model did not answer as the kind it was checked as but did as another kind its provider serves, that kind.',
    }),
    reason: connectionFailure.optional(),
  })
  .meta({ ref: 'AgentsModelCheck' });

const modelRef = z.object({ modelService: z.string(), model: z.string() });

export const DefaultModelsSchema: z.ZodType<DefaultModels> = z
  .object({
    chat: modelRef.nullable().meta({
      description: 'The default chat model as set; null when none is.',
    }),
    effectiveChat: modelRef
      .extend({ serviceTitle: z.string(), modelLabel: z.string() })
      .nullable()
      .meta({
        description:
          'The chat model a chat that names no model answers with now (a new chat starts with its Chat Agent): the one set while an enabled service offers it, else the first chat model offered; null when none is.',
      }),
  })
  .meta({ ref: 'AgentsDefaultModels' });

export const ModelProviderSchema: z.ZodType<ModelProviderOption> = z
  .object({
    name: z.string().meta({
      description: 'Its type, stored on each service that uses it.',
    }),
    title: z.string(),
    defaultBaseUrl: z.string().nullable().meta({
      description:
        'The base URL it calls when a service sets none; null when a service must set one.',
    }),
    keyRequired: z
      .boolean()
      .meta({ description: 'Whether it answers nothing without an API key.' }),
    kinds: z
      .array(z.enum(['chat', 'embedding', 'rerank']))
      .meta({ description: 'The kinds of model it serves.' }),
  })
  .meta({ ref: 'AgentsModelProvider' });

export const ModelServiceViewSchema: z.ZodType<ModelServiceView> = z
  .object({
    name: z.string(),
    title: z.string(),
    provider: z.string().meta({
      description:
        'The provider type: a built-in one or one another plugin registered (`GET /api/agents/modelProviders`).',
    }),
    baseUrl: z.string().nullable(),
    apiKeySet: z.boolean().meta({
      description: 'Whether a key is stored; the key itself is never answered.',
    }),
    enabled: z.boolean(),
    models: z.array(modelOption),
  })
  .meta({ ref: 'AgentsModelService' });

export const ModelServiceSavedSchema: z.ZodType<ModelServiceSaved> = z
  .intersection(
    ModelServiceViewSchema,
    z.object({
      chatAgents: z
        .object({
          status: z.enum(['done', 'forbidden', 'serviceOff']).meta({
            description:
              '`done` when agents were added; `forbidden` adds none without `agents.agents` manage, `serviceOff` none for a service saved off.',
          }),
          added: z.array(z.string()).meta({
            description: 'The models a Chat Agent was added for.',
          }),
          existing: z.array(z.string()).meta({
            description:
              'The models that had a Chat Agent already, enabled or disabled: left as they are.',
          }),
          failed: z
            .array(
              z.object({
                model: z.string(),
                reason: z.string().nullable(),
                message: z.string(),
              }),
            )
            .meta({
              description:
                'The models whose agent could not be added, and why.',
            }),
        })
        .optional()
        .meta({
          description:
            'What saving did about Chat Agents, when asked with `addChatAgents`.',
        }),
    }),
  )
  .meta({ ref: 'AgentsModelServiceSaved' });

export const ProviderModelsSchema: z.ZodType<ProviderModels> =
  z.discriminatedUnion('ok', [
    z.object({
      ok: z.literal(true),
      items: z.array(
        z.object({
          id: z.string(),
          kind: z.enum(['chat', 'embedding', 'rerank']).meta({
            description:
              'The kind its id suggests: `rerank` or `embedding` when the id names it, else `chat`.',
          }),
        }),
      ),
    }),
    z.object({
      ok: z.literal(false),
      message: z.string(),
      failure: modelCheckFailure.optional(),
      reason: connectionFailure.optional(),
    }),
  ]);

// Conversations.
export const ConversationNeedsYouSchema: z.ZodType<ConversationNeedsYou> = z
  .object({
    reason: z.enum(CONVERSATION_NEEDS_YOU),
    seq: z.number().int(),
    text: z.string().nullable(),
  })
  .meta({ ref: 'AgentsConversationNeedsYou' });

export const ConversationAttentionSchema: z.ZodType<ConversationAttentionCounts> =
  z
    .object({
      unread: z.number().int().meta({
        description: 'Open conversations with messages the owner has not read.',
      }),
      needsYou: z
        .number()
        .int()
        .meta({ description: 'Open conversations that need the owner.' }),
    })
    .meta({ ref: 'AgentsConversationAttention' });

const tokenCount = z.number().int().nonnegative();
export const ConversationUsageSchema: z.ZodType<ConversationUsage> = z
  .object({
    inputTokens: tokenCount.meta({
      description: 'Input tokens over every run, besides cached ones.',
    }),
    cacheReadTokens: tokenCount.meta({
      description: 'Input tokens read from the cache over every run.',
    }),
    cacheWriteTokens: tokenCount.optional().meta({
      description: 'Input tokens written to the cache over every run.',
    }),
    outputTokens: tokenCount.meta({
      description: 'Output tokens over every run.',
    }),
    runs: tokenCount.meta({ description: 'Runs that reported tokens.' }),
    context: z
      .object({
        used: tokenCount.meta({
          description:
            'Tokens the context held after the latest run that said.',
        }),
        size: tokenCount.meta({ description: "The model's context window." }),
      })
      .nullable()
      .meta({
        description:
          "How full the context window was, when the run's coding tool reports it; null otherwise.",
      }),
    costUsd: z.number().nonnegative().nullable().meta({
      description:
        'Estimated cost at the current USD model prices, including subscriptions; null when no usage is priced in USD.',
    }),
  })
  .meta({ ref: 'AgentsConversationUsage' });

export const ConversationLinkSchema: z.ZodType<ConversationLink> = z
  .object({
    id: z.string(),
    conversationId: z.string(),
    kind: z.string(),
    title: z
      .union([I18nTextSchema, z.record(z.string(), z.string())])
      .optional(),
    targetId: z.string(),
    origin: z.enum(CONVERSATION_LINK_ORIGINS),
    createdAt: dateTime,
    view: z
      .object({
        key: z.string().nullable(),
        title: z.string(),
        targetUpdatedAt: dateTime.optional(),
        status: z.string().nullable(),
        url: z.string().nullable(),
      })
      .nullable()
      .meta({
        description:
          'How the application shows the target to the caller; null when its kind cannot resolve it, or the caller may no longer see it.',
      }),
  })
  .meta({ ref: 'AgentsConversationLink' });

export const ConversationLinkParams: z.ZodObject<
  {
    conversationId: z.ZodString;
    linkId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  conversationId: id.describe('The conversation identifier.'),
  linkId: id.describe('The link identifier.'),
}) satisfies z.ZodType<{
  conversationId: string;
  linkId: string;
}>;

const conversationAgent = z.object({
  id: z.string(),
  name: z.string().nullable(),
  nameText: I18nTextSchema.nullable(),
  avatar: z.string().nullable(),
  archived: z.boolean(),
  model: z
    .string()
    .optional()
    .describe(
      'Its whole model id, shown beside its name: with the provider for OpenCode and Pi ("example-provider/qwen3.8-flash"), and for a model the catalog does not know.',
    ),
  shortName: z
    .string()
    .optional()
    .describe(
      'Its name without its tool, for a narrow place; OpenCode and Pi only.',
    ),
  modelTitle: z
    .string()
    .optional()
    .describe(
      'Its tool and whole model id, shown on hover in a narrow place; OpenCode and Pi only.',
    ),
});

const availability = z.object({
  online: z.boolean(),
  reason: z.enum(OFFLINE_REASONS).nullable(),
  onlineRunners: z.number().int(),
});

const conversationSummaryObject = z.object({
  links: z.array(ConversationLinkSchema).optional(),
  projectId: z.string().nullable().optional(),
  execution: z
    .object({
      status: z.enum(['running', 'idle']),
      outcome: z.enum(['completed', 'cancelled', 'failed']).optional(),
      requiresEffectReview: z.boolean().optional(),
      waitingApproval: z.boolean().optional(),
      interrupted: z.boolean().optional(),
      messageId: z.string().optional(),
      revision: z.number().int().nonnegative().optional(),
    })
    .optional(),
  id: z.string(),
  title: z.string().nullable(),
  titleSource: z.enum(TITLE_SOURCES),
  category: z.literal('chat'),
  showInChatList: z.boolean(),
  source: z.string(),
  mode: z.enum(['online', 'runner']),
  agent: conversationAgent,
  fallbackFrom: conversationAgent.nullable(),
  read: z.boolean(),
  lastMessageAt: dateTime,
  archivedAt: dateTime.nullable(),
  createdAt: dateTime,
  updatedAt: dateTime,
  run: z
    .object({
      id: z.string(),
      status: RunStatusSchema,
      acceptsInput: z.boolean(),
    })
    .nullable(),
  runner: z
    .object({
      id: z.string(),
      name: z.string().nullable(),
      status: z.enum(['online', 'offline', 'revoked', 'missing']).meta({
        description:
          'online takes the conversation now; offline and revoked keep its runs waiting until the runner is back or the owner switches runner; missing is a deleted runner.',
      }),
    })
    .nullable()
    .optional()
    .meta({
      description:
        'The runner the conversation is bound to: the first that took a run on it, which alone takes the next ones. Null until then, and after switchRunner.',
    }),
  lastSeq: z.number().int().meta({ description: 'The highest message seq.' }),
  seenSeq: z
    .number()
    .int()
    .optional()
    .meta({ description: 'How far the owner has seen it (markSeen).' }),
  needsYou: ConversationNeedsYouSchema.nullable().optional().meta({
    description:
      'What waits for the owner: a reply or failure until they see it, a question until they write.',
  }),
});

export const ConversationSummarySchema: z.ZodType<ConversationSummary> =
  conversationSummaryObject.meta({ ref: 'AgentsConversationSummary' });

const conversationDetailObject = conversationSummaryObject.extend({
  snapshot: z
    .object({ cutoffSeq: z.number().int(), snapshotAt: z.string() })
    .optional(),
  effort: z.string().nullable().optional(),
  availability,
  canFallback: z.boolean(),
  canRestore: z.boolean(),
});

export const ConversationDetailSchema: z.ZodType<ConversationDetail> =
  conversationDetailObject.meta({ ref: 'AgentsConversation' });

const pageContextRef = z.object({ kind: z.string(), id: z.string() });
const resolvedPageContextItem = pageContextRef.extend({
  title: z.string(),
  key: z.string().nullable(),
  url: z.string().nullable(),
});

const notice = z.discriminatedUnion('code', [
  z.object({
    code: z.literal('switchedAgent'),
    agentId: z.string(),
    fromAgentId: z.string(),
  }),
  z.object({
    code: z.literal('switchedToDefault'),
    agentId: z.string(),
    fromAgentId: z.string(),
  }),
  z.object({
    code: z.literal('switchedToOnline'),
    agentId: z.string(),
    fromAgentId: z.string(),
  }),
  z.object({
    code: z.literal('onlineFallbackUnavailable'),
    fromAgentId: z.string(),
    reason: z.enum(OFFLINE_REASONS),
  }),
  z.object({
    code: z.literal('switchedBack'),
    agentId: z.string(),
    fromAgentId: z.string(),
  }),
  z.object({
    code: z.literal('runFailed'),
    runId: z.string(),
    reason: FailureReasonSchema.nullable(),
  }),
  z.object({ code: z.literal('runCancelled'), runId: z.string() }),
  z.object({
    code: z.literal('news'),
    type: z.string(),
    title: z.string(),
    params: z.record(z.string(), z.string()).optional(),
  }),
  z.object({
    code: z.literal('consultation'),
    identitySnapshot: z.boolean().optional(),
    callId: z.string(),
    runId: z.string().nullable(),
    agentId: z.string().nullable(),
    agentName: z.string(),
    question: z.string(),
    state: z.enum(CONSULTATION_STATES),
    answer: z.string(),
    error: z.string().nullable(),
    usage: z
      .object({ inputTokens: z.number(), outputTokens: z.number() })
      .nullable(),
  }),
]);

/** A file sent with a message, or an upload not sent yet. */
export const MessageAttachmentSchema: z.ZodType<MessageAttachment> = z
  .object({
    id: z.string().meta({ description: 'The file id, for the content route.' }),
    filename: z.string(),
    ext: z
      .string()
      .meta({ description: 'Lower case, without the dot; empty when none.' }),
    mimeType: z.string().meta({ description: 'As the uploader declared it.' }),
    size: z.number().int().meta({ description: 'In bytes.' }),
    contentUrl: z.string().meta({
      description:
        'The content route, with the base path: a safe image inline, anything else as a download.',
    }),
    downloadUrl: z
      .string()
      .meta({ description: 'The content route, always as a download.' }),
    previewable: z
      .boolean()
      .meta({ description: 'A safe raster image the browser may show.' }),
  })
  .meta({ ref: 'AgentsMessageAttachment' });

/** `GET …/chatAttachments/{attachmentId}/content`: `download=true` saves the file rather than showing it. */
export const ChatAttachmentContentQuery: z.ZodType<{ download: boolean }> =
  z.object({
    download: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true')
      .meta({ description: '`true` to save the file rather than show it.' }),
  });

export const ChatAttachmentParams: z.ZodObject<
  {
    attachmentId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  attachmentId: id.describe('The attachment identifier.'),
}) satisfies z.ZodType<{ attachmentId: string }>;

const messageObject = z.object({
  id: z.string(),
  conversationId: z.string(),
  seq: z.number().int(),
  role: z.enum(MESSAGE_ROLES),
  content: z.object({ type: z.literal('text'), content: z.string() }),
  toolCalls: z.array(z.unknown()).nullable(),
  attachments: z.array(MessageAttachmentSchema).nullable(),
  workContext: z
    .object({
      route: z.string(),
      items: z.array(resolvedPageContextItem),
      filter: z
        .object({
          page: z.string(),
          params: z.record(z.string(), z.string()),
          label: z.string().optional(),
        })
        .optional(),
      selection: z
        .object({
          text: z.string(),
          source: resolvedPageContextItem.optional(),
        })
        .optional(),
      dropped: z.number().int(),
    })
    .nullable(),
  metadata: z.object({
    inputId: z.string().optional(),
    queued: z.boolean().optional(),
    pickedUp: z.boolean().optional(),
    withdrawn: z.boolean().optional(),
    agentId: z.string().optional(),
    runEventSeq: z.number().int().optional(),
    notice: notice.optional(),
    onlineFallbackResolved: z.boolean().optional(),
    clientId: z.string().optional(),
    streaming: z.boolean().optional(),
    interrupted: z.boolean().optional(),
  }),
  runId: z.string().nullable(),
  createdAt: dateTime,
});

export const ConversationMessageSchema: z.ZodType<ConversationMessage> =
  messageObject.meta({ ref: 'AgentsConversationMessage' });

export const SendMessageResultSchema: z.ZodType<SendMessageResult> = z
  .object({
    message: messageObject,
    run: z
      .object({
        id: z.string(),
        outcome: z.enum(['created', 'merged', 'appended']),
      })
      .nullable(),
    conversation: conversationDetailObject,
  })
  .meta({ ref: 'AgentsSendMessageResult' });

/** A runtime a person may choose for a conversation (`runnerId`). */
export const ConversationRunnerChoiceSchema: z.ZodType<ConversationRunner> = z
  .object({
    id: z.string(),
    name: z.string().nullable(),
    status: z.enum(['online', 'offline', 'revoked', 'missing']),
    trust: z.enum(['team', 'personal']).optional().meta({
      description:
        "`team`: shared with the team; `personal`: the caller's own runtime.",
    }),
  })
  .meta({ ref: 'AgentsConversationRunnerChoice' });

export const ChatAgentSchema: z.ZodType<ChatAgent> = z.object({
  efforts: z.array(z.string()).optional(),
  effort: z.string().nullable().optional(),
  runnerNames: z
    .array(z.string())
    .describe('Eligible runtime display names visible to this caller.'),
  runners: z
    .array(ConversationRunnerChoiceSchema)
    .optional()
    .describe(
      "A Coding Agent's online runtimes the caller may start a conversation on; the first message binds to one with `runnerId`.",
    ),
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  nameText: I18nTextSchema.nullable(),
  descriptionText: I18nTextSchema.nullable(),
  avatar: z.string().nullable(),
  mode: z
    .enum(['online', 'runner'])
    .describe(
      "`online` for a Chat Agent, answering through a model service; `runner` for a Coding Agent. A chat-panel conversation with a Chat Agent is created with `agentId: 'online'` and its `chatModel` as `selectedModel`.",
    ),
  chatModel: z
    .object({ modelService: z.string(), model: z.string() })
    .optional()
    .describe("A Chat Agent's model service and model."),
  isSystemDefault: z
    .boolean()
    .describe(
      'The team default: the one set, else the first Chat Agent; a default saved as `online` reads as the first Chat Agent.',
    ),
  isMyDefault: z
    .boolean()
    .describe(
      "The caller's own default; one saved as `online` reads as the first Chat Agent.",
    ),
  quota: z.array(QuotaLocationSchema).optional(),
  availability,
  personalOnly: z.boolean().meta({
    description: 'Only personal runners have it.',
  }),
  model: z
    .string()
    .optional()
    .describe(
      'Its whole model id, shown beside its name: with the provider for OpenCode and Pi ("example-provider/qwen3.8-flash"), and for a model the catalog does not know.',
    ),
  shortName: z
    .string()
    .optional()
    .describe(
      'Its name without its tool, for a narrow place; OpenCode and Pi only.',
    ),
  modelTitle: z
    .string()
    .optional()
    .describe(
      'Its tool and whole model id, shown on hover in a narrow place; OpenCode and Pi only.',
    ),
});

export const ChatDefaultAgentSchema: z.ZodType<ChatPreferences> = z.object({
  defaultAgentId: z.string().nullable(),
  runnerPreference: z.enum(RUNNER_PREFERENCES).meta({
    description:
      'Which kind of runner runs queued from now on go to first: auto (whichever fits and asks first), personal (their own runners) or team (shared runners). The other kind takes a run about a second later when the preferred kind cannot.',
  }),
  effort: z.string().nullable().meta({
    description:
      'The reasoning effort conversations they start take when they choose none, where the agent’s tool offers it; null: each agent’s default.',
  }),
});

export const ChatSettingsSchema: z.ZodType<ChatSettings> = z.object({
  defaultAgentId: z.string().nullable().meta({
    description:
      'The agent new conversations go to when a person has no default of their own.',
  }),
});

// A runner's working directories, as it last reported them.
export const RunnerWorkspaceSchema: z.ZodType<RunnerWorkspace> = z.object({
  subjectKey: z.string().optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  decision: WorkspaceDecisionSchema.optional(),
  cleanup: WorkspaceCleanupResultSchema.optional(),
  runId: z
    .string()
    .optional()
    .meta({ description: 'The last run that worked in it.' }),
  workDir: z.string().meta({ description: 'Where it is on the runner.' }),
  unpushed: z.boolean().meta({
    description:
      "It holds changes not committed, or commits the remote task branch lacks; never removed on the application's word.",
  }),
  lastUsedAt: z.string(),
  subjectKind: z.string().nullable(),
  subjectId: z.string().nullable(),
  settled: z.boolean().nullable().meta({
    description:
      "Its subject's work is over (true), goes on (false), or cannot be told (null).",
  }),
});

const RunnerWorkspaceUsageSchema = z
  .object({
    disk: z
      .object({
        freeBytes: z.number().int(),
        totalBytes: z.number().int(),
        minFreeBytes: z.number().int().nullable().meta({
          description:
            "What the runner's owner keeps free; below it, the runner removes directories that may go. Null for nothing.",
        }),
      })
      .nullable()
      .meta({
        description:
          "The disk holding the runner's working directories; null when it did not say.",
      }),
    intervalMs: z.number().int().positive().optional(),
    totalBytes: z
      .number()
      .nonnegative()
      .optional()
      .describe('Sum of measured directory sizes in bytes.'),
    sizeUnknownCount: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .describe('Directories without a measured size.'),
    counts: z
      .object({
        all: z.number().int(),
        active: z.number().int(),
        retained: z.number().int(),
        ended: z.number().int(),
      })
      .optional(),
    count: z.number().int(),
    unpushedCount: z.number().int(),
    measuredAt: dateTime.nullable(),
    diskMeasuredAt: dateTime.optional(),
    workspaces: z.array(RunnerWorkspaceSchema).meta({
      description:
        "This application's, most recently used first; empty for a caller who may not see the runner's machine.",
    }),
  })
  .meta({ ref: 'AgentsRunnerWorkspaceUsage' });

// Runners, as people manage them.
const runnerObject = z.object({
  id: z.string(),
  name: z.string(),
  hostname: z.string(),
  os: z.string(),
  arch: z.string(),
  version: z.string(),
  product: z.string().nullable().meta({
    description:
      'The product it runs as and updates itself to (`nocobase-runner`, or a CLI that carries the runner); null when it reported none.',
  }),
  quotaLimits: RunnerQuotaLimitsSchema.nullable().optional(),
  protocolVersion: z.number().int(),
  features: z.array(RunnerFeatureSchema),
  tools: z.array(ToolInfoSchema),
  enabledTools: z.array(AgentToolSchema).nullable(),
  trust: z.enum(RUNNER_TRUST),
  ownerUserId: z.string().nullable(),
  ownerName: z.string().nullable(),
  status: z.enum(RUNNER_STATUSES),
  slots: z.number().int(),
  toolSlots: ToolSlotsSchema.nullable().meta({
    description:
      'How many runs of each coding tool it may hold at once, beside `slots`; null, or a tool left out, for no limit of its own.',
  }),
  reportedSlots: z.number().int().nonnegative().optional(),
  capacitySource: z.enum(['online', 'legacyLocal']).optional(),
  capacityReportedAt: z.iso.datetime().optional(),
  draining: z.enum(['updatePending', 'pruning', 'diskLow']).optional().meta({
    description:
      'Why the runner temporarily accepts no new work, regardless of available slots.',
  }),
  globalFree: z.number().nonnegative().optional().meta({
    description:
      'Free slots from the latest heartbeat; updated runners report this application only. Absent before a heartbeat.',
  }),
  toolLoad: z.partialRecord(AgentToolSchema, ToolLoadSchema).nullable().meta({
    description:
      'Actual tool capacity and free slots from the latest heartbeat; updated runners report this application only.',
  }),
  acceptJobs: z.boolean(),
  policy: RunnerPolicySchema.nullable(),
  variables: z.array(z.string()).nullable().optional().meta({
    description:
      'The names of the variables it provides to runs that take them from the runner, as it last reported them; null when it reported none. Names only.',
  }),
  quotaRevision: z
    .number()
    .int()
    .describe('The server quota-state revision; clearing does not require it.'),
  quotaUsage: z
    .array(
      z.object({
        tool: AgentToolSchema.describe(
          'The coding tool whose quota was observed.',
        ),
        window: z
          .string()
          .describe('The tool-reported usage window identifier.'),
        scope: z
          .enum(['tool', 'provider', 'model'])
          .describe('The affected quota scope.'),
        target: z
          .string()
          .describe('Provider or model identifier; empty for the whole tool.'),
        usedPercent: z
          .number()
          .optional()
          .describe('Observed usage percentage, when the tool reports it.'),
        resetsAt: z
          .string()
          .nullable()
          .describe(
            'Known reset instant; null when the reset time is unknown.',
          ),
        observedAt: z
          .string()
          .describe('When the usage snapshot was accepted.'),
        exhausted: z
          .boolean()
          .optional()
          .describe('Whether the observed window was exhausted.'),
      }),
    )
    .nullable()
    .optional()
    .describe(
      'Throttled usage snapshots, persisted at five-point changes or state transitions.',
    ),
  unavailableModels: z
    .array(
      z.object({
        tool: AgentToolSchema.describe(
          'The coding tool whose quota was observed.',
        ),
        model: z
          .string()
          .describe('Affected model or provider; empty for a tool-wide mark.'),
        at: z.string().describe('When the unavailable mark was observed.'),
        reported: z
          .array(z.string())
          .describe('Models reported by the tool when the mark was recorded.'),
        reason: z
          .enum(['modelUnavailable', 'toolQuota'])
          .optional()
          .describe('The reason this scope cannot accept work.'),
        scope: z
          .enum(['tool', 'provider', 'model'])
          .optional()
          .describe('The marked scope; legacy marks target one model.'),
        window: z.string().optional().describe('The exhausted usage window.'),
        resetsAt: z
          .string()
          .nullable()
          .optional()
          .describe(
            'Automatic recovery instant; absent or null means unknown.',
          ),
      }),
    )
    .nullable()
    .optional(),
  workspaceUsage: RunnerWorkspaceUsageSchema.nullable().optional().meta({
    description:
      'The working directories it keeps for this application and the free space on the disk holding them, as it last reported them; null or absent before it reports.',
  }),
  lastSeenAt: dateTime.nullable(),
  createdAt: dateTime,
  updatedAt: dateTime,
});

export const RunnerSchema: z.ZodType<Omit<Runner, 'quotaRevision'>> =
  runnerObject.omit({ quotaRevision: true }).meta({
    ref: 'AgentsRunner',
  });

const runnerSummaryObject = runnerObject
  .omit({ quotaRevision: true })
  .extend({
    hostname: z.string().nullable().meta({
      description:
        'The host name it reported; null for a caller who may not manage it.',
    }),
    tools: z.array(ToolInfoSchema).meta({
      description:
        'The coding tools it reported; `path` only for a caller who may manage it.',
    }),
    activeRuns: z.number().int(),
    activeJobs: z.number().int(),
    activeByTool: z.partialRecord(AgentToolSchema, z.number().int()).meta({
      description:
        'The runs it holds now by the coding tool each runs with; a tool it runs nothing of is left out.',
    }),
    takes: z.array(z.object({ id: z.string(), name: z.string() })),
    canSeeMachine: z.boolean().optional(),
    canManage: z.boolean(),
    canManageTools: z.boolean().optional(),
    canChangeTrust: z.boolean(),
    canRevoke: z.boolean(),
    canClearQuota: z.boolean().describe('The viewer may clear a quota mark.'),
    recentRunsCount: z
      .number()
      .int()
      .nonnegative()
      .describe(
        'Exact number of runs assigned to this runner, shown by the Runs tab.',
      ),
    updateVersion: z.string().nullable(),
    requiredProtocol: z.object({
      min: z.number().int(),
      max: z.number().int(),
    }),
    offersJobs: z.boolean().meta({
      description:
        'The application gives runners jobs (it registered job kinds); otherwise `acceptJobs` has no effect.',
    }),
  })
  .meta({ ref: 'AgentsRunnerSummary' });

export const RunnerSummarySchema: z.ZodType<RunnerSummary> =
  runnerSummaryObject;
export const RunnerListItemSchema: z.ZodType<RunnerListItem> =
  runnerSummaryObject
    .pick(RUNNER_LIST_FIELDS)
    .extend({
      tools: z
        .array(
          z
            .object({
              kind: AgentToolSchema,
              version: z.string().optional(),
              authenticated: z.boolean(),
            })
            .meta({
              ref: 'AgentsRunnerToolSummary',
              description:
                'Tool identity, version and sign-in state; model catalogs and machine paths belong to runtime get.',
            }),
        )
        .describe('Compact coding tool states for this list.'),
      takesCount: z
        .number()
        .int()
        .describe('Total eligible agents; takes contains at most three.'),
      workspaceUsage: RunnerWorkspaceUsageSchema.omit({ workspaces: true })
        .nullable()
        .optional()
        .describe('Directory and disk totals without directory rows.'),
    })
    .meta({ ref: 'AgentsRunnerListItem' });

export const RunnerWorkspacePageMetaSchema: z.ZodType<
  RunnerWorkspacePage['meta']
> = z
  .object({
    total: z
      .number()
      .int()
      .describe('Directories matching the selected status.'),
    page: z.number().int().min(1).describe('The requested one-based page.'),
    pageSize: z.number().int().min(1).describe('Maximum rows per page.'),
    usage: RunnerWorkspaceUsageSchema.omit({ workspaces: true })
      .nullable()
      .describe('Disk and directory totals, without directory rows.'),
  })
  .meta({
    ref: 'AgentsRunnerWorkspacePageMeta',
    description: 'Paging and shared runtime workspace totals.',
  });

export const RunnerRecentRunSchema: z.ZodType<RunnerRecentRun> = z
  .object({
    subjectLabel: z
      .string()
      .nullable()
      .optional()
      .describe('The visible task or conversation label.'),
    failureReason: z
      .string()
      .nullable()
      .optional()
      .describe('Terminal failure classification, including toolQuota.'),
    failureDetail: z
      .string()
      .nullable()
      .optional()
      .describe(
        'What the tool said when the run failed: one redacted line of at most 300 characters; only for failed runs whose task or conversation the viewer can see.',
      ),
    id: z.string(),
    title: z.string(),
    model: z
      .string()
      .optional()
      .describe(
        'Its whole model id, shown beside its name: with the provider for OpenCode and Pi ("example-provider/qwen3.8-flash"), and for a model the catalog does not know.',
      ),
    shortName: z
      .string()
      .optional()
      .describe(
        'Its name without its tool, for a narrow place; OpenCode and Pi only.',
      ),
    modelTitle: z
      .string()
      .optional()
      .describe(
        'Its tool and whole model id, shown on hover in a narrow place; OpenCode and Pi only.',
      ),
    status: RunStatusSchema,
    startedAt: dateTime.nullable(),
    finishedAt: dateTime.nullable(),
    createdAt: dateTime,
    path: z.string().nullable(),
  })
  .meta({ ref: 'AgentsRunnerRecentRun' });

export const RunnerHeldItemSchema: z.ZodType<RunnerHeldItem> = z.object({
  id: z.string(),
  kind: z.enum(['run', 'job']),
  title: z.string(),
  status: z.enum(['dispatched', 'running']),
  startedAt: dateTime.nullable(),
  path: z.string().nullable(),
});

export const RegistrationTokenSchema: z.ZodType<RegistrationToken> = z.object({
  id: z.string(),
  token: z.string().meta({
    description:
      'The one-time token, shown only in this answer; the install script registers with it.',
  }),
  trust: z.enum(RUNNER_TRUST),
  enabledTools: z.array(AgentToolSchema).nullable(),
  slots: z.number().int().nullable(),
  toolSlots: ToolSlotsSchema.nullable(),
  expiresAt: dateTime,
});

export const RegistrationTokenListQuery: z.ZodObject<
  {
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
  },
  z.core.$strip
> = z.object({
  page: z.coerce.number().int().min(1).default(1).describe('The page number.'),
  pageSize: pageSize(50, 100).describe(
    'The maximum number of registration tokens to return.',
  ),
}) satisfies z.ZodType<{
  page: number;
  pageSize: number;
}>;

export const RegistrationTokenSummarySchema: z.ZodType<RegistrationTokenSummary> =
  z.object({
    id: z.string(),
    createdById: z.string().nullable(),
    trust: z.enum(RUNNER_TRUST),
    enabledTools: z.array(AgentToolSchema).nullable(),
    slots: z.number().int().nullable(),
    toolSlots: ToolSlotsSchema.nullable().optional(),
    createdAt: dateTime,
    expiresAt: dateTime,
  });

/** A run's context as its subject assembles it: free-form, by subject kind. */
export const RunContextSchema: z.ZodType<Readonly<Record<string, unknown>>> = z
  .record(z.string(), z.unknown())
  .meta({
    description:
      "The context the run's subject assembles; its fields depend on the subject kind.",
  });

// Run requests: work someone asked of an agent on a subject another person answers for.
export const RunRequestParams: z.ZodObject<
  {
    requestId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  requestId: id.describe('The request identifier.'),
}) satisfies z.ZodType<{ requestId: string }>;

export const RunRequestListQuery: z.ZodObject<
  {
    role: z.ZodOptional<
      z.ZodEnum<{
        requester: 'requester';
        responsible: 'responsible';
      }>
    >;
    status: z.ZodOptional<
      z.ZodEnum<{
        confirmed: 'confirmed';
        expired: 'expired';
        pending: 'pending';
        rejected: 'rejected';
        superseded: 'superseded';
        withdrawn: 'withdrawn';
      }>
    >;
    subjectKind: z.ZodOptional<z.ZodString>;
    subjectId: z.ZodOptional<z.ZodString>;
    agentId: z.ZodOptional<z.ZodString>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  role: z.enum(['responsible', 'requester']).optional().meta({
    description:
      '`responsible`: the requests the caller answers for (to confirm); `requester`: the ones the caller asked. Both when left out.',
  }),
  status: z
    .enum(RUN_REQUEST_STATUSES)
    .optional()
    .describe('The status to set or filter by.'),
  subjectKind: id.optional().describe('The kind of subject.'),
  subjectId: id.optional().describe('The subject identifier.'),
  agentId: id.optional().describe('The agent identifier.'),
  pageSize: pageSize(50, 200).describe(
    'The maximum number of records to return.',
  ),
  pageToken: pageToken.describe(
    'The continuation token returned by the previous page.',
  ),
}) satisfies z.ZodType<
  Paging & {
    readonly role?: 'responsible' | 'requester' | undefined;
    readonly status?: RunRequestStatus | undefined;
    readonly subjectKind?: string | undefined;
    readonly subjectId?: string | undefined;
    readonly agentId?: string | undefined;
  }
>;

export const RunRequestRejectInput: z.ZodObject<
  {
    note: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  note: z.string().max(2000).optional().meta({
    description: 'Why, for the person who asked.',
  }),
}) satisfies z.ZodType<{ note?: string | undefined }>;

const runRequestObject = z.object({
  purpose: z.literal('personalRunner').nullable().optional().meta({
    description:
      'Personal runner consent releases existing comment work rather than creating a second run.',
  }),
  commentRootRunId: z.string().nullable().optional(),
  commentRunId: z.string().nullable().optional(),
  commentOwnerKey: z.string().nullable().optional(),
  freshSession: z.boolean().optional(),
  id: z.string(),
  agentId: z.string(),
  subject: z.object({ kind: z.string(), id: z.string() }),
  threadScope: z.string(),
  responsibleUserId: z.string().meta({
    description:
      'Who answers for the subject: the only person who may confirm or reject the request.',
  }),
  requestedByUserId: z.string().meta({
    description:
      'Who the chain of work started with: the only person who may withdraw the request or run it as themselves.',
  }),
  ownerUserId: z.string().nullable(),
  fireAt: dateTime.nullable().meta({
    description:
      'Its run is not claimed before this moment, as it was asked; null for as soon as it runs.',
  }),
  maxAttempts: z.number().int().nullable().meta({
    description: "Attempts its run may take; null for the agent's default.",
  }),
  input: z
    .object({
      type: z.enum(RUN_INPUT_TYPES),
      actor: z.object({
        kind: z.enum(ACTOR_KINDS),
        id: z.string(),
        name: z.string(),
      }),
      text: z.string(),
      payload: z.unknown(),
    })
    .meta({
      description:
        'The input as it was when asked, whatever happened to its source since: what confirming runs.',
    }),
  status: z.enum(RUN_REQUEST_STATUSES).meta({
    description:
      'Only a `pending` request changes; every other status is final.',
  }),
  settledById: z.string().nullable(),
  settledAt: dateTime.nullable(),
  note: z.string().nullable(),
  expiresAt: dateTime,
  runId: z.string().nullable().meta({
    description:
      'The run it went into: on confirming, or when the person who asked ran it as themselves.',
  }),
  supersededById: z.string().nullable().meta({
    description:
      "The request that took over when the subject's responsible changed.",
  }),
  createdAt: dateTime,
  updatedAt: dateTime,
});

export const RunRequestSchema: z.ZodType<RunRequest> = runRequestObject.meta({
  ref: 'AgentsRunRequest',
});

export const RunRequestItemSchema: z.ZodType<RunRequestItem> = runRequestObject
  .extend({
    agentName: z.string().nullable(),
    responsibleName: z.string().nullable(),
    requestedByName: z.string().nullable(),
  })
  .meta({ ref: 'AgentsRunRequestItem' });

export const RunRequestOutcomeSchema: z.ZodType<{
  request: RunRequest;
  run: {
    runId: string;
    outcome: 'created' | 'merged' | 'appended';
    status: RunStatus;
    inputId: string;
  };
}> = z
  .object({
    request: RunRequestSchema,
    run: z.object({
      runId: z.string(),
      outcome: z.enum(['created', 'merged', 'appended']).meta({
        description:
          '`created` a new run, `merged` into a queued one, `appended` to one a runner holds.',
      }),
      status: RunStatusSchema,
      inputId: z.string().meta({
        description: "The request's input, as the run received it.",
      }),
    }),
  })
  .meta({ ref: 'AgentsRunRequestOutcome' });

const RunnerRunsCursorSchema = z.object({
  startedAt: z.iso.datetime({ offset: true }).nullable(),
  id: z.string().min(1).max(64),
});

export const RunnerRunsQuery: z.ZodType<
  { cursor?: RunnerRunsCursor },
  { cursor?: string }
> = z.object({
  cursor: z
    .string()
    .max(1024)
    .describe(
      'Continuation from meta.nextCursor; omit for the first twenty runs.',
    )
    .optional()
    .transform((value, ctx) => {
      if (value === undefined) return undefined;
      try {
        const parsed = RunnerRunsCursorSchema.safeParse(
          JSON.parse(Buffer.from(value, 'base64url').toString('utf8')),
        );
        if (parsed.success) return parsed.data;
      } catch {
        /* Invalid cursors are rejected at the HTTP boundary. */
      }
      ctx.addIssue({ code: 'custom', message: 'Invalid run cursor.' });
      return z.NEVER;
    }),
});

export const RunnerRunsPageMetaSchema: z.ZodType<RunnerRunsPage['meta']> =
  z.object({
    total: z
      .number()
      .int()
      .nonnegative()
      .describe('Exact number of runs assigned to this runner.'),
    nextCursor: z
      .string()
      .nullable()
      .describe(
        'Opaque continuation for the next twenty runs; null at the end.',
      ),
  });
export { modelFailureDetailsSchema } from '../../shared/model-failure.js';

export const ChatDirectoryEntrySchema: z.ZodType<
  Pick<ChatAgent, 'id' | 'name' | 'description' | 'avatar'>
> = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  avatar: z.string().nullable(),
});
export const ChatDefaultSchema: z.ZodType<
  Pick<ChatSettings, 'defaultAgentId'>
> = z.object({ defaultAgentId: z.string().nullable() });
export const ChatModelServiceSchema: z.ZodType<
  Pick<ModelService, 'name' | 'models'>
> = z.object({ name: z.string(), models: z.array(modelOption) });
