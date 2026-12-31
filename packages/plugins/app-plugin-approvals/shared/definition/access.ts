import { z } from 'zod';

export const MAIN_CONNECTION = 'main';
export const dataOperations = ['read', 'create', 'update', 'delete'] as const;

export const dataName: z.ZodString = z.string().regex(/^[A-Za-z_][\w]*$/);
export const dataScalar: z.ZodType<DataScalar> = z.union([
  z.number(),
  z.boolean(),
  z.null(),
  z.string(),
]);

export type DataScalar = string | number | boolean | null;
export type DataOperation = (typeof dataOperations)[number];

export interface HookAccess {
  readonly connection: string;
  readonly collection: string;
  readonly operations: readonly DataOperation[];
  readonly viaOutbox?: boolean | undefined;
  readonly dynamic?: boolean | undefined;
}
export const hookAccessSchema: z.ZodType<HookAccess> = z.object({
  connection: z.string(),
  collection: z.string(),
  operations: z.array(z.enum(dataOperations)),
  viaOutbox: z.boolean().optional(),
  dynamic: z.boolean().optional(),
});
