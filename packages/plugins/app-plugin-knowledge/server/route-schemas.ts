/**
 * The shapes of `/knowledge` requests. They check types and strictness; the services check the rules of the content
 * (lengths, slugs, versions) with reasons of their own, the same for the API and for commands.
 */
import { z } from 'zod';

import type {
  AcceptKnowledgeProposalRequest,
  CreateKnowledgeDocRequest,
  KnowledgeAccess,
  KnowledgeAuthor,
  KnowledgeCapabilities,
  KnowledgeChunking,
  KnowledgeChunkingConfig,
  KnowledgeDoc,
  KnowledgeDocIndex,
  KnowledgeIndexRefreshMeta,
  KnowledgeDocSummary,
  KnowledgeEffectiveAccess,
  KnowledgeFileInfo,
  KnowledgePermissions,
  KnowledgeProposal,
  KnowledgeProposalStatus,
  KnowledgeSearchHit,
  KnowledgeSpaceSummary,
  KnowledgeSource,
  KnowledgeSubject,
  KnowledgeSubjectType,
  KnowledgeText,
  KnowledgeTree,
  KnowledgeVersion,
  KnowledgeUnindexedDoc,
  MoveKnowledgeDocRequest,
  ProposeKnowledgeRequest,
  ReplaceKnowledgePermissionsRequest,
  UpdateKnowledgeChunkingRequest,
  UpdateKnowledgeDocRequest,
} from '../shared/knowledge.js';

import type {
  EmbeddingServiceView,
  GenerationStatus,
  IndexingConfig,
  IndexingInstanceView,
  IndexingReceipt,
  IndexingSettingsView,
  IndexingStatus,
  JsonObject,
  SaveIndexingRequest,
  RebuildIndexingRequest,
  RetryIndexingRequest,
} from '../shared/indexing.js';

/** Transport-safe schemas for the single application-wide index. */
const indexingCount = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const indexingRevision = z
  .string()
  .regex(/^(0|[1-9][0-9]{0,18})$/)
  .refine((value) => BigInt(value) <= 9223372036854775807n);
const indexingUuid = z.uuid().regex(/^[0-9a-f-]+$/);
const indexingTime = z.iso.datetime();
const indexingJson: z.ZodType<JsonObject> = z.record(z.string(), z.json());
export const KnowledgeIndexingConfigSchema: z.ZodObject<
  { version: z.ZodLiteral<1>; key: z.ZodString; options: typeof indexingJson },
  z.core.$strict
> = z
  .strictObject({
    version: z.literal(1),
    key: z.string().min(1).max(64),
    options: indexingJson,
  })
  .meta({ ref: 'KnowledgeIndexingConfig' }) satisfies z.ZodType<IndexingConfig>;
const requestIdField: z.ZodUUID = indexingUuid.meta({
  description:
    'A new UUID for this change; sending it again answers the first receipt instead of changing anything twice.',
});
const expectedRevisionField: z.ZodString = indexingRevision.meta({
  description:
    'The settings revision the change is based on, as last read; a different current revision refuses the change.',
});
export const SaveIndexingBody: z.ZodObject<
  {
    requestId: typeof requestIdField;
    expectedRevision: typeof expectedRevisionField;
    config: z.ZodNullable<typeof KnowledgeIndexingConfigSchema>;
    acknowledgeFullRebuild: z.ZodBoolean;
  },
  z.core.$strict
> = z.strictObject({
  requestId: requestIdField,
  expectedRevision: expectedRevisionField,
  config: KnowledgeIndexingConfigSchema.nullable().meta({
    description: 'The indexer and its options; null turns indexing off.',
  }),
  acknowledgeFullRebuild: z.boolean().meta({
    description: 'Confirms that changing the indexer rebuilds the whole index.',
  }),
}) satisfies z.ZodType<SaveIndexingRequest>;
export const RebuildIndexingBody: z.ZodObject<
  {
    requestId: typeof requestIdField;
    expectedRevision: typeof expectedRevisionField;
    acknowledgeFullRebuild: z.ZodLiteral<true>;
  },
  z.core.$strict
> = z.strictObject({
  requestId: requestIdField,
  expectedRevision: expectedRevisionField,
  acknowledgeFullRebuild: z.literal(true).meta({
    description: 'Confirms that the whole index is rebuilt.',
  }),
}) satisfies z.ZodType<RebuildIndexingRequest>;
export const RetryIndexingBody: z.ZodObject<
  {
    requestId: typeof requestIdField;
    expectedRevision: typeof expectedRevisionField;
    generationId: z.ZodString;
    acknowledgeFullRebuild: z.ZodLiteral<true>;
  },
  z.core.$strict
> = z.strictObject({
  requestId: requestIdField,
  expectedRevision: expectedRevisionField,
  generationId: z.string().min(1).max(64).meta({
    description:
      'The index generation to retry, as the indexing status names it.',
  }),
  acknowledgeFullRebuild: z.literal(true).meta({
    description: 'Confirms that the generation is rebuilt in full.',
  }),
}) satisfies z.ZodType<RetryIndexingRequest>;
export const KnowledgeIndexingReceiptSchema: z.ZodType<IndexingReceipt> = z
  .strictObject({
    requestId: indexingUuid,
    revision: indexingRevision,
    changed: z.boolean(),
    enabled: z.boolean(),
    generationId: z.string().nullable(),
    acceptedAt: indexingTime,
  })
  .meta({ ref: 'KnowledgeIndexingReceipt' });
