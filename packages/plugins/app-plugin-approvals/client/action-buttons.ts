import type { ComponentType } from 'react';
import { ACTION_KEY_PATTERN, type AvailableAction } from '../shared/actions.js';
import type { ApprovalDocument, ApprovalEventView } from '../shared/views.js';

export interface ActionFormProps {
  readonly document: ApprovalDocument;
  readonly action: AvailableAction;
  readonly value: Readonly<Record<string, unknown>>;
  readonly onChange: (next: Record<string, unknown>) => void;
}
export interface ApprovalActionButton {
  readonly key: string;
  readonly label: Readonly<Record<string, string>>;
  readonly position: 'header' | 'task' | 'taskMore';
  /** Omit to use the standard comment input. */
  readonly form?: ComponentType<ActionFormProps>;
  readonly activity?: ComponentType<{
    document: ApprovalDocument;
    event: ApprovalEventView;
  }>;
}
export const buttons: Map<string, ApprovalActionButton> = new Map();
export function registerApprovalActionButton(
  button: ApprovalActionButton,
): () => void {
  if (
    !new RegExp(ACTION_KEY_PATTERN).test(button.key) ||
    button.key.length > 128 ||
    buttons.has(button.key)
  )
    throw new Error('Invalid or duplicate approval button: ' + button.key);
  buttons.set(button.key, button);
  return () => {
    if (buttons.get(button.key) === button) buttons.delete(button.key);
  };
}
export function actionLabel(
  button: Pick<ApprovalActionButton, 'label' | 'key'>,
  language: string,
): string {
  return button.label[language] ?? button.label['en-US'] ?? button.key;
}
