import { manifestItemSchema } from '../code/hook-metadata.js';
/**
 * The request and response schemas of approval management (`docs/approval/spec/api.md` section 6). Response schemas
 * are typed with the management service's views, so a view and its documentation cannot drift apart.
 */
import {
  dataOperations,
  hookAccessSchema,
} from '../../shared/definition/access.js';
import { z } from 'zod';

import {
  noticeEvents,
  type ApplicationNoticeTemplates,
} from '../../shared/notifications/templates.js';
import { APPROVAL_KEY_PATTERN } from '../../shared/names.js';
import type { HookDataOptions } from '../code/hook-data.js';
import type {
  ApprovalDiff,
  ApprovalVersionEditor,
  ApprovalEnvView,
  ApprovalCollectionField,
  ApprovalDesignerOptions,
  ApprovalFlowListItem,
  ApprovalFlowOverview,
  ApprovalSettingsView,
  ApprovalSimulation,
  ApprovalVersionDetail,
  ApprovalVersionView,
} from '../definitions/management.js';
import {
  fieldModelSchema,
  snapshotColumnSchema,
} from '../definitions/field-model-check.js';
import {
  IMPORT_NOTICE_CODES,
  type ApprovalDelivery,
  type CollectionSource,
  type CreateFlowInput,
  type ApprovalRoleOption,
  type ImportedFields,
} from '../../shared/management-views.js';
import type { UserScopeCondition } from '../../shared/user-scope.js';
import type { ApprovalProblem } from '../../shared/definition/problems.js';
import { PathStepSchema, UserRefSchema } from './schemas.js';

const MAX_PAGE_SIZE = 100;
/** One file of a draft; the body limit of the routes bounds a whole draft. */
const FILE_MAX = 512 * 1024;

const revision = z.number().int().min(0).meta({
  description:
    'The revision the caller read; a stale one is refused (`DRAFT_CHANGED`, `SETTINGS_CHANGED`).',
});

const userIds = z
  .array(z.string().trim().min(1).max(64))
  .max(500)
  .nullable()
  .meta({ description: 'User ids, in order; `null` clears the field.' });

// --- Parameters -----------------------------------------------------------------------------------------------------

export const VersionParams: z.ZodType<{ key: string; versionNo: number }> =
  z.object({
    key: z.string().regex(APPROVAL_KEY_PATTERN),
    versionNo: z.coerce
      .number()
      .int()
      .min(1)
      .meta({ description: 'The version number (V1, V2…).' }),
  });

export const FileParams: z.ZodType<{
  key: string;
  versionNo: number;
  path: string;
}> = z.object({
  key: z.string().regex(APPROVAL_KEY_PATTERN),
  versionNo: z.coerce.number().int().positive(),
  path: z.string().min(1).max(400).meta({
    description:
      'The file path inside the approval directory, URL-encoded, such as `flow.json` or `steps%2Ffin.tsx`.',
  }),
});

export const VersionEditorQuery: z.ZodType<{
  namesOnly?: 'true' | 'false' | undefined;
  paths?: string | undefined;
}> = z
  .object({
    namesOnly: z.enum(['true', 'false']).optional().meta({
      description:
        "`true`: leave out every file's content; the full list of paths is still returned.",
    }),
    paths: z
      .string()
      .trim()
      .min(1)
      .max(2000)
      .refine(
        (paths) => paths.split(',').every((path) => path.trim()),
        'Name each file once, without empty entries between the commas.',
      )
      .optional()
      .meta({
        description:
          "Only these files' contents, as comma-separated paths such as `flow.json,model.json`. Not with `namesOnly=true`.",
      }),
  })
  .refine(
    (query) => !(query.namesOnly === 'true' && query.paths !== undefined),
    { message: 'Send namesOnly=true or paths, not both.', path: ['paths'] },
  );

export const PageQuery: z.ZodType<{ page: number; pageSize: number }> =
  z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
  });