export const KnowledgeIndexingSettingsSchema: z.ZodType<IndexingSettingsView> =
  z
    .strictObject({
      revision: indexingRevision,
      config: KnowledgeIndexingConfigSchema.nullable(),
      updatedAt: indexingTime,
      capabilities: z.strictObject({
        configure: z.boolean(),
        rebuild: z.boolean(),
      }),
    })
    .meta({ ref: 'KnowledgeIndexingSettings' });
export const KnowledgeIndexingInstanceSchema: z.ZodType<IndexingInstanceView> =
  z
    .strictObject({
      key: z.string(),
      name: z.string(),
      type: z.string(),
      channels: z.array(
        z.strictObject({
          name: z.string(),
          kind: z.enum(['lexical', 'vector']),
        }),
      ),
      available: z.boolean(),
      reason: z.string().nullable(),
    })
    .meta({ ref: 'KnowledgeIndexingInstance' });
export const KnowledgeEmbeddingServiceSchema: z.ZodType<EmbeddingServiceView> =
  z
    .strictObject({
      name: z.string(),
      title: z.string(),
      provider: z.string(),
      models: z.array(
        z.strictObject({
          value: z.string(),
          label: z.string(),
          dimensions: z.number().int().min(1).max(8192).nullable(),
        }),
      ),
    })
    .meta({ ref: 'KnowledgeEmbeddingService' });
const KnowledgeIndexGenerationSchema: z.ZodType<GenerationStatus> = z
  .strictObject({
    id: z.string(),
    configRevision: indexingRevision,
    state: z.enum([
      'queued',
      'building',
      'failed',
      'active',
      'retired',
      'superseded',
      'dropping',
      'dropped',
    ]),
    type: z.string(),
    instanceKey: z.string(),
    scanComplete: z.boolean(),
    dimension: z.number().int().min(1).max(8192).nullable(),
    documents: z.strictObject({
      total: indexingCount.nullable(),
      done: indexingCount,
      pending: indexingCount,
      failed: indexingCount,
    }),
    chunks: z.strictObject({
      total: indexingCount.nullable(),
      prepared: indexingCount,
      committed: indexingCount,
    }),
    retryPolicy: z.literal('hostJobs'),
    error: z
      .strictObject({ reason: z.string(), message: z.string() })
      .nullable(),
    createdAt: indexingTime,
    publishedAt: indexingTime.nullable(),
    cleanupAfter: indexingTime.nullable(),
  })
  .meta({ ref: 'KnowledgeIndexGeneration' });
export const KnowledgeIndexingStatusSchema: z.ZodType<IndexingStatus> = z
  .strictObject({
    revision: indexingRevision,
    enabled: z.boolean(),
    availability: z.enum([
      'disabled',
      'unavailable',
      'building',
      'ready',
      'degraded',
    ]),
    reason: z.string().nullable(),
    serving: KnowledgeIndexGenerationSchema.nullable(),
    target: KnowledgeIndexGenerationSchema.nullable(),
    observedAt: indexingTime,
  })
  .meta({ ref: 'KnowledgeIndexingStatus' });
export const KnowledgeIndexingDirectoryMetaSchema: z.ZodType<{
  total: number;
  reason: string | null;
}> = z
  .strictObject({
    total: indexingCount,
    reason: z.string().nullable(),
  })
  .meta({ ref: 'KnowledgeIndexingDirectoryMeta' });

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

const id: z.ZodString = z.string().min(1);
const flag: z.ZodOptional<z.ZodEnum<{ true: 'true'; false: 'false' }>> = z
  .enum(['true', 'false'])
  .optional();
const pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>> = z.coerce
  .number()
  .int()
  .min(1)
  .max(MAX_PAGE_SIZE)
  .default(DEFAULT_PAGE_SIZE);
const page: z.ZodDefault<z.ZodCoercedNumber<unknown>> = z.coerce
  .number()
  .int()
  .min(1)
  .default(1);
const versionNumber: z.ZodCoercedNumber<unknown> = z.coerce
  .number()
  .int()
  .min(1);

export interface DocParams {
  readonly docId: string;
}
export const DocParams: z.ZodObject<{ docId: typeof id }, z.core.$strip> =
  z.object({
    docId: id.describe('The doc identifier.'),
  }) satisfies z.ZodType<DocParams>;

export interface VersionParams extends DocParams {
  readonly version: number;
}
export const VersionParams: z.ZodObject<
  { docId: typeof id; version: typeof versionNumber },
  z.core.$strip
> = z.object({
  docId: id.describe('The doc identifier.'),
  version: versionNumber.describe('The version to read or restore.'),
}) satisfies z.ZodType<VersionParams, unknown>;

export interface ProposalParams {
  readonly proposalId: string;
}
export const ProposalParams: z.ZodObject<
  { proposalId: typeof id },
  z.core.$strip
> = z.object({
  proposalId: id.describe('The proposal identifier.'),
}) satisfies z.ZodType<ProposalParams>;

export interface TicketParams {
  readonly ticketId: string;
}
export const TicketParams: z.ZodObject<{ ticketId: typeof id }, z.core.$strip> =
  z.object({
    ticketId: id.describe('The ticket identifier.'),
  }) satisfies z.ZodType<TicketParams>;

/** A space by its kind and key; the key is empty for a space that has none. */
export interface SpaceQuery {
  readonly scope: string;
  readonly scopeId: string;
}
const spaceQuery: { scope: z.ZodString; scopeId: z.ZodDefault<z.ZodString> } = {
  scope: z.string().min(1).describe('The registered knowledge space kind.'),
  scopeId: z.string().default(''),
};

export interface SpacesQuery extends SpaceQuery {
  readonly archived?: 'true' | 'false';
}
export const SpacesQuery: z.ZodObject<
  typeof spaceQuery & { archived: typeof flag },
  z.core.$strip
