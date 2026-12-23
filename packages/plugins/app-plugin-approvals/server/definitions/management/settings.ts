import { UserScopeError } from '@nocobase/app-plugin-users/server/tokens';
import { userConditions } from '../../../shared/user-scope.js';
import {
  activePersonFilter,
  resolveApprovalScope,
} from '../../engine/people.js';
import { isHookFile } from '../../code/hooks.js';
import { placedNodes } from '../../../shared/definition/node-paths.js';
import { nodeType } from '../../../shared/definition/node-types.js';
import type { Flow } from '../../../shared/definition/types.js';
import { flowLockName, USER_COLLECTION } from '../../../shared/names.js';
import { parse } from '../version-labels.js';
import type { StoredEnv } from '../../compiler/model.js';
import { userRefs, type ApprovalUserRef } from '../../documents/users.js';
import type {
  ApprovalSettingsView,
  ApprovalVersionView,
} from '../../../shared/management-views.js';
import { ApprovalFlowsError } from '../../errors.js';
import { type SettingsRow, lockFlow, type VersionRow } from '../service.js';
import { type ManagementContext, type ManagementActor, iso } from './shared.js';
import { settingsRow } from './rows.js';

import { validateExecutable } from './editor.js';

export async function settings(
  ctx: ManagementContext,
  key: string,
): Promise<ApprovalSettingsView> {
  const db = ctx.db();
  await ctx.flowRow(db, key);
  const row = await settingsRow(db, key);
  const refs = await userRefs(db, [row?.updatedById]);
  return {
    key,
    mode: ctx.options.config.mode,
    agent: ctx.options.config.agent,
    enabled: row?.enabled ?? false,
    revision: row?.revision ?? 0,
    updatedBy: row?.updatedById ? (refs.get(row.updatedById) ?? null) : null,
    updatedAt: row?.updatedById ? iso(row.updatedAt) : null,
  };
}

// A version made current without review, such as one an older import activated by itself, waits for an administrator
// like a candidate until it is tested, used or enabled.
export function needsReview(
  version:
    | Pick<ApprovalVersionView, 'publishTest' | 'firstUsedAt' | 'state'>
    | VersionRow,
  settings: SettingsRow | undefined,
): boolean {
  return (
    version.state !== 'ready' ||
    (!version.publishTest &&
      !version.firstUsedAt &&
      !settings?.enabled &&
      !settings?.revision)
  );
}

export async function patchSettings(
  ctx: ManagementContext,
  actor: ManagementActor,
  key: string,
  input: {
    readonly revision: number;
    readonly enabled: boolean;
    readonly currentVersionId?: string | undefined;
  },
): Promise<ApprovalSettingsView> {
  await ctx.options.lock(flowLockName(key), async () => {
    let validated: VersionRow | undefined;
    if (input.enabled) {
      const db = ctx.db();
      const flow = await ctx.flowRow(db, key);
      if (
        input.currentVersionId !== undefined &&
        input.currentVersionId !== String(flow.currentVersionId)
      )
        throw new ApprovalFlowsError(
          'SETTINGS_CHANGED',
          'The live approval version changed. Refresh before editing.',
          { key },
        );
      const current =
        flow.currentVersionId === null
          ? undefined
          : await ctx.options.definitions.version(flow.currentVersionId, db);
      if (!current || needsReview(current, await settingsRow(db, key)))
        throw new ApprovalFlowsError(
          'NO_CURRENT_VERSION',
          `Approval "${key}" requires a validated current version. Enable the version first.`,
          { key },
        );

      // Used built-in flows keep their original checks. Plugin types can disappear after publication.
      if (
        !current.firstUsedAt ||
        Object.keys(current.files).some(isHookFile) ||
        [
          ...placedNodes(parse<Flow>(current.files['flow.json'])?.nodes ?? []),
        ].some(({ node }) => !nodeType(node.type))
      )
        await validateExecutable(
          ctx,
          key,
          current.files,
          current.env,
          current.compiledHooks,
        );
      validated = current;
    }
    await ctx.db().transaction(async (tx) => {
      await lockFlow(tx, key);
      const flow = await ctx.flowRow(tx, key);
      if (
        input.currentVersionId !== undefined &&
        input.currentVersionId !== String(flow.currentVersionId)
      )
        throw new ApprovalFlowsError(
          'SETTINGS_CHANGED',
          'The live approval version changed. Refresh before editing.',
          { key },
        );
      if (validated) {
        const latest = await ctx.options.definitions.version(validated.id, tx);
        if (
          String(flow.currentVersionId) !== String(validated.id) ||
          !latest ||
          latest.state !== 'ready' ||
          latest.revision !== validated.revision
        )
          throw new ApprovalFlowsError(
            'SETTINGS_CHANGED',
            'The live approval version changed. Refresh before editing.',
            { key },
          );
      }
      await ctx.options.definitions.setEnabled(
        tx,
        key,
        actor.id,
        input.enabled,
        input.revision,
      );
    });
  });
  return ctx.settings(key);
}

