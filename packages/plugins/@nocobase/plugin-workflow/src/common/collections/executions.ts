/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { NAMESPACE } from '../constants';

export default {
  dumpRules: {
    group: 'log',
  },
  migrationRules: ['schema-only'],
  name: 'executions',
  dataCategory: 'business',
  shared: true,
  fields: [
    {
      type: 'snowflakeId',
      name: 'id',
      interface: 'id',
      uiSchema: {
        type: 'number',
        title: '{{t("ID")}}',
        'x-component': 'Input',
        'x-component-props': {},
        'x-read-pretty': true,
      },
      primaryKey: true,
      allowNull: false,
    },
    {
      type: 'bigInt',
      name: 'workflowId',
      interface: 'id',
      uiSchema: {
        type: 'number',
        title: `{{t("Version ID", { ns: "${NAMESPACE}" })}}`,
        'x-component': 'InputNumber',
        'x-component-props': {},
        'x-read-pretty': true,
      },
    },
    // Binding the workflow association refreshes indexes using only the fields already defined.
    {
      type: 'string',
      name: 'key',
    },
    {
      type: 'belongsTo',
      name: 'workflow',
      target: 'workflows',
      foreignKey: 'workflowId',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: `{{t("Version", { ns: "${NAMESPACE}" })}}`,
        'x-component': 'AssociationField',
        'x-component-props': {
          fieldNames: {
            label: 'id',
            value: 'id',
          },
        },
        'x-read-pretty': true,
      },
    },
    {
      type: 'string',
      name: 'eventKey',
      unique: true,
    },
    {
      type: 'hasMany',
      name: 'jobs',
      onDelete: 'CASCADE',
    },
    {
      type: 'json',
      name: 'context',
    },
    {
      type: 'integer',
      name: 'status',
      interface: 'select',
      uiSchema: {
        title: `{{t("Status", { ns: "${NAMESPACE}" })}}`,
        type: 'string',
        'x-component': 'Select',
        'x-decorator': 'FormItem',
        enum: '{{ExecutionStatusOptions}}',
      },
    },
    {
      type: 'string',
      name: 'reason',
      uiSchema: {
        title: `{{t("Reason", { ns: "${NAMESPACE}" })}}`,
        type: 'string',
        'x-component': 'Select',
        'x-decorator': 'FormItem',
        enum: '{{ExecutionReasonOptions}}',
      },
    },
    {
      type: 'boolean',
      name: 'dispatched',
      defaultValue: false,
    },
    {
      type: 'bigInt',
      name: 'parentExecutionId',
      interface: 'id',
      uiSchema: {
        type: 'number',
        title: `{{t("Parent execution ID", { ns: "${NAMESPACE}" })}}`,
        'x-component': 'InputNumber',
        'x-component-props': {},
        'x-read-pretty': true,
      },
    },
    {
      type: 'json',
      name: 'stack',
    },
    {
      type: 'json',
      name: 'output',
    },
    {
      type: 'datetime',
      name: 'startedAt',
      uiSchema: {
        type: 'datetime',
        title: `{{t("Started at", { ns: "${NAMESPACE}" })}}`,
        'x-component': 'DatePicker',
        'x-component-props': {},
        'x-read-pretty': true,
      },
    },
    {
      type: 'datetime',
      name: 'expiresAt',
      uiSchema: {
        type: 'datetime',
        title: `{{t("Expires at", { ns: "${NAMESPACE}" })}}`,
        'x-component': 'DatePicker',
        'x-component-props': {},
        'x-read-pretty': true,
      },
    },
    {
      type: 'datetime',
      name: 'createdAt',
      interface: 'createdAt',
      uiSchema: {
        type: 'datetime',
        title: `{{t("Triggered at", { ns: "${NAMESPACE}" })}}`,
        'x-component': 'DatePicker',
        'x-component-props': {},
        'x-read-pretty': true,
      },
    },
    {
      type: 'boolean',
      name: 'manually',
      interface: 'checkbox',
      uiSchema: {
        type: 'boolean',
        title: `{{t("Triggered manually", { ns: "${NAMESPACE}" })}}`,
        'x-component': 'Checkbox',
        'x-component-props': {},
        'x-read-pretty': true,
      },
    },
  ],
  indexes: [
    { fields: ['key', 'id'] },
    { fields: ['dispatched', 'id'] },
    { fields: ['status', 'expiresAt'] },
    { fields: ['parentExecutionId', 'status'] },
  ],
};