export const DiffQuery: z.ZodType<{
  against?: number | undefined;
  summaryOnly?: 'true' | 'false' | undefined;
}> = z.object({
  summaryOnly: z
    .enum(['true', 'false'])
    .optional()
    .describe('Omit before and after file contents.'),
  against: z.coerce.number().int().positive().optional().meta({
    description:
      'A version number; the version’s parent when left out. The diff reads from the older side to the newer one.',
  }),
});

export const InitiatorsQuery: z.ZodType<{
  from: 'current' | number;
  page: number;
  pageSize: number;
}> = z.object({
  from: z
    .union([z.literal('current'), z.coerce.number().int().positive()])
    .default('current'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
});

export const DeleteFileQuery: z.ZodType<{
  revision: number;
  baseHash?: string | undefined;
}> = z.object({
  revision: z.coerce.number().int().nonnegative(),
  baseHash: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .optional()
    .meta({
      description: 'The hash the caller read; refused when the file changed.',
    }),
});

// --- Bodies ---------------------------------------------------------------------------------------------------------

const collectionSourceShape = {
  connection: z.string().min(1).max(128).optional().meta({
    description:
      'Database connection, or the application default when omitted.',
  }),
  collection: z
    .string()
    .min(1)
    .max(128)
    .meta({ description: 'Logical collection name.' }),
};

export const CollectionSourceInput: z.ZodType<CollectionSource> = z.object(
  collectionSourceShape,
);

export const CreateFlowBody: z.ZodType<CreateFlowInput> = z.strictObject({
  key: z.string().regex(APPROVAL_KEY_PATTERN).meta({
    description:
      'The approval key, the name of its directory: lower case, starting with a letter. Not `tasks`, `import`, `handover`, `people` or `options`.',
  }),
  name: z.string().trim().min(1).max(100),
  icon: z.string().trim().min(1).max(64).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().min(1).max(500).optional(),
  fromCollection: z.strictObject(collectionSourceShape).optional().meta({
    description:
      'Copy field definitions and display text once, without binding the approval to the source.',
  }),
});

export const PutFileBody: z.ZodType<{
  revision: number;
  content: string;
  baseHash?: string | undefined;
}> = z.strictObject({
  revision,
  content: z.string().max(FILE_MAX),
  baseHash: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .optional()
    .meta({
      description:
        'The hash the caller read: refused with `DRAFT_CHANGED` when the file changed meanwhile.',
    }),
});

const condition: z.ZodType<UserScopeCondition> = z
  .strictObject({
    type: z.string().min(1).max(64).meta({
      description:
        'A condition type flow.json takes at the same position, except `env`, such as `role` or `users`.',
    }),
    params: z.unknown().optional(),
  })
  .meta({ ref: 'ApprovalFlowsUserScopeCondition' });
const replacement = (description: string) =>
  z
    .array(condition)
    .max(100)
    .nullable()
    .optional()
    .meta({
      description: `${description} \`null\` or \`[]\` goes back to the default.`,
    });
const envPatch = {
  start: z
    .object({
      initiators: replacement(
        'Who can start the approval in this environment, in place of `start.initiators` and `start.allUsers` of flow.json.',
      ),
    })
    .catchall(userIds)
    .optional()
    .meta({
      description:
        'The start’s people in this environment. Other fields, such as `users`, are lists of user ids.',
    }),
  nodes: z
    .record(
      z.string().min(1).max(64),
      z
        .object({
          assignee: replacement(
            'Who handles an approve or handle node in this environment, in place of `assignee` of flow.json.',
          ),
          to: replacement(
            'Who a cc node copies in this environment, in place of `to` of flow.json.',
          ),
        })
        .catchall(userIds),
    )
    .optional()
    .meta({
      description:
        'Node key to its people in this environment. Other fields, such as `users`, are lists of user ids.',
    }),
};

export const EditVersionBody: z.ZodType<{
  revision: number;
  resolveConflicts?: boolean | undefined;
  env?: import('../../shared/management-views.js').EnvPatch | undefined;
  files: Record<string, string | null>;
}> = z.strictObject({
  revision,
  resolveConflicts: z.boolean().optional(),
  env: z.strictObject(envPatch).optional(),
  files: z
    .record(z.string().min(1).max(200), z.string().max(FILE_MAX).nullable())
    .meta({
      description:
        'Path to its new text; `null` deletes the file. Files left out stay as they are.',
    }),
});

export const EnableBody: z.ZodType<{
  revision: number;
  enableFlow?: boolean | undefined;
  reviewedTest?: string | undefined;
}> = z.strictObject({
  revision,
  reviewedTest: z
    .string()
    .max(128)
    .optional()
    .describe(
      'Reject a confirmation when the test result shown during review has changed.',
    ),
  enableFlow: z.boolean().optional().meta({
    description:
      'Enable submissions when selecting the version. False preserves the existing flow setting. Defaults to true.',
  }),
});

export const PatchEnvQuery: z.ZodType<{
  namesOnly?: 'true' | 'false' | undefined;
}> = z.object({
  namesOnly: z
    .enum(['true', 'false'])
    .optional()
    .describe('Omit file contents from the saved version.'),
});

export const PatchEnvBody: z.ZodType<
  import('../../shared/management-views.js').EnvPatch & { revision: number }
> = z.strictObject({
  revision,
  ...envPatch,
  keep: z.array(z.string().min(1).max(64)).max(200).optional().meta({
    description:
      '`start` and node keys from `defaultsUpdated` whose current people are right as they are: takes them off that list without changing them.',
  }),
});

export const ExportQuery: z.ZodType<{ version: number }> = z.object({
  version: z.coerce
    .number()
    .int()
    .positive()
    .meta({ description: 'A version number.' }),
});

export const ImportBody: z.ZodType<{
  fromDir: true;
  keys?: string[] | undefined;
}> = z.strictObject({
  fromDir: z.literal(true).meta({
    description: 'Imports the application’s approvals directory.',
  }),
  keys: z
    .array(z.string().regex(APPROVAL_KEY_PATTERN))
    .max(200)
    .optional()
    .meta({ description: 'Only these approvals of the directory.' }),
});

/** The multipart form of an import: one zip as `file`. */
export const ImportForm: z.ZodType<{ file: unknown }> = z.object({
  file: z
    .string()
    .meta({ format: 'binary', description: 'An approval package (zip).' }),
});

export const PatchSettingsBody: z.ZodType<{
  revision: number;
  enabled: boolean;
  currentVersionId?: string | undefined;
}> = z.strictObject({
  revision,
  enabled: z.boolean(),
  currentVersionId: z.string().min(1).optional(),
});

// --- Responses ------------------------------------------------------------------------------------------------------

const people = z.array(UserRefSchema);

export const RoleOptionSchema: z.ZodType<ApprovalRoleOption> = z
  .object({
    key: z.string().meta({ description: 'The role key flows name.' }),
    title: z
      .union([z.string(), z.object({ key: z.string(), ns: z.string() })])
      .optional()
      .meta({
        description: 'Its title, or a translation key with its namespace.',
      }),
  })
  .meta({ ref: 'ApprovalFlowsRoleOption' });

/** The application's own notification templates, by event, channel type and locale. */
export const NoticeTemplatesSchema: z.ZodType<ApplicationNoticeTemplates> = z
  .record(
    z.string(),
    z.record(
      z.string(),
      z.record(
        z.string(),
        z.object({
          title: z.string().optional().meta({
            description: 'The title template, when the application sets one.',
          }),
          body: z.string().optional().meta({
            description: 'The body template, when the application sets one.',
          }),
        }),
      ),
    ),
  )
  .meta({ ref: 'ApprovalFlowsNoticeTemplates' });

export const EnvViewSchema: z.ZodType<ApprovalEnvView> = z
  .object({
    scopePeople: people.optional().meta({
      description: 'The people the conditions name by id.',
    }),
    start: z
      .object({ initiators: z.array(condition).optional() })
      .catchall(people)
      .optional(),
    nodes: z.record(
      z.string(),
      z
        .object({
          assignee: z.array(condition).optional(),
          to: z.array(condition).optional(),
        })
        .catchall(people),
    ),
  })
  .meta({ ref: 'ApprovalFlowsEnv' });

export const ProblemSchema: z.ZodType<ApprovalProblem> = z
  .object({
    level: z.enum(['error', 'warning']),
    code: z.string() as unknown as z.ZodType<ApprovalProblem['code']>,
    check: z.number().int().optional(),
    file: z.string(),
    line: z.number().int().optional(),
    column: z.number().int().optional(),
    path: z.string().optional(),
    message: z.string(),
    params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  })
  .meta({ ref: 'ApprovalFlowsProblem' });

const TestSummarySchema = z
  .object({
    runId: z.string().nullable(),
    testedRevision: z.number().int().optional(),
    notRun: z.number().int().optional(),
    status: z.enum([
      'notRun',
      'stale',
      'running',
      'finished',
      'cancelled',
      'error',
    ]),
    revision: z.number().int(),
    passed: z.number().int(),
    failed: z.number().int(),
    incomplete: z.boolean(),
  })
  .meta({ ref: 'ApprovalFlowsTestSummary' });

const versionFields = {
  id: z.string(),
  no: z.number().int(),
  hash: z.string(),
  revision: z.number().int(),
  frozen: z.boolean(),
  referenced: z.boolean(),
  publishTest: TestSummarySchema.nullable().optional(),
  firstUsedAt: z.string().nullable(),
  source: z.enum([
    'design',
    'copy',
    'publish',
    'import',
    'rollback',
    'package',
    'env',
  ]),
  state: z.enum(['ready', 'pendingActivation']),
  current: z.boolean(),
  author: UserRefSchema.nullable(),
  viaAgent: z.boolean(),
  message: z.string().nullable(),
  origin: z.record(z.string(), z.unknown()).nullable(),
  createdAt: z.string(),
  sameDefinitionAs: z.number().int().optional().meta({
    description:
      'The version this copy was made from, while both have the same definition, so only their people can differ.',
  }),
};

export const VersionSchema: z.ZodType<ApprovalVersionView> = z
  .object({
    ...versionFields,
    inFlight: z.number().int().meta({
      description: 'Running and returned documents locked to this version.',
    }),
  })
  .meta({ ref: 'ApprovalFlowsVersion' });

const missing = z.array(z.object({ nodeKey: z.string(), field: z.string() }));

export const VersionDetailSchema: z.ZodType<ApprovalVersionDetail> = z
  .object({
    ...versionFields,
    inFlight: z.number().int(),
    filePaths: z
      .array(z.string())
      .describe(
        'All file paths in sorted order, regardless of namesOnly or paths.',
      ),
    files: z.record(z.string(), z.string()),
    env: EnvViewSchema,
    latestTest: TestSummarySchema,
    dataAccess: z.array(hookAccessSchema).meta({
      description:
        'Business data operations inferred from this version’s hook code. Dynamic names are marked with *.',
    }),
    hookManifest: z.array(manifestItemSchema).optional().meta({
      description:
        'The events this version defines: the moment each one runs at, its name and description, whether it can block, and what it reads, writes and calls.',
    }),
    missing,
    defaultsUpdated: z.array(z.string()).meta({
      description:
        '`start` and the keys of the nodes whose people this environment replaces and carried over, although flow.json has changed their defaults since. Changing the people of a node ends it, and so does naming the node in `keep` when changing the environment.',
    }),
    unavailablePeople: z.array(z.string()).meta({
      description:
        '`start` and the keys of the nodes whose people name something that does not exist here, such as a department. They keep the version from being used; empty for a version whose people can no longer change.',
    }),
  })
  .meta({ ref: 'ApprovalFlowsVersionDetail' });

const overviewObject = z.object({
  settingsRevision: z.number().int().min(0).meta({
    description: 'Pass this value as revision when updating flow settings.',
  }),
  key: z.string(),
  name: z.string(),
  enabled: z.boolean(),
  currentVersion: VersionSchema,
  otherVersions: z.array(VersionSchema),
  missingPeople: z.boolean(),
  missingPeopleVersion: z.number().optional(),
  uiBroken: z.unknown(),
  inFlight: z.number().int(),
  timeZone: z.string().optional().meta({
    description: 'The time zone of the dates in document numbers.',
  }),
});

export const OverviewSchema: z.ZodType<ApprovalFlowOverview> =
  overviewObject.meta({ ref: 'ApprovalFlowsOverview' });

const nodeAuthor = z.object({
  updatedById: z.string(),
  viaAgent: z.boolean(),
  at: z.string(),
  kind: z.enum(['added', 'modified']),
});

const environment = {
  mode: z.enum(['development', 'online', 'mixed']).meta({
    description: 'How this application manages approval definitions.',
  }),
  agent: z.boolean().meta({
    description:
      'Whether the online designer is installed. Grants determine access.',
  }),
};

export const VersionEditorSchema: z.ZodType<ApprovalVersionEditor> = z
  .object({
    ...environment,
    key: z.string(),
    version: z.object({ id: z.string(), no: z.number().int() }),
    revision: z.number().int(),
    hash: z.string(),
    files: z.record(z.string(), z.string()),
    hookManifest: z.array(manifestItemSchema).optional(),
    nodeWrites: z
      .record(
        z.string(),
        nodeAuthor.extend({ previousSource: nodeAuthor.optional() }),
      )
      .optional(),
    fileList: z.array(
      z.object({
        path: z.string(),
        hash: z.string(),
        updatedBy: UserRefSchema.nullable(),
        viaAgent: z.boolean(),
        at: z.string().nullable(),
      }),
    ),
    env: EnvViewSchema,
    envUpdatedBy: UserRefSchema.nullable(),
    problems: z.array(ProblemSchema),
    editable: z.boolean(),
    imports: z.array(z.string()).optional().meta({
      description:
        'What a step page may import on this application: the shared modules, the installed components as `#components/ui/<name>` and the packages of `approvals.ui.packages`.',
    }),
  })
  .meta({ ref: 'ApprovalFlowsVersionEditor' });

export const FileSchema: z.ZodType<{
  path: string;
  content: string;
  revision: number;
  hash: string;
}> = z
  .object({
    path: z.string(),
    content: z.string(),
    revision: z.number().int(),
    hash: z.string(),
  })
  .meta({ ref: 'ApprovalFlowsVersionEditorFile' });

export const FileWriteSchema: z.ZodType<{
  path: string;
  hash: string | null;
  revision: number;
}> = z.object({
  path: z.string(),
  hash: z.string().nullable(),
  revision: z.number().int(),
});

export const ProblemsSchema: z.ZodType<{
  problems: readonly ApprovalProblem[];
}> = z.object({ problems: z.array(ProblemSchema) });

const kind = z.enum(['added', 'deleted', 'modified']);

export const DeliverySchema: z.ZodType<ApprovalDelivery> = z
  .object({
    id: z.string().describe('Delivery record ID.'),
    channel: z
      .enum(['startup', 'directory', 'zip', 'push'])
      .describe('How the package arrived.'),
    reference: z
      .string()
      .nullable()
      .describe('Build commit or uploaded file name, if supplied.'),
    outcome: z
      .enum([
        'created',
        'activated',
        'matchingCandidate',
        'sameAsCurrent',
        'unchangedDelivery',
        'invalid',
      ])
      .describe(
        'Version created, activated or the reason the import was skipped.',
      ),
    versionNo: z
      .number()
      .int()
      .nullable()
      .describe('Version number at import, even if later deleted.'),
    createdAt: z.string().describe('Time of import in UTC.'),
  })
  .meta({ ref: 'ApprovalFlowsDelivery' });

const reverted = z
  .array(z.string())
  .optional()
  .describe('Online changes that selecting this delivery would undo.');

const flowSettings = z.array(
  z.object({ field: z.string(), before: z.unknown(), after: z.unknown() }),
);

export const DiffSchema: z.ZodType<ApprovalDiff> = z
  .object({
    reverted,
    nodeNames: z
      .object({
        before: z.record(z.string(), z.string()),
        after: z.record(z.string(), z.string()),
      })
      .optional()
      .meta({
        description:
          "Every node's name in the older and newer version, in the requested locale",
      }),
    hookChanges: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        before: z.string().nullable(),
        after: z.string().nullable(),
      }),
    ),
    settings: flowSettings,
    notifications: z.array(
      z.object({
        event: z.string(),
        nodeKey: z.string().optional(),
        before: z.array(z.string()).nullable(),
        after: z.array(z.string()).nullable(),
      }),
    ),
    fields: z.array(
      z.object({ name: z.string(), kind: z.enum(['added', 'deleted']) }),
    ),
    from: z.number().int().nullable(),
    to: z.number().int(),
    files: z.array(
      z.object({
        path: z.string(),
        kind,
        before: z.string().optional(),
        after: z.string().optional(),
      }),
    ),
    nodes: z.array(
      z.object({
        key: z.string(),
        kind,
        type: z.string(),
        name: z.string(),
      }),
    ),
    permissions: z.array(
      z.object({
        field: z.string(),
        column: z.string(),
        before: z.string(),
        after: z.string(),
      }),
    ),
    texts: z.array(
      z.object({
        locale: z.string(),
        key: z.string(),
        before: z.string().nullable(),
        after: z.string().nullable(),
      }),
    ),
    env: z.array(
      z.object({
        nodeKey: z.string(),
        field: z.string(),
        before: people,
        after: people,
      }),
    ),
  })
  .meta({ ref: 'ApprovalFlowsDiff' });

