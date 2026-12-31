/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FlowDefinitionOptions, FlowModel } from '@nocobase/flow-engine';
import React from 'react';
import {
  DEFAULT_FILE_TYPES,
  DEFAULT_ROWS,
  FILE_TYPES,
  MAX_FILE_COUNT,
  MAX_FILE_SIZE_MB,
  MAX_ROWS,
  MODELS,
  PUBLIC_SETTINGS,
} from '../../common/constants';
import type { AdminField, FileRule, ScalarValue } from '../../common/types';
import { describeFiles } from '../components/describe';
import { tExpr, translatorOf } from '../locale';

type FileParams = Partial<Pick<FileRule, 'maxCount' | 'maxSizeMB' | 'types'>>;
type Option = { label?: React.ReactNode; value: ScalarValue };
/** An item of a form or a column of a sub-table. */
type PublicItem = FlowModel & { fieldPath: string; component?: FlowModel; publicField?: AdminField };

const hasRows = ({ component }: PublicItem) =>
  component?.use === MODELS.subTable || component?.use === MODELS.subFormList;

/** The settings that only exist for public forms. */
export const publicSettings: FlowDefinitionOptions<PublicItem> = {
  key: PUBLIC_SETTINGS,
  sort: 310,
  title: tExpr('Public form settings'),
  steps: {
    options: {
      title: tExpr('Options for visitors'),
      hideInSettings: (ctx) => !ctx.model.publicField?.options,
      uiSchema: (ctx) => ({
        options: {
          type: 'array',
          'x-component': 'Select',
          'x-decorator': 'FormItem',
          'x-decorator-props': { extra: tExpr('Leave it empty to offer all options.') },
          'x-component-props': { mode: 'multiple', allowClear: true },
          enum: ctx.model.publicField?.options?.map(({ value, label }) => ({ value, label: ctx.t(label) })),
        },
      }),
      handler(ctx, params) {
        const options = ctx.collectionField?.getComponentProps?.().options as Option[] | undefined;
        if (ctx.model.publicField?.options && Array.isArray(options)) {
          const chosen: ScalarValue[] = params.options ?? [];
          ctx.model.component?.setProps({
            options: chosen.length ? options.filter(({ value }) => chosen.includes(value)) : options,
          });
        }
      },
    },
    rows: {
      title: tExpr('Number of rows'),
      hideInSettings: (ctx) => !hasRows(ctx.model),
      uiSchema: {
        maxRows: {
          type: 'number',
          'x-component': 'NumberPicker',
          'x-decorator': 'FormItem',
          'x-decorator-props': { extra: tExpr('Visitors cannot add more rows than this.') },
          'x-component-props': { min: 1, max: MAX_ROWS, precision: 0 },
          required: true,
        },
      },
      defaultParams: { maxRows: DEFAULT_ROWS },
      handler(ctx, params) {
        if (hasRows(ctx.model)) {
          ctx.model.component?.setProps({ maxRows: params.maxRows ?? DEFAULT_ROWS });
        }
      },
    },
    files: {
      title: tExpr('File limits'),
      hideInSettings: (ctx) => ctx.model.publicField?.kind !== 'file',
      uiSchema: (ctx) => ({
        ...(ctx.model.publicField?.file?.multiple
          ? {
              maxCount: {
                type: 'number',
                title: tExpr('Number of files'),
                'x-component': 'NumberPicker',
                'x-decorator': 'FormItem',
                'x-component-props': { min: 1, max: MAX_FILE_COUNT, precision: 0 },
              },
            }
          : {}),
        maxSizeMB: {
          type: 'number',
          title: tExpr('Size of a file (MB)'),
          'x-component': 'NumberPicker',
          'x-decorator': 'FormItem',
          'x-component-props': { min: 1, max: MAX_FILE_SIZE_MB, precision: 0 },
        },
        types: {
          type: 'array',
          title: tExpr('Allowed types'),
          required: true,
          'x-component': 'Select',
          'x-decorator': 'FormItem',
          'x-decorator-props': { extra: tExpr('The server checks the content of a file, not only its name.') },
          'x-component-props': { mode: 'multiple' },
          enum: FILE_TYPES.map((value) => ({ value, label: value.toUpperCase() })),
        },
      }),
      defaultParams: (ctx) => ({
        maxCount: ctx.model.publicField?.file?.multiple ? 5 : 1,
        maxSizeMB: 10,
        types: DEFAULT_FILE_TYPES,
      }),
      /** Tells visitors the limits below the field, after the description that was entered. */
      handler(ctx, params: FileParams) {
        const limits = ctx.publicFormsV2?.fileOf(ctx.model.fieldPath) ?? (ctx.model.publicField?.file ? params : null);
        if (!limits) {
          return;
        }
        const isSingle = ctx.model.component?.getStepParams('uploadSettings', 'allowMultiple')?.multiple === false;
        const rule = {
          maxCount: isSingle ? 1 : limits.maxCount ?? 1,
          maxSizeMB: limits.maxSizeMB ?? 10,
          types: limits.types?.length ? limits.types : DEFAULT_FILE_TYPES,
        };
        const description: string | undefined = ctx.model.getStepParams('editItemSettings', 'description')?.description;
        ctx.model.setProps({
          extra: (
            <>
              {description ? <div>{ctx.t(description, { ns: 'lm-flow-engine' })}</div> : null}
              <div>{describeFiles(rule, translatorOf(ctx))}</div>
            </>
          ),
        });
      },
    },
  },
};
