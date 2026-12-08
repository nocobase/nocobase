/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { TASK_STATUS } from '../common/constants';

export const manualActions = [
  { key: 'continue', status: TASK_STATUS.RESOLVED, label: 'Continue the process' },
  { key: 'terminate', status: TASK_STATUS.REJECTED, label: 'Terminate the process' },
  { key: 'save', status: TASK_STATUS.PENDING, label: 'Save temporarily' },
];

export interface ManualField {
  name: string;
  type: 'string' | 'text' | 'double';
  title: string;
  required?: boolean;
}

export interface ManualForm {
  type: 'custom';
  interfaceVersion: 2;
  fields: ManualField[];
  actions: Array<{ key: string; status: number }>;
}

export function createManualForm(): ManualForm {
  return {
    type: 'custom',
    interfaceVersion: 2,
    fields: [],
    actions: [{ key: 'continue', status: TASK_STATUS.RESOLVED }],
  };
}

export function getManualForm(config: unknown): ManualForm | undefined {
  const form = (config as { forms?: { task?: ManualForm } } | undefined)?.forms?.task;
  return form?.type === 'custom' &&
    form.interfaceVersion === 2 &&
    Array.isArray(form.fields) &&
    Array.isArray(form.actions)
    ? form
    : undefined;
}
