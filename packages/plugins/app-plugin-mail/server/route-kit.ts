import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import {
  MAIL_CONNECTION_REASONS,
  MailProviderRequestError,
  classifyMailProviderError,
  isMailProviderError,
  MailError,
  mailInvalidArgument,
  toPublicError,
} from './services/errors.js';
import { type AuthEnv } from '@nocobase/app-plugin-authentication';
import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  type ApiErrorResponseCode,
  type DescribeRouteOptions,
  type ApiResponseObject,
} from '@nocobase/app-server/router';
import type { AppConfigAccessor } from '@nocobase/app-server/config';
import { getRequestLocale, getRequestTranslator } from '@nocobase/i18n/server';
import { type Context, type MiddlewareHandler, type ErrorHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { toMailSettingsError } from './settings-configuration.js';
import { MailIdempotencyConflictError } from './operations/send-mail.js';
import {
  MAIL_ACCESS,
  mailAccessKey,
  type MailAccessRequirement,
} from '../shared/access.js';

/** The request context after Mail authentication and authorization. */
export type MailRoutesEnv = {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
};

/** The namespace of every Mail route and the domain of every error Mail defines. */
export const MAIL_DOMAIN = 'mail';
const MAIL_NAMESPACE = '@nocobase/app-plugin-mail';
/** The largest outbound attachment body accepted by Mail. */
export const MAX_ATTACHMENT_UPLOAD_BYTES: number = 27 * 1024 * 1024;
const MAX_JSON_REQUEST_BYTES = 8 * 1024 * 1024;

/** Answered by a route that waits for the mail Provider when the Provider throttles the request. */
export const providerRateLimited =
  'The mail Provider is rate limiting requests or a Provider quota ran out (`MAIL_PROVIDER_REQUEST_FAILED`). When the Provider says how long to wait, `Retry-After` and `metadata.retryAfter` give the delay in seconds.';
/** Answered by a route that waits for the mail Provider when the Provider cannot be reached or fails on its side. */
export const providerUnavailable =
  'The mail Provider could not be reached, timed out or failed on its side (`MAIL_PROVIDER_REQUEST_FAILED`); retrying later may succeed.';

interface MailRouteOptions {
  readonly description?: string;
  /**
   * Statuses this route answers beyond 401, 403 and 500, `true` for the shared description or its own. The 400 for
   * invalid input comes from `apiValidator()`; list 400 here only for another reason, such as a failed precondition.
   */
  readonly errors?: Partial<Record<ApiErrorResponseCode, true | string>>;
  readonly requestBody?: DescribeRouteOptions['requestBody'];
  readonly cli?: false;
  /** Why the built-in Agent may not read this route, whose run token it then refuses. */
  readonly agentReadOptOut?: string;
}

/**
 * Documents the Mail operation and the permission the CLI requires. `personal` and `session` routes act on the caller's
 * own mailboxes, and their guard requires `mail.workspace/use` like the Mail pages do; they stay off the command line.
 */
export function describeMailRoute(
  access: MailAccessRequirement | 'personal' | 'session',
  operationId: string,
  summary: string,
  responses: Record<string, ApiResponseObject>,
  options: MailRouteOptions = {},
): MiddlewareHandler {
  const errors: Record<string, ApiResponseObject> = {};
  for (const [code, description] of Object.entries(options.errors ?? {})) {
    const status = Number(code) as ApiErrorResponseCode;
    errors[code] =
      description === true
        ? apiErrorResponse(status)
        : apiErrorResponse(status, description);
  }
  const interactive = access === 'session';
  // A personal route acts on the caller's own mailboxes, which the Mail workspace permission guards.
  const requirement =
    typeof access === 'string'
      ? `Requires the \`${mailAccessKey(MAIL_ACCESS.workspace)}\` permission${interactive ? ' and a sign-in session' : ''} for the current user.`
      : `Requires the \`${mailAccessKey(access)}\` permission.`;
  return describeRoute({
    tags: ['Mail'],
    security: interactive
      ? [{ cookieAuth: [] }]
      : typeof access === 'string'
        ? [{ cookieAuth: [] }, { apiKeyAuth: [] }]
        : [
            { cookieAuth: [] },
            { apiKeyAuth: [] },
            // The authentication accepts an Agent's run token only where the route names it.
            ...(options.agentReadOptOut ? [] : [{ runToken: [] }]),
          ],
    ...(options.agentReadOptOut
      ? { 'x-agent-read-opt-out': options.agentReadOptOut }
      : {}),
    ...cliRoute(
      typeof access === 'string' || interactive
        ? false
        : {
            action: mailAccessKey(access),
            ...(options.cli === false ? { hidden: true } : {}),
          },
    ),
    operationId,
    summary,
    description: options.description
      ? `${options.description} ${requirement}`
      : requirement,
    ...(options.requestBody ? { requestBody: options.requestBody } : {}),
    responses: { ...responses, ...apiErrorResponses, ...errors },
  });
}

/** Answers 403 unless the caller holds `access`; the caller is already authenticated. */
export function requireMailAccess(
  access: MailAccessRequirement,
): MiddlewareHandler<MailRoutesEnv> {
  return async (context, next) => {
    try {
      await context.get('authz').require(access);
    } catch (error) {
      if (!(error instanceof AuthorizationDeniedError)) throw error;
      return apiErrorHandler(
        new ApiError({
          status: 'PERMISSION_DENIED',
          reason: 'MAIL_ACCESS_DENIED',
          domain: MAIL_DOMAIN,
          message: `The ${mailAccessKey(access)} permission is required.`,
          ...localized(context, 'errors.accessDenied'),
        }),
        context,
      );
    }
    await next();
  };
}

/** A file answered as it is stored, with the attachment's own media type. */
export const attachmentDownloadResponse: ApiResponseObject = {
  description:
    'The file, with its own `Content-Type` and a `Content-Disposition: attachment` header naming it.',
  content: { '*/*': { schema: { type: 'string', format: 'binary' } } },
};

/** The multipart attachment request in the API document. */
export const attachmentUploadBody: DescribeRouteOptions['requestBody'] = {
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
            description: 'The file to attach, at most 27 MiB.',
          },
        },
      },
    },
  },
};

