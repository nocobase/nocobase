/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine, shouldHideStepInSettings } from '@nocobase/flow-engine';
import { describe, expect, it } from 'vitest';
import { fieldLinkageRules, subFormFieldLinkageRules } from '../linkageRules';
import { CreateFormModel, EditFormModel, SubFormFieldModel, SubFormListFieldModel } from '../../models';

describe('Field linkage rules in settings', () => {
  it.each([
    { Model: SubFormFieldModel, hidden: true },
    { Model: SubFormListFieldModel, hidden: true },
    { Model: CreateFormModel, hidden: false },
    { Model: EditFormModel, hidden: false },
  ])('keeps the handler registered for $Model.name with hidden=$hidden', async ({ Model, hidden }) => {
    const flowEngine = new FlowEngine();
    flowEngine.registerActions({ fieldLinkageRules, subFormFieldLinkageRules });
    const model = new Model({ flowEngine });
    const flow = model.getFlow('eventSettings');
    const step = flow.steps.linkageRules;

    expect(model.getAction(step.use)?.handler).toBeTypeOf('function');
    expect(await shouldHideStepInSettings(model, flow, step)).toBe(hidden);
  });
});
