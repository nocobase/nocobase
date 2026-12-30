import {
  hookRestriction,
  hookDataOptions,
  type HookDataOptions,
} from '../../code/hook-data.js';
import { listImportCollections } from '../import-fields.js';
import type { AuthorizationContext } from '@nocobase/app-plugin-authorization';
import { applicationTemplates } from '../../notifications/application-templates.js';
import {
  availableEvents,
  noticeEvents,
  type ApplicationNoticeTemplates,
} from '../../../shared/notifications/templates.js';
import { scopeValues, userConditions } from '../../../shared/user-scope.js';
import {
  MODEL_FILE,
  parseDocumentModel,
  modelFields,
} from '../../../shared/definition/model.js';
import type { DatabaseConnection } from '@nocobase/db';
import type { ApprovalInfo, Flow } from '../../../shared/definition/types.js';
import { COLLECTIONS } from '../../../shared/names.js';
import { parse, textOf } from '../version-labels.js';
import { userRefs } from '../../documents/users.js';
import type {
  ApprovalCollectionField,
  ApprovalDesignerOptions,
  ApprovalRoleOption,
  ApprovalFlowListItem,
  ApprovalFlowOverview,
} from '../../../shared/management-views.js';
import { ApprovalFlowsError } from '../../errors.js';
import { type FlowRow, type VersionRow } from '../service.js';
import {
  type ManagementContext,
  type StoredVersion,
  ROLE_MEMBERS_SHOWN,
  VERSION_SUMMARY_FIELDS,
} from './shared.js';
import { chunked } from '../../batches.js';
import type { SettingsRow } from '../service.js';
import { versionDetails, inFlight, versionViews } from './rows.js';
import { needsReview } from './settings.js';

export async function list(
  ctx: ManagementContext,
  locale: string | undefined,
  query: { readonly category?: string; readonly q?: string } = {},
): Promise<ApprovalFlowListItem[]> {
  const db = ctx.db();
  const flows = await db
    .repository<FlowRow>(COLLECTIONS.flows)
    .findMany({ sort: (s) => s.field('key').asc() });
  const q = query.q?.trim().toLowerCase();
  if (!flows.length) return [];
  const items: ApprovalFlowListItem[] = [];
  const candidates = await readOverviews(ctx, db, flows, locale);
  const pending = [];
  for (const { overview, version } of candidates) {
    const files = version.files;
    const env = version.env;
    const approval = parse<ApprovalInfo>(files['approval.json']);
    const category = textOf(files, approval?.category, locale);
    if (query.category !== undefined && category !== query.category) continue;
    if (
      q &&
      !overview.name.toLowerCase().includes(q) &&
      !overview.key.toLowerCase().includes(q)
    )
      continue;
    const start = parse<Flow>(files['flow.json'])?.start;
    const entries = userConditions(
      !start?.allUsers && Array.isArray(start?.initiators)
        ? start.initiators
        : [],
      env.start?.users ?? [],
      env.scopes?.start,
      ctx.usesScope,
    );
    const roles = scopeValues(entries, 'role');
    const users = scopeValues(entries, 'users');
    const conditionTypes = new Set(
      entries
        .map((entry) => entry.type)
        .filter((type) => type !== 'role' && type !== 'users'),
    );

    const description = textOf(files, approval?.description, locale);
    pending.push({
      overview,
      approval,
      category,
      description,
      start,
      conditionTypes,
      roles,
      users,
    });
  }
  const refs = await userRefs(
    db,
    pending.flatMap((item) => item.users),
  );
  for (const {
    overview,
    approval,
    category,
    description,
    start,
    conditionTypes,
    roles,
    users,
  } of pending) {
    items.push({
      ...overview,
      icon: approval?.icon ?? 'file-check',
      category,
      ...(description ? { description } : {}),
      initiators: {
        ...(start?.allUsers ? { allUsers: true } : {}),
        ...(conditionTypes.size ? { conditionTypes: [...conditionTypes] } : {}),
        roles: [...new Set(roles)],
        users: [...new Set(users)].map(
          (id) => refs.get(id) ?? { id, nickname: id },
        ),
      },
    });
  }
  return items;
}

export async function fields(
  ctx: ManagementContext,
  key: string,
  no?: number,
): Promise<ApprovalCollectionField[]> {
  const db = ctx.db();
  const state = await ctx.selectedVersion(db, key, no);
  const model = parseDocumentModel(state.files[MODEL_FILE]);
  return modelFields(model).map((facts) => ({
    name: facts.name,
    title: facts.title ?? facts.name,
    type: facts.type,
    relation: facts.type === 'json',
    system: false,
    facts,
  }));
}

export async function designerOptions(
  ctx: ManagementContext,
  includeCollections = false,
  authorization?: AuthorizationContext,
  includeNotices = true,
): Promise<ApprovalDesignerOptions> {
  const noticeExtensions = includeNotices
    ? (ctx.options.noticeExtensions?.() ?? [])
    : undefined;
  const [roles, collections, noticeTemplates] = await Promise.all([
    rolesWithMembers(ctx),
    includeCollections
      ? listImportCollections(ctx.options.database, authorization)
      : undefined,
    noticeExtensions
      ? applicationTemplates(ctx.db(), availableEvents(noticeExtensions))
      : undefined,
  ]);
  return {
    roles,
    actionExtensions: ctx.options.actions?.options() ?? [],
    ...(includeNotices
      ? {
          noticeDocumentUrl: ctx.options.noticeDocumentUrl?.(),
          noticeTemplates,
          noticeExtensions,
          noticeChannelDisplays: ctx.options.noticeChannelDisplays?.(),
        }
      : {}),
    ...(collections
      ? {
          collections: collections.filter(
            ({ collection }) =>
              !hookRestriction(
                collection,
                ctx.options.extensions?.reservedHookCollections,
              ),
          ),
        }
      : {}),
    agent: ctx.options.config.agent,
  };
}