/**
 * The settings logs page by `pageToken`; they took `page` before. A request still sending `page` would otherwise be
 * answered the first page whatever page it asked for, so it is refused with a hint instead.
 */
export const rejectPageNumber: MiddlewareHandler = async (context, next) => {
  if (context.req.query('page') !== undefined)
    throw mailInvalidArgument(
      'This list pages by pageToken: send the meta.nextPageToken of the previous page instead of page.',
      'page',
    );
  await next();
};

/** The body of a settings log page. */
export function logPage<T>(
  pageSize: number,
  page: import('../shared/mail.js').MailPage<T>,
): {
  data: readonly T[];
  meta: {
    pageSize: number;
    nextPageToken?: string;
    total: number;
    latestUpdatedAt?: string;
  };
} {
  return {
    data: page.items,
    meta: {
      pageSize,
      ...(page.nextCursor ? { nextPageToken: page.nextCursor } : {}),
      total: page.total ?? page.items.length,
      ...(page.latestUpdatedAt
        ? { latestUpdatedAt: page.latestUpdatedAt }
        : {}),
    },
  };
}

/** The filter of a caller's message list, from its query. */
export function messageFilter(query: {
  readonly accountId?: string;
  readonly folderId?: string;
  readonly labelId?: string;
  readonly conversationId?: string;
  readonly q?: string;
  readonly participant?: string;
  readonly unread?: boolean;
  readonly starred?: boolean;
}): import('../shared/mail.js').MailMessageFilter {
  return {
    accountIds: query.accountId ? [query.accountId] : undefined,
    folderIds: query.folderId ? [query.folderId] : undefined,
    labelIds: query.labelId ? [query.labelId] : undefined,
    conversationId: query.conversationId,
    query: query.q,
    participant: query.participant,
    unread: query.unread,
    starred: query.starred,
  };
}

