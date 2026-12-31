/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FormSubmitActionModel } from '@nocobase/client-v2';
import { FlowExitAllException, FlowExitException } from '@nocobase/flow-engine';
import { MODELS } from '../../common/constants';
import { translatorOf } from '../locale';
import { overrideFlow } from './overrideFlow';

/** The submit button of NocoBase. It hands the values to this plugin instead of writing them through the data API. */
export class PublicFormV2SubmitActionModel extends FormSubmitActionModel {}

PublicFormV2SubmitActionModel.define({
  label: '{{t("Submit")}}',
  createModelOptions: { use: MODELS.submit },
  hide: (ctx) => !ctx.allowedFormActionModelNames?.includes(MODELS.submit),
});

PublicFormV2SubmitActionModel.registerFlow(
  overrideFlow(FormSubmitActionModel, 'submitSettings', ({ confirm }) => ({
    designer: {
      sort: 0,
      handler(ctx) {
        if (!ctx.publicFormsV2) {
          ctx.message.info(translatorOf(ctx)('Nothing is submitted here. Publish the form and open it to try it.'));
          ctx.exitAll();
        }
      },
    },
    confirm: { ...confirm, sort: 1 },
    submit: {
      sort: 2,
      async handler(ctx) {
        const { publicFormsV2, blockModel, model } = ctx;
        if (publicFormsV2.isBusy()) {
          return;
        }
        model.setProps('loading', true);
        try {
          await blockModel.submitHandler(ctx, {}, publicFormsV2.submit);
        } catch (error) {
          if (error instanceof FlowExitAllException || error instanceof FlowExitException) {
            throw error;
          }
          publicFormsV2.fail(error);
        } finally {
          model.setProps('loading', false);
        }
      },
    },
  })),
);

export default PublicFormV2SubmitActionModel;