export const SettingsSchema: z.ZodType<ApprovalSettingsView> = z
  .object({
    ...environment,
    key: z.string(),
    enabled: z.boolean(),
    revision: z.number().int(),
    updatedBy: UserRefSchema.nullable(),
    updatedAt: z.string().nullable(),
  })
  .meta({ ref: 'ApprovalFlowsSettings' });

export interface ImportResultView {
  key: string;
  status: 'invalid' | 'skipped' | 'created';
  version: { no: number; state: string } | null;
  readonly activated: boolean;
  readonly changes?: import('../../shared/management-views.js').ImportChanges;
  problems: readonly ApprovalProblem[];
  unknownUsers: readonly { nodeKey: string; username: string }[];
  missing: readonly { nodeKey: string; field: string }[];
}

export const ImportResultSchema: z.ZodType<ImportResultView> = z
  .object({
    key: z.string(),
    status: z.enum(['invalid', 'skipped', 'created']).meta({
      description:
        '`invalid`: the package has errors, nothing was written; `skipped`: the content is what was last imported; `created`: a new version.',
    }),
    version: z
      .object({
        no: z.number().int(),
        state: z.enum(['ready', 'pendingActivation']),
      })
      .nullable(),
    activated: z.boolean(),
    changes: z
      .object({
        reverted,
        nodeNames: z
          .record(z.string(), z.string())
          .optional()
          .describe('Localized node names for the online changes.'),
        flowSettings: flowSettings
          .optional()
          .describe('Online rule changes this candidate would undo.'),
        currentNo: z.number().int(),
        files: z.array(
          z.object({
            path: z.string(),
            kind: z.enum(['added', 'modified', 'deleted']),
          }),
        ),
        settings: z.array(
          z.object({
            field: z.string(),
            before: z.string(),
            after: z.string(),
          }),
        ),
      })
      .optional()
      .describe(
        'Changes from the current version to the imported candidate, including approval settings.',
      ),
    problems: z.array(ProblemSchema),
    unknownUsers: z
      .array(z.object({ nodeKey: z.string(), username: z.string() }))
      .meta({
        description: 'Usernames of the environment file nobody here has.',
      }),
    missing: missing.meta({
      description: 'Required people still missing: the version waits for them.',
    }),
  })
  .meta({ ref: 'ApprovalFlowsImportResult' });

