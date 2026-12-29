import type {
  UserSyncField,
  UserSyncSourceType,
  UserSyncSourceTypeRegistry,
} from './source-types.js';

const TYPE = /^[a-z][a-z0-9-]{0,63}$/u;
const SEGMENT = /^[A-Za-z][A-Za-z0-9_-]*$/u;
const RESERVED = new Set(['constructor', 'prototype']);

export function createSourceTypeRegistry(): UserSyncSourceTypeRegistry {
  const types = new Map<string, UserSyncSourceType>();
  return {
    register(definition) {
      assertSourceType(definition);
      const { type } = definition;
      if (types.has(type))
        throw new Error(`Sync source type "${type}" is already registered.`);
      types.set(type, definition);
      return () => {
        if (types.get(type) === definition) types.delete(type);
      };
    },
    get: (type) => types.get(type),
    list: () => [...types.values()],
  };
}

function assertSourceType(definition: UserSyncSourceType): void {
  const { type, connectionFields, authenticator, optionFields } = definition;
  if (!TYPE.test(type))
    throw new Error(
      `Sync source type ${JSON.stringify(type)} must be lowercase letters, digits and hyphens, starting with a letter, at most 64 characters.`,
    );
  if (!connectionFields?.length && !authenticator)
    throw new Error(
      `Sync source type "${type}" must provide connectionFields, authenticator or both.`,
    );
  assertPaths(type, 'connectionFields', connectionFields ?? []);
  assertPaths(type, 'optionFields', optionFields);
  const paths = new Set(connectionFields?.map(({ path }) => path));
  for (const path of definition.identityFields ?? [])
    if (!paths.has(path))
      throw new Error(
        `Sync source type "${type}" lists "${path}" in identityFields, which is not one of its connectionFields.`,
      );
}

function assertPaths(
  type: string,
  group: string,
  fields: readonly UserSyncField[],
): void {
  const seen: string[] = [];
  for (const { path } of fields) {
    if (
      path
        .split('.')
        .some((segment) => !SEGMENT.test(segment) || RESERVED.has(segment))
    )
      throw new Error(
        `Sync source type "${type}" has the invalid path ${JSON.stringify(path)} in ${group}.`,
      );
    if (
      seen.some(
        (other) =>
          other === path ||
          other.startsWith(`${path}.`) ||
          path.startsWith(`${other}.`),
      )
    )
      throw new Error(
        `Sync source type "${type}" uses the path "${path}" more than once in ${group}.`,
      );
    seen.push(path);
  }
}
