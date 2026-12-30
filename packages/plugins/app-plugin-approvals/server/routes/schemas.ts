import { approvalExtensionsToken } from '../tokens.js';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { FieldColumnView } from '../../shared/field-display.js';
import { FIELD_WIDGETS } from '../../shared/field-display.js';
import type { ApprovalAttachmentRef } from '../documents/attachments.js';
/**
 * The request and response schemas of the approval center routes (`docs/approval/spec/api.md` sections 3–5). Response
 * schemas are typed with the read model's views, so a view and its documentation cannot drift apart.
 */
import { z } from 'zod';

import { ACTION_KEY_PATTERN } from '../../shared/actions.js';
import { APPROVAL_KEY_PATTERN } from '../../shared/names.js';
import type {
  ApprovalDocument,
  ApprovalDocumentSummary,
  ApprovalEventView,
  ApprovalFlowCard,
  ApprovalPathStepView,
  ApprovalStartForm,
  ApprovalPerson,
  ApprovalTaskListItem,
  ApprovalTaskView,
} from '../documents/views.js';
import {
  DOCUMENT_SORTS,
  TASK_RESULTS,
  type ApprovalTaskGroups,
  type DocumentPage,
  type DocumentSort,
  type TaskPage,
  type TaskResult,
} from '../../shared/views.js';
import type { ApprovalActionResult } from '../documents/service.js';
import type { ApprovalPrecheckInput } from '../engine/engine.js';
import type { ApprovalFieldView } from '../documents/fields.js';
import type { ApprovalUserRef } from '../documents/users.js';

type Values = Record<string, unknown>;

/** Comments and reasons go into the timeline's JSON data, which Oracle keeps in 4000 bytes. */
export const COMMENT_MAX = 1000;
const MAX_PAGE_SIZE = 100;

export const requestId: z.ZodString = z.string().trim().min(8).max(128).meta({
  description:
    'Use one UUID per intent. Retry unchanged to confirm the operation and read the current authorized state.',
});
export const comment: z.ZodString = z
  .string()
  .max(COMMENT_MAX)
  .meta({ description: `At most ${COMMENT_MAX} characters.` });
export const userId: z.ZodString = z.string().trim().min(1).max(64);
const values: z.ZodRecord<z.ZodString, z.ZodUnknown> = z
  .record(z.string(), z.unknown())
  .meta({
    description:
      'Business field values. Only fields the caller may write here are accepted (`FIELD_NOT_WRITABLE`).',
  });
export { values as fieldValues };

// --- Parameters -----------------------------------------------------------------------------------------------------

export const KeyParams: z.ZodType<{ key: string }> = z.object({
  key: z
    .string()
    .regex(APPROVAL_KEY_PATTERN)
    .meta({ description: 'The approval key.' }),
});

const selectedTask = z.string().max(64).optional().meta({
  description:
    'Select one of your pending tasks for field access and step presentation.',
});
export const RelationOptionsQuery: z.ZodType<{
  taskId?: string | undefined;
  field: string;
  documentId?: string | undefined;
  q?: string | undefined;
  targetKey?: string | undefined;
  bindings?: string | undefined;
  all?: boolean | undefined;
}> = z.object({
  taskId: selectedTask,
  field: z
    .string()
    .max(1024)
    .regex(/^[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z][a-zA-Z0-9_]*)*$/)
    .meta({
      description:
        'Dot-separated model field path, without detail row indexes.',
    }),
  documentId: z
    .string()
    .regex(/^\d+$/)
    .optional()
    .meta({ description: 'Use the writable fields of this document.' }),
  q: z
    .string()
    .trim()
    .max(255)
    .optional()
    .meta({ description: 'Search eligible people by name or username.' }),
  targetKey: z
    .string()
    .min(1)
    .max(255)
    .optional()
    .meta({ description: 'Find one record by its declared target key.' }),
  bindings: z
    .string()
    .max(8192)
    .refine((text) => {
      try {
        return z
          .record(
            z.string(),
            z.union([z.string(), z.number(), z.boolean(), z.null()]),
          )
          .safeParse(JSON.parse(text)).success;
      } catch {
        return false;
      }
    })
    .optional()
    .meta({
      description:
        'JSON object of scalar values keyed by document paths referenced in the field filter.',
    }),
  all: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional()
    .meta({
      description:
        'Return all visible matches for a filtered to-many relation.',
    }),
});

export const RelationOptionSchema: z.ZodType<Record<string, unknown>> = z
  .record(z.string(), z.unknown())
  .meta({ description: 'The target key and declared snapshot columns.' });

export const AttachmentUploadQuery: z.ZodType<{
  approvalKey?: string | undefined;
  documentId?: string | undefined;
}> = z.object({
  approvalKey: z.string().regex(APPROVAL_KEY_PATTERN).optional().meta({
    description:
      'Check initiator eligibility for this approval before a document exists.',
  }),
  documentId: z.string().regex(/^\d+$/).optional().meta({
    description:
      'An existing draft or in-flight document the caller participates in.',
  }),
});

export const AttachmentParams: z.ZodType<{ id: string; fileId: string }> =
  z.object({
    id: z.string().regex(/^\d+$/),
    fileId: z.uuid(),
  });