export const FlowListItemSchema: z.ZodType<ApprovalFlowListItem> =
  overviewObject
    .extend({
      icon: z.string(),
      category: z.string(),
      description: z.string().optional(),
      initiators: z.object({
        allUsers: z.boolean().optional(),
        conditionTypes: z.array(z.string()).optional(),
        collections: z
          .array(
            z.object({
              connection: z.string().optional(),
              collection: z.string(),
              title: z.string().optional(),
            }),
          )
          .optional()
          .meta({
            description:
              'Business collections available to copy as form fields.',
          }),
        roles: z.array(z.string()),
        users: z.array(UserRefSchema),
      }),
    })
    .meta({ ref: 'ApprovalFlowsListItem' });

export const DesignerOptionsQuery: z.ZodType<{
  includeNotices?: 'true' | 'false' | undefined;
  includeCollections?: 'true' | 'false' | undefined;
}> = z.object({
  includeNotices: z
    .enum(['true', 'false'])
    .optional()
    .describe(
      'Include notification templates, extensions, channel displays and the document URL by default.',
    ),
  includeCollections: z.enum(['true', 'false']).optional().meta({
    description: 'Include business collections for the field import picker.',
  }),
});

const noticeLabel = z.union([
  z.string(),
  z.object({ ns: z.string(), key: z.string(), defaultValue: z.string() }),
]);

