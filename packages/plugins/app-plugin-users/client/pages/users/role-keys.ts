import type { UserRoleValue } from '../../user-client.js';

/**
 * A scope's selection as a list of role keys. An empty single selection is `''`, which names no role: it is never shown
 * as a role, never counted as one being removed, and never sent, since the server accepts no empty single role.
 */
export function roleKeys(value: UserRoleValue | undefined): readonly string[] {
  if (value === undefined) return [];
  return typeof value === 'string' ? (value ? [value] : []) : value;
}
