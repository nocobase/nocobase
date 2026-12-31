import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { actionAccess } from '@nocobase/authorization/core/access';
import {
  apiErrorResponse,
  type ApiResponseObject,
  type DescribeRouteOptions,
  parseApiInput,
  ApiError,
} from '@nocobase/app-server/router';
import { type Context, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { type z } from 'zod';
import {
  type KnowledgeFileInfo,
  type ProposeKnowledgeRequest,
  type SpaceRef,
} from '../shared/knowledge.js';
import { type ActionLevel } from '../shared/access.js';
import * as check from './services/validate.js';
import { invalid } from './errors.js';
import {
  DOC_NEEDS,
  type DocNeed,
  type KnowledgeReader,
} from './services/access.js';
import { type FileContent } from './services/files.js';
import { type Knowledge } from './services/knowledge.js';
import { type ProposalInput } from './services/proposals.js';
import {
  fileTooLarge,
  knowledgeErrorHandler,
  unsupportedContentType,
} from './route-errors.js';
import type { PageQuery, ProposeFileFields } from './route-schemas.js';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import { knowledgeAccessToken, knowledgeToken } from './tokens.js';
import {
  actorGrants,
  knowledgeOnlineAgent,
} from './online-agent/integration.js';
import { type AuthorizationEnv } from '@nocobase/authorization/core';
import { type ServiceContainer } from '@nocobase/service-provider';

/** `scopeId` on the command line: what a scope belongs to, such as a project, beside `--scope`. */
export const OWNER_FLAG = {
  name: 'owner',
  description:
    'What the space belongs to within `--scope`, such as the project’s id; none for a scope with one space.',
};

/** Room for the multipart envelope around one file. */
const ENVELOPE = 64 * 1024;

/** Limits the size of a knowledge multipart body. */
export const sizeLimit = (maxBytes: number): MiddlewareHandler =>
  bodyLimit({
    maxSize: maxBytes + ENVELOPE,
    onError: (context) =>
      knowledgeErrorHandler(fileTooLarge(maxBytes), context),
  });

/** The text fields, checked against `schema`, and the one `file` of a multipart body. */
export async function formOf<T>(
  context: Context,
  schema: z.ZodType<T, unknown>,
): Promise<{ fields: T; file: File }> {
  const type = context.req.header('content-type') ?? '';
  if (!/^multipart\/form-data\b/iu.test(type))
    throw unsupportedContentType('multipart/form-data');
  let body: Record<string, unknown>;
  try {
    body = await context.req.parseBody();
  } catch {
    throw invalid(
      'INVALID_FILE',
      'Send one file as multipart form data.',
      'file',
    );
  }
  const { file, ...rest } = body;
  if (!(file instanceof File))
    throw invalid('INVALID_FILE', 'Send one file as `file`.', 'file');
  const fields: Record<string, string> = {};
  for (const [name, value] of Object.entries(rest))
    if (typeof value === 'string') fields[name] = value;
  return { fields: parseApiInput(schema, fields), file };
}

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

/** The name a `content-disposition` header gives, or null. */
export function filenameOf(header: string | undefined): string | null {
  if (!header) return null;
  const extended = /filename\*\s*=\s*UTF-8''([^;]+)/iu.exec(header);
  if (extended)
    try {
      return decodeURIComponent(extended[1].trim());
    } catch {
      // Fall back to the plain name.
    }
  const plain = /filename\s*=\s*"?([^";]+)"?/iu.exec(header);
  return plain ? plain[1].trim() : null;
}

const MIME = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/iu;
const INLINE =
  /^(image\/(png|jpeg|gif|webp|avif|bmp)|application\/pdf|text\/plain|text\/markdown|text\/csv)$/u;

/**
 * Types a browser runs as a page or a script, served as plain bytes instead. SVG keeps its type, which an `<img>` needs
 * and where it runs nothing; opened by itself it is a download under the sandbox policy below.
 */
