/** The access a field can have at a step (ui.md 5.6). */
import type { FieldAccess, FieldPermissions } from '../../shared/definition.js';

export const ACCESS: readonly FieldAccess[] = ['hide', 'read', 'edit', 'req'];

/** What a cell may be set to. */
export const accessChoices = (cc: boolean): readonly FieldAccess[] =>
  cc ? ['hide', 'read'] : ACCESS;

/** Whether any field gives `resubmit` a different permission from `start`. */
export function resubmitDiffers(
  permissions: FieldPermissions | undefined,
): boolean {
  if (!permissions) return false;
  return Object.values(permissions.fields).some(
    (row) => (row['resubmit'] ?? 'hide') !== (row['start'] ?? 'hide'),
  );
}
