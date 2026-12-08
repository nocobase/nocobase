/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SolutionOutlined } from '@ant-design/icons';
import {
  defaultFieldNames,
  getCollectionFieldOptions,
  Instruction,
  type UseVariableOptions,
} from '@nocobase/plugin-workflow/client-v2';
import React from 'react';

import { NAMESPACE } from '../locale';
import { createManualForm, getManualForm } from '../manualForm';

export default class ManualInstruction extends Instruction {
  type = 'manual';
  group = 'manual';
  async = true;
  title = `{{t("Manual", { ns: "${NAMESPACE}" })}}`;
  icon = (<SolutionOutlined />);
  FieldsetLoader = () => import('./ManualFieldset');

  createDefaultConfig() {
    return { assignees: [], mode: 0, forms: { task: createManualForm() } };
  }

  useVariables(node: { key: string; title: string; config: { mode?: number } }, options: UseVariableOptions = {}) {
    const form = getManualForm(node.config);
    if (!form || node.config.mode) return null;
    const names = { ...defaultFieldNames, ...options.fieldNames };
    const children = getCollectionFieldOptions({
      ...options,
      fieldNames: names,
      compile: (title: string) => title,
      fields: form.fields.map((field) => ({
        ...field,
        interface: { string: 'input', text: 'text', double: 'number' }[field.type],
        uiSchema: { title: field.title },
      })),
    });
    if (!children.length) return null;
    return {
      [names.value]: node.key,
      [names.label]: node.title,
      [names.children]: [{ [names.value]: 'task', [names.label]: 'task', [names.children]: children }],
    };
  }
}
