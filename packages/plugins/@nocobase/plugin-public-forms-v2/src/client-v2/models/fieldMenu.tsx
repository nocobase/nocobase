/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FormItemModel } from '@nocobase/client-v2';
import type { CollectionField, FlowModelContext } from '@nocobase/flow-engine';
import React from 'react';
import { UnavailableField } from '../components/UnavailableField';
import { translatorOf } from '../locale';
import { fieldsOf, joinPath, startingSettings } from './fieldPolicy';

export type FieldMenuItem = ReturnType<typeof FormItemModel.defineChildren>[number];

/**
 * The menu that adds fields: the entries of NocoBase for what can be published, and disabled ones for the rest.
 * `use` is the model that is added, `prefix` the path of the relation whose fields are listed.
 */
export function fieldMenu(
  ctx: FlowModelContext,
  usual: FieldMenuItem[],
  collectionFields: CollectionField[],
  use: string,
  prefix?: string,
): FieldMenuItem[] {
  const fields = fieldsOf(ctx);
  const entries = new Map(usual.map((item) => [item.key, item]));
  const reason = translatorOf(ctx)('Public forms do not support this field');
  return collectionFields
    .filter((field) => field.interface)
    .map((field) => {
      const path = joinPath(prefix, field.name);
      const item = entries.get(path);
      const source = fields?.get(path);
      if (!item || !source?.kind || source.kind === 'file' || field.interface === 'attachment') {
        // It stays visible, so that nobody wonders where the field is. Without options it creates nothing.
        return {
          key: path,
          label: <UnavailableField reason={reason}>{field.title}</UnavailableField>,
          disabled: true,
          keepDropdownOpen: true,
        } as unknown as FieldMenuItem;
      }
      return {
        ...item,
        useModel: use,
        refreshTargets: [],
        createModelOptions: () => {
          const options = item.createModelOptions();
          const stepParams = startingSettings(source, field);
          return {
            ...options,
            use,
            subModels: { field: { ...options.subModels.field, ...(stepParams ? { stepParams } : {}) } },
          };
        },
      };
    });
}