> = z.object({
  ...spaceQuery,
  archived: flag.describe('Filter by archive state.'),
}) satisfies z.ZodType<SpacesQuery, unknown>;

export interface SearchQuery {
  readonly scope?: string;
  readonly scopeId: string;
  readonly q: string;
  readonly pageSize?: number;
  readonly explain?: 'true' | 'false';
}
export const SearchQuery: z.ZodObject<
  {
    scope: z.ZodOptional<typeof spaceQuery.scope>;
    scopeId: typeof spaceQuery.scopeId;
    q: z.ZodDefault<z.ZodString>;
    pageSize: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    explain: typeof flag;
  },
  z.core.$strip
> = z
  .object({
    scope: spaceQuery.scope.optional(),
    scopeId: spaceQuery.scopeId,
    q: z.string().default('').describe('Text to search for.'),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_SIZE)
      .optional()
      .meta({
        description:
          'How many hits at most; the application’s recall settings decide by default (20 unless changed).',
      }),
    explain: flag.meta({
      description:
        '`true` adds `explain` to each hit (how it was ranked), for someone who manages the space or the search settings; others get the hits without it.',
    }),
  })
  .refine((query) => query.scope !== undefined || !query.scopeId, {
    path: ['scopeId'],
    message: 'A non-empty owner requires a scope.',
  }) satisfies z.ZodType<SearchQuery, unknown>;

export const SpaceOnlyQuery: z.ZodObject<typeof spaceQuery, z.core.$strip> =
  z.object(spaceQuery) satisfies z.ZodType<SpaceQuery, unknown>;

const chunkingShape = z.object({
  headingDepth: z
    .number()
    .int()
    .meta({ description: 'The deepest heading a section starts at: 1–3.' }),
  target: z.number().int().meta({
    description:
      'The size, in characters, the pieces of a long section aim at: 200–8000.',
  }),
  max: z.number().int().meta({
    description:
      'A section longer than this many characters is cut between paragraphs: 200–8000, at least `target`.',
  }),
});

export const ChunkingBody: z.ZodObject<
  {
    scope: z.ZodString;
    scopeId: z.ZodDefault<z.ZodString>;
    override: z.ZodNullable<
      z.ZodObject<
        { headingDepth: z.ZodNumber; target: z.ZodNumber; max: z.ZodNumber },
        z.core.$strict
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
  scope: z.string().min(1).describe('The registered knowledge space kind.'),
  scopeId: z.string().default('').describe('The scope identifier.'),
  override: z
    .strictObject({
      headingDepth: z.number().int(),
      target: z.number().int(),
      max: z.number().int(),
    })
    .nullable()
    .meta({
      description:
        'The space’s own chunking; null follows the application’s default.',
    }),
}) satisfies z.ZodType<UpdateKnowledgeChunkingRequest, unknown>;

export interface PageQuery {
  readonly page: number;
  readonly pageSize: number;
}
export const PageQuery: z.ZodObject<
  { page: typeof page; pageSize: typeof pageSize },
  z.core.$strip
> = z.object({
  page: page.describe('The page number, starting at 1.'),
  pageSize: pageSize.describe('The maximum number of records to return.'),
}) satisfies z.ZodType<PageQuery, unknown>;

export interface ProposalsQuery extends PageQuery {
  readonly status: KnowledgeProposalStatus;
  readonly scope?: string;
  readonly scopeId: string;
  readonly docId?: string;
  readonly decidable?: 'true' | 'false';
}
export const ProposalsQuery: z.ZodObject<
  {
    status: z.ZodDefault<
      z.ZodEnum<{
        pending: 'pending';
        accepted: 'accepted';
        rejected: 'rejected';
        withdrawn: 'withdrawn';
      }>
    >;
    scope: z.ZodOptional<z.ZodString>;
    scopeId: z.ZodDefault<z.ZodString>;
    docId: z.ZodOptional<typeof id>;
    decidable: typeof flag;
    page: typeof page;
    pageSize: typeof pageSize;
  },
  z.core.$strip
> = z.object({
  status: z
    .enum(['pending', 'accepted', 'rejected', 'withdrawn'])
    .default('pending')
    .describe('The status to set or filter by.'),
  scope: z
    .string()
    .min(1)
    .optional()
    .describe('The registered knowledge space kind.'),
  scopeId: z.string().default('').describe('The scope identifier.'),
  docId: id.optional().describe('The doc identifier.'),
  decidable: flag.describe('Only proposals the caller may decide.'),
  page: page.describe('The page number, starting at 1.'),
  pageSize: pageSize.describe('The maximum number of records to return.'),
}) satisfies z.ZodType<ProposalsQuery, unknown>;

export interface FileQuery {
  readonly version?: number;
  readonly download?: 'true' | 'false';
}
export const FileQuery: z.ZodObject<
  { version: z.ZodOptional<typeof versionNumber>; download: typeof flag },
  z.core.$strip
> = z.object({
  version: versionNumber.optional().describe('The version to read or restore.'),
  download: flag,
}) satisfies z.ZodType<FileQuery, unknown>;

export const CreateDocBody: z.ZodObject<
  {
    scope: z.ZodString;
    scopeId: z.ZodDefault<z.ZodString>;
    kind: z.ZodOptional<z.ZodEnum<{ article: 'article'; folder: 'folder' }>>;
    parentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    title: z.ZodString;
    slug: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    content: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  scope: z.string().describe('The registered knowledge space kind.'),
  scopeId: z.string().default('').describe('The scope identifier.'),
  kind: z
    .enum(['article', 'folder'])
    .optional()
    .describe(
      'Create an article (default) or a folder; upload files separately.',
    ),
  parentId: z.string().nullable().optional().describe('The parent identifier.'),
  title: z.string().describe('The display title.'),
  slug: z.string().optional().describe('The document’s stable URL slug.'),
  summary: z.string().optional().describe('A short summary for discovery.'),
  content: z.string().optional().describe('The Markdown content.'),
}) satisfies z.ZodType<CreateKnowledgeDocRequest, unknown>;