export const HookDataOptionsSchema: z.ZodType<HookDataOptions> = z.object({
  connections: z
    .array(
      z.object({
        name: z.string().meta({
          description:
            'The hook connection name. Main uses the application’s default database.',
        }),
        write: z
          .enum(['transaction', 'outbox'])
          .meta({ description: 'How permitted writes are applied.' }),
        collections: z
          .array(
            z.object({
              name: z.string().meta({
                description: 'The business collection’s logical name.',
              }),
              operations: z.array(z.enum(dataOperations)).meta({
                description: 'Repository operations available to hooks.',
              }),
              fields: z
                .array(
                  z.object({
                    name: z.string().meta({
                      description: 'The scalar field’s logical name.',
                    }),
                    type: z
                      .string()
                      .meta({ description: 'The database field type.' }),
                    writable: z.boolean().meta({
                      description:
                        'Whether a hook can supply the field on create or update.',
                    }),
                  }),
                )
                .meta({
                  description: 'The available scalar field definitions.',
                }),
            }),
          )
          .meta({
            description:
              'Existing collections with at least one permitted operation.',
          }),
      }),
    )
    .meta({
      description: 'Connections with business collections available to hooks.',
    }),
});

export function designerOptionsSchema(
  extra: readonly string[],
): z.ZodType<ApprovalDesignerOptions> {
  return z
    .object({
      agent: z.boolean().optional().meta({
        description:
          'Whether the online designer is installed. Grants determine access.',
      }),
      noticeDocumentUrl: z.string().optional(),
      noticeChannelDisplays: z
        .record(
          z.string(),
          z.object({ type: z.string(), label: noticeLabel.optional() }),
        )
        .optional(),
      actionExtensions: z
        .array(
          z.object({
            key: z.string(),
            label: z.record(z.string(), z.string()),
            nodes: z.array(z.enum(['approve', 'handle'])),
          }),
        )
        .optional(),
      noticeExtensions: z
        .array(
          z.object({
            event: z.string(),
            context: z.enum([
              noticeEvents[0],
              ...extra,
              ...noticeEvents.slice(1),
            ]) as z.ZodType<(typeof noticeEvents)[number]>,
            name: noticeLabel,
            trigger: noticeLabel,
            recipients: noticeLabel,
            variables: z.array(
              z.object({ name: z.string(), description: noticeLabel }),
            ),
            defaults: z.record(
              z.string(),
              z.object({ title: z.string(), body: z.string() }),
            ),
            channelDefaults: z
              .record(
                z.string(),
                z.record(
                  z.string(),
                  z.object({ title: z.string(), body: z.string() }),
                ),
              )
              .optional(),
            samples: z.record(z.string(), z.record(z.string(), z.string())),
          }),
        )
        .optional(),
      noticeTemplates: NoticeTemplatesSchema.optional(),
      roles: z.array(
        z.object({
          key: z.string(),
          title: z
            .union([z.string(), z.object({ key: z.string(), ns: z.string() })])
            .optional(),
          members: z
            .object({
              total: z.number().int(),
              people: z.array(UserRefSchema),
            })
            .optional()
            .meta({
              description:
                'Its active members now: how many, and the first few by id.',
            }),
        }),
      ),
    })
    .meta({ ref: 'ApprovalFlowsDesignerOptions' });
}

