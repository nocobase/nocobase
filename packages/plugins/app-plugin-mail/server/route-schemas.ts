import { z } from 'zod';
import { mailboxError, mailboxNameError } from '../shared/addresses.js';
import { parseMailParticipant } from '../shared/participant.js';
import type { MailMessageListRow } from '../shared/message-rows.js';

import {
  MAIL_LABEL_COLORS,
  MAIL_PROVIDER_CAPABILITIES,
  type MailAccountView,
  type MailAdminAccountView,
  type MailManagedSubmissionView,
  type MailSettingsChange,
  type MailSettingsOverview,
  type MailSettingsProviderView,
  type MailCreateSettingsProviderInput,
  type MailUpdateRuntimeSettingsInput,
  type MailUpdateSettingsProviderInput,
  type MailTeamAccountView,
  type MailUpdatedAccountView,
  type MailAuthorizationStartResult,
  type MailFolder,
  type MailSyncFolderPreview,
  type MailIdentity,
  type MailLabel,
  type MailManagedAccountView,
  type MailManagementMessageActionResult,
  type MailMessage,
  type MailMessageSummary,
  type MailOutboundAttachmentView,
  type MailProviderView,
  type MailSignature,
  type MailSubmissionLogView,
  type MailSubmissionView,
  type MailSyncRunView,
  type MailTemplate,
} from '../shared/mail.js';
import {
  isMailReturnUrl,
  isMailWebhookUrl,
  MAIL_PUSH_SECRET_PATTERN,
  MAIL_PROVIDER_NAME_PATTERN,
  MAX_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES,
  MAX_MAIL_LOG_RETENTION_DAYS,
  MAX_MAIL_SYNC_BATCH_SIZE,
  MIN_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES,
} from './config.js';

const MAX_MAIL_BODY_LENGTH = 4 * 1024 * 1024;
const MAX_MAIL_STRING_LENGTH = 4000;
const MAX_MAIL_SUBJECT_LENGTH = 2000;
const MAX_MAIL_IDEMPOTENCY_KEY_LENGTH = 255;
const MAX_MAIL_ADDRESS_LENGTH = 320;
const MAX_MAIL_NAME_LENGTH = 255;
const MAX_MAIL_DRAFT_KEY_LENGTH = 100;
const MAX_MAIL_ARRAY_ITEMS = 100;
const MAX_MAIL_SYNC_FOLDERS = 1000;
const MAX_MAIL_ATTACHMENT_IDS = 100;
const MAX_MAIL_DRAFT_REVISION = 2147483647;
const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;
/** Rows per page when a page-numbered list is given a page without a size. */
export const MAIL_DEFAULT_PAGE_SIZE: number = DEFAULT_PAGE_SIZE;

const participant = z
  .string()
  .max(MAX_MAIL_ADDRESS_LENGTH)
  .refine((value) => parseMailParticipant(value) !== undefined, {
    message: 'Must be a full email address or @domain.',
  })
  .optional()
  .meta({
    description:
      'A full email address or @domain, matched case-insensitively against From, To and Cc addresses only. Domains match exactly, excluding subdomains. Combined with other filters by intersection; conversation counts and full thread details remain unchanged.',
  });

function requiredText(maxLength: number = MAX_MAIL_STRING_LENGTH): z.ZodString {
  return z
    .string()
    .max(maxLength)
    .refine((value) => value.trim().length > 0, {
      message: 'Must be a non-empty string.',
    });
}

const optionalText = (maxLength: number = MAX_MAIL_STRING_LENGTH) =>
  z.string().max(maxLength).optional();

const id = z.string().min(1);

const idList = (maxItems: number = MAX_MAIL_ARRAY_ITEMS) =>
  z.array(requiredText()).max(maxItems);

/** An RFC 3339 date-time, such as `2026-01-31T00:00:00Z` or `2026-01-31T08:00:00+08:00`. */
const dateTime = z.iso.datetime({ offset: true });

const Address = z.strictObject({
  // Drafts may keep an unfinished recipient field verbatim in one address slot.
  address: requiredText(32_768).refine(
    (value) => !/\p{Cc}/u.test(value.replace(/[\t\r\n]/gu, '')),
    {
      message: 'Draft recipient text contains unsupported control characters.',
    },
  ),
  name: optionalText(MAX_MAIL_NAME_LENGTH).refine(
    (value) => !mailboxNameError(value),
    { message: 'Display names must not contain control characters.' },
  ),
});

const addressList = z.array(Address).max(MAX_MAIL_ARRAY_ITEMS);
const sendAddressList = z
  .array(
    z.strictObject({
      address: requiredText(MAX_MAIL_ADDRESS_LENGTH).refine(
        (value) => !mailboxError(value),
        {
          message: 'Enter a valid single email address without a display name.',
        },
      ),
      name: optionalText(MAX_MAIL_NAME_LENGTH).refine(
        (value) => !mailboxNameError(value),
        { message: 'Display names must not contain control characters.' },
      ),
    }),
  )
  .max(MAX_MAIL_ARRAY_ITEMS);

/** A boolean query parameter, written `true` or `false`. */
const queryBoolean = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

const pageSize = z.coerce
  .number()
  .int()
  .min(1)
  .max(MAX_PAGE_SIZE)
  .default(DEFAULT_PAGE_SIZE);

/** Page-number paging, for the administrative log tables. */
const PageQuery = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize,
});

/** Cursor paging, for message feeds and the settings logs. The token is the opaque value of `meta.nextPageToken`. */
const CursorQuery = z.object({
  pageSize,
  pageToken: z.string().min(1).optional(),
});

// ---------------------------------------------------------------------------------------------------------------------
// Path parameters

export const AccountParams: z.ZodObject<
  {
    accountId: z.ZodString;
  },
  z.core.$strip
> = z.object({ accountId: id });
export const AccountMessageParams: z.ZodObject<
  {
    accountId: z.ZodString;
    messageId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  accountId: id,
  messageId: id,
});
export const AccountMessageAttachmentParams: z.ZodObject<
  {
    accountId: z.ZodString;
    messageId: z.ZodString;
    attachmentId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  accountId: id,
  messageId: id,
  attachmentId: id,
});
export const AccountConversationParams: z.ZodObject<
  {
    accountId: z.ZodString;
    conversationId: z.ZodString;
  },
  z.core.$strip
> = z.object({
  accountId: id,
  conversationId: id,
});
export const IdentityParams: z.ZodObject<
  {
    accountId: z.ZodString;
    identityId: z.ZodString;
  },
  z.core.$strip
> = z.object({ accountId: id, identityId: id });
export const SignatureParams: z.ZodObject<
  {
    accountId: z.ZodString;
    signatureId: z.ZodString;
  },
  z.core.$strip
> = z.object({ accountId: id, signatureId: id });
export const TemplateParams: z.ZodObject<
  {
    templateId: z.ZodString;
  },
  z.core.$strip
> = z.object({ templateId: id });
export const LabelParams: z.ZodObject<
  {
    labelId: z.ZodString;
  },
  z.core.$strip
> = z.object({ labelId: id });
export const AttachmentParams: z.ZodObject<
  {
    attachmentId: z.ZodString;
  },
  z.core.$strip
> = z.object({ attachmentId: id });
export const SyncRunParams: z.ZodObject<
  {
    syncRunId: z.ZodString;
  },
  z.core.$strip
> = z.object({ syncRunId: id });
export const SubmissionParams: z.ZodObject<
  {
    submissionId: z.ZodString;
  },
  z.core.$strip
> = z.object({ submissionId: id });

export const SettingsProviderParams: z.ZodObject<
  { providerName: z.ZodString },
  z.core.$strip
> = z.object({ providerName: id });
export const AdminSyncRunParams: z.ZodObject<
  {
    syncRunId: z.ZodString;
  },
  z.core.$strip
> = z.object({ syncRunId: id });
export const AdminSubmissionParams: z.ZodObject<
  {
    submissionId: z.ZodString;
  },
  z.core.$strip