export const UpdateDocBody: z.ZodObject<
  {
    expectedVersion: z.ZodNumber;
    title: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    content: z.ZodOptional<z.ZodString>;
    note: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  expectedVersion: z
    .number()
    .int()
    .describe('The document version last read; reject if it has changed.'),
  title: z.string().optional().describe('The display title.'),
  summary: z.string().optional().describe('A short summary for discovery.'),
  content: z.string().optional().describe('The Markdown content.'),
  note: z.string().optional().describe('A note explaining this change.'),
}) satisfies z.ZodType<UpdateKnowledgeDocRequest>;

export const MoveDocBody: z.ZodObject<
  {
    parentId: z.ZodNullable<z.ZodString>;
    sortOrder: z.ZodOptional<z.ZodNumber>;
  },
  z.core.$strict
> = z.strictObject({
  parentId: z.string().nullable().describe('The parent identifier.'),
  sortOrder: z
    .number()
    .int()
    .optional()
    .describe('The position among sibling documents.'),
}) satisfies z.ZodType<MoveKnowledgeDocRequest>;

export interface ReparseBody {
  readonly version?: number;
}
export const ReparseBody: z.ZodObject<
  { version: z.ZodOptional<z.ZodNumber> },
  z.core.$strict
> = z.strictObject({
  version: z
    .number()
    .int()
    .optional()
    .describe('The version to read or restore.'),
}) satisfies z.ZodType<ReparseBody>;

export const ProposeBody: z.ZodObject<
  {
    kind: z.ZodEnum<{ update: 'update'; create: 'create'; verify: 'verify' }>;
    reason: z.ZodString;
    docId: z.ZodOptional<z.ZodString>;
    scope: z.ZodOptional<z.ZodString>;
    scopeId: z.ZodOptional<z.ZodString>;
    parentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    title: z.ZodOptional<z.ZodString>;
    slug: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    content: z.ZodOptional<z.ZodString>;
    baseVersion: z.ZodOptional<z.ZodNumber>;
  },
  z.core.$strict
> = z.strictObject({
  kind: z
    .enum(['update', 'create', 'verify'])
    .describe(
      'Propose creating a document, updating an existing document, or verifying its current content: create, update, or verify.',
    ),
  reason: z.string(),
  docId: z.string().optional().describe('The doc identifier.'),
  scope: z.string().optional().describe('The registered knowledge space kind.'),
  scopeId: z.string().optional().describe('The scope identifier.'),
  parentId: z.string().nullable().optional().describe('The parent identifier.'),
  title: z.string().optional().describe('The display title.'),
  slug: z.string().optional().describe('The document’s stable URL slug.'),
  summary: z.string().optional().describe('A short summary for discovery.'),
  content: z.string().optional().describe('The Markdown content.'),
  baseVersion: z.number().int().optional(),
}) satisfies z.ZodType<ProposeKnowledgeRequest>;

export const AcceptBody: z.ZodObject<
  {
    comment: z.ZodOptional<z.ZodString>;
    confirmStale: z.ZodOptional<z.ZodBoolean>;
  },
  z.core.$strict
> = z.strictObject({
  comment: z
    .string()
    .optional()
    .describe('The reason for accepting or rejecting the proposal.'),
  confirmStale: z
    .boolean()
    .optional()
    .describe(
      'Confirm applying a proposal based on an older document version.',
    ),
}) satisfies z.ZodType<AcceptKnowledgeProposalRequest>;

export interface RejectBody {
  readonly comment?: string;
}
export const RejectBody: z.ZodObject<
  { comment: z.ZodOptional<z.ZodString> },
  z.core.$strict
> = z.strictObject({
  comment: z
    .string()
    .optional()
    .describe('The reason for accepting or rejecting the proposal.'),
}) satisfies z.ZodType<RejectBody>;

/** The text fields of `POST /knowledge/docs/upload`, beside its `file`. */
export interface UploadFields {
  readonly scope: string;
  readonly scopeId: string;
  readonly parentId?: string;
  readonly title?: string;
  readonly slug?: string;
  readonly summary?: string;
}
export const UploadFields: z.ZodObject<
  typeof spaceQuery & {
    parentId: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    slug: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  ...spaceQuery,
  parentId: z.string().optional().describe('The parent identifier.'),
  title: z.string().optional().describe('The display title.'),
  slug: z.string().optional().describe('The document’s stable URL slug.'),
  summary: z.string().optional().describe('A short summary for discovery.'),
}) satisfies z.ZodType<UploadFields, unknown>;

/** The text fields of `POST /knowledge/docs/:docId/replaceFile`, beside its `file`. */
export interface ReplaceFileFields {
  readonly expectedVersion?: number;
  readonly note?: string;
}
export const ReplaceFileFields: z.ZodObject<
  {
    expectedVersion: z.ZodOptional<typeof versionNumber>;
    note: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  expectedVersion: versionNumber
    .optional()
    .describe('The document version last read; reject if it has changed.'),
  note: z.string().optional().describe('A note explaining this change.'),
}) satisfies z.ZodType<ReplaceFileFields, unknown>;

