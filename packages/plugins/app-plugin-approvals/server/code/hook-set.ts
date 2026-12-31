import type { ApprovalModel } from '../../shared/definition/model.js';
import type { FieldAccess } from '../../shared/definition/types.js';

/** Whether a `beforeAct` hook may set fields for one of the plugin's own actions: the decisions. */
export function actionAllowsSet(action: string): boolean {
  return (
    action === 'approve' ||
    action === 'done' ||
    action === 'return' ||
    action === 'reject'
  );
}

export function hookCanSetField(
  model: ApprovalModel,
  field: string,
  access: FieldAccess | undefined,
): boolean {
  return (
    Object.hasOwn(model.properties, field) &&
    !model.properties[field].source?.target &&
    !model.properties[field].source?.fields &&
    access !== 'edit' &&
    access !== 'req'
  );
}