> = z.object({ submissionId: id });

// ---------------------------------------------------------------------------------------------------------------------
// Queries

export const SyncRunsQuery: z.ZodObject<
  {
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
  },
  z.core.$strip
> = PageQuery;

/** A comma-separated list of statuses, such as `failed,cancelled`. */
const statusList = z
  .string()
  .max(200)
  .regex(/^[A-Za-z]+(?:,[A-Za-z]+)*$/u, {
    message: 'Must be statuses separated by commas.',
  })
  .optional()
  .meta({
    description:
      'Statuses separated by commas, such as `failed,cancelled`; any of them matches.',
  });

/** Every user's sync runs or submissions, for administrators. */
export const ManagedLogsQuery: z.ZodObject<
  {
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
    userId: z.ZodOptional<z.ZodString>;
    accountId: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodString>;
    from: z.ZodOptional<z.ZodISODateTime>;
    to: z.ZodOptional<z.ZodISODateTime>;
  },
  z.core.$strip
> = CursorQuery.extend({
  userId: id.optional().meta({ description: "Only this member's accounts." }),
  accountId: id.optional(),
  status: statusList,
  from: dateTime
    .optional()
    .meta({ description: 'Created at or after this time.' }),
  to: dateTime.optional().meta({ description: 'Created before this time.' }),
});

/** Every member's accounts on the Mail settings page. */
export const AdminAccountsQuery: z.ZodObject<
  {
    page: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    status: z.ZodOptional<z.ZodString>;
    provider: z.ZodOptional<z.ZodString>;
    userId: z.ZodOptional<z.ZodString>;
    q: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).optional().meta({
    description:
      'The page to return, from 1. Without `page` and `pageSize` every matching account is returned.',
  }),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .optional()
    .meta({
      description: `Accounts per page, ${DEFAULT_PAGE_SIZE} when only \`page\` is given.`,
    }),
  status: statusList.meta({
    description:
      'Statuses separated by commas, such as `reauthorizationRequired,revoked`; `removalFailed` matches accounts whose removal failed.',
  }),
  provider: z
    .string()
    .max(MAX_MAIL_NAME_LENGTH)
    .optional()
    .meta({ description: 'The configured Provider name.' }),
  userId: id.optional(),
  q: z.string().max(MAX_MAIL_NAME_LENGTH).optional().meta({
    description: "Part of the address, the display name or the owner's name.",
  }),
});

export const SubmissionsQuery: z.ZodObject<
  {
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    bulkOnly: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          true: 'true';
          false: 'false';
        }>,
        z.ZodTransform<boolean, 'true' | 'false'>
      >
    >;
    groupByBatch: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          true: 'true';
          false: 'false';
        }>,
        z.ZodTransform<boolean, 'true' | 'false'>
      >
    >;
  },
  z.core.$strip
> = PageQuery.extend({
  bulkOnly: queryBoolean,
  groupByBatch: queryBoolean,
});

export const MessagesQuery: z.ZodObject<
  {
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
    accountId: z.ZodOptional<z.ZodString>;
    folderId: z.ZodOptional<z.ZodString>;
    labelId: z.ZodOptional<z.ZodString>;
    conversationId: z.ZodOptional<z.ZodString>;
    q: z.ZodOptional<z.ZodString>;
    participant: z.ZodOptional<z.ZodString>;
    unread: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          true: 'true';
          false: 'false';
        }>,
        z.ZodTransform<boolean, 'true' | 'false'>
      >
    >;
    starred: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          true: 'true';
          false: 'false';
        }>,
        z.ZodTransform<boolean, 'true' | 'false'>
      >
    >;
  },
  z.core.$strip
> = CursorQuery.extend({
  accountId: id.optional(),
  folderId: id.optional(),
  labelId: id.optional(),
  conversationId: id.optional(),
  q: z.string().max(MAX_MAIL_STRING_LENGTH).optional(),
  participant,
  unread: queryBoolean,
  starred: queryBoolean,
});

export const ManagementMessagesQuery: z.ZodObject<
  {
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    userId: z.ZodOptional<z.ZodString>;
    accountId: z.ZodOptional<z.ZodString>;
    folderId: z.ZodOptional<z.ZodString>;
    q: z.ZodOptional<z.ZodString>;
    participant: z.ZodOptional<z.ZodString>;
    unread: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          true: 'true';
          false: 'false';
        }>,
        z.ZodTransform<boolean, 'true' | 'false'>
      >
    >;
    starred: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          true: 'true';
          false: 'false';
        }>,
        z.ZodTransform<boolean, 'true' | 'false'>
      >
    >;
  },
  z.core.$strip
> = PageQuery.extend({
  userId: id.optional().meta({ description: "Only this member's accounts." }),
  accountId: id.optional(),
  folderId: id.optional(),
  q: z.string().max(MAX_MAIL_STRING_LENGTH).optional(),
  participant,
  unread: queryBoolean,
  starred: queryBoolean,
});

export const ConversationMessagesQuery: z.ZodObject<
  {
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageToken: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = CursorQuery;

export const ListFoldersQuery: z.ZodObject<
  {
    includeUnsynced: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          true: 'true';
          false: 'false';
        }>,
        z.ZodTransform<boolean, 'true' | 'false'>
      >
    >;
  },
  z.core.$strip
> = z.object({
  includeUnsynced: queryBoolean.meta({
    description:
      'Also list the folders the account does not synchronize, each with `synced`, for choosing the synchronized folders.',
  }),
});

export const DeleteMessageQuery: z.ZodObject<
  {
    sourceProviderFolderId: z.ZodOptional<z.ZodString>;
    permanently: z.ZodOptional<
      z.ZodPipe<
        z.ZodEnum<{
          true: 'true';
          false: 'false';
        }>,
        z.ZodTransform<boolean, 'true' | 'false'>
      >
    >;
  },
  z.core.$strip
> = z.object({
  permanently: queryBoolean,
  sourceProviderFolderId: requiredText().optional(),
});

// ---------------------------------------------------------------------------------------------------------------------
// Bodies

function syncFolderSelection(): z.ZodNullable<z.ZodArray<z.ZodString>> {
  return z
    .array(requiredText())
    .min(1)
    .max(MAX_MAIL_SYNC_FOLDERS)
    .nullable()
    .meta({
      description:
        'The `providerFolderId`s of the folders to synchronize, or `null` for every folder, including folders created later.',
    });
}

/** Connecting with an empty list leaves the folders to be chosen after the account is connected. */
const connectSyncFolders: z.ZodOptional<
  z.ZodNullable<z.ZodArray<z.ZodString>>
> = z.array(z.string()).max(0).nullable().optional().meta({
  description:
    'Send `[]` to choose the folders after connecting: the first synchronization then only lists the folders, and no messages are imported until `mailUpdateAccount` saves a selection. Omitted or `null` synchronizes every folder.',
});

export const UpdateAccountInput: z.ZodObject<
  {
    status: z.ZodOptional<
      z.ZodEnum<{
        active: 'active';
        suspended: 'suspended';
      }>
    >;
    syncFolderIds: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
  },
  z.core.$strict
> = z.strictObject({
  status: z.enum(['active', 'suspended']).optional(),
  syncFolderIds: syncFolderSelection().optional(),
});

/** Ask what saving a folder selection would delete locally. */
export const PreviewSyncFoldersInput: z.ZodObject<
  {
    syncFolderIds: z.ZodNullable<z.ZodArray<z.ZodString>>;
  },
  z.core.$strict
> = z.strictObject({
  syncFolderIds: syncFolderSelection(),
});

export const SaveTemplateInput: z.ZodObject<
  {
    name: z.ZodString;
    subject: z.ZodOptional<z.ZodString>;
    text: z.ZodOptional<z.ZodString>;
    html: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  name: requiredText(MAX_MAIL_NAME_LENGTH),
  subject: optionalText(MAX_MAIL_SUBJECT_LENGTH),
  text: optionalText(MAX_MAIL_BODY_LENGTH),
  html: optionalText(MAX_MAIL_BODY_LENGTH),
});

