import type { MemoryCacheProviderConfig } from './types.js';

type NamedKeys<T> = keyof {
  [
    K in keyof T as string extends K ? never : number extends K ? never : K
  ]: T[K];
};
type MemoryField = Exclude<NamedKeys<MemoryCacheProviderConfig>, 'driver'>;

const providerFields = {
  memory: ['defaultTtl', 'maxTtl', 'maxSize', 'checkInterval', 'useClone'],
} as const satisfies { readonly memory: readonly MemoryField[] };

type FieldLists = { readonly memory: readonly MemoryField[] };
type Complete<T extends FieldLists> =
  Exclude<MemoryField, T['memory'][number]> extends never ? FieldLists : never;

export const cacheProviderConfigFields: FieldLists =
  providerFields satisfies Complete<typeof providerFields>;

/** The built-in memory provider currently accepts no alternate configuration field names. */
export const cacheProviderConfigAliases: Readonly<
  Partial<Record<'memory', Readonly<Record<string, string>>>>
> = {};
