import { z } from 'zod';
/** Reusable DemoModeStatusSchema for this plugin's API routes. */
export const DemoModeStatusSchema: z.ZodObject<{ enabled: z.ZodBoolean }> =
  z.object({
    enabled: z.boolean(),
  });

/** Reusable demoModeServiceToken for this plugin's API routes. */
export { demoModeServiceToken } from '../tokens.js';
