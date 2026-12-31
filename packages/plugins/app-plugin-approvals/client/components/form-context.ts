import { createContext, type Context } from 'react';

import type { AttachmentTarget } from '../lib/api.js';
import type { FormErrors, FormValues } from '../lib/form-values.js';
import type {
  ApprovalDocument,
  ApprovalFieldView,
  ApprovalTaskView,
} from '../../shared/views.js';

export type ApprovalPageMode = 'start' | 'resubmit' | 'task' | 'view';

export interface ApprovalPageTask {
  readonly nodeKey: string;
  readonly mode: ApprovalPageMode;
  readonly task: ApprovalTaskView | null;
  readonly document: Pick<
    ApprovalDocument,
    'status' | 'title' | 'initiator' | 'version'
  >;
}

export interface ApprovalFormState {
  readonly fields: readonly ApprovalFieldView[];
  readonly values: FormValues;
  readonly errors: FormErrors;
  readonly readOnly: boolean;
  readonly pageText?: (key: string) => string | undefined;
  readonly onChange?: ((name: string, value: unknown) => void) | undefined;
  readonly task: ApprovalPageTask;
  readonly attachmentTarget?: AttachmentTarget | undefined;
  readonly changedFields?: ReadonlySet<string> | undefined;
}

export const ApprovalFormContext: Context<ApprovalFormState | null> =
  createContext<ApprovalFormState | null>(null);
