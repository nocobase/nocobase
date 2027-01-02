/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { KEY_FIELD, TITLE_FIELD } from '../../common/constants';
import type { FieldOption } from '../../common/types';

export type LoadOptions = (field: string, search: string, page: number) => Promise<FieldOption[]>;

type Config = { url?: string; params?: { filter?: unknown; page?: unknown } };

/** What a cascader shows at the next level comes with the option. */
const toRecord = ({ value, label, children }: FieldOption): Record<string, unknown> => ({
  [KEY_FIELD]: value,
  [TITLE_FIELD]: label,
  ...(children ? { children: children.map(toRecord) } : {}),
});

const SUFFIX = '__options:list';

/** Finds the text a select component searches for in the filter it builds. */
function searchOf(filter: unknown): string {
  if (typeof filter === 'string') {
    try {
      return searchOf(JSON.parse(filter));
    } catch {
      return '';
    }
  }
  if (!filter || typeof filter !== 'object') {
    return '';
  }
  const { [`${TITLE_FIELD}.$includes`]: direct, [TITLE_FIELD]: nested, ...others } = filter as Record<string, unknown>;
  const text = direct ?? (nested as Record<string, unknown> | undefined)?.$includes;
  return typeof text === 'string' ? text : Object.values(others).map(searchOf).find(Boolean) ?? '';
}

/**
 * Takes the place of the API client for the models of a visitor. The only request it knows is the list of titles of a
 * published relation field. Whatever else a component asks for ends here, so it cannot reach the data API.
 */
export function createOptionsApi(load: LoadOptions, locale?: string) {
  return {
    auth: { locale },
    async request({ url = '', params = {} }: Config) {
      if (!url.endsWith(SUFFIX)) {
        throw new Error(`"${url}" is not available to visitors`);
      }
      const page = Number(params.page) || 1;
      const path = url.slice(0, -SUFFIX.length).replace('/', '.');
      const options = await load(path, searchOf(params.filter), page);
      // Without a count: the select component would take it as a sign that there is at least one record.
      return { data: { data: options.map(toRecord), meta: { page } } };
    },
    resource(name: string): never {
      throw new Error(`"${name}" is not available to visitors`);
    },
  };
}