export const AttachmentRefSchema: z.ZodType<ApprovalAttachmentRef> = z
  .object({
    fileId: z
      .uuid()
      .meta({ description: 'File identifier for the document snapshot.' }),
    filename: z.string().meta({ description: 'Original file name.' }),
    mimeType: z.string().meta({ description: 'Stored media type.' }),
    size: z.number().int().min(0).meta({ description: 'Size in bytes.' }),
  })
  .meta({ ref: 'ApprovalFlowsAttachmentRef' });

export const DocumentParams: z.ZodType<{ id: string }> = z.object({
  id: z
    .string()
    .regex(/^\d+$/)
    .max(20)
    .meta({ description: 'The document id.' }),
});
export const RetryExternalSyncParams: z.ZodType<{
  id: string;
  effectId: string;
}> = z.object({
  id: z
    .string()
    .regex(/^\d+$/)
    .max(20)
    .meta({ description: 'The document id.' }),
  effectId: z
    .string()
    .regex(/^\d+$/)
    .max(20)
    .meta({ description: 'The external sync id.' }),
});

export const TaskParams: z.ZodType<{ taskId: string }> = z.object({
  taskId: z.string().regex(/^\d+$/).meta({ description: 'The task id.' }),
});

const booleanQuery = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');

export const FlowListQuery: z.ZodType<{
  startable?: boolean | undefined;
  category?: string | undefined;
  q?: string | undefined;
}> = z.object({
  startable: booleanQuery.optional().meta({
    description: '`true`: only the approvals the caller may start now.',
  }),
  category: z.string().trim().min(1).max(100).optional().meta({
    description:
      'Management list: only this category, as its text in the caller’s language.',
  }),
  q: z.string().trim().min(1).max(100).optional().meta({
    description: 'Management list: a part of the key or the name.',
  }),
});

const displayLocale = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]+)*$/)
  .optional()
  .meta({
    description:
      'Requested display language for approval names, fields and related text. Defaults to the session language.',
  });

export const DocumentListQuery: z.ZodType<{
  locale?: string | undefined;
  mine?: boolean | undefined;
  refKey?: string | undefined;
  status?: string | undefined;
  approvalKey?: string | undefined;
  versionNo?: number | undefined;
  q?: string | undefined;
  sort?: DocumentSort | undefined;
  page: number;
  pageSize: number;
}> = z.object({
  locale: displayLocale,
  mine: booleanQuery.optional().meta({
    description: '`true`: the documents the caller started, drafts included.',
  }),
  refKey: z.string().min(1).max(255).optional().meta({
    description:
      'Exact external business reference. Results are limited to documents the caller can view.',
  }),
  status: z
    .string()
    .max(200)
    .optional()
    .meta({ description: 'Comma-separated document statuses.' }),
  approvalKey: z.string().regex(APPROVAL_KEY_PATTERN).optional(),
  versionNo: z.coerce.number().int().min(1).optional(),
  q: z.string().trim().min(1).max(100).optional().meta({
    description:
      'Part of the title, the record number, or (for the whole list) part of the applicant’s name.',
  }),
  sort: z.enum(DOCUMENT_SORTS).optional().meta({
    description:
      'The whole list’s order: `submitted` newest first (the default), `waiting` the longest waiting in flight first, `ended` the latest finished first. `mine=true` is always newest first.',
  }),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
});

const cursorFields = {
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
  pageToken: z.string().max(200).optional(),
};

export const DocumentQuery: z.ZodType<{
  locale?: string | undefined;
  taskId?: string | undefined;
}> = z.object({ locale: displayLocale, taskId: selectedTask });
export const DisplayLocaleQuery: z.ZodType<{ locale?: string | undefined }> =
  z.object({ locale: displayLocale });

export const CursorQuery: z.ZodType<{
  pageSize: number;
  pageToken?: string | undefined;
  locale?: string | undefined;
}> = z.object({ ...cursorFields, locale: displayLocale });

export const PeopleQuery: z.ZodType<{
  pageSize: number;
  q?: string | undefined;
  disabled?: boolean | undefined;
  approvalKey?: string | undefined;
  ids?: string[] | undefined;
}> = z.object({
  approvalKey: z.string().regex(APPROVAL_KEY_PATTERN).optional().meta({
    description: 'An approval the caller can start, to fill a people field.',
  }),
  ids: z
    .string()
    .trim()
    .min(1)
    .transform((value) => [...new Set(value.split(',').filter(Boolean))])
    .pipe(z.array(z.string().max(64)).max(MAX_PAGE_SIZE))
    .optional()
    .meta({
      description:
        'Comma-separated user ids: only the active people among them, whatever `pageSize` says. For who configures approvals or manages documents.',
    }),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
  q: z.string().trim().min(1).max(100).optional().meta({
    description: 'Part of a nickname, username or email.',
  }),
  disabled: booleanQuery.optional().meta({
    description:
      "`true`: disabled people too, marked `disabled`, for an extension's administrator action such as picking whose tasks a handover moves. Refused unless an installed extension allows it.",
  }),
});

// --- Bodies ---------------------------------------------------------------------------------------------------------

/** A positive 64-bit identifier, so a larger number is refused as input rather than failing in the database. */
const int64Id = () =>
  z
    .string()
    .regex(/^[1-9]\d{0,18}$/)
    .refine((id) => id.length < 19 || id <= '9223372036854775807');
const draftId = int64Id().optional().meta({
  description:
    'The caller’s draft of this approval, when continuing a saved form.',
});