const ACTIVE =
  /^(text|application)\/(html|xsl|xml|[^/]+\+xml|(x-)?(java|ecma)script)$/u;

/** The headers a file is served with: inline only for a safe image, a PDF or plain text, unless a download is asked for. */
export function contentHeaders(
  file: KnowledgeFileInfo,
  download: boolean,
): Record<string, string> {
  const type = file.mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
  const safe =
    MIME.test(type) && !ACTIVE.test(type) ? type : 'application/octet-stream';
  return {
    'Content-Type': safe,
    'Content-Length': String(file.size),
    'Content-Disposition': contentDisposition(
      INLINE.test(safe) && !download ? 'inline' : 'attachment',
      file.filename,
    ),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "sandbox; default-src 'none'",
    'Cache-Control': 'private, no-store',
  };
}

/** Responds with a knowledge file and its safe content headers. */
export function serve(content: FileContent, download: boolean): Response {
  return new Response(content.body, {
    status: 200,
    headers: contentHeaders(content.file, download),
  });
}

/** One page of a list the service answers whole. */
export function pageOf<T>(
  items: readonly T[],
  { page, pageSize }: PageQuery,
): { data: T[]; meta: { page: number; pageSize: number; total: number } } {
  const start = (page - 1) * pageSize;
  return {
    data: items.slice(start, start + pageSize),
    meta: { page, pageSize, total: items.length },
  };
}

/** A proposal's fields as a form sends them. */
export function proposalOfForm(fields: ProposeFileFields): ProposalInput {
  return {
    kind: fields.kind,
    reason: fields.reason,
    ...(fields.docId ? { docId: fields.docId } : {}),
    ...(fields.scope
      ? { space: { scope: fields.scope, scopeId: fields.scopeId } }
      : {}),
    ...(fields.parentId ? { parentId: fields.parentId } : {}),
    ...(fields.title ? { title: fields.title } : {}),
    ...(fields.slug ? { slug: fields.slug } : {}),
    ...(fields.summary !== undefined ? { summary: fields.summary } : {}),
    ...(fields.baseVersion !== undefined
      ? { baseVersion: fields.baseVersion }
      : {}),
  };
}

/** A proposal's fields from a JSON body; a file is proposed with `POST /proposals/upload`. */
export function proposalOfBody(body: ProposeKnowledgeRequest): ProposalInput {
  return {
    kind: body.kind,
    reason: body.reason,
    ...(body.docId ? { docId: body.docId } : {}),
    ...(body.scope
      ? { space: { scope: body.scope, scopeId: body.scopeId ?? '' } }
      : {}),
    ...(body.parentId ? { parentId: body.parentId } : {}),
    ...(body.title ? { title: body.title } : {}),
    ...(body.slug ? { slug: body.slug } : {}),
    ...(body.summary !== undefined ? { summary: body.summary } : {}),
    ...(body.content !== undefined ? { content: body.content } : {}),
    ...(body.baseVersion !== undefined
      ? {
          baseVersion: check.version(
            body.baseVersion,
            'INVALID_BASE_VERSION',
            'baseVersion',
          ),
        }
      : {}),
  };
}

/** The request body as one file, at most `maxBytes`; 413 beyond. */
export async function bodyFile(
  context: Context,
  maxBytes: number,
  name: string,
): Promise<File> {
  const reader = context.req.raw.body?.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  if (reader)
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw fileTooLarge(maxBytes);
      }
      chunks.push(new Uint8Array(value));
    }
  return new File(chunks, name);
}

/** The documented response when a caller cannot read a knowledge space. */
export const spaceNotFound: ApiResponseObject = apiErrorResponse(
  404,
  'The caller may not read the space (`SPACE_NOT_FOUND`).',
);
/** The documented response when a scope is unknown. */
export const unknownSpace: ApiResponseObject = apiErrorResponse(
  400,
  'The application has no such space (`INVALID_SCOPE`).',
);
/** The API documentation text for an archived document. */
export const archived =
  'The document is archived, and read-only until restored (`KNOWLEDGE_ARCHIVED`)';
