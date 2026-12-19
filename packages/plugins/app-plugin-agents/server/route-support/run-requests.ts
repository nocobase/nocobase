/** Shared schemas and request helpers for the Agents runRequests API. */
import {
  apiErrorResponse,
  apiValidator,
  type ApiResponseObject,
} from '@nocobase/app-server/router';
import { type Context, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { type RunRequestItem } from '../../shared/runs.js';
import { type Agents } from '../composition.js';
import { forbidden, notFound } from '../kernel/errors.js';
import { type AdminEnv } from './admin.js';
import { RunRequestParams } from './schemas.js';
/** RequestPosition shared by the Agents HTTP routes. */
export const RequestPosition: z.ZodObject<
  {
    createdAt: z.ZodString;
    id: z.ZodString;
  },
  z.core.$strip
> = z.object({ createdAt: z.string(), id: z.string() });

/** Who the caller has to be for an action on a request. */
export type Party = 'responsible' | 'requester';

/** noRequest shared by the Agents HTTP routes. */
export const noRequest: ApiResponseObject = apiErrorResponse(
  404,
  'The run request does not exist, or the caller neither answers for it nor asked it.',
);

/** settledError shared by the Agents HTTP routes. */
export const settledError: (also?: string) => ApiResponseObject = (
  also = '',
): ApiResponseObject =>
  apiErrorResponse(
    400,
    `The request is not pending any more (\`RUN_REQUEST_SETTLED\`, \`metadata.status\` its status)${also}.`,
  );
/** Shared request helpers for runRequests endpoints. */
export function runRequestsRequestHelpers(services: Agents): {
  requests: import('../tokens.ts').RunRequestService;
  visible: (context: Context<AdminEnv>) => Promise<RunRequestItem>;
  party: (who: Party) => MiddlewareHandler<AdminEnv>;
  requestParam: ReturnType<
    typeof apiValidator<typeof RunRequestParams, 'param'>
  >;
} {
  const requests = services.runs.requests;
  /** The request of the path, if the caller answers for it or asked it (404 otherwise, as if it did not exist). */
  const visible = async (
    context: Context<AdminEnv>,
  ): Promise<RunRequestItem> => {
    const userId = context.get('caller').userId;
    const request = await requests.get(context.req.param('requestId') ?? '');
    if (
      request.responsibleUserId !== userId &&
      request.requestedByUserId !== userId
    )
      throw notFound('Run request');
    return request;
  };
  /** Only the party who may act on the request goes on: 404 when the caller is in it neither way, 403 when not as `party`. */
  const party =
    (who: Party): MiddlewareHandler<AdminEnv> =>
    async (context, next) => {
      const request = await visible(context);
      const userId = context.get('caller').userId;
      if (who === 'responsible' && request.responsibleUserId !== userId)
        throw forbidden(
          'Only the person who answers for the subject may confirm or reject this request.',
        );
      if (who === 'requester' && request.requestedByUserId !== userId)
        throw forbidden(
          'Only the person who asked may withdraw this request or run it as themselves.',
        );
      await next();
    };
  const requestParam = apiValidator('param', RunRequestParams);
  return { requests, visible, party, requestParam };
}

export type { Agents } from '../composition.js';
export { decodePageToken } from '../kernel/http.js';
export { domainRouter } from '../kernel/http.js';
export { encodePageToken } from '../kernel/http.js';
export type { AdminEnv } from './admin.js';
export { tags } from './openapi.js';
export { PageTokenMetaSchema } from './schemas.js';
export { RunRequestItemSchema } from './schemas.js';
export { RunRequestListQuery } from './schemas.js';
export { RunRequestOutcomeSchema } from './schemas.js';
export { RunRequestRejectInput } from './schemas.js';
export { RunRequestSchema } from './schemas.js';