/** The filter of a settings log list, from its query. */
export function managedLogFilter(query: {
  readonly userId?: string;
  readonly accountId?: string;
  readonly status?: string;
  readonly from?: string;
  readonly to?: string;
}): import('../shared/mail.js').MailManagedLogFilter {
  return {
    ...(query.userId ? { userId: query.userId } : {}),
    ...(query.accountId ? { accountId: query.accountId } : {}),
    ...(query.status ? { statuses: query.status.split(',') } : {}),
    ...(query.from ? { createdFrom: query.from } : {}),
    ...(query.to ? { createdBefore: query.to } : {}),
  };
}

/** Connecting accepts only an empty selection, meaning the folders are chosen after connecting. */
export function connectSyncFolders(
  syncFolderIds: readonly string[] | null | undefined,
): { readonly syncFolderIds?: readonly [] | null } {
  if (syncFolderIds === undefined) return {};
  return { syncFolderIds: syncFolderIds === null ? null : [] };
}

/** Builds the Mail service context for the authenticated request. */
export function operationContext(context: {
  get(
    key: 'auth',
  ): NonNullable<import('@nocobase/app-plugin-authentication').AuthSession>;
  req: { raw: Request };
}): { actorId: string; signal: AbortSignal } {
  return {
    actorId: context.get('auth').user.id,
    signal: context.req.raw.signal,
  };
}

/**
 * The body of a bounded list: a user's accounts, an account's folders, the configured Providers, and similar lists
 * whose size the user or the configuration limits. They are answered whole, with `meta.total`.
 */
export function boundedList<T>(items: readonly T[]): {
  data: readonly T[];
  meta: { total: number };
} {
  return { data: items, meta: { total: items.length } };
}

/** `meta` for a cursor-paged feed: the opaque token for the next page, absent on the last one, and the total. */
export function cursorMeta(page: {
  readonly nextCursor?: string;
  readonly total?: number;
}): { nextPageToken?: string; total?: number } {
  return {
    ...(page.nextCursor ? { nextPageToken: page.nextCursor } : {}),
    ...(page.total !== undefined ? { total: page.total } : {}),
  };
}

/** Streams an attachment with its sanitized download headers. */
export function attachmentResponse(
  content: import('../shared/mail.js').MailAttachmentContent,
): Response {
  const headers = new Headers({
    'content-type': safeContentType(content.contentType),
    'content-disposition': attachmentDisposition(content.fileName),
    'x-content-type-options': 'nosniff',
  });
  if (content.size !== undefined) {
    headers.set('content-length', String(content.size));
  }
  return new Response(content.stream, { headers });
}

function connectionLocalized(
  context: Context,
  error: unknown,
): { localizedMessage?: { locale: string; message: string } } {
  const reason =
    error instanceof MailError &&
    error.cause instanceof MailProviderRequestError
      ? error.cause.reasonCode
      : isMailProviderError(error)
        ? error.reasonCode
        : undefined;
  for (const protocol of ['imap', 'smtp']) {
    for (const suffix of MAIL_CONNECTION_REASONS) {
      if (reason === `${protocol}${suffix}`)
        return localized(context, `errors.connection${suffix}`, {
          protocol: protocol.toUpperCase(),
        });
    }
  }
  return {};
}

/** The request's translation of a Mail message key, as the error body's `localizedMessage`. */
export function localized(
  context: Context,
  key: string,
  params?: { protocol: string },
): { localizedMessage?: { locale: string; message: string } } {
  try {
    const locale = getRequestLocale(context);
    const message = getRequestTranslator(context, MAIL_NAMESPACE)(key, params);
    return locale && message ? { localizedMessage: { locale, message } } : {};
  } catch {
    // A router mounted without the i18n middleware answers without a translation.
    return {};
  }
}

