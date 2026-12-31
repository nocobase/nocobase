import { z } from 'zod';

import { clonePageUIContext, type PageUIContext } from './page-ui-context.js';

/**
 * Apart from `clonePageUIContext`, which every page of an application loads to register its context: only the server
 * and the open chat need the schema library.
 */
export const pageUIContextSchema: z.ZodType<PageUIContext> = z
  .unknown()
  .transform((value, ctx) => {
    try {
      return clonePageUIContext(value);
    } catch (error) {
      ctx.addIssue({
        code: 'custom',
        message: error instanceof Error ? error.message : 'Invalid UI context.',
      });
      return z.NEVER;
    }
  });