/** The text fields of `POST /knowledge/proposals/upload`, beside its `file`. */
export interface ProposeFileFields {
  readonly kind: 'create' | 'update';
  readonly reason: string;
  readonly docId?: string;
  readonly scope?: string;
  readonly scopeId: string;
  readonly parentId?: string;
  readonly title?: string;
  readonly slug?: string;
  readonly summary?: string;
  readonly baseVersion?: number;
}
export const ProposeFileFields: z.ZodObject<
  {
    kind: z.ZodEnum<{ create: 'create'; update: 'update' }>;
    reason: z.ZodString;
    docId: z.ZodOptional<z.ZodString>;
    scope: z.ZodOptional<z.ZodString>;
    scopeId: z.ZodDefault<z.ZodString>;
    parentId: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    slug: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    baseVersion: z.ZodOptional<typeof versionNumber>;
  },
  z.core.$strict
> = z.strictObject({
  kind: z
    .enum(['create', 'update'])
    .describe(
      'Propose creating a file document (create) or replacing an existing file document (update).',
    ),
  reason: z.string(),
  docId: z.string().optional().describe('The doc identifier.'),
  scope: z.string().optional().describe('The registered knowledge space kind.'),
  scopeId: z.string().default('').describe('The scope identifier.'),
  parentId: z.string().optional().describe('The parent identifier.'),
  title: z.string().optional().describe('The display title.'),
  slug: z.string().optional().describe('The document’s stable URL slug.'),
  summary: z.string().optional().describe('A short summary for discovery.'),
  baseVersion: versionNumber.optional(),
}) satisfies z.ZodType<ProposeFileFields, unknown>;

export const PermissionsBody: z.ZodObject<
  {
    mode: z.ZodEnum<{ inherit: 'inherit'; custom: 'custom' }>;
    entries: z.ZodArray<
      z.ZodObject<
        {
          subject: z.ZodObject<
            { type: z.ZodString; id: z.ZodString },
            z.core.$strict
          >;
          level: z.ZodEnum<{
            read: 'read';
            propose: 'propose';
            edit: 'edit';
            manage: 'manage';
          }>;
        },
        z.core.$strict
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
  mode: z
    .enum(['inherit', 'custom'])
    .describe(
      'inherit adds this document’s entries to its parent’s access (the space default at the root); custom uses only its own entries. Space managers always retain manage access.',
    ),
  entries: z
    .array(
      z.strictObject({
        subject: z.strictObject({
          type: z.string().min(1).max(32),
          id: z.string().min(1).max(128),
        }),
        level: z.enum(['read', 'propose', 'edit', 'manage']),
      }),
    )
    .max(200)
    .describe('Permission entries to apply.'),
}) satisfies z.ZodType<ReplaceKnowledgePermissionsRequest>;

/** At most this many subjects a picker's search answers. */
export const MAX_SUBJECTS = 50;

export interface SubjectsQuery extends SpaceQuery {
  readonly q: string;
  readonly type?: string;
  readonly pageSize: number;
}
export const SubjectsQuery: z.ZodObject<
  typeof spaceQuery & {
    q: z.ZodDefault<z.ZodString>;
    type: z.ZodOptional<z.ZodString>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
  },
  z.core.$strip
> = z.object({
  ...spaceQuery,
  q: z.string().default('').describe('Text to search for.'),
  type: z
    .string()
    .min(1)
    .optional()
    .describe('The type of relationship or record.'),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_SUBJECTS)
    .default(DEFAULT_PAGE_SIZE)
    .describe('The maximum number of records to return.'),
}) satisfies z.ZodType<SubjectsQuery, unknown>;

/*
 * The documented shapes of what the routes answer, each held to the view type the service returns.
 */

const dateTime = (): z.ZodString => z.string().meta({ format: 'date-time' });

const binaryFile: z.ZodString = z
  .string()
  .meta({ format: 'binary', description: 'The file.' });

/** `POST /docs/upload` as the document shows it: `file` beside the text fields. */
export const UploadForm: z.ZodObject<
  typeof spaceQuery & {
    file: typeof binaryFile;
    parentId: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    slug: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  file: binaryFile.describe('The file to upload.'),
  ...spaceQuery,
  parentId: z.string().optional().describe('The parent identifier.'),
  title: z
    .string()
    .optional()
    .meta({ description: "The entry's title; the file's name when absent." }),
  slug: z.string().optional().describe('The document’s stable URL slug.'),
  summary: z.string().optional().describe('A short summary for discovery.'),
});

/** `POST /docs/:docId/replaceFile` as the document shows it. */
export const ReplaceFileForm: z.ZodObject<
  {
    file: typeof binaryFile;
    expectedVersion: z.ZodOptional<typeof versionNumber>;
    note: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  file: binaryFile.describe('The file to upload.'),
  expectedVersion: versionNumber.optional().meta({
    description: 'The version read; the current one when absent.',
  }),
  note: z.string().optional().describe('A note explaining this change.'),
});

/** `POST /proposals/upload` as the document shows it. */
export const ProposeFileForm: z.ZodObject<
  {
    file: typeof binaryFile;
    kind: z.ZodEnum<{ create: 'create'; update: 'update' }>;
    reason: z.ZodString;
    docId: z.ZodOptional<z.ZodString>;
    scope: z.ZodOptional<z.ZodString>;
    scopeId: z.ZodDefault<z.ZodString>;
    parentId: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    slug: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    baseVersion: z.ZodOptional<typeof versionNumber>;
  },
  z.core.$strict
