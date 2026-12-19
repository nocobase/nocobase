import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';
import { z } from 'zod';
import { DEMO_MODE_ERROR_DOMAIN } from '../errors.js';
import { demoDataToken } from '../tokens.js';
import { type DemoModelOutput } from '../data/models.js';
import type { MiddlewareHandler } from 'hono';
/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Demo mode'];

/** Reusable security for this plugin's API routes. */
export const security: { bearerAuth: string[] }[] = [{ bearerAuth: [] }];

/** Reusable ChatCompletion for this plugin's API routes. */
export const ChatCompletion: z.ZodObject<{
  id: z.ZodString;
  object: z.ZodLiteral<'chat.completion'>;
  created: z.ZodNumber;
  model: z.ZodString;
  choices: z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
  usage: z.ZodRecord<z.ZodString, z.ZodNumber>;
}> = z
  .object({
    id: z.string(),
    object: z.literal('chat.completion'),
    created: z.number(),
    model: z.string(),
    choices: z.array(z.record(z.string(), z.unknown())),
    usage: z.record(z.string(), z.number()),
  })
  .meta({ ref: 'DemoModeChatCompletion' });

/** Reusable ModelList for this plugin's API routes. */
export const ModelList: z.ZodObject<{
  object: z.ZodLiteral<'list'>;
  data: z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}> = z
  .object({
    object: z.literal('list'),
    data: z.array(z.record(z.string(), z.unknown())),
  })
  .meta({ ref: 'DemoModeModelList' });

const unauthorized = (): ApiError =>
  new ApiError({
    status: 'UNAUTHENTICATED',
    reason: 'DEMO_MODEL_KEY_REQUIRED',
    domain: DEMO_MODE_ERROR_DOMAIN,
    message: 'The demo model key is missing or wrong.',
  });

interface ModelToolCall {
  index: number;
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

/** Reusable toolCalls for this plugin's API routes. */
export const toolCalls = (
  output: Extract<DemoModelOutput, { kind: 'tools' }>,
): ModelToolCall[] =>
  output.calls.map((call, index) => ({
    index,
    id: call.id,
    type: 'function' as const,
    function: { name: call.name, arguments: JSON.stringify(call.arguments) },
  }));
/** Authenticate a model request with the configured model key. */
export const requireModelKey =
  (container: AppPluginApplication['container']): MiddlewareHandler =>
  async (context, next) => {
    const service = container.resolve(demoDataToken);
    await service.load();
    if (!service.models.authorize(context.req.header('authorization')))
      throw unauthorized();
    await next();
  };
/** Reusable demoDataToken for this plugin's API routes. */
export { demoDataToken } from '../tokens.js';

/** Reusable DEMO_CHAT_MODEL for this plugin's API routes. */
export { DEMO_CHAT_MODEL } from '../data/models.js';

/** Reusable chunksOf for this plugin's API routes. */
export { chunksOf } from '../data/models.js';

/** Reusable decodeChatRequest for this plugin's API routes. */
export { decodeChatRequest } from '../data/models.js';

/** Reusable tokens for this plugin's API routes. */
export { tokens } from '../data/models.js';