/** Creates the localized error for a missing message. */
export function messageNotFound(context: Context): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'MAIL_MESSAGE_NOT_FOUND',
    domain: MAIL_DOMAIN,
    message: 'Mail message was not found.',
    ...localized(context, 'errors.messageNotFound'),
  });
}

/** Creates the localized error for an invalid request field. */
export function invalidField(
  field: string,
  description: string,
  options: { readonly cause?: unknown } = {},
): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_MAIL_REQUEST',
    domain: MAIL_DOMAIN,
    message: description,
    fieldViolations: [{ field, description }],
    cause: options.cause,
  });
}

/**
 * Translate Mail's own errors into the standard error body. Anything else is returned unchanged, so `apiErrorHandler`
 * renders what the framework recognizes and the application answers the rest with an opaque 500.
 */
function toMailApiError(error: unknown, context: Context): unknown {
  if (error instanceof MailIdempotencyConflictError) {
    return new ApiError({
      status: 'ABORTED',
      reason: 'MAIL_IDEMPOTENCY_CONFLICT',
      domain: MAIL_DOMAIN,
      message: error.message,
      ...localized(context, 'errors.idempotencyConflict'),
      cause: error,
    });
  }
  if (error instanceof MailError) {
    if (error.status === 'INVALID_ARGUMENT') {
      const tooLarge = error.reason === 'MAIL_ATTACHMENTS_TOO_LARGE';
      return new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: tooLarge ? 'INVALID_MAIL_REQUEST' : error.reason,
        domain: MAIL_DOMAIN,
        message: error.message,
        ...(error.field
          ? {
              fieldViolations: [
                { field: error.field, description: error.message },
              ],
            }
          : {}),
        ...localized(
          context,
          tooLarge
            ? 'errors.attachmentsTooLarge'
            : error.field === 'forwardOfMessageId'
              ? 'errors.forwardAttachmentUnavailable'
              : error.reason === 'MAIL_ACCOUNT_CREDENTIALS_INVALID'
                ? 'errors.accountCredentialsInvalid'
                : /^(?:to|cc|bcc|recipients)(?:\.|$)/u.test(error.field ?? '')
                  ? 'errors.invalidRecipient'
                  : 'errors.invalidRequest',
        ),
        ...connectionLocalized(context, error),
        cause: error,
      });
    }
    // A missing resource is 404 only when the URL names it; one the body or query refers to makes the request invalid.
    if (
      error.status === 'NOT_FOUND' &&
      error.field &&
      !pathParameters(context)[error.field]
    ) {
      return new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: error.reason,
        domain: MAIL_DOMAIN,
        message: error.message,
        fieldViolations: [{ field: error.field, description: error.message }],
        ...localized(
          context,
          error.field === 'forwardOfMessageId'
            ? 'errors.originalNotFound'
            : 'errors.invalidRequest',
        ),
        cause: error,
      });
    }
    return new ApiError({
      status: error.status,
      reason: error.reason,
      domain: MAIL_DOMAIN,
      message: error.message,
      ...localized(
        context,
        originalMessageLocale(error.reason) ??
          imapMoveLocale(error.reason) ??
          settingsLocale(error.reason) ??
          (error.reason === 'MAIL_MESSAGE_NOT_FOUND'
            ? 'errors.messageNotFound'
            : error.reason === 'MAIL_SYNC_RUN_NOT_FOUND'
              ? 'errors.syncRunNotFound'
              : 'errors.requestFailed'),
      ),
      cause: error,
    });
  }
  if (isMailProviderError(error)) return mailProviderApiError(error, context);
  // Anything else, including a TypeError from a programming mistake, is unexpected and becomes an opaque 500.
  return error;
}

/**
 * The answer to a Provider failure a route met while it waited for the Provider, by the kind `classifyMailProviderError`
 * assigns. `metadata` carries the public Provider error (`code`, `category`, `retryable`, and `retryAfterMs` and an
 * allowlisted `reasonCode` when known), never the Provider's own message; a known delay is also `metadata.retryAfter`
 * in whole seconds, which `withRetryAfter` repeats as the `Retry-After` header.
 */