export async function initiators(
  ctx: ManagementContext,
  key: string,
  from: 'current' | number,
  page: number,
  pageSize: number,
): Promise<{
  data: ApprovalUserRef[];
  meta: { total: number; page: number; pageSize: number };
}> {
  const db = ctx.db();
  const flow = await ctx.flowRow(db, key);
  let files: Readonly<Record<string, string>> = {};
  let env: StoredEnv = {};
  if (typeof from === 'number') {
    const state = await ctx.selectedVersion(db, key, from);
    files = state.files;
    env = state.env;
  } else if (flow.currentVersionId !== null) {
    const version = await ctx.options.definitions.version(
      flow.currentVersionId,
      db,
    );
    files = version?.files ?? {};
    env = version?.env ?? {};
  }
  const start = parse<Flow>(files['flow.json'])?.start;
  if (start?.allUsers === true) {
    const users = db.repository<{
      id: string | number;
      name?: string;
      nickname?: string;
      username?: string;
    }>(USER_COLLECTION);
    const [total, rows] = await Promise.all([
      users.count({ filter: activePersonFilter }),
      users.findMany({
        filter: activePersonFilter,
        sort: (s) => s.field('id').asc(),
        limit: pageSize,
        offset: (page - 1) * pageSize,
      }),
    ]);
    return {
      data: rows.map((user) => ({
        id: String(user.id),
        nickname:
          user.nickname || user.name || user.username || String(user.id),
      })),
      meta: { total, page, pageSize },
    };
  }
  const ids = new Set<string>();
  const conditions = userConditions(
    Array.isArray(start?.initiators) ? start.initiators : [],
    env.start?.users ?? [],
    env.scopes?.start,
    ctx.usesScope,
  );
  try {
    for (const id of await resolveApprovalScope(ctx.options.people, conditions))
      ids.add(id);
  } catch (error) {
    if (
      !(error instanceof UserScopeError) ||
      error.code !== 'USER_SCOPE_SUBJECT_REQUIRED'
    )
      throw error;
    const candidates = await db
      .repository<{ id: string | number }>(USER_COLLECTION)
      .findMany({ select: (s) => s.fields('id') });
    for (const candidate of candidates) {
      const id = String(candidate.id);
      if (
        (
          await resolveApprovalScope(ctx.options.people, conditions, id)
        ).includes(id)
      )
        ids.add(id);
    }
  }
  const sorted = [...ids].sort((a, b) =>
    a.length === b.length ? (a < b ? -1 : a > b ? 1 : 0) : a.length - b.length,
  );
  const slice = sorted.slice((page - 1) * pageSize, page * pageSize);
  const refs = await userRefs(db, slice);
  return {
    data: slice.map((id) => refs.get(id) ?? { id, nickname: id }),
    meta: { total: sorted.length, page, pageSize },
  };
}