export const PreviewPathBody: z.ZodType<{
  draftId?: string | undefined;
  values: Values;
  versionId?: string | undefined;
  revision?: number | undefined;
}> = z.strictObject({
  versionId: z.string().min(1).optional(),
  draftId,
  revision: z.number().int().nonnegative().optional(),
  values: values.default({}),
});

export const CreateDocumentBody: z.ZodType<{
  versionId: string;
  revision: number;
  values: Values;
  submit: boolean;
  refKey?: string | undefined;
  requestId: string;
}> = z.strictObject({
  versionId: z.string().min(1),
  revision: z.number().int().nonnegative(),
  values: values.default({}),
  refKey: z
    .string()
    .min(1)
    .max(255)
    .optional()
    .meta({ description: 'Optional external business reference.' }),
  submit: z.boolean().meta({
    description: '`false` keeps a draft, when the approval allows drafts.',
  }),
  requestId,
});

export const UpdateDocumentBody: z.ZodType<{ values: Values }> = z.strictObject(
  { values },
);

export const SubmitBody: z.ZodType<{
  versionId: string;
  revision: number;
  requestId: string;
  values?: Values | undefined;
}> = z.strictObject({
  versionId: z.string().min(1),
  revision: z.number().int().nonnegative(),
  requestId,
  values: values.optional(),
});

export const ResubmitBody: z.ZodType<{
  requestId: string;
  runId?: string | undefined;
  revision?: number | undefined;
  values?: Values | undefined;
}> = z
  .strictObject({
    requestId,
    runId: z.string().min(1).max(64).optional().meta({
      description:
        'Returned run ID from the open document. Send with revision.',
    }),
    revision: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .meta({ description: 'Revision of the returned run when opened.' }),
    values: values.optional(),
  })
  .refine(
    (body) => (body.runId === undefined) === (body.revision === undefined),
    'Send both runId and revision.',
  );
export const RequestBody: z.ZodType<{ requestId: string }> = z.strictObject({
  requestId,
});
export const MarkReadBody: z.ZodType<{ requestId: string; read: boolean }> =
  z.strictObject({
    requestId,
    read: z.boolean().default(true).meta({
      description:
        'Set to false to mark the copy as unread. Omission marks it as read.',
    }),
  });
export const CommentBody: z.ZodType<{
  requestId: string;
  comment: string;
  taskId?: string | undefined;
}> = z.strictObject({
  requestId,
  comment: comment.min(1),
  taskId: int64Id()
    .meta({
      description:
        'The caller’s task the comment belongs to, when they hold several on the document.',
    })
    .optional(),
});
export const TerminateBody: z.ZodType<{
  requestId: string;
  reason: string;
  skipHooks?: boolean | undefined;
}> = z.strictObject({
  requestId,
  reason: comment.min(1),
  skipHooks: z.boolean().optional(),
});

export const openedRevision: z.ZodNumber = z.number().int().min(0).meta({
  description: 'The run revision returned when the caller opened the document.',
});

export const DecideBody: z.ZodType<{
  requestId: string;
  revision: number;
  comment?: string | undefined;
  values?: Values | undefined;
}> = z.strictObject({
  requestId,
  revision: openedRevision,
  comment: comment.optional(),
  values: values.optional(),
});
export const ReturnBody: z.ZodType<{
  requestId: string;
  comment: string;
  target: string;
  revision: number;
  values?: Values | undefined;
}> = z.strictObject({
  requestId,
  revision: openedRevision,
  values: values.optional(),
  comment: comment.min(1),
  target: z.string().min(1).max(64).meta({
    description: '`applicant` or a node key from `myTasks[].returnTargets`.',
  }),
});
// --- Responses ------------------------------------------------------------------------------------------------------

const json = z.record(z.string(), z.unknown());

export const UserRefSchema: z.ZodType<ApprovalUserRef> = z
  .object({ id: z.string(), nickname: z.string() })
  .meta({ ref: 'ApprovalFlowsUserRef' });

const FieldRelationViewSchema = z.object({
  kind: z.enum(['business', 'person']),
  targetKey: z.string(),
  labelField: z.string().optional(),
  multiple: z.boolean(),
  filterPaths: z.array(z.string()).optional(),
  selectAll: z.boolean().optional(),
  addRows: z.boolean().optional(),
});

const fieldPresentationText = {
  readComponent: z.enum(['text', 'badges']).optional(),
  grouping: z.boolean().optional(),
  optionColors: z.record(z.string(), z.string()).optional(),
  placeholder: z.string().optional(),
  unit: z.string().optional(),
  trueLabel: z.string().optional(),
  falseLabel: z.string().optional(),
};

const FieldColumnViewSchema: z.ZodType<FieldColumnView> = z
  .lazy(() =>
    z.object({
      ...fieldPresentationText,
      name: z.string(),
      title: z.string().optional(),
      type: z.string(),
      values: z.array(z.string()).optional(),
      labels: z.record(z.string(), z.string()).optional(),
      decimals: z.number().optional(),
      currency: z.string().optional(),
      widget: z.enum(FIELD_WIDGETS).optional(),
      readOnly: z.boolean().optional(),
      relation: FieldRelationViewSchema.optional(),
      columns: z.array(FieldColumnViewSchema).optional(),
      from: z.string().optional(),
      editOnNewRow: z.boolean().optional(),
      defaultValue: z.unknown().optional(),
    }),
  )
  .meta({ ref: 'ApprovalFlowsFieldColumn' });