export function dataOptions(ctx: ManagementContext): Promise<HookDataOptions> {
  return hookDataOptions(
    ctx.options.database,
    ctx.options.config.connections ?? [],
    ctx.options.extensions?.reservedHookCollections,
  );
}

/** The roles with their active members: the count and the first few, which the designer shows on its nodes. */
async function rolesWithMembers(
  ctx: ManagementContext,
): Promise<ApprovalDesignerOptions['roles']> {
  const roles = (await ctx.options.roles?.()) ?? [];
  const db = ctx.db();
  const members = await ctx.options.roleMembers?.();
  const groups = await Promise.all(
    roles.map(async (role) => {
      const ids = [
        ...(members
          ? (members.get(role.key) ?? [])
          : await ctx.options.people.usersInRole(role.key)),
      ].sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
      return {
        role,
        total: ids.length,
        shown: ids.slice(0, ROLE_MEMBERS_SHOWN),
      };
    }),
  );
  const refs = await userRefs(
    db,
    groups.flatMap((group) => group.shown),
  );
  return groups.map(({ role, total, shown }) => ({
    ...role,
    members: {
      total,
      people: shown.map((id) => refs.get(id) ?? { id, nickname: id }),
    },
  }));
}

export async function roles(
  ctx: ManagementContext,
): Promise<ApprovalRoleOption[]> {
  const roles = (await ctx.options.roles?.()) ?? [];
  return roles.map(({ key, title }) =>
    title === undefined ? { key } : { key, title },
  );
}

export async function noticeTemplates(
  ctx: ManagementContext,
): Promise<ApplicationNoticeTemplates> {
  return applicationTemplates(ctx.db(), noticeEvents);
}

export async function overview(
  ctx: ManagementContext,
  key: string,
  locale?: string,
): Promise<ApprovalFlowOverview> {
  const db = ctx.db();
  const [result] = await readOverviews(
    ctx,
    db,
    [await ctx.flowRow(db, key)],
    locale,
    key,
  );
  return result.overview;
}

async function readOverviews(
  ctx: ManagementContext,
  db: DatabaseConnection,
  flows: readonly FlowRow[],
  locale?: string,
  key?: string,
) {
  const filter = key === undefined ? {} : { filter: { key } };
  const settingsByKey = new Map(
    (
      await db.repository<SettingsRow>(COLLECTIONS.settings).findMany(filter)
    ).map((row) => [row.key, row]),
  );
  const summaries = await db
    .repository<StoredVersion>(COLLECTIONS.versions)
    .findMany({
      ...filter,
      select: (s) => s.fields(...VERSION_SUMMARY_FIELDS),
      sort: (s) => s.field('no').desc(),
    });
  const byKey = new Map<string, StoredVersion[]>();
  for (const row of summaries) {
    const group = byKey.get(row.key) ?? [];
    group.push(row);
    byKey.set(row.key, group);
  }
  const counts = await inFlight(db, key);
  const details = await versionDetails(ctx, db, summaries);
  // Read package files only for current versions, never for the full history.
  const currentRows = new Map<
    string,
    Pick<VersionRow, 'files' | 'env' | 'uiBroken'>
  >();
  for (const ids of chunked(
    flows.flatMap((flow) =>
      flow.currentVersionId == null ? [] : [flow.currentVersionId],
    ),
  )) {
    const rows = await db
      .repository<{
        id: string | number;
        files: string;
        env: VersionRow['env'];
      }>(COLLECTIONS.versions)
      .findMany({
        select: (s) => s.fields('id', 'files', 'env'),
        filter: (f) => f.number('id').in(ids),
      });
    for (const row of rows)
      currentRows.set(String(row.id), {
        files: JSON.parse(row.files) as VersionRow['files'],
        env: row.env,
        uiBroken: details.metaById?.get(String(row.id))?.uiBroken,
      });
  }
  const results = [];
  for (const flow of flows) {
    const key = flow.key;
    const settings = settingsByKey.get(key);
    const versions = byKey.get(key) ?? [];
    const views = await versionViews(ctx, db, flow, versions, counts, details);
    const current = views.find((view) => view.current);
    const version = current && currentRows.get(current.id);
    if (!current || !version)
      throw new ApprovalFlowsError(
        'APPROVAL_BUSY',
        'The current approval version changed. Refresh the approval.',
        { key },
      );
    const missingPeopleVersion = versions.find(
      (v) =>
        v.needsPeople &&
        !v.firstUsedAt &&
        ((String(v.id) === current.id && !(settings?.enabled ?? false)) ||
          (v.state === 'pendingActivation' &&
            (v.source === 'import' || v.source === 'package'))),
    )?.no;
    const files = version.files;
    const approval = parse<ApprovalInfo>(files['approval.json']);
    results.push({
      version,
      overview: {
        key,
        name: textOf(files, approval?.name, locale) || key,
        enabled: settings?.enabled ?? false,
        settingsRevision: settings?.revision ?? 0,
        currentVersion: needsReview(current, settings)
          ? { ...current, state: 'pendingActivation' }
          : current,
        otherVersions: views.filter((view) => !view.current),
        missingPeople: Boolean(missingPeopleVersion),
        ...(missingPeopleVersion ? { missingPeopleVersion } : {}),
        uiBroken: version.uiBroken ?? null,
        inFlight: views.reduce((sum, view) => sum + view.inFlight, 0),
      } satisfies ApprovalFlowOverview,
    });
  }
  return results;
}