/** A template update: every field is optional, and an omitted one keeps its stored value. */
export const UpdateTemplateInput: z.ZodObject<
  {
    name: z.ZodOptional<z.ZodString>;
    subject: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    text: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    html: z.ZodOptional<z.ZodOptional<z.ZodString>>;
  },
  z.core.$strict
> = SaveTemplateInput.partial();

export const StartAuthorizationInput: z.ZodObject<
  {
    type: z.ZodString;
    name: z.ZodString;
    scopes: z.ZodOptional<z.ZodArray<z.ZodString>>;
    initialSyncReceivedAfter: z.ZodISODateTime;
    syncFolderIds: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
  },
  z.core.$strict
> = z.strictObject({
  type: requiredText(),
  name: requiredText(MAX_MAIL_NAME_LENGTH),
  scopes: idList().optional(),
  initialSyncReceivedAfter: dateTime,
  syncFolderIds: connectSyncFolders,
});
export type StartAuthorizationInput = z.infer<typeof StartAuthorizationInput>;

export const ConnectAccountInput: z.ZodObject<
  {
    type: z.ZodString;
    name: z.ZodString;
    address: z.ZodString;
    displayName: z.ZodOptional<z.ZodString>;
    username: z.ZodOptional<z.ZodString>;
    password: z.ZodString;
    initialSyncReceivedAfter: z.ZodISODateTime;
    syncFolderIds: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
  },
  z.core.$strict
> = z.strictObject({
  type: requiredText(),
  name: requiredText(MAX_MAIL_NAME_LENGTH),
  address: requiredText(MAX_MAIL_ADDRESS_LENGTH),
  displayName: optionalText(MAX_MAIL_NAME_LENGTH),
  username: optionalText(),
  password: requiredText(),
  initialSyncReceivedAfter: dateTime,
  syncFolderIds: connectSyncFolders,
});

export const UpdateIdentityInput: z.ZodObject<
  {
    displayName: z.ZodOptional<z.ZodNullable<z.ZodString>>;
  },
  z.core.$strict
> = z.strictObject({
  displayName: z.string().max(MAX_MAIL_STRING_LENGTH).nullable().optional(),
});

export const SaveSignatureInput: z.ZodObject<
  {
    name: z.ZodString;
    text: z.ZodOptional<z.ZodString>;
    html: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    isDefault: z.ZodOptional<z.ZodBoolean>;
  },
  z.core.$strict
> = z.strictObject({
  name: requiredText(MAX_MAIL_NAME_LENGTH),
  text: optionalText(MAX_MAIL_BODY_LENGTH),
  html: z.string().max(MAX_MAIL_BODY_LENGTH).nullable().optional(),
  isDefault: z.boolean().optional(),
});

/** A signature update: every field is optional, and an omitted one keeps its stored value. */
export const UpdateSignatureInput: z.ZodObject<
  {
    name: z.ZodOptional<z.ZodString>;
    text: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    html: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    isDefault: z.ZodOptional<z.ZodOptional<z.ZodBoolean>>;
  },
  z.core.$strict
> = SaveSignatureInput.partial();

export const SaveLabelInput: z.ZodObject<
  {
    name: z.ZodString;
    color: z.ZodOptional<
      z.ZodEnum<{
        slate: 'slate';
        red: 'red';
        orange: 'orange';
        amber: 'amber';
        green: 'green';
        sky: 'sky';
        blue: 'blue';
        violet: 'violet';
        pink: 'pink';
      }>
    >;
  },
  z.core.$strict
> = z.strictObject({
  name: requiredText(MAX_MAIL_NAME_LENGTH),
  color: z.enum(MAIL_LABEL_COLORS).optional(),
});

/** A label update: every field is optional, and an omitted one keeps its stored value. */
export const UpdateLabelInput: z.ZodObject<
  {
    name: z.ZodOptional<z.ZodString>;
    color: z.ZodOptional<
      z.ZodOptional<
        z.ZodEnum<{
          slate: 'slate';
          red: 'red';
          orange: 'orange';
          amber: 'amber';
          green: 'green';
          sky: 'sky';
          blue: 'blue';
          violet: 'violet';
          pink: 'pink';
        }>
      >
    >;
  },
  z.core.$strict
> = SaveLabelInput.partial();

const composeFields = {
  accountId: requiredText(),
  identityId: requiredText(),
  /** Omitted selects the default signature; null keeps the body without signature processing. */
  signatureId: z.string().max(MAX_MAIL_STRING_LENGTH).nullable().optional(),
  subject: optionalText(MAX_MAIL_SUBJECT_LENGTH),
  text: optionalText(MAX_MAIL_BODY_LENGTH),
  html: optionalText(MAX_MAIL_BODY_LENGTH),
  attachmentIds: idList(MAX_MAIL_ATTACHMENT_IDS).optional(),
  retainedAttachmentIds: idList(MAX_MAIL_ATTACHMENT_IDS).optional(),
  inReplyToMessageId: optionalText(),
  forwardOfMessageId: optionalText(),
  forwardBodyIncluded: z.boolean().optional(),
  idempotencyKey: requiredText(MAX_MAIL_IDEMPOTENCY_KEY_LENGTH),
};

const singleComposeFields = {
  ...composeFields,
  cc: addressList.optional(),
  bcc: addressList.optional(),
  replyBodyIncluded: z.boolean().optional(),
  draftMessageId: optionalText(),
  draftKey: optionalText(MAX_MAIL_DRAFT_KEY_LENGTH),
  draftRevision: z
    .number()
    .int()
    .min(1)
    .max(MAX_MAIL_DRAFT_REVISION)
    .optional(),
};

const hasBody = (value: {
  readonly text?: string;
  readonly html?: string;
}): boolean => Boolean(value.text?.trim() || value.html?.trim());

const bodyRequired = {
  message: 'Mail body must contain text or HTML.',
  path: ['text'],
};

export const SendMessageInput: z.ZodObject<
  {
    to: z.ZodArray<
      z.ZodObject<
        {
          address: z.ZodString;
          name: z.ZodOptional<z.ZodString>;
        },
        z.core.$strict
      >
    >;
    scheduledAt: z.ZodOptional<z.ZodISODateTime>;
    cc: z.ZodOptional<
      z.ZodArray<
        z.ZodObject<
          {
            address: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
          },
          z.core.$strict
        >
      >
    >;
    bcc: z.ZodOptional<
      z.ZodArray<
        z.ZodObject<
          {
            address: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
          },
          z.core.$strict
        >
      >
    >;
    replyBodyIncluded: z.ZodOptional<z.ZodBoolean>;
    draftMessageId: z.ZodOptional<z.ZodString>;
    draftKey: z.ZodOptional<z.ZodString>;
    draftRevision: z.ZodOptional<z.ZodNumber>;
    accountId: z.ZodString;
    identityId: z.ZodString;
    signatureId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    subject: z.ZodOptional<z.ZodString>;
    text: z.ZodOptional<z.ZodString>;
    html: z.ZodOptional<z.ZodString>;
    attachmentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    retainedAttachmentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    inReplyToMessageId: z.ZodOptional<z.ZodString>;
    forwardOfMessageId: z.ZodOptional<z.ZodString>;
    forwardBodyIncluded: z.ZodOptional<z.ZodBoolean>;
    idempotencyKey: z.ZodString;
  },
  z.core.$strict
> = z
  .strictObject({
    ...singleComposeFields,
    to: sendAddressList.min(1),
    cc: sendAddressList.optional(),
    bcc: sendAddressList.optional(),
    scheduledAt: dateTime.optional(),
  })
  .refine(hasBody, bodyRequired);
export type SendMessageInput = z.infer<typeof SendMessageInput>;

