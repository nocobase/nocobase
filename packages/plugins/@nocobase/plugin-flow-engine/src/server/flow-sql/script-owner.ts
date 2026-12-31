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

type Script = { code: string; version: string };
type Owner = { use: string; stepParams?: object; flowRegistry?: object };

// Identify the configured script slot, never parse or execute the JS. Only recovery needs
// the exact saved revision. An ordinary lookup still requires the UID pair and menu grant.
export function isSqlScriptOwner(model: Owner, expected?: Script) {
  const matches = (code: unknown, version: unknown = 'v1') =>
    typeof code === 'string' &&
    !!code.trim() &&
    (!expected || (code === expected.code && version === expected.version));
  const stepParams = model.stepParams || {};
  if (jsModels.has(model.use) || jsActions.has(model.use)) {
    if (!expected) return true;
    const step = get(stepParams, [jsActions.has(model.use) ? 'clickSettings' : 'jsSettings', 'runJs']);
    // FlowExecutor merges the current v2 defaults into old settings that have no stored version.
    if (matches(step?.code, step?.version) || (step?.version == null && matches(step?.code, 'v2'))) return true;
  }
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
    if (
      valuesAllowed &&
      Object.keys(item).every((k) => k === 'code' || k === 'version') &&
      matches(item.code, item.version)
    ) {
      return true;
    }
    if (
      (item.name === 'linkageRunjs' || item.name === 'runjs') &&
      (matches(get(item, 'params.value.script')) || matches(get(item, 'params.code'), get(item, 'params.version')))
    ) {
      return true;
    }
    if (item.type === 'runjs' && matches(get(item, 'runjs.code'), get(item, 'runjs.version'))) return true;
    return Object.entries(item).some(([key, child]) => hasValue(child, valuesAllowed || valueSettings.has(key)));
  }

  for (const [flowKey, flow] of Object.entries(model.flowRegistry || {})) {
    for (const [stepKey, step] of Object.entries<Record<string, unknown>>(flow?.steps || {})) {
      if (!step) continue;
      // Step overrides take precedence over the saved defaults, just as in FlowExecutor.
      const params = Object.assign({}, step.defaultParams, step.params, get(stepParams, [flowKey, stepKey]));
      if (
        step.use === 'runjs' &&
        (matches(get(params, 'code'), get(params, 'version')) || matches(get(params, 'value.script')))
      ) {
        return true;
      }
      if (hasValue(params)) return true;
    }
  }
  return hasValue(stepParams);
}