/** The documented response when semantic search is unavailable. */
export const semanticSearchUnavailable: ApiResponseObject = apiErrorResponse(
  400,
  'The application has no such space (`INVALID_SCOPE`), or no knowledge indexer is registered (`SEMANTIC_SEARCH_UNAVAILABLE`, `FAILED_PRECONDITION`).',
);
/** Requires the application to provide knowledge indexing. */
export function requireSemanticSearch(knowledge: Knowledge): void {
  if (!knowledge.indexing.enabled())
    throw invalid(
      'SEMANTIC_SEARCH_UNAVAILABLE',
      'Semantic search requires a registered knowledge indexer.',
    );
}
/** The inputs of a knowledge endpoint, supplied by the application's access integration. */
export interface KnowledgeRouteContext {
  readonly knowledge: Knowledge;
  readonly viewer: (context: Context) => KnowledgeReader;
  readonly spaceOf: (space: SpaceRef) => SpaceRef;
  readonly readSecurity: Pick<DescribeRouteOptions, 'security'>;
}

function scopedKeyForbidden(): ApiError {
  return new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'SCOPED_KEY_FORBIDDEN',
    domain: 'authentication',
    message: 'This credential cannot perform the Knowledge operation.',
  });
}

/**
 * Resolves the Knowledge access policy of an endpoint for sessions, API keys and issued credentials. `keyAction` is
 * the action a key must have been given (a higher one includes `edit` and below), and what caps it here. An agent's
 * credential reads as before; to edit or manage, its agent must have been ticked for it.
 */
export async function knowledgeRouteContext(
  container: ServiceContainer,
  keyAction: DocNeed,
): Promise<{
  readonly context: KnowledgeRouteContext;
  readonly authenticate: MiddlewareHandler<AuthEnv>;
}> {
  type KeyEnv = AuthEnv & {
    Variables: {
      knowledgeKey?: KnowledgeReader['keyAccess'];
      knowledgeGranted?: ReadonlySet<string>;
    };
  };
  const knowledge = container.resolve(knowledgeToken);
  const authentication = container.resolve(authenticationToken);
  const integration = await knowledgeOnlineAgent(container);
  // The host owns space relations and tree ACLs. A credential may only narrow this access.
  const requireSession = authentication.required({ scopedKeys: true });
  // Managing includes editing; reading and proposing are each given on their own.
  const covering: readonly DocNeed[] =
    keyAction === 'edit' ? ['edit', 'manage'] : [keyAction];
  const writes = DOC_NEEDS.indexOf(keyAction) >= DOC_NEEDS.indexOf('edit');
  const authenticate: MiddlewareHandler<AuthEnv> = (context, next) =>
    requireSession(context, async () => {
      const auth = context.get('auth')!;
      if (auth.credential) {
        // Authentication has already checked the credential scheme and host admission.
        if (integration) {
          const granted = await integration.grantedTo(auth.credential);
          (context as Context<KeyEnv>).set('knowledgeGranted', granted);
          if (
            covering.some(
              (action) =>
                granted.has(`${action}.all`) ||
                granted.has(`${action}.related`),
            ) ||
            (!writes && auth.credential.type === integration.credentialType) ||
            (await authentication.credentialRouteDecision(
              context as Context,
              auth.credential,
            )) === true
          )
            return next();
        }
      } else {
        const key = context.req.header('x-api-key');
        if (
          !(key && key === auth.session.token) &&
          !(await authentication.isScopedSession(auth, context.req.raw))
        )
          return next();
        if (container.has(authorizationToken)) {
          const http = context as unknown as Context<AuthorizationEnv, string>;
          const authorization = container.resolve(authorizationToken);
          await authorization.middleware()(http, async () => {
            const access = http.var.authz;
            if (!access.identity.keyScope) throw scopedKeyForbidden();
            const given = async (level: ActionLevel) => {
              for (const action of covering)
                if (
                  await access.can(
                    actionAccess('kb.knowledge', `${action}.${level}`),
                  )
                )
                  return action;
              return undefined;
            };
            const all = await given('all');
            const relation = all ?? (await given('related'));
            if (!relation) throw scopedKeyForbidden();
            (context as Context<KeyEnv>).set('knowledgeKey', {
              action: keyAction,
              related: !all,
              ...(relation === keyAction ? {} : { relation }),
            });
            await next();
          });
          return;
        }
      }
      throw scopedKeyForbidden();
    });
  const context: KnowledgeRouteContext = {
    knowledge,
    viewer: (c) => {
      const auth = c.get('auth') as AuthEnv['Variables']['auth'] | undefined;
      if (!auth)
        throw new ApiError({
          status: 'UNAUTHENTICATED',
          reason: 'UNAUTHENTICATED',
          domain: 'authentication',
          message: 'Sign in first.',
        });
      const keyAccess = (c as Context<KeyEnv>).get('knowledgeKey');
      if (keyAccess) return { userId: auth.user.id, keyAccess };
      const reader = integration?.readerOf(auth) ?? { userId: auth.user.id };
      const granted = actorGrants(
        (c as Context<KeyEnv>).get('knowledgeGranted') ?? new Set(),
      );
      return reader.actor && granted.length
        ? { ...reader, actor: { ...reader.actor, granted } }
        : reader;
    },
    spaceOf: (space) =>
      check.space(space, (ref) =>
        container.has(knowledgeAccessToken)
          ? container.resolve(knowledgeAccessToken).space(ref)
          : null,
      ),
    readSecurity: knowledgeReadSecurity(integration !== null),
  };
  return { context, authenticate };
}

