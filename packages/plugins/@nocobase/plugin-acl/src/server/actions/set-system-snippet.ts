/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import { systemSnippets } from '../../common/settings-snippets';

export async function setSystemSnippet(ctx: Context, next: Next) {
  const { filterByTk, values } = ctx.action.params;
  const snippet: unknown = values?.snippet;
  const enabled: unknown = values?.enabled;
  if (
    typeof filterByTk !== 'string' ||
    typeof snippet !== 'string' ||
    !systemSnippets.includes(snippet) ||
    typeof enabled !== 'boolean'
  ) {
    ctx.throw(400, ctx.t('Invalid system permission', { ns: 'acl' }));
  }

  await updateSnippets(ctx, filterByTk, (snippets) => [
    ...snippets.filter((value) => value !== snippet && value !== `!${snippet}`),
    enabled ? snippet : `!${snippet}`,
  ]);
  await next();
}

function exclusions(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((rule) => typeof rule === 'string' && rule.startsWith('!pm.') && rule.length > 4 && rule !== '!pm.*')
  );
}

export async function setPluginPermissions(ctx: Context, next: Next) {
  const { filterByTk, values } = ctx.action.params;
  const add: unknown = values?.add;
  const remove: unknown = values?.remove;
  const expected: unknown = values?.expected;
  if (
    typeof filterByTk !== 'string' ||
    !exclusions(add) ||
    !exclusions(remove) ||
    !exclusions(expected) ||
    add.some((key) => remove.includes(key))
  ) {
    ctx.throw(400, ctx.t('Invalid system permission', { ns: 'acl' }));
  }
  await updateSnippets(ctx, filterByTk, (snippets) => {
    const current = snippets.filter((value) => value.startsWith('!pm.'));
    // Recompute a stale parent/child selection against the latest role in the editor.
    if (
      !snippets.includes('pm.*') ||
      current.length !== expected.length ||
      current.some((value) => !expected.includes(value))
    ) {
      ctx.throw(409, ctx.t('Plugin permissions have changed. Please try again.', { ns: 'acl' }));
    }
    return [
      ...snippets.filter((value) => !remove.includes(value)),
      ...new Set(add.filter((value) => !snippets.includes(value))),
    ];
  });
  await next();
}

async function updateSnippets(ctx: Context, filterByTk: string, change: (snippets: string[]) => string[]) {
  ctx.body = await ctx.db.sequelize.transaction(async (transaction) => {
    const repository = ctx.db.getRepository('roles');
    const role = await repository.findOne({ filterByTk, transaction, lock: transaction.LOCK.UPDATE });
    if (!role) {
      ctx.throw(404, ctx.t('Role not found', { ns: 'acl' }));
    }
    const current: unknown = role.get('snippets');
    const snippets = Array.isArray(current)
      ? current.filter((value): value is string => typeof value === 'string')
      : [];
    const nextSnippets = change(snippets);
    if (snippets.length !== nextSnippets.length || nextSnippets.some((value) => !snippets.includes(value))) {
      await repository.update({ filterByTk, values: { snippets: nextSnippets }, transaction, context: ctx });
    }
    return nextSnippets;
  });
}