> = z.strictObject({
  file: binaryFile.describe('The file to upload.'),
  kind: z.enum(['create', 'update']).meta({
    description: '`create` a new file entry, or `update` one with this file.',
  }),
  reason: z.string(),
  docId: z
    .string()
    .optional()
    .meta({ description: 'The file entry an `update` replaces.' }),
  scope: z.string().optional().describe('The registered knowledge space kind.'),
  scopeId: z.string().default('').describe('The scope identifier.'),
  parentId: z.string().optional().describe('The parent identifier.'),
  title: z.string().optional().describe('The display title.'),
  slug: z.string().optional().describe('The document’s stable URL slug.'),
  summary: z.string().optional().describe('A short summary for discovery.'),
  baseVersion: versionNumber.optional(),
});

const accessShape = {
  read: z.boolean(),
  propose: z.boolean(),
  edit: z.boolean(),
  manage: z.boolean(),
};
export const KnowledgeAccessSchema: z.ZodType<KnowledgeAccess> = z
  .object(accessShape)
  .meta({
    ref: 'KnowledgeAccess',
    description: 'What the caller may do; each implies the ones before it.',
  });

export const KnowledgeFileInfoSchema: z.ZodType<KnowledgeFileInfo> = z
  .object({
    id: z.string(),
    filename: z.string(),
    ext: z
      .string()
      .meta({ description: 'Lower-case, without the dot; empty without one.' }),
    mimeType: z.string(),
    size: z.number().int(),
    parseStatus: z
      .enum(['parsing', 'ready', 'failed', 'unsupported'])
      .nullable()
      .meta({
        description:
          'Where the extraction of its text stands; null for a proposed file.',
      }),
    parseError: z.string().nullable(),
    contentUrl: z.string().meta({ description: 'Serves the bytes.' }),
    downloadUrl: z
      .string()
      .meta({ description: 'Serves the bytes as an attachment.' }),
  })
  .meta({ ref: 'KnowledgeFileInfo' });

export const KnowledgeAuthorSchema: z.ZodType<KnowledgeAuthor> = z
  .object({
    kind: z.string().meta({
      description: '`user`, `system`, or an actor kind the application names.',
    }),
    id: z.string().nullable(),
    name: z.string().nullable(),
  })
  .meta({ ref: 'KnowledgeAuthor' });

export const KnowledgeSourceSchema: z.ZodType<KnowledgeSource> = z
  .object({
    kind: z.string(),
    id: z.string(),
    title: z.string().nullable().optional(),
    url: z.string().nullable().optional(),
  })
  .meta({
    ref: 'KnowledgeSource',
    description: 'What a version or a proposal came from, such as an issue.',
  });

const accessMode = z.enum(['inherit', 'custom']);

const docSummaryShape = {
  id: z.string(),
  kind: z.enum(['folder', 'article', 'file']),
  spaceId: z.string(),
  scope: z.string(),
  scopeId: z.string(),
  parentId: z.string().nullable(),
  sortOrder: z.number(),
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  version: z.number().int().meta({ description: '0 for a folder.' }),
  file: KnowledgeFileInfoSchema.nullable(),
  verifiedAt: dateTime().nullable(),
  archivedAt: dateTime().nullable(),
  updatedAt: dateTime(),
  updatedBy: KnowledgeAuthorSchema,
  childCount: z.number().int(),
  pendingProposals: z.number().int(),
  access: KnowledgeAccessSchema,
  accessMode,
  accessEntries: z.number().int(),
};
export const KnowledgeDocSummarySchema: z.ZodType<KnowledgeDocSummary> = z
  .object(docSummaryShape)
  .meta({ ref: 'KnowledgeDocSummary' });

export const KnowledgeDocSchema: z.ZodType<KnowledgeDoc> = z
  .object({
    ...docSummaryShape,
    content: z.string().meta({
      description:
        "An article's Markdown; a file's extracted text (empty until parsed); empty for a folder.",
    }),
    contentHash: z.string(),
    verifiedBy: KnowledgeAuthorSchema.nullable(),
    breadcrumbs: z
      .array(z.object({ id: z.string(), slug: z.string(), title: z.string() }))
      .meta({ description: "Root first, the document's parent last." }),
  })
  .meta({ ref: 'KnowledgeDoc' });

export const KnowledgeVersionSchema: z.ZodType<KnowledgeVersion> = z
  .object({
    docId: z.string(),
    version: z.number().int(),
    title: z.string(),
    summary: z.string(),
    content: z
      .string()
      .optional()
      .meta({ description: 'Present when one version is read.' }),
    contentHash: z.string(),
    file: KnowledgeFileInfoSchema.nullable(),
    author: KnowledgeAuthorSchema,
    source: KnowledgeSourceSchema.nullable(),
    runId: z.string().nullable(),
    proposalId: z.string().nullable(),
    approvedBy: KnowledgeAuthorSchema.nullable(),
    note: z.string().nullable(),
    createdAt: dateTime(),
  })
  .meta({ ref: 'KnowledgeVersion' });

export const KnowledgeSpaceDocsSchema: z.ZodType<
  KnowledgeTree['spaces'][number]
> = z
  .object({
    space: z.object({
      scope: z.string(),
      scopeId: z.string(),
      id: z
        .string()
        .nullable()
        .meta({ description: 'Null until its first document.' }),
      title: z.string().nullable(),
      inherited: z.boolean().meta({
        description:
          "Shown in the requested space's view because that space inherits it.",
      }),
      access: KnowledgeAccessSchema,
    }),
    docs: z.array(KnowledgeDocSummarySchema),
  })
  .meta({ ref: 'KnowledgeSpaceDocs' });