export const FieldViewSchema: z.ZodType<ApprovalFieldView> = z
  .object({
    ...fieldPresentationText,
    name: z.string(),
    title: z.string(),
    interface: z
      .string()
      .meta({ description: 'The input type derived from the form fields.' }),
    relation: FieldRelationViewSchema.optional(),
    permission: z.enum(['read', 'edit', 'req']),
    widget: z.enum(FIELD_WIDGETS).optional(),
    decimals: z.number().int().optional(),
    currency: z.string().optional(),
    help: z.string().optional(),
    defaultValue: z
      .unknown()
      .optional()
      .meta({ description: 'Initial value for a new form.' }),
    columns: z
      .array(FieldColumnViewSchema)
      .optional()
      .meta({ description: 'Columns of a relation or subtable.' }),
    options: z
      .object({
        values: z.array(z.string()).optional(),
        labels: z.record(z.string(), z.string()).optional(),
      })
      .optional(),
  })
  .meta({ ref: 'ApprovalFlowsFieldView' });

export const FlowCardSchema: z.ZodType<ApprovalFlowCard> = z
  .object({
    key: z.string(),
    name: z.string(),
    icon: z.string(),
    category: z.string(),
    description: z.string().optional(),
  })
  .meta({ ref: 'ApprovalFlowsCard' });

const assetsSchema = z.object({ js: z.string(), css: z.string() });
const uiSchema = assetsSchema
  .extend({
    texts: z
      .record(z.string(), z.string())
      .optional()
      .describe("The approval version's translated UI text for this language."),
  })
  .nullable()
  .meta({
    description:
      'The interface code of the node, or null for the default form.',
  });

export const StartFormQuery: z.ZodType<{
  draftId?: string | undefined;
  locale?: string | undefined;
  requestId?: string | undefined;
}> = z.object({
  locale: displayLocale,
  requestId: requestId.optional(),
  draftId,
});

export const StartFormSchema: z.ZodType<ApprovalStartForm> = z
  .object({
    key: z.string(),
    versionId: z.string(),
    revision: z.number().int(),
    versionNo: z.number().int(),
    name: z.string(),
    icon: z.string(),
    category: z.string(),
    description: z.string().optional(),
    fields: z.array(FieldViewSchema),
    viewerId: z.string().meta({ description: 'The signed-in applicant.' }),
    createdDocumentId: z.string().optional().meta({
      description:
        'Document created by this applicant for the requested start ID, if confirmed.',
    }),
    draftAllowed: z.boolean(),
    ui: uiSchema,
    uiUnavailable: z
      .boolean()
      .optional()
      .describe(
        'A custom step page exists but could not be loaded. Show the default form with a warning.',
      ),
  })
  .meta({ ref: 'ApprovalFlowsStartForm' });

const completionFields = {
  policy: z
    .object({ name: z.string(), settings: z.record(z.string(), z.unknown()) })
    .optional(),
  verdict: z
    .discriminatedUnion('kind', [
      z.object({
        kind: z.literal('continue'),
        activate: z.array(z.string()).optional(),
      }),
      z.object({ kind: z.literal('pass') }),
      z.object({ kind: z.literal('fail'), reason: z.string().optional() }),
    ])
    .optional(),
};
export const PathStepSchema: z.ZodType<ApprovalPathStepView> = z
  .object({
    containerKey: z.string().optional(),
    skippedChildren: z.number().int().optional().meta({
      description:
        'For a step that holds other steps: how many of them are left out because their conditions are not met.',
    }),
    nodeKey: z.string(),
    name: z.string(),
    type: z.string(),
    description: z.string().optional(),
    deferred: z.boolean().optional(),
    assignees: z.array(UserRefSchema),
    ...completionFields,
    empty: z.string().optional(),
    auto: z.string().optional().meta({
      description:
        'How the step will decide by itself: `applicant`, or the key of an installed extension’s automatic decision.',
    }),
  })
  .meta({ ref: 'ApprovalFlowsPathStep' });

const CopySchema = z
  .object({
    taskId: z.string(),
    runSeq: z.number(),
    nodeName: z.string(),
    createdAt: z.string(),
    status: z.enum(['read', 'unread']),
  })
  .meta({
    ref: 'ApprovalFlowsCopy',
    description: 'A copy the caller may mark, identified by its original task.',
  });

const revisionCause = z.enum(['withdraw', 'return']).optional().meta({
  description:
    'While `returned`: `withdraw` when the applicant withdrew the document to change it, `return` when it was returned to them.',
});

const documentStatus = z.enum([
  'draft',
  'running',
  'returned',
  'approved',
  'rejected',
  'withdrawn',
  'terminated',
]);