export const SaveDraftInput: z.ZodObject<
  {
    to: z.ZodOptional<
      z.ZodArray<
        z.ZodObject<
          {
            address: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
          },
          z.core.$strict
        >
      >
    >;
    cc: z.ZodOptional<
      z.ZodArray<
        z.ZodObject<
          {
            address: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
          },
          z.core.$strict
        >
      >
    >;
    bcc: z.ZodOptional<
      z.ZodArray<
        z.ZodObject<
          {
            address: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
          },
          z.core.$strict
        >
      >
    >;
    replyBodyIncluded: z.ZodOptional<z.ZodBoolean>;
    draftMessageId: z.ZodOptional<z.ZodString>;
    draftKey: z.ZodOptional<z.ZodString>;
    draftRevision: z.ZodOptional<z.ZodNumber>;
    accountId: z.ZodString;
    identityId: z.ZodString;
    signatureId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    subject: z.ZodOptional<z.ZodString>;
    text: z.ZodOptional<z.ZodString>;
    html: z.ZodOptional<z.ZodString>;
    attachmentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    retainedAttachmentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    inReplyToMessageId: z.ZodOptional<z.ZodString>;
    forwardOfMessageId: z.ZodOptional<z.ZodString>;
    forwardBodyIncluded: z.ZodOptional<z.ZodBoolean>;
    idempotencyKey: z.ZodString;
  },
  z.core.$strict
> = z.strictObject({
  ...singleComposeFields,
  to: addressList.optional(),
});
export type SaveDraftInput = z.infer<typeof SaveDraftInput>;

export const SendBulkInput: z.ZodObject<
  {
    recipients: z.ZodArray<
      z.ZodObject<
        {
          address: z.ZodString;
          name: z.ZodOptional<z.ZodString>;
        },
        z.core.$strict
      >
    >;
    draftKey: z.ZodOptional<z.ZodString>;
    sourceDraftMessageId: z.ZodOptional<z.ZodString>;
    scheduledAt: z.ZodOptional<z.ZodISODateTime>;
    accountId: z.ZodString;
    identityId: z.ZodString;
    signatureId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    subject: z.ZodOptional<z.ZodString>;
    text: z.ZodOptional<z.ZodString>;
    html: z.ZodOptional<z.ZodString>;
    attachmentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    retainedAttachmentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    inReplyToMessageId: z.ZodOptional<z.ZodString>;
    forwardOfMessageId: z.ZodOptional<z.ZodString>;
    forwardBodyIncluded: z.ZodOptional<z.ZodBoolean>;
    idempotencyKey: z.ZodString;
  },
  z.core.$strict
> = z
  .strictObject({
    ...composeFields,
    recipients: sendAddressList.min(1),
    draftKey: optionalText(MAX_MAIL_DRAFT_KEY_LENGTH),
    sourceDraftMessageId: optionalText(),
    scheduledAt: dateTime.optional(),
  })
  .refine(hasBody, bodyRequired);
export type SendBulkInput = z.infer<typeof SendBulkInput>;

export const ResolveDraftConflictInput: z.ZodObject<
  {
    action: z.ZodEnum<{
      useRemote: 'useRemote';
      keepLocal: 'keepLocal';
    }>;
  },
  z.core.$strict
> = z.strictObject({
  action: z.enum(['useRemote', 'keepLocal']),
});

export const StartSyncInput: z.ZodObject<
  {
    mode: z.ZodOptional<
      z.ZodEnum<{
        initial: 'initial';
        incremental: 'incremental';
      }>
    >;
    receivedAfter: z.ZodOptional<z.ZodISODateTime>;
  },
  z.core.$strict
> = z.strictObject({
  mode: z.enum(['initial', 'incremental']).optional(),
  receivedAfter: dateTime.optional(),
});

export const UpdateMessageInput: z.ZodObject<
  {
    read: z.ZodOptional<z.ZodBoolean>;
    starred: z.ZodOptional<z.ZodBoolean>;
    note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    todo: z.ZodOptional<z.ZodBoolean>;
  },
  z.core.$strict
> = z.strictObject({
  read: z.boolean().optional(),
  starred: z.boolean().optional(),
  note: z.string().max(MAX_MAIL_STRING_LENGTH).nullable().optional(),
  todo: z.boolean().optional(),
});

export const ModifyMessageLabelsInput: z.ZodObject<
  {
    addLabelIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    removeLabelIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
  },
  z.core.$strict
> = z.strictObject({
  addLabelIds: idList().optional(),
  removeLabelIds: idList().optional(),
});

export const MoveMessageInput: z.ZodObject<
  {
    sourceProviderFolderId: z.ZodOptional<z.ZodString>;
    providerFolderId: z.ZodString;
  },
  z.core.$strict
> = z.strictObject({
  providerFolderId: requiredText(),
  sourceProviderFolderId: requiredText().optional(),
});

export const ManageMessagesInput: z.ZodObject<
  {
    action: z.ZodEnum<{
      archive: 'archive';
      move: 'move';
      delete: 'delete';
      markRead: 'markRead';
      markUnread: 'markUnread';
      star: 'star';
      unstar: 'unstar';
    }>;
    items: z.ZodArray<
      z.ZodObject<
        {
          accountId: z.ZodString;
          messageId: z.ZodString;
        },
        z.core.$strict
      >
    >;
    providerFolderId: z.ZodOptional<z.ZodString>;
    permanently: z.ZodOptional<z.ZodBoolean>;
  },
  z.core.$strict
> = z.strictObject({
  action: z.enum([
    'markRead',
    'markUnread',
    'star',
    'unstar',
    'archive',
    'move',
    'delete',
  ]),
  items: z
    .array(
      z.strictObject({ accountId: requiredText(), messageId: requiredText() }),
    )
    .min(1)
    .max(MAX_MAIL_ARRAY_ITEMS),
  providerFolderId: optionalText(),
  permanently: z.boolean().optional(),
});

// ---------------------------------------------------------------------------------------------------------------------
// Responses. Each schema is typed against the view the service returns, so a field added to a view without being
// documented here, or documented with another type, fails type checking.

const timestamp = z.string().meta({
  description: 'An RFC 3339 date-time.',
  format: 'date-time',
});

const MailAddressSchema = z
  .object({
    address: z.string().meta({ description: 'The email address.' }),
    name: z.string().optional().meta({ description: 'The display name.' }),
  })
  .meta({ ref: 'MailAddress' });

const MailPublicErrorSchema = z
  .object({
    code: z.string().meta({ description: 'The Provider-neutral error code.' }),
    category: z.string().meta({
      description:
        'One of `authentication`, `configuration`, `recipient`, `content`, `rate_limit`, `network`, `timeout`, `provider` or `unknown`; a newer server may report another.',
    }),
    retryable: z.boolean(),
    retryAfterMs: z.number().optional(),
    reasonCode: z.string().optional().meta({
      description:
        'An allowlisted Provider reason that explains how to fix the failure.',
    }),
    recipients: z
      .object({ accepted: z.array(z.string()), rejected: z.array(z.string()) })
      .optional()
      .meta({
        description: 'Per-recipient SMTP results after a partial acceptance.',
      }),
  })
  .meta({
    ref: 'MailPublicError',
    description:
      "Why a Provider operation failed, without the Provider's own message.",
  });

const providerIdentity = z.object({
  type: z.string().meta({
    description:
      'The Provider implementation, such as `gmail`, `microsoft` or `imap-smtp`.',
  }),
  name: z.string().meta({
    description: 'The configured Provider name from `mail.providers`.',
  }),
});

const capabilityShape = Object.fromEntries(
  MAIL_PROVIDER_CAPABILITIES.map((capability) => [
    capability,
    z.boolean().optional(),
  ]),
) as Record<
  (typeof MAIL_PROVIDER_CAPABILITIES)[number],
  z.ZodOptional<z.ZodBoolean>
>;