const importTargetShape = {
  keys: z.array(z.string()).meta({ description: 'Scalar identifier columns.' }),
  columns: z
    .array(snapshotColumnSchema)
    .meta({ description: 'Selectable snapshot columns.' }),
};

export const ImportedFieldsSchema: z.ZodType<ImportedFields> = z
  .object({
    ...importTargetShape,
    model: fieldModelSchema.meta({
      description: 'Field model copied from metadata.',
    }),
    locale: z.string().meta({ description: 'The application default locale.' }),
    messages: z
      .record(z.string(), z.string())
      .meta({ description: 'Field text for that locale.' }),
    targetKey: z.string().optional().meta({
      description: 'The source’s single primary key, when available.',
    }),
    compositeKey: z
      .boolean()
      .meta({ description: 'Whether the source has a composite primary key.' }),
    sourceOrder: z.array(z.string()).optional().meta({
      description: 'Original column order, including skipped columns.',
    }),
    sourceFields: z
      .record(
        z.string(),
        z.object({
          name: z.string(),
          type: z.string(),
          basis: z.enum(['schema', 'name', 'type', 'foreignKey']),
        }),
      )
      .optional()
      .meta({
        description:
          'Original field names and the basis for each mapped field type.',
      }),
    notices: z
      .array(
        z.object({
          column: z.string(),
          field: z.string(),
          code: z.enum(IMPORT_NOTICE_CODES),
          nativeType: z.string().optional(),
          storageType: z.string().optional(),
        }),
      )
      .meta({
        description: 'Columns that were changed, skipped, or need review.',
      }),
    targets: z
      .array(z.object({ ...importTargetShape, collection: z.string() }))
      .meta({
        description:
          'Selectable keys and snapshots of referenced collections on main.',
      }),
  })
  .meta({ ref: 'ApprovalFlowsImportedFields' });

