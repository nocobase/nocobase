/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine } from '@nocobase/flow-engine';
import { waitFor } from '@testing-library/react';
import type { FormInstance } from 'antd';
import { expect, it, vi } from 'vitest';
import { FormValueRuntime } from '..';

it.each([true, false])('uses the stored assignment owner for SQL when grid settings exist = %s', async (onGrid) => {
  const engine = new FlowEngine();
  const request = vi.fn(async () => ({ data: { data: 1 } }));
  engine.context.defineProperty('api', { value: { request } });
  const rules = [
    {
      key: 'assign',
      enable: true,
      targetPath: 'amount',
      mode: 'assign' as const,
      condition: { logic: '$and', items: [] },
      value: { code: "return await ctx.sql.runById('report')" },
    },
  ];
  const stepParams = { formModelSettings: { assignRules: { value: rules } } };
  const model = engine.createModel({
    uid: 'form',
    use: 'FlowModel',
    stepParams: onGrid ? {} : stepParams,
    subModels: { grid: { uid: 'settings-grid', use: 'FlowModel', stepParams: onGrid ? stepParams : {} } },
  });
  const form = {
    getFieldValue: vi.fn(),
    setFieldValue: vi.fn(),
    getFieldsValue: () => ({}),
    setFieldsValue: vi.fn(),
  } as unknown as FormInstance;
  const runtime = new FormValueRuntime({
    model: model as ConstructorParameters<typeof FormValueRuntime>[0]['model'],
    getForm: () => form,
  });
  runtime.mount({ sync: true });
  try {
    runtime.syncAssignRules(rules);
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'flowSql:runById',
          data: expect.objectContaining({
            uid: 'report',
            sqlContext: expect.objectContaining({ modelUid: onGrid ? 'settings-grid' : 'form' }),
          }),
        }),
      ),
    );
  } finally {
    runtime.dispose();
  }
});
