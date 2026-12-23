/** The task and document operations the one action dialog handles (ui.md 3.4). */
import type { ApprovalTaskView, ApprovalUserRef } from '../../shared/views.js';

export type OperationKind = string;

export interface Operation {
  readonly kind: OperationKind;
  readonly rule?: 'none' | 'optional' | 'required';
  readonly people?: 'one' | 'many';
  readonly reason?: boolean;
  readonly destructive?: boolean;
  readonly hintContext?: string;
  /**
   * The namespace of the operation's wording (`center.op.<kind>.title`, `.description`, `.hint`, and the reasons it
   * fails with, `center.errors.<reason>`), for an operation an extension adds; left out, this plugin's.
   */
  readonly namespace?: string;
  readonly picker?: import('react').ComponentType<OperationPickerProps>;

  readonly task?: ApprovalTaskView;
  /** Whose opinion an added signer gives back to, or who an unassigned node lost. */
  readonly context?: Readonly<Record<string, string>>;
  /** People who cannot be picked, such as the caller. */
  readonly exclude?: readonly string[];
  /** The tasks an administrator chooses from, when the node has several (ui.md 4.4). */
  readonly choices?: readonly ApprovalTaskView[];
  /** `context` for each of `choices` by task id, so the explanation follows the chosen task. */
  readonly contexts?: Readonly<
    Record<string, Readonly<Record<string, string>>>
  >;
  /** The comment already typed on the page, which the dialog starts with. */
  readonly comment?: string;
}

export interface OperationInput {
  readonly skipHooks?: boolean;
  readonly requestId: string;
  readonly comment?: string;
  readonly target?: string;
  readonly people?: readonly ApprovalUserRef[];
  /** The task chosen among `choices`. */
  readonly taskId?: string;
}

/** Whether the operation asks for a comment, and whether it must have one (ui.md 3.4). */
export function commentRule(
  operation: Operation,
): 'none' | 'optional' | 'required' {
  if (operation.rule) return operation.rule;
  switch (operation.kind) {
    case 'withdraw':
    case 'cancel':
      return 'none';
    case 'return':
    case 'comment':
      return 'required';
    case 'approve':
    case 'reject':
    case 'complete':
      return operation.task?.needsComment?.[operation.kind]
        ? 'required'
        : 'optional';
    default:
      return 'optional';
  }
}

export interface OperationPickerProps {
  readonly taskId?: string | undefined;
  id: string;
  value: readonly ApprovalUserRef[];
  onChange: (next: ApprovalUserRef[]) => void;
  multiple: boolean;
  exclude: readonly string[];
}
export interface DocumentOperation {
  readonly id: string;
  readonly place: 'task' | 'taskMore' | 'header';
  readonly label: string;
  readonly variant: 'default' | 'outline' | 'destructive';
  readonly disabledReason?: string;
  readonly immediate?: boolean;
  readonly needsFields?: boolean;
  readonly dialog?: (preferred?: string) => Operation;
  readonly submit: (
    input: OperationInput,
    decision?: { revision: number; values?: Record<string, unknown> },
  ) =>
    | {
        action: import('../../shared/views.js').TaskOperation;
        taskId: string;
        stay?: boolean;
        body: Record<string, unknown> & { requestId: string };
      }
    | {
        action: import('../../shared/views.js').DocumentActionName;
        body: Record<string, unknown> & { requestId: string };
        message?: (
          document: import('../../shared/views.js').ApprovalDocument,
        ) => string;
      };
}
export interface DocumentContribution {
  buttons: DocumentOperation[];
  title?: string;
  hint?: string;
  badge?: import('react').ReactNode;
  notice?: import('react').ReactNode;
  readOnlyNotice?: import('react').ReactNode;
  commentTaskId?: string;
}

/** Every extension's contribution to a document page as one: buttons in order, the first of each other part. */
export function combineContributions(
  contributions: readonly DocumentContribution[],
): DocumentContribution | undefined {
  if (!contributions.length) return undefined;
  const first = <K extends Exclude<keyof DocumentContribution, 'buttons'>>(
    key: K,
  ): Partial<Pick<DocumentContribution, K>> => {
    const found = contributions.find((entry) => entry[key] !== undefined);
    return found
      ? ({ [key]: found[key] } as Pick<DocumentContribution, K>)
      : {};
  };
  return {
    buttons: contributions.flatMap((entry) => entry.buttons),
    ...first('title'),
    ...first('hint'),
    ...first('badge'),
    ...first('notice'),
    ...first('readOnlyNotice'),
    ...first('commentTaskId'),
  };
}