export const DocumentSummarySchema: z.ZodType<ApprovalDocumentSummary> = z
  .object({
    id: z.string(),
    refKey: z.string().nullable(),
    documentNo: z.string().nullable().optional().meta({
      description:
        'The number its approval gave it on its first submission; null while it has none. Use `id` to address the document.',
    }),
    approvalKey: z.string(),
    name: z.string(),
    icon: z.string(),
    title: z.string(),
    summary: json,
    summaryTitles: z.record(z.string(), z.string()),
    summaryDisplay: z
      .record(
        z.string(),
        z.object({
          interface: z.string(),
          widget: z.enum(FIELD_WIDGETS).optional(),
          decimals: z.number().int().optional(),
          currency: z.string().optional(),
          grouping: z.boolean().optional(),
          unit: z.string().optional(),
          trueLabel: z.string().optional(),
          falseLabel: z.string().optional(),
        }),
      )
      .optional()
      .meta({
        description:
          'How each summary field is shown: its input type and display widget, decimals and currency.',
      }),
    status: z.string(),
    pluginDraft: z.boolean().optional().meta({
      description: 'A draft an extension started for its applicant to submit.',
    }),
    revisionCause,
    initiator: UserRefSchema.nullable(),
    versionNo: z.number().int().nullable(),
    currentNodeKey: z.string().nullable(),
    currentNodeName: z.string().nullable(),
    startedAt: z.string().nullable(),
    endedAt: z.string().nullable(),
    deferred: z.boolean().optional(),
    assignees: z.array(UserRefSchema).optional(),
    lastActionAt: z.string().nullable().optional(),
    waitingSince: z.string().nullable().optional(),
    unassigned: z.boolean().optional(),
  })
  .meta({ ref: 'ApprovalFlowsDocumentSummary' });

export const EventSchema: z.ZodType<ApprovalEventView> = z
  .object({
    id: z.string(),
    runId: z.string(),
    runSeq: z.number().int(),
    nodeKey: z.string().nullable(),
    nodeName: z.string().nullable(),
    taskId: z.string().nullable(),
    actor: UserRefSchema.nullable(),
    onBehalfOf: UserRefSchema.nullable().describe(
      'The person represented by the actor.',
    ),
    originalAssignee: UserRefSchema.nullable().describe(
      'The original approver recorded for the action.',
    ),
    signer: UserRefSchema.nullable().describe(
      'The person who signed the decision or opinion.',
    ),
    viaAgent: z.boolean(),
    action: z.string(),
    data: json.meta({
      description:
        'Submission data may include the visible initialValues for that round. Decision data may include changes keyed by visible field, each with from, to and optional computed.',
    }),
    pluginView: z.unknown().optional().meta({
      description:
        'What the caller may see of the visit of an extension step that the event belongs to, in any round.',
    }),
    at: z.string(),
  })
  .meta({ ref: 'ApprovalFlowsEvent' });

export const TaskGroupSchema: z.ZodType<
  import('../../shared/views.js').ApprovalTaskGroup
> = z
  .object({
    approvalKey: z.string(),
    name: z.string().meta({ description: 'In the requested language.' }),
    icon: z.string(),
    count: z.number().int().meta({
      description:
        'What is active: my pending tasks, my running and returned documents, unread copies or unassigned tasks; 0 under `done`.',
    }),
    alert: z.number().int().optional().meta({
      description:
        'Those of `count` that need me first: returned documents and drafts a plugin sent me under `mine`.',
    }),
    drafts: z.number().int().optional().meta({
      description:
        'Under `mine`: my own drafts, which `count` leaves out. Those a plugin sent me are in `alert`.',
    }),
    toSubmit: z.number().int().optional().meta({
      description:
        'Under `mine`: those of `alert` that are drafts a plugin sent me to submit. The rest of `alert` was returned.',
    }),
  })
  .meta({ ref: 'ApprovalFlowsTaskGroup' });

export const CursorMeta: z.ZodType<{ nextPageToken?: string | undefined }> =
  z.object({ nextPageToken: z.string().optional() });
export const TaskPageMeta: z.ZodType<TaskPage['meta']> = z.object({
  nextPageToken: z.string().optional(),
  total: z.number().int().optional().meta({ description: 'With `page` only.' }),
  page: z.number().int().optional(),
  pageSize: z.number().int().optional(),
});
export const PageMeta: z.ZodType<{
  total: number;
  page: number;
  pageSize: number;
}> = z.object({
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
});
export const DocumentPageMeta: z.ZodType<DocumentPage['meta']> = z.object({
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  counts: z
    .object({
      running: z.number().int(),
      returned: z.number().int(),
      finished: z.number().int(),
      all: z.number().int(),
    })
    .optional()
    .meta({
      description:
        'The whole list only: the documents of each tab under the same approval, version and search.',
    }),
});
export const TotalMeta: z.ZodType<{ total: number }> = z.object({
  total: z.number().int(),
});

const extensionFields = {
  key: z
    .string()
    .max(128)
    .regex(new RegExp(ACTION_KEY_PATTERN))
    .meta({ description: 'Registered namespaced action key.' }),
  input: json.meta({
    description: 'Input validated against the registered action schema.',
  }),
  taskId: z
    .string()
    .regex(/^\d+$/)
    .optional()
    .meta({ description: 'The pending task for a task action only.' }),
  revision: openedRevision.optional(),
};
export const ExecuteActionBody: z.ZodType<
  import('../../shared/actions.js').ExtensionInput & { requestId: string }
> = z.strictObject({ ...extensionFields, requestId });

interface ActPrecheckBody {
  readonly event: 'act';
  /** One of the plugin's decisions, or a task action (or one of its other names) an installed extension offers. */
  readonly action: string;
  readonly values?: Readonly<Record<string, unknown>> | undefined;
  readonly target?: string | readonly string[] | undefined;
  readonly comment?: string | undefined;
  readonly taskId?: string | undefined;
  readonly revision?: number | undefined;
  /** The fields of an extension action's own input. */
  readonly [field: string]: unknown;
}

