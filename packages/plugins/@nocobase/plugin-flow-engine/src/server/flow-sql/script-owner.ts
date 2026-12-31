/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { get, isPlainObject } from 'lodash';

const valueSettings = new Set([
  'defaultValue',
  'defaultValues',
  'assignRules',
  'assignValue',
  'linkageRules',
  'valueRules',
]);
const jsModels = new Set([
  'JSBlockModel',
  'JSItemModel',
  'JSItemActionModel',
  'JSFieldModel',
  'JSEditableFieldModel',
  'JSColumnModel',
]);
const jsActions = new Set([
  'JSActionModel',
  'JSRecordActionModel',
  'JSCollectionActionModel',
  'JSFormActionModel',
  'FilterFormJSActionModel',
]);

type Owner = { use: string; stepParams?: object; flowRegistry?: object };

// Only recognize script-capable models and settings. The SQL UID comes from the saved binding.
export function isSqlScriptOwner(model: Owner) {
  if (jsModels.has(model.use) || jsActions.has(model.use)) return true;
  const matches = (code: unknown) => typeof code === 'string' && !!code.trim();
  const stepParams = model.stepParams || {};
  if (model.use === 'ChartBlockModel') {
    const chart = get(stepParams, ['chartSettings', 'configure', 'chart']) as
      | {
          events?: { raw?: unknown };
          option?: { mode?: string; raw?: unknown };
        }
      | undefined;
    if (matches(chart?.events?.raw) || (chart?.option?.mode === 'custom' && matches(chart.option.raw))) return true;
  }

  // RunJS values are stored as {code, version?} in default/assignment values. A linkage
  // action or a custom variable carries its own discriminator, even when nested in a rule.
  function hasValue(value: unknown, valuesAllowed = false): boolean {
    if (Array.isArray(value)) return value.some((item) => hasValue(item, valuesAllowed));
    if (!isPlainObject(value)) return false;
    const item = value as Record<string, unknown>;
    if (valuesAllowed && Object.keys(item).every((k) => k === 'code' || k === 'version') && matches(item.code)) {
      return true;
    }
    if (
      (item.name === 'linkageRunjs' || item.name === 'runjs') &&
      (matches(get(item, 'params.value.script')) || matches(get(item, 'params.code')))
    ) {
      return true;
    }
    if (item.type === 'runjs' && matches(get(item, 'runjs.code'))) return true;
    return Object.entries(item).some(([key, child]) => hasValue(child, valuesAllowed || valueSettings.has(key)));
  }

  for (const [flowKey, flow] of Object.entries(model.flowRegistry || {})) {
    for (const [stepKey, step] of Object.entries<Record<string, unknown>>(flow?.steps || {})) {
      if (!step) continue;
      // Step overrides take precedence over the saved defaults, just as in FlowExecutor.
      const params = Object.assign({}, step.defaultParams, step.params, get(stepParams, [flowKey, stepKey]));
      if (step.use === 'runjs' && (matches(get(params, 'code')) || matches(get(params, 'value.script')))) {
        return true;
      }
      if (hasValue(params)) return true;
    }
  }
  return hasValue(stepParams);
}