function mailProviderApiError(
  error: import('../shared/mail.js').MailProviderError,
  context: Context,
): ApiError {
  const publicError = toPublicError(error);
  const retryAfter =
    error.retryAfterMs !== undefined && error.retryAfterMs > 0
      ? Math.ceil(error.retryAfterMs / 1000)
      : undefined;
  const metadata = {
    ...publicError,
    ...(retryAfter === undefined ? {} : { retryAfter }),
  };
  switch (classifyMailProviderError(error)) {
    case 'RATE_LIMITED':
      return new ApiError({
        status: 'RESOURCE_EXHAUSTED',
        reason: 'MAIL_PROVIDER_REQUEST_FAILED',
        domain: MAIL_DOMAIN,
        message: 'The mail Provider is rate limiting requests.',
        metadata,
        ...localized(context, 'errors.providerRateLimited'),
        ...connectionLocalized(context, error),
        cause: error,
      });
    case 'UNAVAILABLE':
      return new ApiError({
        status: 'UNAVAILABLE',
        reason: 'MAIL_PROVIDER_REQUEST_FAILED',
        domain: MAIL_DOMAIN,
        message: 'The mail Provider could not be reached.',
        metadata,
        ...localized(context, 'errors.providerUnavailable'),
        ...connectionLocalized(context, error),
        cause: error,
      });
    case 'REAUTHORIZATION_REQUIRED':
      return new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED',
        domain: MAIL_DOMAIN,
        message:
          'The mail Provider no longer accepts the account authorization; reconnect the account.',
        metadata,
        ...localized(context, 'errors.reauthorizationRequired'),
        ...connectionLocalized(context, error),
        cause: error,
      });
    case 'REJECTED':
      return new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'MAIL_PROVIDER_REQUEST_FAILED',
        domain: MAIL_DOMAIN,
        message: 'The mail Provider rejected the request.',
        metadata,
        ...localized(context, 'errors.requestFailed'),
        ...connectionLocalized(context, error),
        cause: error,
      });
  }
}

/** Repeat a known Provider delay as the `Retry-After` header of a 429 or 503. */
function withRetryAfter(response: Response, error: unknown): Response {
  if (
    !(error instanceof ApiError) ||
    (error.status !== 'RESOURCE_EXHAUSTED' && error.status !== 'UNAVAILABLE')
  )
    return response;
  const retryAfter = error.metadata?.retryAfter;
  if (typeof retryAfter === 'number')
    response.headers.set('Retry-After', String(retryAfter));
  return response;
}

function pathParameters(context: Context): Record<string, string> {
  try {
    return context.req.param();
  } catch {
    return {};
  }
}

