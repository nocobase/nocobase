/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { BlockModel } from '@nocobase/client-v2';
import {
  type CreateSubModelOptions,
  FlowModel,
  type FlowModelOptions,
  FlowModelRenderer,
  observer,
} from '@nocobase/flow-engine';
import { Divider, Typography } from 'antd';
import React from 'react';
import { MODELS } from '../../common/constants';
import { flattenFields } from '../../common/fields';
import type { AdminField } from '../../common/types';
import { useT } from '../locale';

type Structure = { subModels: { form?: FlowModel; success?: FlowModel } };

const Design = observer(({ model }: { model: PublicFormV2DesignModel }) => {
  const t = useT();
  const { form, success } = model.subModels;
  return (
    <>
      {form ? <FlowModelRenderer model={form} showFlowSettings hideRemoveInSettings /> : null}
      <Divider plain style={{ margin: '32px 0 24px' }}>
        <Typography.Text type="secondary">{t('Shown after a submission')}</Typography.Text>
      </Divider>
      {success ? <FlowModelRenderer model={success} showFlowSettings hideRemoveInSettings /> : null}
    </>
  );
});

/** The root of a configured form. It is only rendered in the settings; visitors get a compiled copy of its parts. */
export class PublicFormV2DesignModel extends FlowModel<Structure> {
  private fields = new Map<string, AdminField>();

  /** The fields that can be published, with the ones of related records. The menus of the form offer no others. */
  setFields(fields: AdminField[]) {
    this.fields = new Map(flattenFields(fields).map(({ path, field }) => [path, field]));
  }

  onInit(options: Parameters<FlowModel['onInit']>[0]) {
    super.onInit(options);
    this.context.defineProperty('publicFormsV2Fields', { get: () => this.fields, cache: false });
    this.context.defineProperty('allowedFormActionModelNames', { value: [MODELS.submit] });
    // The form is configured only after the UI editor is switched on, the same as the built-in public forms. Until
    // then it shows as a plain preview. `flowSettingsEnabled` is inherited from the application engine (the global UI
    // editor switch), so this model does not define it.
    this.context.defineProperty('view', {
      value: {
        type: 'embed',
        inputArgs: {},
        Header: null,
        Footer: null,
        close: () => undefined,
        update: () => undefined,
      },
    });
  }

  setSubModel(key: string, options: CreateSubModelOptions) {
    if (key !== 'success' || options instanceof FlowModel || options.use !== MODELS.success) {
      return super.setSubModel(key, options);
    }
    // Use the application's Markdown block only for this slot. Its stored name and native settings stay the same.
    const Markdown = this.flowEngine.getModelClass(MODELS.success) as typeof BlockModel | undefined;
    if (!Markdown) {
      return super.setSubModel(key, options);
    }
    class PublicFormV2SuccessModel extends Markdown {
      constructor(params: FlowModelOptions) {
        super({ ...params, use: MODELS.success });
      }

      static get meta() {
        return Markdown.meta;
      }

      static async getExtraMenuItems(...args: Parameters<typeof FlowModel.getExtraMenuItems>) {
        const items = await super.getExtraMenuItems(...args);
        return items.filter(({ key }) => key !== 'block-reference:convert-to-template');
      }
    }
    return super.setSubModel(key, { ...options, use: PublicFormV2SuccessModel });
  }

  render() {
    return <Design model={this} />;
  }
}

export default PublicFormV2DesignModel;