export const MailProviderSchema: z.ZodType<MailProviderView> = z
  .object({
    type: z.string().meta({ description: 'The Provider implementation.' }),
    name: z.string().meta({ description: 'The id accounts refer to.' }),
    title: z.string().optional().meta({
      description:
        'The name an administrator gave it; show it instead of `name`.',
    }),
    label: z.string().meta({ description: 'A human-readable name.' }),
    capabilities: z.object(capabilityShape).catchall(z.boolean()).meta({
      description:
        'What the Provider supports. Unknown capabilities may appear and can be ignored.',
    }),
    connection: z.enum(['oauth', 'credentials']).optional().meta({
      description:
        '`oauth` connects through `POST /api/mail/authorizations`; `credentials` through `POST /api/mail/accounts/connect`.',
    }),
    configured: z.boolean().optional().meta({
      description:
        'False when the Provider is registered but has no `mail.providers` entry.',
    }),
  })
  .meta({ ref: 'MailProvider' });

const accountFields = {
  id: z.string(),
  userId: z.string().meta({ description: 'The user who owns the account.' }),
  provider: providerIdentity,
  address: z.string(),
  displayName: z.string().optional(),
  scopes: z.array(z.string()).meta({
    description: 'The OAuth scopes granted, empty for a credentials account.',
  }),
  status: z.string().meta({
    description:
      'One of `connecting`, `active`, `reauthorizationRequired`, `suspended`, `revoked` or `removing`; a newer server may report another.',
  }),
  removalFailed: z.boolean().optional(),
  initialSyncReceivedAfter: timestamp.optional().meta({
    description:
      'The earliest received time the first synchronization imported.',
  }),
  automaticSyncIntervalMinutes: z.number().optional(),
  syncFolderIds: z.array(z.string()).optional().meta({
    description:
      'The `providerFolderId`s the account synchronizes. Absent for every folder; empty while the folders are still to be chosen after connecting.',
  }),
};

export const MailAccountSchema: z.ZodType<MailAccountView> = z
  .object(accountFields)
  .meta({ ref: 'MailAccount' });

export const MailManagedAccountSchema: z.ZodType<MailManagedAccountView> = z
  .object({
    ...accountFields,
    ownerName: z.string().optional(),
    canMoveMessages: z.boolean().optional(),
    canSync: z.boolean(),
  })
  .meta({ ref: 'MailManagedAccount' });

export const MailAdminAccountSchema: z.ZodType<MailAdminAccountView> = z
  .object({
    id: z.string(),
    userId: z
      .string()
      .meta({ description: 'The member who owns the account.' }),
    ownerName: z.string().optional(),
    address: z.string(),
    displayName: z.string().optional(),
    provider: providerIdentity,
    status: accountFields.status,
    removalFailed: z.boolean().optional(),
    lastSyncedAt: timestamp.optional().meta({
      description: 'When the account last finished a synchronization.',
    }),
  })
  .meta({
    ref: 'MailAdminAccount',
    description:
      "A member's account as the Mail settings page shows it, without scopes, folders or mailbox content.",
  });

export const MailTeamAccountSchema: z.ZodType<MailTeamAccountView> = z
  .object({
    id: z.string(),
    userId: z
      .string()
      .meta({ description: 'The member who owns the account.' }),
    ownerName: z.string().optional(),
    address: z.string(),
    displayName: z.string().optional(),
    canMoveMessages: z.boolean().optional().meta({
      description:
        "Whether the account's Provider can move messages, so archive applies.",
    }),
  })
  .meta({
    ref: 'MailTeamAccount',
    description: "A member's account as Team mail offers it in its filters.",
  });

export const MailAuthorizationSchema: z.ZodType<MailAuthorizationStartResult> =
  z
    .object({
      authorizationUrl: z.string().meta({
        description:
          'Open this URL in a browser; the Provider redirects back to the Mail OAuth callback, which creates the account.',
      }),
      state: z
        .string()
        .meta({ description: 'The one-time state of this authorization.' }),
      expiresAt: timestamp.optional(),
    })
    .meta({ ref: 'MailAuthorization' });

export const MailIdentitySchema: z.ZodType<MailIdentity> = z
  .object({
    id: z.string(),
    accountId: z.string(),
    address: z.string(),
    displayName: z.string().optional(),
    isPrimary: z.boolean(),
    canSend: z.boolean(),
  })
  .meta({
    ref: 'MailIdentity',
    description: 'An address the account can send from.',
  });