export const CollectionFieldSchema: z.ZodType<ApprovalCollectionField> = z
  .object({
    name: z.string(),
    title: z.string(),
    type: z.string(),
    relation: z.boolean(),
    system: z.boolean(),
  })
  .meta({ ref: 'ApprovalFlowsCollectionField' });

export const SimulateBody: z.ZodType<{
  actionSteps?: Record<string, unknown>[] | undefined;
  applicant: string;
  values: Record<string, unknown>;
}> = z.strictObject({
  actionSteps: z
    .array(z.record(z.string(), z.unknown()))
    .min(1)
    .max(49)
    .optional()
    .meta({
      description:
        'Optional package-test steps after an isolated submission by the default fixture applicant. Uses fixture aliases and simulated deliveries.',
    }),
  applicant: z.string().min(1).max(64).meta({
    description: 'The user the simulated document is submitted by.',
  }),
  values: z.record(z.string(), z.unknown()).meta({
    description:
      'The field values of the simulated document, as the conditions read them.',
  }),
});

export const SimulationSchema: z.ZodType<ApprovalSimulation> = z
  .object({
    applicant: UserRefSchema.nullable(),
    execution: z
      .custom<import('../package-tests/runner.js').TestReport>()
      .optional(),
    events: z
      .array(
        z.object({
          id: z.string(),
          moment: z.string(),
          nodeKey: z.string().optional(),
          title: z.string(),
          conditions: z.array(z.string()),
        }),
      )
      .optional(),
    initiator: z.boolean().meta({
      description: 'Whether the applicant may start this approval.',
    }),
    steps: z.array(PathStepSchema),
  })
  .meta({ ref: 'ApprovalFlowsSimulation' });

export const VersionUiParams: z.ZodType<{
  key: string;
  versionNo: number;
  node: string;
}> = z.object({
  key: z.string().min(1),
  versionNo: z.coerce.number().int().positive(),
  node: z.string().regex(/^[a-z][a-z0-9_-]*$/),
});

const AssetsSchema = z.object({ js: z.string(), css: z.string() });

export const VersionUiSchema: z.ZodType<{
  ui: { js: string; css: string } | null;
}> = z.object({
  ui: AssetsSchema.nullable().describe(
    'The node’s compiled page in the draft; `null` without one, or when it does not compile.',
  ),
});
