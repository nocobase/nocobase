import type { ReactElement } from 'react';
import { useApprovalSlots } from '#extensions/slots';
import { DefaultForm } from '#components/default-form';
import type { ApprovalPageAssets } from '../../shared/views.js';
import type { ApprovalFormState } from './form-context.js';
export function ApprovalForm({
  ui,
  uiUnavailable,
  state,
}: {
  ui: ApprovalPageAssets | null;
  uiUnavailable?: boolean | undefined;
  state: ApprovalFormState;
}): ReactElement {
  const approvalClientSlots = useApprovalSlots();
  const fallback = (
    <DefaultForm
      fields={state.fields}
      attachmentTarget={state.attachmentTarget}
      changedFields={state.changedFields}
      values={state.values}
      errors={state.errors}
      readOnly={state.readOnly}
      onChange={state.onChange}
    />
  );
  const Renderer = approvalClientSlots.stepRenderer;
  return Renderer ? (
    <Renderer
      node={{ key: state.task.nodeKey, ui, uiUnavailable }}
      state={state}
      fallback={fallback}
    />
  ) : (
    fallback
  );
}