export const MailSignatureSchema: z.ZodType<MailSignature> = z
  .object({
    id: z.string(),
    accountId: z.string(),
    name: z.string(),
    text: z.string(),
    html: z.string().optional(),
    isDefault: z.boolean(),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .meta({ ref: 'MailSignature' });

export const MailFolderSchema: z.ZodType<MailFolder> = z
  .object({
    id: z.string(),
    accountId: z.string(),
    providerFolderId: z
      .string()
      .meta({ description: 'Pass this to `move` as `providerFolderId`.' }),
    type: z.string().meta({
      description:
        'One of `inbox`, `sent`, `drafts`, `trash`, `junk`, `archive` or `custom`; a Provider may report another.',
    }),
    name: z.string(),
    unreadCount: z.number().optional(),
    kind: z.enum(['folder', 'label']).meta({
      description: 'Gmail labels and Outlook folders share this model.',
    }),
    synced: z.boolean().optional().meta({
      description:
        'Whether the account synchronizes this folder; only reported with `includeUnsynced=true`.',
    }),
  })
  .meta({ ref: 'MailFolder' });

export const MailSyncFolderPreviewSchema: z.ZodType<MailSyncFolderPreview> = z
  .object({
    removedMessageCount: z.number().meta({
      description:
        'Local messages that saving the selection would delete because they belong to no selected folder. Messages on the mail server are not affected.',
    }),
  })
  .meta({ ref: 'MailSyncFolderPreview' });

const syncRunFields = {
  historyComplete: z.boolean().optional(),
  recovering: z.boolean().optional(),
  pendingMessages: z.number().optional(),
  id: z.string(),
  accountId: z.string(),
  mode: z.enum(['initial', 'incremental']),
  phase: z.string().meta({
    description:
      'One of `preparing`, `history`, `catchUp`, `incremental` or `completed`; a newer server may report another.',
  }),
  status: z.string().meta({
    description:
      'One of `pending`, `running`, `completed`, `partial`, `failed` or `cancelled`; a newer server may report another.',
  }),
  policy: z.object({
    receivedAfter: timestamp.optional(),
    maxMessages: z
      .number()
      .optional()
      .meta({ description: 'Deprecated and ignored.' }),
    batchSize: z.number(),
    syncFolderIds: z.array(z.string()).optional().meta({
      description:
        'The folders the run synchronizes, copied from the account when it was created; absent for every folder.',
    }),
  }),
  processedMessages: z.number(),
  processedPages: z.number(),
  error: MailPublicErrorSchema.optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
  completedAt: timestamp.optional(),
};
export const MailSyncRunSchema: z.ZodType<MailSyncRunView> = z
  .object(syncRunFields)
  .meta({ ref: 'MailSyncRun' });
export const MailAdminSyncRunSchema: z.ZodType<MailSyncRunView> = z
  .object({
    ...syncRunFields,
    canManage: z
      .boolean()
      .optional()
      .meta({ description: 'Whether the caller may retry or cancel the run.' }),
  })
  .meta({ ref: 'MailAdminSyncRun' });

export const MailUpdatedAccountSchema: z.ZodType<MailUpdatedAccountView> = z
  .object({
    ...accountFields,
    syncRun: MailSyncRunSchema.optional().meta({
      description:
        'The initial run that replaced the active one because `syncFolderIds` changed, to follow with `mailGetSyncRun`; absent when the folders did not change.',
    }),
  })
  .meta({ ref: 'MailUpdatedAccount' });

export const MailTemplateSchema: z.ZodType<MailTemplate> = z
  .object({
    id: z.string(),
    name: z.string(),
    subject: z.string(),
    text: z.string().optional(),
    html: z.string(),
    ownerId: z.string().optional(),
  })
  .meta({ ref: 'MailTemplate' });

export const MailLabelSchema: z.ZodType<MailLabel> = z
  .object({
    id: z.string(),
    name: z.string(),
    color: z.enum(MAIL_LABEL_COLORS),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .meta({
    ref: 'MailLabel',
    description:
      'A label stored in NocoBase, never synchronized to a Provider.',
  });

export const MailOutboundAttachmentSchema: z.ZodType<MailOutboundAttachmentView> =
  z
    .object({
      id: z.string().meta({
        description:
          'Pass this in `attachmentIds` when sending or saving a draft.',
      }),
      fileName: z.string(),
      contentType: z.string(),
      size: z.number().meta({ description: 'The size in bytes.' }),
      expiresAt: timestamp.meta({
        description: 'When an unused upload is deleted.',
      }),
    })
    .meta({ ref: 'MailOutboundAttachment' });

const submissionFields = {
  id: z.string(),
  accountId: z.string(),
  status: z.string().meta({
    description:
      'One of `pending`, `submitting`, `accepted`, `failed`, `unknown` or `cancelled`; a newer server may report another.',
  }),
  providerMessageId: z.string().optional(),
  scheduledAt: timestamp.optional(),
  error: MailPublicErrorSchema.optional(),
};

export const MailSubmissionSchema: z.ZodType<MailSubmissionView> = z
  .object(submissionFields)
  .meta({
    ref: 'MailSubmission',
    description: 'One message handed to the outbox.',
  });

export const MailSubmissionLogSchema: z.ZodType<MailSubmissionLogView> = z
  .object({
    ...submissionFields,
    text: z.string().optional(),
    html: z.string().optional(),
    cc: z.array(MailAddressSchema).optional(),
    bcc: z.array(MailAddressSchema).optional(),
    attachmentIds: z.array(z.string()).optional(),
    attachmentContentIds: z.record(z.string(), z.string()).optional(),
    recipients: z.array(MailAddressSchema).optional(),
    subject: z.string().optional(),
    bulk: z.boolean().optional(),
    batchId: z.string().optional(),
    canRetry: z.boolean().optional(),
    canCancel: z.boolean().optional(),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .meta({ ref: 'MailSubmissionLog' });

export const MailManagedSubmissionSchema: z.ZodType<MailManagedSubmissionView> =
  z
    .object({
      id: z.string(),
      accountId: z.string(),
      status: submissionFields.status,
      recipientCount: z
        .number()
        .meta({ description: 'How many To, Cc and Bcc recipients.' }),
      bulk: z.boolean().optional(),
      batchId: z.string().optional(),
      scheduledAt: timestamp.optional(),
      error: MailPublicErrorSchema.optional(),
      canRetry: z.boolean().optional().meta({
        description:
          'Whether the caller may retry it now: it failed and the caller holds `mail.admin/manage`.',
      }),
      canCancel: z.boolean().optional().meta({
        description:
          'Whether the caller may cancel it now: it is pending or failed and the caller holds `mail.admin/manage`.',
      }),
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .meta({
      ref: 'MailManagedSubmission',
      description:
        "A member's submission as the Mail settings page shows it: never the subject, body, addresses or attachments.",
    });

const settingSource = z
  .enum(['environment', 'store', 'config', 'default', 'code', 'unknown'])
  .meta({
    description:
      'Where the value comes from: an `MAIL_*` environment variable, the runtime configuration store, the deployed `mail` configuration, the built-in default, code the application registered, or `unknown` when the configuration cannot tell.',
  });

function settingValue<T extends z.ZodType>(value: T) {
  return z.object({
    value,
    source: settingSource,
    variable: z.string().optional().meta({
      description: 'The environment variable that sets it.',
    }),
    editable: z.boolean().optional().meta({
      description: 'Whether a value saved at runtime would apply.',
    }),
  });
}

const providerServerSummary = z
  .object({
    host: z.string().optional(),
    port: z.number().optional(),
    secure: z.boolean().optional().meta({
      description: '`true` for implicit TLS, `false` for STARTTLS or none.',
    }),
    rejectUnauthorized: z.boolean().optional().meta({
      description: '`false` when certificate verification is turned off.',
    }),
  })
  .optional();

const MailProviderSettingsSummarySchema = z
  .object({
    imap: providerServerSummary,
    smtp: providerServerSummary,
    sentCopyMode: z.string().optional(),
    sentFolder: z.string().optional(),
    clientId: z.string().optional(),
    tenant: z.string().optional(),
    pushTopicName: z.string().optional(),
    quota: z
      .object({
        projectId: z.string().optional(),
        unitsPerUserPerMinute: z.number().optional(),
        unitsPerProjectPerMinute: z.number().optional(),
      })
      .optional(),
    secrets: z.record(z.string(), z.boolean()).meta({
      description:
        'Whether each secret the Provider uses is set, such as `{ "clientSecret": true }`. Secret values are never returned.',
    }),
  })
  .meta({
    ref: 'MailProviderSettingsSummary',
    description:
      "A Provider's configuration as the settings page shows it: only listed fields that are configured, and secrets as set or not.",
  });

const providerName = z.string().max(64).regex(MAIL_PROVIDER_NAME_PATTERN, {
  message: 'Start with a letter and use letters, digits, _ or -.',
});
const providerTitle = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .meta({ description: 'What people see the Provider as; unique.' });
const providerText = requiredText(2048).transform((value) => value.trim());
const providerCount = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const providerServer = z.strictObject({
  host: providerText,
  port: z.number().int().min(1).max(65_535),
  secure: z.boolean().meta({
    description: '`true` for implicit TLS, `false` for STARTTLS.',
  }),
  rejectUnauthorized: z.boolean().optional().meta({
    description: '`false` turns certificate verification off.',
  }),
});
const gmailSettings = {
  clientId: providerText,
  clientSecret: providerText,
  pushTopicName: providerText.nullable().optional(),
  quota: z
    .strictObject({
      projectId: providerText.nullable().optional(),
      unitsPerUserPerMinute: providerCount.nullable().optional(),
      unitsPerProjectPerMinute: providerCount.nullable().optional(),
    })
    .optional(),
};
const microsoftSettings = {
  clientId: providerText,
  clientSecret: providerText,
  tenant: providerText.nullable().optional(),
};
const imapSmtpSettings = {
  imap: providerServer,
  smtp: providerServer,
  sentCopyMode: z.enum(['server', 'client']).nullable().optional(),
  sentFolder: providerText.nullable().optional(),
};
const enabled = z.boolean().optional().meta({
  description:
    '`false` keeps the Provider but stops its accounts from connecting, synchronizing and sending.',
});

const revision = z.string().min(1).meta({
  description: 'The `configuration.revision` the change was made against.',
});

export const DeleteSettingsProviderQuery: z.ZodObject<
  { revision: z.ZodString },
  z.core.$strip
> = z.object({ revision });
export const CreateSettingsProviderInput: z.ZodType<
  MailCreateSettingsProviderInput,
  MailCreateSettingsProviderInput
> = z.discriminatedUnion('type', [
  z.strictObject({
    revision,
    name: providerName.optional(),
    title: providerTitle.optional(),
    type: z.literal('gmail'),
    enabled,
    ...gmailSettings,
  }),
  z.strictObject({
    revision,
    name: providerName.optional(),
    title: providerTitle.optional(),
    type: z.literal('microsoft'),
    enabled,
    ...microsoftSettings,
  }),
  z.strictObject({
    revision,
    name: providerName.optional(),
    title: providerTitle.optional(),
    type: z.literal('imap-smtp'),
    enabled,
    ...imapSmtpSettings,
  }),
]);

export const UpdateSettingsProviderInput: z.ZodType<
  MailUpdateSettingsProviderInput,
  MailUpdateSettingsProviderInput
> = z
  .strictObject({ ...gmailSettings, ...microsoftSettings, ...imapSmtpSettings })
  .partial()
  .extend({
    revision,
    title: providerTitle.optional(),
    enabled,
  });

export const UpdateRuntimeSettingsInput: z.ZodType<
  MailUpdateRuntimeSettingsInput,
  MailUpdateRuntimeSettingsInput
> = z.strictObject({
  revision,
  automaticSyncIntervalMinutes: z
    .number()
    .int()
    .min(MIN_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES)
    .max(MAX_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES)
    .nullable()
    .optional(),
  syncBatchSize: z
    .number()
    .int()
    .min(1)
    .max(MAX_MAIL_SYNC_BATCH_SIZE)
    .nullable()
    .optional(),
  logRetentionDays: z
    .number()
    .int()
    .min(0)
    .max(MAX_MAIL_LOG_RETENTION_DAYS)
    .nullable()
    .optional()
    .meta({ description: '`0` keeps finished runs and submissions.' }),
  oauthReturnUrl: z
    .string()
    .max(2048)
    .refine(isMailReturnUrl, {
      message: 'Enter a path of the application or an http(s) address.',
    })
    .nullable()
    .optional()
    .meta({ description: 'Where members land after authorizing an account.' }),
  pushEnabled: z.boolean().nullable().optional().meta({
    description:
      'Turns push on, which also takes an address and a secret, or off, which keeps both and refuses notifications at once.',
  }),
  pushWebhookUrl: z
    .string()
    .max(2048)
    .refine(isMailWebhookUrl, { message: 'Enter an https address.' })
    .nullable()
    .optional()
    .meta({
      description:
        'The public address of `/mail/webhooks`, which Gmail and Microsoft 365 announce new mail to.',
    }),
  pushWebhookSecret: z
    .string()
    .regex(MAIL_PUSH_SECRET_PATTERN, {
      message: 'Use 32 to 128 letters, digits, _ or -.',
    })
    .optional()
    .meta({ description: 'Never returned; left out, the saved one is kept.' }),
});

const settingsChange = {
  takesEffect: z.enum(['now', 'restart', 'restartAll', 'shadowed']).meta({
    description:
      '`now`, after a restart, or `shadowed` while something above the saved value wins.',
  }),
  hint: z.string(),
  shadowed: z
    .array(z.object({ path: z.string(), variable: z.string().optional() }))
    .meta({
      description:
        'The saved settings something else still sets, and the environment variable that does.',
    }),
};

const settingsProvider = z.object({
  name: z.string(),
  title: z.string().optional(),
  type: z.string(),
  label: z.string(),
  connection: z.enum(['oauth', 'credentials']).optional(),
  capabilities: z.record(z.string(), z.boolean()),
  source: z.enum(['config', 'code']).meta({
    description:
      '`config` when `mail.providers` names it; `code` when it is only registered in code.',
  }),
  accountCount: z.number(),
  attentionCount: z.number().meta({
    description:
      'Accounts that need reauthorization; revoked accounts are not included.',
  }),
  enabled: z.boolean().meta({
    description:
      '`false` when `mail.providers` sets `enabled: false`: members cannot connect it and its accounts neither sync nor send.',
  }),
  editable: z.boolean().optional().meta({
    description:
      'Present and `true` when its settings can be changed: it is of a built-in type and the deployment does not lock all of it.',
  }),
  readonlyFields: z.array(z.string()).optional().meta({
    description:
      'The fields of an editable Provider that cannot be changed, such as `clientSecret`: locked by the deployment or set by the environment.',
  }),
  deletable: z.boolean().optional().meta({
    description:
      'Present and `true` when it was added at runtime; one the deployment configures can only be disabled.',
  }),
  settings: MailProviderSettingsSummarySchema,
});

export const MailSettingsProviderSchema: z.ZodType<MailSettingsProviderView> =
  settingsProvider.meta({ ref: 'MailSettingsProvider' });

export const MailSettingsProviderChangeSchema: z.ZodType<
  MailSettingsProviderView & MailSettingsChange
> = settingsProvider
  .extend(settingsChange)
  .meta({ ref: 'MailSettingsProviderChange' });

const runtimeSettings = z.object({
  automaticSyncIntervalMinutes: settingValue(z.number()),
  syncBatchSize: settingValue(z.number()),
  oauthCallbackUrl: settingValue(z.string()),
  oauthReturnUrl: settingValue(z.string()),
  pushEnabled: settingValue(z.boolean()).meta({
    description:
      'Whether push is turned on; it also takes an address and a secret.',
  }),
  pushWebhookUrl: settingValue(z.string().nullable()),
  pushWebhookSecretConfigured: settingValue(z.boolean()),
  gmailPushTokenVerified: settingValue(z.boolean()).meta({
    description:
      'Whether Gmail push requests prove themselves with a Pub/Sub OIDC token, so their address carries no secret.',
  }),
  jobs: settingValue(z.string().nullable()).meta({
    description:
      'The `jobs` configuration Mail runs on; `null` follows `jobs.default`.',
  }),
  logRetentionDays: settingValue(z.number()).meta({
    description:
      'Days finished sync runs and submissions are kept; `0` keeps them.',
  }),
  credentialVault: settingValue(z.enum(['builtin', 'application'])),
});

export const MailRuntimeSettingsSchema: z.ZodType<
  MailSettingsOverview['runtime']
> = runtimeSettings.meta({ ref: 'MailRuntimeSettings' });

export const MailRuntimeSettingsChangeSchema: z.ZodType<
  MailSettingsOverview['runtime'] & MailSettingsChange
> = runtimeSettings
  .extend(settingsChange)
  .meta({ ref: 'MailRuntimeSettingsChange' });

export const MailSettingsOverviewSchema: z.ZodType<MailSettingsOverview> = z
  .object({
    configuration: z
      .object({
        revision: z.string().meta({
          description:
            'The configuration store revision to send back with a change.',
        }),
        storeEnabled: z.boolean(),
        canManage: z.boolean(),
      })
      .optional()
      .meta({
        description:
          'How Providers and runtime settings can be changed; absent when they cannot.',
      }),
    providerTypes: z
      .array(
        z.object({
          type: z.string(),
          label: z.string(),
        }),
      )
      .optional()
      .meta({
        description:
          'The types a Provider can be added as; empty while the deployment locks adding one.',
      }),
    providers: z.array(MailSettingsProviderSchema),
    accounts: z.object({
      total: z.number(),
      reauthorizationRequired: z.number(),
      suspended: z.number(),
      removing: z.number(),
    }),
    runtime: MailRuntimeSettingsSchema,
  })
  .meta({
    ref: 'MailSettingsOverview',
    description:
      'Providers, account totals and the runtime configuration with the source of each value. Never carries a secret.',
  });

const normalizedAttachmentFields = {
  outboundAttachmentId: z
    .string()
    .optional()
    .meta({ description: 'The upload backing a draft attachment.' }),
  providerAttachmentId: z.string(),
  fileName: z.string(),
  contentType: z.string(),
  size: z.number(),
  contentId: z.string().optional(),
  inline: z.boolean(),
};

const MailDraftConflictSchema = z
  .object({
    detectedAt: timestamp,
    remote: z
      .object({
        providerMessageId: z.string(),
        providerDraftId: z.string().optional(),
        providerConversationId: z.string().optional(),
        from: MailAddressSchema.optional(),
        to: z.array(MailAddressSchema),
        cc: z.array(MailAddressSchema),
        bcc: z.array(MailAddressSchema),
        subject: z.string(),
        text: z.string().optional(),
        html: z.string().optional(),
        attachments: z.array(z.object(normalizedAttachmentFields)),
      })
      .meta({ description: 'The draft as the Provider holds it.' }),
  })
  .meta({
    ref: 'MailDraftConflict',
    description:
      'The draft was changed at the Provider while it was edited here; resolve it with `resolveDraftConflict`.',
  });

const messageSummaryFields = {
  scheduledSend: MailSubmissionSchema.optional().meta({
    description:
      'A scheduled delivery of this draft; cancel it before editing the draft.',
  }),
  contentStatus: z.enum(['complete', 'deferred', 'failed']).optional().meta({
    description:
      '`deferred` or `failed` when the body has not been downloaded; see `retryContent`.',
  }),
  contentError: z.string().optional(),
  size: z.number().optional(),
  id: z.string(),
  accountId: z.string(),
  providerMessageId: z.string(),
  providerDraftId: z.string().optional(),
  providerDraftMessageId: z.string().optional(),
  internetMessageId: z.string().optional(),
  conversationId: z.string().optional(),
  folderIds: z.array(z.string()),
  labelIds: z
    .array(z.string())
    .meta({ description: 'Labels stored in NocoBase.' }),
  from: MailAddressSchema.optional(),
  to: z.array(MailAddressSchema),
  cc: z.array(MailAddressSchema),
  bcc: z.array(MailAddressSchema),
  subject: z.string(),
  subjectCount: z
    .number()
    .optional()
    .meta({ description: 'The number of messages in the conversation.' }),
  preview: z.string().optional(),
  receivedAt: timestamp.optional(),
  sentAt: timestamp.optional(),
  read: z.boolean(),
  starred: z.boolean(),
  draft: z.boolean(),
  draftConflict: MailDraftConflictSchema.optional(),
  draftRevision: z
    .number()
    .optional()
    .meta({ description: 'Send the next revision with the next `saveDraft`.' }),
  hasAttachments: z.boolean(),
  note: z.string().optional().meta({
    description: 'A private note, never synchronized to the Provider.',
  }),
  todo: z.boolean(),
};

export const MailMessageSummarySchema: z.ZodType<MailMessageSummary> = z
  .object(messageSummaryFields)
  .meta({
    ref: 'MailMessageSummary',
    description: 'A message in a list, without its body.',
  });

export const MailConversationSchema: z.ZodType<MailMessageListRow> = z
  .object({
    key: z.string().meta({
      description:
        '`{accountId}:conversation:{conversationId}`, or `{accountId}:message:{messageId}` for a draft or a message outside a conversation.',
    }),
    message: MailMessageSummarySchema,
    messages: z.array(MailMessageSummarySchema).meta({
      description:
        'Every message of the conversation that matches the filters, newest first.',
    }),
    subjectCount: z.number().meta({
      description:
        'The number of messages in the conversation, as `message.subjectCount`; 1 for a row of one message.',
    }),
  })
  .meta({
    ref: 'MailConversation',
    description:
      'A row of the mail list: a conversation, or a draft or message outside one. `message` is its newest matching message, read only when every matching message is read, starred, with attachments or a to-do when any is, and with the labels of them all.',
  });

export const MailMessageSchema: z.ZodType<MailMessage> = z
  .object({
    ...messageSummaryFields,
    updatedAt: timestamp.optional(),
    draftSource: z
      .object({
        replyToMessageId: z.string().optional(),
        forwardOfMessageId: z.string().optional(),
      })
      .optional(),
    remoteDraftFingerprint: z.string().optional(),
    replyTo: z.array(MailAddressSchema),
    inReplyTo: z.string().optional(),
    references: z.array(z.string()),
    text: z.string().optional(),
    html: z.string().optional(),
    attachments: z.array(
      z.object({
        ...normalizedAttachmentFields,
        id: z.string().meta({
          description: 'Download it from `.../attachments/{attachmentId}`.',
        }),
        messageId: z.string(),
        fileReference: z.string().optional(),
      }),
    ),
  })
  .meta({
    ref: 'MailMessage',
    description: 'A message with its body and attachments.',
  });

export const MailManagementActionResultSchema: z.ZodType<MailManagementMessageActionResult> =
  z
    .object({
      items: z.array(
        z.object({
          accountId: z.string(),
          messageId: z.string(),
          status: z.enum(['succeeded', 'failed']),
          error: MailPublicErrorSchema.optional(),
        }),
      ),
      succeeded: z.number(),
      failed: z.number(),
    })
    .meta({
      ref: 'MailManagementActionResult',
      description: 'The outcome for each message, in request order.',
    });

export const MailUnreadCountSchema: z.ZodType<number> = z
  .number()
  .int()
  .meta({ description: "Unread messages across the caller's accounts." });

/** `meta` of a list answered whole. */
export const MailBoundedListMeta: z.ZodType<{ total: number }> = z
  .object({ total: z.number().int() })
  .meta({ ref: 'MailBoundedListMeta' });

/** `meta` of an account's folder list. */
export const MailFolderListMeta: z.ZodType<{
  total: number;
  complete?: boolean;
  failed?: boolean;
  initialSyncCompleted?: boolean;
}> = z
  .object({
    total: z.number().int(),
    complete: z.boolean().optional().meta({
      description:
        'With `includeUnsynced`: false until a synchronization run has read the whole folder list, so a folder selection waits for it.',
    }),
    failed: z.boolean().optional().meta({
      description:
        'With `includeUnsynced`: true when no folder listing completed and none is running; start a synchronization with `mailSyncAccount` to list the folders again.',
    }),
    initialSyncCompleted: z.boolean().optional().meta({
      description:
        'With `includeUnsynced`: true once an initial synchronization completed, so `mailSyncAccount` without a folder change runs incrementally; false means it imports from the initial sync date.',
    }),
  })
  .meta({ ref: 'MailFolderListMeta' });

/** `meta` of a cursor-paged message feed. */
export const MailCursorListMeta: z.ZodType<{
  nextPageToken?: string;
  total?: number;
}> = z
  .object({
    nextPageToken: z.string().optional().meta({
      description:
        'Pass as `pageToken` for the next page; absent on the last page.',
    }),
    total: z
      .number()
      .int()
      .optional()
      .meta({ description: 'The number of matching messages.' }),
  })
  .meta({ ref: 'MailCursorListMeta' });

/** `meta` of the cursor-paged conversation list. */
export const MailConversationListMeta: z.ZodType<{
  nextPageToken?: string;
  total?: number;
}> = z
  .object({
    nextPageToken: z.string().optional().meta({
      description:
        'Pass as `pageToken` for the next page; absent on the last page.',
    }),
    total: z.number().int().optional().meta({
      description:
        'The number of matching conversations, each draft and message outside a conversation counting as one.',
    }),
  })
  .meta({ ref: 'MailConversationListMeta' });

/** `meta` of a settings log, paged by `pageToken` so rows written or deleted between two pages shift nothing. */
export const MailLogCursorListMeta: z.ZodType<{
  pageSize: number;
  nextPageToken?: string;
  total: number;
  latestUpdatedAt?: string;
}> = z
  .object({
    pageSize: z.number().int(),
    nextPageToken: z.string().optional().meta({
      description:
        'Pass as `pageToken` for the next, older page; absent on the last page.',
    }),
    total: z
      .number()
      .int()
      .meta({ description: 'The number of records matching the filters.' }),
    latestUpdatedAt: z.iso.datetime().optional().meta({
      description:
        'When the most recently changed record matching the filters last changed, such as when the latest failure failed; absent when none matches.',
    }),
  })
  .meta({ ref: 'MailLogCursorListMeta' });

/** `meta` of the Mail settings account list. */
export const MailAdminAccountListMeta: z.ZodType<{
  total: number;
  page?: number;
  pageSize?: number;
  statusCounts: Record<string, number>;
}> = z
  .object({
    total: z
      .number()
      .int()
      .meta({ description: 'The number of accounts matching the filters.' }),
    page: z.number().int().optional(),
    pageSize: z.number().int().optional(),
    statusCounts: z.record(z.string(), z.number().int()).meta({
      description:
        'How many accounts match every filter except `status`, by status; failed removals count as `removalFailed`.',
    }),
  })
  .meta({ ref: 'MailAdminAccountListMeta' });

/** `meta` of a page-numbered log or table. */
export const MailPageListMeta: z.ZodType<{
  page: number;
  pageSize: number;
  total: number;
}> = z
  .object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  })
  .meta({ ref: 'MailPageListMeta' });