/** Declares the optional agent credential on the operations that accept one. */
export function knowledgeReadSecurity(
  acceptOnlineAgent: boolean,
): KnowledgeRouteContext['readSecurity'] {
  return acceptOnlineAgent
    ? { security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }] }
    : {};
}

/** Normalizes a request space through the application's existing resolver. */
export const resolveKnowledgeSpace: typeof check.space = check.space;
/** Requires the named action on the Knowledge indexing settings. */
export const requireIndexingAccess =
  (action: string): MiddlewareHandler<AuthorizationEnv> =>
  async (context, next) => {
    await context.get('authz').require(actionAccess('kb.indexing', action));
    await next();
  };
/** Bounds the body of an indexing request. */
export const indexingBodyLimit: MiddlewareHandler = bodyLimit({
  maxSize: 32 * 1024,
  onError: () => {
    throw new ApiError({
      status: 'INVALID_ARGUMENT',
      httpStatus: 413,
      reason: 'BODY_TOO_LARGE',
      domain: 'knowledge',
      message: 'The indexing request body must not exceed 32 KiB.',
    });
  },
});
/** The documented conflict response for indexing requests. */
export const indexingConflicts: Record<409, ApiResponseObject> = {
  409: apiErrorResponse(
    409,
    'The settings revision or request id conflicts with a previous operation.',
  ),
};
/** The documented precondition response for indexing requests. */
export const indexingPrecondition: Record<400, ApiResponseObject> = {
  400: apiErrorResponse(
    400,
    'The index configuration or its dependencies do not allow this operation.',
  ),
};

/** The schemas of the Knowledge API. */
export * from './route-schemas.js';
/** Shared responses and documentation for Knowledge operations. */
export * from './route-openapi.js';
/** The Knowledge error handler installed by the endpoint routers. */
export { knowledgeErrorHandler } from './route-errors.js';
/** Tokens resolved by the Knowledge endpoint routers. */
export { knowledgeToken, knowledgeIndexingToken } from './tokens.js';

/** The Knowledge service used by ticket redemption. */
export type { Knowledge } from './services/knowledge.js';