export const KnowledgeSpaceSummarySchema: z.ZodType<KnowledgeSpaceSummary> = z
  .object({
    space: z.object({
      scope: z.string(),
      scopeId: z.string(),
      id: z.string().nullable(),
      title: z.string().nullable(),
      inherited: z.boolean(),
      access: KnowledgeAccessSchema,
    }),
    documents: z.number().int().nonnegative().meta({
      description: 'Readable live articles and files; excludes folders.',
    }),
    archivedDocuments: z.number().int().nonnegative().meta({
      description: 'Archived articles and files the viewer may restore.',
    }),
  })
  .meta({ ref: 'KnowledgeSpaceSummary' });

// Not `KnowledgeSearch…`: an application's own `/api/knowledgeSearch` routes own that prefix.
export const KnowledgeHitSchema: z.ZodType<KnowledgeSearchHit> = z
  .object({
    docId: z.string(),
    kind: z.enum(['folder', 'article', 'file']),
    slug: z.string(),
    title: z.string(),
    version: z.number().int(),
    scope: z.string(),
    scopeId: z.string(),
    inherited: z.boolean(),
    folderPath: z.array(z.string()).optional(),
    spaceTitle: z.string().nullable().optional(),
    headingPath: z.array(z.string()),
    anchor: z.string().nullable(),
    lines: z
      .tuple([z.number().int(), z.number().int()])
      .meta({ description: 'The first and last line of the section.' }),
    excerpt: z.string(),
    titleMatch: z.boolean(),
    updatedAt: dateTime(),
    score: z.number(),
    providers: z.array(
      z.object({
        name: z.string(),
        rank: z.number().int(),
        score: z.number(),
      }),
    ),
    reranked: z.number().nullable(),
    explain: z
      .object({
        normalized: z.number().meta({
          description:
            'The fused score over the most the providers that answered could give: 0–1, what the minimum relevance compares.',
        }),
        providers: z.array(
          z.object({
            name: z.string(),
            rank: z.number().int(),
            score: z.number(),
            weight: z.number(),
          }),
        ),
        reranked: z.number().nullable(),
      })
      .optional()
      .meta({
        description:
          'How it was ranked: only with `explain=true`, for someone who manages the space or the search settings.',
      }),
  })
  .meta({ ref: 'KnowledgeHit' });

export const KnowledgeChunkingSchema: z.ZodType<KnowledgeChunking> =
  chunkingShape.meta({ ref: 'KnowledgeChunking' });

export const KnowledgeChunkingConfigSchema: z.ZodType<KnowledgeChunkingConfig> =
  z
    .object({
      defaults: KnowledgeChunkingSchema,
      override: KnowledgeChunkingSchema.nullable(),
      effective: KnowledgeChunkingSchema,
      rechunking: z.boolean().meta({
        description:
          'Whether the space’s documents are being cut again in the background.',
      }),
      canManage: z.boolean(),
    })
    .meta({ ref: 'KnowledgeChunkingConfig' });

const indexState = z.enum(['pending', 'done', 'failed']);

export const KnowledgeDocIndexSchema: z.ZodType<KnowledgeDocIndex> = z
  .object({
    docId: z.string(),
    version: z.number().int(),
    enabled: z.boolean().meta({
      description:
        'Whether semantic search indexes the sections; without it every state is null.',
    }),
    total: z.number().int(),
    indexed: z.number().int(),
    pending: z.number().int(),
    failed: z.number().int(),
    state: indexState.nullable(),
    chunks: z.array(
      z.object({
        ordinal: z.number().int(),
        headingPath: z.array(z.string()),
        anchor: z.string().nullable(),
        lines: z.tuple([z.number().int(), z.number().int()]),
        chars: z.number().int(),
        state: indexState.nullable(),
        error: z.string().nullable(),
      }),
    ),
  })
  .meta({ ref: 'KnowledgeDocIndex' });

export const KnowledgeUnindexedDocSchema: z.ZodType<KnowledgeUnindexedDoc> = z
  .object({
    docId: z.string(),
    title: z.string(),
    kind: z.enum(['folder', 'article', 'file']),
    pending: z.number().int(),
    failed: z.number().int(),
    error: z.string().nullable(),
  })
  .meta({ ref: 'KnowledgeUnindexedDoc' });

export const KnowledgeIndexRefreshMetaSchema: z.ZodType<KnowledgeIndexRefreshMeta> =
  z
    .object({
      notifications: z.enum(['none', 'partial', 'complete']).optional().meta({
        description:
          'Committed indexer notification coverage. Only complete coverage with an acknowledged topic permits infrequent reconciliation; absent metadata requires polling.',
      }),
    })
    .meta({ ref: 'KnowledgeIndexRefreshMeta' });

export const KnowledgeDocIndexResponseSchema: z.ZodType<{
  data: KnowledgeDocIndex;
  meta: KnowledgeIndexRefreshMeta;
}> = z
  .object({
    data: KnowledgeDocIndexSchema,
    meta: KnowledgeIndexRefreshMetaSchema,
  })
  .meta({ ref: 'KnowledgeDocIndexResponse' });

export interface KnowledgeIndexingMeta extends KnowledgeIndexRefreshMeta {
  readonly enabled: boolean;
}
export const KnowledgeIndexingMetaSchema: z.ZodType<KnowledgeIndexingMeta> =
  z.object({
    enabled: z.boolean().meta({
      description: 'Whether semantic search is on; the list is empty without.',
    }),
    notifications: z.enum(['none', 'partial', 'complete']).optional().meta({
      description:
        'Committed indexer notification coverage; absent metadata requires polling.',
    }),
  });

export const KnowledgeTextSchema: z.ZodType<KnowledgeText> = z
  .union([z.string(), z.object({ key: z.string(), ns: z.string() })])
  .meta({
    ref: 'KnowledgeText',
    description: 'Plain text, or a key in an i18n namespace.',
  });

