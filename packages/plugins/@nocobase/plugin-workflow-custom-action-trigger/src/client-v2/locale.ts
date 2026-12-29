/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { tExpr as _tExpr, useFlowEngine } from '@nocobase/flow-engine';

export const NAMESPACE = '@nocobase/plugin-workflow-custom-action-trigger';

export function tExpr(key: string, options?: Record<string, any>) {
  return _tExpr(key, { ns: NAMESPACE, ...options });
}

export function useT() {
  const flowEngine = useFlowEngine();
  return (key: string, options?: Record<string, any>) => flowEngine.context.t(key, { ns: NAMESPACE, ...options });
}

/** Only explicit translation templates in role and field metadata need compilation. */
export function translateConfigLabel(label: string, t: (key: string) => string) {
  // Match the template syntax recognized by FlowI18n so plain text never falls back to a translation key.
  return /\{\{\s*t\s*\(\s*(["'`])(?:\\.|(?!\1).)*?\1\s*(?:,\s*.*?)?\s*\)\s*\}\}/.test(label) ? t(label) : label;
}