export type PrecheckBodyValue =
  | {
      readonly event: 'start';
      readonly values?: Readonly<Record<string, unknown>> | undefined;
    }
  | ActPrecheckBody
  | (import('../../shared/actions.js').ExtensionInput & { event: 'extension' });

interface PrecheckSchemas {
  /** The precheck request body, with the task actions the installed extensions let a precheck try. */
  readonly body: z.ZodType<PrecheckBodyValue>;
  /** The engine's input for a validated body. */
  input(body: PrecheckBodyValue): ApprovalPrecheckInput;
}

const DECISIONS = ['approve', 'reject', 'done', 'complete', 'return'] as const;
const precheckByRegistry = new WeakMap<object, PrecheckSchemas>();

/** Compose once per extension registry; the task actions an extension registers join the plugin's decisions. */
export function precheckSchemas(
  registry?: import('../spi.js').ApprovalExtensionRegistry,
): PrecheckSchemas {
  const key = registry ?? precheckByRegistry;
  const existing = precheckByRegistry.get(key);
  if (existing) return existing;
  const handlers = [...(registry?.taskActions ?? [])].filter(
    ([, handler]) => handler.precheck,
  );
  const names = new Map<
    string,
    { action: string; input: Readonly<Record<string, unknown>> }
  >(
    handlers.flatMap(([action, handler]) => [
      [action, { action, input: {} }] as const,
      ...Object.entries(handler.aliases ?? {}).map(
        ([alias, input]) => [alias, { action, input }] as const,
      ),
    ]),
  );
  const extraFields = Object.assign(
    {},
    ...handlers.map(([, handler]) => handler.input ?? {}),
  ) as z.ZodRawShape;
  const body = z.discriminatedUnion('event', [
    z.strictObject({ event: z.literal('extension'), ...extensionFields }),
    z.strictObject({ event: z.literal('start'), values: json.optional() }),
    z.strictObject({
      event: z.literal('act'),
      action: z.enum([...DECISIONS, ...names.keys()] as [string, ...string[]]),
      values: json.optional(),
      target: z
        .union([z.string().min(1), z.array(z.string().min(1)).min(1).max(100)])
        .optional(),
      comment: z.string().max(4000).optional(),
      taskId: z.string().regex(/^\d+$/).optional(),
      revision: z.number().int().nonnegative().optional(),
      ...Object.fromEntries(
        Object.entries(extraFields).map(([field, schema]) => [
          field,
          (schema as z.ZodType).optional(),
        ]),
      ),
    }),
  ]) as z.ZodType<PrecheckBodyValue>;
  const schemas: PrecheckSchemas = {
    body,
    input(value) {
      if (value.event === 'extension') return value;
      if (value.event === 'start')
        return {
          event: 'start',
          ...(value.values ? { values: value.values } : {}),
        };
      const {
        event: _event,
        action: name,
        target,
        taskId,
        comment,
        revision,
        values,
        ...fields
      } = value;
      const named = names.get(name);
      const action = named?.action ?? (name === 'done' ? 'complete' : name);
      const handler = registry?.taskActions.get(action);
      const people =
        target === undefined
          ? []
          : typeof target === 'string'
            ? [target]
            : target;
      return {
        event: 'act',
        action,
        ...(taskId ? { taskId } : {}),
        ...(comment === undefined ? {} : { comment }),
        ...(revision === undefined ? {} : { revision }),
        ...(values ? { values } : {}),
        ...Object.fromEntries(
          Object.entries(fields).filter(
            ([field, v]) =>
              v !== undefined && Object.hasOwn(handler?.input ?? {}, field),
          ),
        ),
        ...named?.input,
        ...(action === 'return' && typeof target === 'string'
          ? { target }
          : {}),
        ...(handler?.target && target !== undefined
          ? handler.target(people)
          : {}),
      };
    },
  };
  precheckByRegistry.set(key, schemas);
  return schemas;
}

export const PrecheckResultSchema: z.ZodType<
  import('../engine/engine.js').ApprovalPrecheckResult
> = z.object({
  ok: z.boolean(),
  fieldViolations: z.array(
    z.object({
      field: z.string(),
      description: z.string(),
      row: z.number().int().optional(),
      line: z.number().int().optional(),
    }),
  ),
  set: z.record(z.string(), z.json()),
});

export const ApprovalFunctionSchema: z.ZodType<
  import('../code/functions.js').ApprovalFunctionView
> = z.object({
  name: z.string().meta({ description: 'Unique, namespaced function name.' }),
  title: z.string().meta({ description: 'Function title or translation key.' }),
  delivery: z
    .enum(['sync', 'async', 'both'])
    .optional()
    .meta({ description: 'Allowed function delivery modes.' }),
  timeoutMs: z
    .number()
    .optional()
    .meta({ description: 'Time limit per invocation in milliseconds.' }),
  readOnly: z
    .boolean()
    .meta({ description: 'Whether blocking hooks may call this function.' }),
  deprecated: z.boolean().optional(),
  args: z
    .record(z.string(), z.unknown())
    .meta({ description: 'JSON Schema for the function arguments.' }),
  result: z
    .record(z.string(), z.unknown())
    .meta({ description: 'JSON Schema for the function result.' }),
});