export const KnowledgeSubjectSchema: z.ZodType<KnowledgeSubject> = z
  .object({
    type: z.string(),
    id: z.string(),
    label: KnowledgeTextSchema,
    hint: KnowledgeTextSchema.nullable().optional(),
    known: z.boolean().optional().meta({
      description: 'False for a subject the application no longer knows.',
    }),
  })
  .meta({ ref: 'KnowledgeSubject' });

export const KnowledgeSubjectTypeSchema: z.ZodType<KnowledgeSubjectType> = z
  .object({
    type: z.string(),
    title: KnowledgeTextSchema,
    icon: z.enum(['user', 'group', 'role', 'agent', 'organization']),
  })
  .meta({ ref: 'KnowledgeSubjectType' });

export interface KnowledgeSubjectsMeta {
  readonly types: readonly KnowledgeSubjectType[];
}
export const KnowledgeSubjectsMetaSchema: z.ZodType<KnowledgeSubjectsMeta> =
  z.object({ types: z.array(KnowledgeSubjectTypeSchema) });

const permissionEntry = z.object({
  subject: KnowledgeSubjectSchema,
  level: z.enum(['read', 'propose', 'edit', 'manage']),
});

export const KnowledgePermissionsSchema: z.ZodType<KnowledgePermissions> = z
  .object({
    docId: z.string(),
    mode: accessMode,
    entries: z.array(permissionEntry),
    inherited: z
      .array(
        z.object({
          from: z.union([
            z.object({ kind: z.literal('space') }),
            z.object({
              kind: z.literal('doc'),
              id: z.string(),
              title: z.string(),
              mode: accessMode,
            }),
          ]),
          entries: z.array(permissionEntry),
        }),
      )
      .meta({
        description:
          "Nearest first: each ancestor up to the first `custom` one, then the space's default. Empty for a `custom` node.",
      }),
    types: z.array(KnowledgeSubjectTypeSchema),
  })
  .meta({ ref: 'KnowledgePermissions' });

export const KnowledgeEffectiveAccessSchema: z.ZodType<KnowledgeEffectiveAccess> =
  z
    .object({
      docId: z.string(),
      level: z.enum(['none', 'read', 'propose', 'edit', 'manage']),
      access: KnowledgeAccessSchema,
      source: z
        .union([
          z.object({ kind: z.literal('none') }),
          z.object({ kind: z.literal('space') }),
          z.object({ kind: z.literal('manager') }),
          z.object({
            kind: z.literal('entry'),
            docId: z.string(),
            docTitle: z.string(),
            subject: KnowledgeSubjectSchema,
          }),
        ])
        .meta({ description: 'Where the access comes from.' }),
      mode: accessMode,
      entryCount: z.number().int(),
      restrictedBy: z
        .object({ id: z.string(), title: z.string() })
        .nullable()
        .meta({
          description:
            'The nearest ancestor-or-self in `custom` mode, or null.',
        }),
    })
    .meta({ ref: 'KnowledgeEffectiveAccess' });

export const KnowledgeProposalSchema: z.ZodType<KnowledgeProposal> = z
  .object({
    id: z.string(),
    kind: z.enum(['update', 'create', 'verify']),
    status: z.enum(['pending', 'accepted', 'rejected', 'withdrawn']),
    scope: z.string(),
    scopeId: z.string(),
    spaceTitle: z.string().nullable(),
    docId: z.string().nullable(),
    docTitle: z.string(),
    docSlug: z.string().nullable(),
    parentId: z.string().nullable(),
    title: z.string().nullable(),
    slug: z.string().nullable(),
    summary: z.string().nullable(),
    content: z.string().nullable(),
    file: KnowledgeFileInfoSchema.nullable(),
    baseVersion: z.number().int().nullable(),
    currentVersion: z.number().int().nullable(),
    stale: z.boolean().meta({
      description:
        'The document moved past `baseVersion`: accepting overwrites what changed since.',
    }),
    baseContent: z.string().nullable().optional().meta({
      description: 'The content at `baseVersion`, when one proposal is read.',
    }),
    currentContent: z
      .string()
      .nullable()
      .optional()
      .meta({ description: 'The content now, when one proposal is read.' }),
    reason: z.string(),
    proposer: KnowledgeAuthorSchema,
    authorizedBy: KnowledgeAuthorSchema,
    source: KnowledgeSourceSchema.nullable(),
    runId: z.string().nullable(),
    decidedBy: KnowledgeAuthorSchema.nullable(),
    decidedAt: dateTime().nullable(),
    comment: z.string().nullable(),
    appliedVersion: z.number().int().nullable(),
    createdAt: dateTime(),
    canDecide: z
      .boolean()
      .meta({ description: 'Whether the caller may accept or reject it now.' }),
  })
  .meta({ ref: 'KnowledgeProposal' });

export interface KnowledgePageMeta {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}
export const KnowledgePageMetaSchema: z.ZodType<KnowledgePageMeta> = z
  .object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  })
  .meta({ ref: 'KnowledgePageMeta' });

export interface KnowledgeTotalMeta {
  readonly total: number;
}
export const KnowledgeTotalMetaSchema: z.ZodType<KnowledgeTotalMeta> = z.object(
  { total: z.number().int() },
);

/** `meta` of a ranking, which has no next page. */
export const KnowledgeEmptyMetaSchema: z.ZodType<Record<string, never>> =
  z.object({});

export const KnowledgeCapabilitiesSchema: z.ZodType<KnowledgeCapabilities> = z
  .object({
    proposals: z.boolean().optional(),
    semanticSearch: z.boolean().meta({
      description:
        'Whether the application has registered a knowledge indexer.',
    }),
  })
  .meta({ ref: 'KnowledgeCapabilities' });
