import type { ApiResponseObject } from '@nocobase/app-server/router';
/** Shared schemas and request helpers for the Agents run API. */
import { HEADERS } from '@nocobase/agent-protocol';
import { apiErrorResponse } from '@nocobase/app-server/router';
import { type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { CONVERSATION_TITLE_AGENT_MAX } from '../../shared/conversations.js';
import { type Agents } from '../composition.js';
import { type RunTokenIdentity } from '../core/runs/index.js';
/** ConversationTitleInput shared by the Agents HTTP routes. */
export const ConversationTitleInput: z.ZodObject<
  {
    title: z.ZodString;
  },
  z.core.$strict
> = z.strictObject({
  title: z
    .string()
    .min(1)
    .max(CONVERSATION_TITLE_AGENT_MAX)
    .meta({ description: 'The title, at most 40 characters.' }),
});

/** RunConversationSchema shared by the Agents HTTP routes. */
export const RunConversationSchema: z.ZodObject<
  {
    id: z.ZodString;
    title: z.ZodNullable<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  id: z.string(),
  title: z.string().nullable(),
});

export interface RunEnv {
  Variables: { run: RunTokenIdentity };
}
/** Shared request helpers for run endpoints. */
export function runRequestHelpers(services: Agents): {
  runToken: MiddlewareHandler<RunEnv>;
  runTokenErrors: Readonly<Record<string, ApiResponseObject>>;
} {
  const runToken: MiddlewareHandler<RunEnv> = async (context, next) => {
    context.set(
      'run',
      await services.runs.authenticateToken(
        context.req.header(HEADERS.runToken) ?? '',
      ),
    );
    await next();
  };
  const runTokenErrors = {
    401: apiErrorResponse(
      401,
      'No run token, or one that is unknown or whose run no runner holds (`RUN_TOKEN_INVALID`).',
    ),
    500: apiErrorResponse(500),
  };
  return { runToken, runTokenErrors };
}

export { ProtocolError } from '@nocobase/agent-protocol';
export { RunSelfSchema } from '@nocobase/agent-protocol';
export type { Agents } from '../composition.js';
export { RUN_SELF_ACTION } from '../core/callers/index.js';
export { domainRouter } from '../kernel/http.js';
export { runTokenSecurity } from './openapi.js';
export { tags } from './openapi.js';
export { RunContextSchema } from './schemas.js';