interface CenterSchemas {
  TaskListQuery: z.ZodType<{
    locale?: string | undefined;
    pageSize: number;
    pageToken?: string | undefined;
    box: string;
    read?: boolean | undefined;
    result?: TaskResult | undefined;
    status?: string | undefined;
    page?: number | undefined;
    approvalKey?: string | undefined;
    q?: string | undefined;
  }>;
  PersonSchema: z.ZodType<ApprovalPerson>;
  TaskViewSchema: z.ZodType<ApprovalTaskView>;
  DocumentSchema: z.ZodType<ApprovalDocument>;
  TaskListItemSchema: z.ZodType<ApprovalTaskListItem>;
  ActionResultSchema: z.ZodType<ApprovalActionResult>;
  CountsSchema: z.ZodType<{
    pending: number;
    toRevise: number;
    ccUnread: number;
    unassigned?: number | undefined;
  }>;
  TaskGroupsSchema: z.ZodType<ApprovalTaskGroups>;
}
const schemasByApp = new WeakMap<AppPluginApplication, CenterSchemas>();

/** Compose once per application so nested responses use the same registered fields. */
export function centerSchemas(app: AppPluginApplication): CenterSchemas {
  const existing = schemasByApp.get(app);
  if (existing) return existing;
  const registry = app.container.resolve(approvalExtensionsToken);
  const fields = registry.viewSchemas;
  const TaskListQuery = z.object({
    ...cursorFields,
    locale: displayLocale,
    box: z
      .enum(['pending', 'done', 'cc', ...registry.boxes.keys()])
      .default('pending')
      .meta({
        description: [
          'Task list to read.',
          ...Array.from(registry.boxes.values(), (box) => box.description),
        ]
          .filter(Boolean)
          .join(' '),
      }),
    read: booleanQuery
      .optional()
      .meta({ description: '`box=cc` only: `false` lists the unread copies.' }),
    result: z.enum(TASK_RESULTS).optional().meta({
      description:
        '`box=done` only: the tasks I approved or completed, rejected or returned.',
    }),
    status: z.string().trim().min(1).max(50).optional().meta({
      description: 'A tab of a box an extension adds; ignored elsewhere.',
    }),
    page: z.coerce.number().int().min(1).max(100_000).optional().meta({
      description:
        '`box=pending`, `done` and `cc`: reads this page with the total instead of following `pageToken`.',
    }),
    approvalKey: z.string().regex(APPROVAL_KEY_PATTERN).optional(),
    q: z.string().trim().min(1).max(100).optional().meta({
      description:
        'Part of the title, the record number, or (for the whole list) part of the applicant’s name.',
    }),
  });

  const PersonSchema = z
    .object({
      id: z.string(),
      nickname: z.string(),
      username: z.string().optional().meta({
        description:
          'The account name, when it differs from the display name or the caller configures approvals or manages documents, to tell people apart.',
      }),
      email: z.string().optional().meta({
        description:
          'Masked, such as `w***@example.com`; shown to those who configure approvals or manage documents.',
      }),
      roles: z.array(z.string()).optional().meta({
        description:
          'Role keys held besides the built-in member set; shown with `email`.',
      }),
      ambiguous: z.literal(true).optional().meta({
        description:
          'Another active person has the same display name: ask which one is meant.',
      }),
      disabled: z.literal(true).optional(),
      ...fields.person,
    })
    .meta({ ref: 'ApprovalFlowsPerson' });

  const taskAction = z.enum([
    'approve',
    'reject',
    'complete',
    'return',
    ...(fields.allowed ?? []),
  ]);

  const TaskViewSchema = z
    .object({
      id: z.string(),
      kind: z.enum(['main', 'addsign', 'cc']),
      status: z.string(),
      auto: z
        .enum(['applicant', 'empty', ...registry.decisions.keys()])
        .optional(),
      nodeKey: z.string(),
      nodeName: z.string(),
      assignee: UserRefSchema.nullable(),
      ...fields.task,
      comment: z.string().nullable(),
      actedAt: z.string().nullable(),
      createdAt: z.string(),
      workStartedAt: z
        .string()
        .nullable()
        .describe('When the actual assignee could first work on this task.'),
      parentTaskId: z.string().optional(),
      fromTaskId: z.string().optional(),
      allowed: z.array(taskAction).optional().meta({
        description: 'In `myTasks` only: what the caller may do now.',
      }),
      returnTargets: z
        .array(z.object({ target: z.string(), name: z.string() }))
        .optional(),
      needsComment: z
        .object({
          approve: z.boolean().optional(),
          reject: z.boolean().optional(),
          complete: z.boolean().optional(),
          return: z.boolean().optional(),
        })
        .optional(),
    })
    .meta({ ref: 'ApprovalFlowsTask' });

  const nodeViewSchema = z.object({
    id: z.string().optional(),
    containerId: z.string().optional(),
    containerKey: z.string().optional(),
    pluginView: z.unknown().optional(),
    unavailable: z.boolean().optional(),
    description: z.string().optional(),
    ...completionFields,
    key: z.string(),
    name: z.string(),
    type: z.string(),
    status: z.enum(['done', 'active', 'todo', 'skipped', 'stopped']),
    ended: z
      .enum(['rejected', 'returned', 'cancelled', 'skipped'])
      .optional()
      .meta({
        description:
          'How a finished step that holds other steps ended, when it did not succeed or was skipped.',
      }),
    tasks: z.array(TaskViewSchema),
    assignees: z.array(UserRefSchema).optional(),
  });

  const DocumentSchema = z
    .object({
      id: z.string().meta({ description: 'The document id.' }),
      reviewRequired: z.boolean().optional().meta({
        description:
          'Review the current document when a legacy resubmission has no content digest.',
      }),
      pluginDraft: z.boolean().optional().meta({
        description:
          'A draft an extension started for its applicant to submit or discard.',
      }),
      writeBackResults: z
        .array(
          z.object({
            path: z.string(),
            collection: z.string(),
            key: z.union([z.string(), z.number()]),
          }),
        )
        .optional(),
      documentNo: z.string().nullable().optional().meta({
        description:
          'The number its approval gave it on its first submission; null while it has none. Use `id` to address the document.',
      }),
      refKey: z
        .string()
        .nullable()
        .meta({ description: 'Optional external business reference.' }),
      approvalKey: z.string(),
      name: z.string(),
      icon: z.string(),
      status: documentStatus,
      revisionCause,
      title: z.string(),
      summary: json,
      initiator: UserRefSchema.nullable(),
      version: z.object({ id: z.string(), no: z.number().int() }).nullable(),
      run: z
        .object({
          id: z.string(),
          seq: z.number().int(),
          revision: openedRevision,
          status: z.string(),
          currentNodeKey: z.string().nullable(),
          startedAt: z.string(),
          endedAt: z.string().nullable(),
          nodes: z.array(nodeViewSchema),
        })
        .nullable(),
      values: json.meta({
        description: 'The fields the caller may see (api.md section 2.4).',
      }),
      draftLoss: z
        .object({
          labels: z.array(z.string()),
          fields: z.array(z.string()),
          concealed: z.boolean(),
        })
        .optional()
        .meta({
          description:
            'Applicant-only labels of incompatible inputs, visible field keys and whether any are hidden. Excluded values are never returned.',
        }),
      initialValues: json.nullable().meta({
        description:
          'The visible field values at the start of the current run, or null for a draft.',
      }),
      fields: z.array(FieldViewSchema),
      myTasks: z.array(TaskViewSchema),
      myCopies: z.array(CopySchema),
      actions: z.object({
        extensions: z
          .array(
            z.object({
              key: z.string(),
              taskId: z.string().optional(),
              choices: z
                .array(
                  z.object({
                    id: z.string(),
                    text: z.string().optional(),
                    userId: z.string().optional(),
                  }),
                )
                .optional(),
            }),
          )
          .optional(),
        submit: z.boolean(),
        resubmit: z.boolean(),
        edit: z.boolean(),
        delete: z.boolean(),
        cancel: z.boolean(),
        comment: z.boolean(),
        withdraw: z.object({
          allowed: z.boolean(),
          reason: z.string().optional(),
        }),
        terminate: z.boolean(),
        manage: z.boolean(),
        ...fields.actions,
      }),
      ui: uiSchema,
      uiUnavailable: z
        .boolean()
        .optional()
        .describe(
          'A custom step page exists but could not be loaded. Show the default form with a warning.',
        ),
    })
    .meta({ ref: 'ApprovalFlowsDocument' });

  const TaskListItemSchema = z
    .object({
      transferredTo: UserRefSchema.optional().describe(
        'The person this task was transferred to.',
      ),
      task: TaskViewSchema,
      containerKey: z.string().optional().meta({
        description:
          'The key of the step that holds the task’s step, when another step does.',
      }),
      copy: CopySchema.optional(),
      batch: z
        .object({
          revision: openedRevision,
          actions: z.array(z.enum(['approve', 'reject', 'return'])),
          approveNeedsComment: z.boolean().optional(),
        })
        .optional()
        .meta({
          description:
            'What the caller may decide without opening the document, with the `revision` to send. Absent where the step asks for a value.',
        }),
      document: DocumentSummarySchema,
      ui: assetsSchema.nullable(),
    })
    .meta({ ref: 'ApprovalFlowsTaskListItem' });

  const ActionResultSchema = z
    .object({
      document: DocumentSchema,
      task: TaskViewSchema,
      next: z
        .object({
          taskId: z.string(),
          documentId: z.string(),
        })
        .nullable()
        .meta({
          description: 'My next pending task, for "handle the next one".',
        }),
    })
    .meta({ ref: 'ApprovalFlowsActionResult' });

  const CountsSchema = z
    .object({
      pending: z.number().int(),
      toRevise: z.number().int().meta({
        description:
          'My documents I withdrew or got back, waiting for my changes. List them with `mine=true&status=returned`.',
      }),
      ccUnread: z.number().int(),
      ...fields.counts,
    })
    .meta({ ref: 'ApprovalFlowsCounts' });

  const TaskGroupsSchema = z
    .object({
      pending: z.array(TaskGroupSchema),
      done: z.array(TaskGroupSchema),
      cc: z.array(TaskGroupSchema),
      mine: z.array(TaskGroupSchema),
      ...fields.groups,
    })
    .meta({ ref: 'ApprovalFlowsTaskGroups' });

  const schemas: CenterSchemas = {
    TaskListQuery,
    PersonSchema,
    TaskViewSchema,
    DocumentSchema,
    TaskListItemSchema,
    ActionResultSchema,
    CountsSchema,
    TaskGroupsSchema,
  };
  schemasByApp.set(app, schemas);
  return schemas;
}