/** Encodes the attachment name for a download response. */
export function attachmentDisposition(fileName: string): string {
  const fallback =
    Array.from(fileName, (character) => {
      const code = character.codePointAt(0) ?? 0;
      return code >= 0x20 &&
        code <= 0x7e &&
        character !== '"' &&
        character !== '\\'
        ? character
        : '_';
    }).join('') || 'attachment';
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/gu,
    (character) => `%${character.codePointAt(0)?.toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

/** The media type to answer a stored file with: its own when well-formed, otherwise a generic binary type. */
export function safeContentType(value: string): string {
  return /^[\w!#$&^_.+-]+\/[\w!#$&^_.+-]+(?:\s*;[^\r\n]*)?$/u.test(value)
    ? value
    : 'application/octet-stream';
}

function originalMessageLocale(reason: string): string | undefined {
  switch (reason) {
    case 'MAIL_ORIGINAL_NOT_FOUND':
      return 'errors.originalNotFound';
    case 'MAIL_ORIGINAL_TOO_LARGE':
      return 'errors.originalTooLarge';
    case 'MAIL_PROVIDER_OPERATION_UNSUPPORTED':
      return 'errors.operationUnsupported';
    default:
      return undefined;
  }
}

function imapMoveLocale(reason: string): string | undefined {
  return (
    {
      MAIL_IMAP_MOVE_SOURCE_REQUIRED: 'errors.imapMoveSourceRequired',
      MAIL_IMAP_MOVE_LOCATION_CHANGED: 'errors.imapMoveLocationChanged',
      MAIL_IMAP_MOVE_NOT_WRITABLE: 'errors.imapMoveNotWritable',
      MAIL_IMAP_MOVE_UNSUPPORTED: 'errors.imapMoveUnsupported',
      MAIL_IMAP_TRASH_NOT_FOUND: 'errors.imapTrashNotFound',
      MAIL_IMAP_MOVE_OUTCOME_UNKNOWN: 'errors.imapMoveOutcomeUnknown',
    } as Record<string, string>
  )[reason];
}

function settingsLocale(reason: string): string | undefined {
  return (
    {
      MAIL_PROVIDER_NAME_TAKEN: 'errors.providerNameTaken',
      MAIL_PROVIDER_IN_USE: 'errors.providerInUse',
      MAIL_PROVIDER_NOT_DELETABLE: 'errors.providerNotDeletable',
      MAIL_PROVIDER_NOT_FOUND: 'errors.providerNotFound',
      MAIL_SETTINGS_READ_ONLY: 'errors.settingsStoreDisabled',
    } as Record<string, string>
  )[reason];
}

/** Bounds the body of a JSON mutation before validation. */
export const mailJsonBodyLimit = bodyLimit({
  maxSize: MAX_JSON_REQUEST_BYTES,
  onError: (context) =>
    apiErrorHandler(
      new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'BODY_TOO_LARGE',
        domain: MAIL_DOMAIN,
        message: `The request body exceeds ${MAX_JSON_REQUEST_BYTES} bytes.`,
        httpStatus: 413,
        ...localized(context, 'errors.invalidRequest'),
      }),
      context,
    ),
}) as MiddlewareHandler<MailRoutesEnv>;

/** Answers Mail errors in the standard API format and preserves provider retry hints. */
export const handleMailApiError: ErrorHandler = (error, context) => {
  const apiError = toMailApiError(error, context);
  return withRetryAfter(apiErrorHandler(apiError, context), apiError);
};

/** Answers the errors of a route that changes the configuration, its refusals included. */
export const handleMailSettingsError =
  (config: AppConfigAccessor): ErrorHandler =>
  async (error, context) =>
    handleMailApiError(
      (await toMailSettingsError(config, error, (key) =>
        localized(context, key),
      )) as Error,
      context,
    );

/** The request and response schemas of the Mail API. */
export * from './route-schemas.js';
/** Mail permission requirements used by the route guards. */
export { MAIL_ACCESS } from '../shared/access.js';
/** Mail services used by the API routes. */
export { mailAssemblyInfoToken, mailServiceToken } from './tokens.js';
/** Configuration and public URL resolution used for Mail OAuth. */
export {
  resolveMailConfig,
  resolveMailOAuthCallbackUrl,
  resolveMailOAuthOrigin,
  type MailConfig,
} from './config.js';
/** Binds a Mail OAuth authorization to the browser that started it. */
export {
  createMailOAuthBrowserBinding,
  isHttpsOrigin,
  setMailOAuthBrowserBindingCookie,
} from './oauth-browser-binding.js';
/** Builds the settings overview for administrators. */
export { buildMailSettingsOverview } from './settings-overview.js';
/** Reads and changes the settings administrators manage at runtime. */
export {
  createMailSettingsProvider,
  deleteMailSettingsProvider,
  readMailSettingsOverview,
  readMailSettingsProvider,
  updateMailRuntimeSettings,
  updateMailSettingsProvider,
} from './settings-configuration.js';
/** The status the Mail settings account list files an account under. */
export { mailAdminAccountStatus } from '../shared/mail.js';
