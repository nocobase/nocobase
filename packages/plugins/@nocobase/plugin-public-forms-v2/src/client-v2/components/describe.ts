/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { fieldAt } from '../../common/fields';
import type { AdminFields, AdminForm, AdminTargets, FileRule } from '../../common/types';
import { type Translate, translateTitle } from '../locale';

export function describeFiles(file: Pick<FileRule, 'maxCount' | 'maxSizeMB' | 'types'>, t: Translate) {
  return t('Up to {{count}} files, {{size}} MB each. Allowed types: {{types}}', {
    count: file.maxCount,
    size: file.maxSizeMB,
    types: file.types
      .filter((type) => type !== 'jpeg' || !file.types.includes('jpg'))
      .join(', ')
      .toUpperCase(),
  });
}

/** The title of a field. The ones of related records come with the title of the relation. */
export function fieldTitle(available: AdminFields, path: string, t: Translate) {
  const found = fieldAt(available.fields, path);
  const titles = found ? [found.parent, found.field].map((field) => field?.title) : [path];
  return titles.flatMap((title) => (title ? [translateTitle(title, t)] : [])).join(' / ');
}

const sourceTitle = (key: string, title: string, t: Translate) =>
  key === 'main' ? t('Main') : translateTitle(title, t);

/** The data source and the collection of a form. */
export function collectionTitle(form: AdminForm, targets: AdminTargets | undefined, t: Translate) {
  const source = targets?.targets.find((item) => item.key === form.dataSource);
  const title = source?.collections.find((item) => item.name === form.collection)?.title ?? form.collection;
  return `${sourceTitle(form.dataSource, source?.title ?? form.dataSource, t)} / ${translateTitle(title, t)}`;
}

/** The choices for a new form. A data source without collections is left out, it could be selected by itself. */
export function targetOptions(targets: AdminTargets | undefined, t: Translate) {
  return targets?.targets
    .filter(({ collections }) => collections.length)
    .map(({ key, title, collections }) => ({
      value: key,
      label: sourceTitle(key, title, t),
      children: collections.map((item) => ({ value: item.name, label: translateTitle(item.title, t) })),
    }));
}
