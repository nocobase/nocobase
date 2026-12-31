/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Database, Transaction } from '@nocobase/database';
import type { ResourcerActionContext as Context } from '@nocobase/resourcer';
import { isPlainObject } from 'lodash';
import { findFlowTemplateOpenViewStep } from '../flow-surfaces/template-service-utils';
import FlowModelRepository from '../repository';
import { isSqlScriptOwner } from './script-owner';

export type SavedSql = { uid: string; sql: string; dataSourceKey?: string; missingOwner?: string };
type View = { uid: string };
type Location = {
  checkLegacyBinding?: boolean;
  recovery?: { code: string; version: string; preview: boolean };
  modelUid: string;
  layout?: string;
  views?: View[];
  references?: string[];
};
type Node = {
  use: string;
  subKey?: string;
  stepParams?: {
    chartSettings?: { configure?: { query?: { mode: string; sql: string; sqlDatasource?: string } } };
    referenceSettings?: {
      target?: { targetUid?: string; templateUid?: string; mode?: string };
      useTemplate?: { templateUid?: string; targetUid?: string; targetPath?: string; mode?: string };
    };
  };
};
type Row = {
  uid: string;
  parent: string | null;
  options: Node;
  needsBinding?: boolean | number;
  sqlUid?: string;
  sql?: string;
  source?: string;
  routeId?: string;
  routeType?: string;
  schemaUid?: string;
  level: number;
  parentId?: string;
  allowed: boolean | number;
};
const errors = {
  400: 'Invalid saved SQL request',
  404: 'Saved SQL is unavailable',
};
export function fail(ctx: Context, status: keyof typeof errors): never {
  ctx.throw(status, ctx.t(errors[status], { ns: '@nocobase/plugin-flow-engine' }));
}

export const isUid = (value: unknown): value is string =>
  typeof value === 'string' && !!value.trim() && !value.includes('\0') && value.length <= 255;

function parseLocation(ctx: Context, input: unknown): Location {
  let location = input as Location;
  if (typeof input === 'string') {
    try {
      location = JSON.parse(input);
    } catch {
      fail(ctx, 400);
    }
  }
  if (!isPlainObject(location) || !isUid(location.modelUid)) fail(ctx, 400);
  const { layout, views = [], references = [] } = location;
  if (layout !== undefined && !isUid(layout)) fail(ctx, 400);
  if (!Array.isArray(views) || !Array.isArray(references) || views.length + references.length > 64) fail(ctx, 400);
  for (const view of views) {
    if (!isPlainObject(view) || !isUid(view.uid)) fail(ctx, 400);
  }
  if (!references.every(isUid)) fail(ctx, 400);
  return location;
}

// Fetch the binding, all model paths and their menu grants in one snapshot. The recursive
// part only follows desktop menu groups. Popup depth does not add database round trips.
async function loadPaths(
  ctx: Context,
  uid: string,
  location: Location,
  roles: string[],
  checkLegacy: boolean,
  transaction?: Transaction,
) {
  const db: Database = ctx.app.db;
  if (!db.getCollection('desktopRoutes') || !db.getCollection('rolesDesktopRoutes')) fail(ctx, 404);
  const table = (name: string) => db.getCollection(name).quotedTableName();
  const column = (name: string, key: string) => db.quoteIdentifier(db.getModel(name).rawAttributes[key].field || key);
  const route = (key: string) => column('desktopRoutes', key);
  const sourceKey = column('flowSql', 'dataSourceKey');
  const path = table('flowModelTreePath');
  const routes = table('desktopRoutes');
  const layout = db.getCollection('uiLayouts')
    ? `AND EXISTS (
    SELECT 1 FROM ${table('desktopRoutesUiLayouts')} link
    JOIN ${table('uiLayouts')} l ON l.uid = link.${column('desktopRoutesUiLayouts', 'uiLayoutUid')}
    WHERE link.${column('desktopRoutesUiLayouts', 'desktopRouteId')} = m.id AND l.enabled = true AND l.uid = :layout
  )`
    : '';
  const grants = roles.includes('root')
    ? 'true'
    : `EXISTS (
    SELECT 1 FROM ${table('rolesDesktopRoutes')} g
    WHERE g.${column('rolesDesktopRoutes', 'desktopRouteId')} = m.id
      AND g.${column('rolesDesktopRoutes', 'roleName')} IN (:roles)
  )`;
  // Charts and legacy same-UID JS blocks do not need the association table at all.
  let association = '';
  let binding = 'n.uid = s.uid';
  let needsBinding = 'false';
  if (location.modelUid !== uid) {
    const links = table('flowSqlBindings');
    const modelKey = column('flowSqlBindings', 'modelUid');
    const sqlKey = column('flowSqlBindings', 'sqlUid');
    association = `LEFT JOIN ${links} b ON b.${modelKey} = n.uid AND b.${sqlKey} = :uid AND n.uid = :modelUid`;
    binding = `b.${sqlKey} IS NOT NULL`;
    if (checkLegacy) {
      // A custom query can have several script owners. Check just this pair. A query named
      // after a model belongs to that model and is never offered for automatic recovery.
      binding = `n.uid = :modelUid AND (${binding} OR NOT EXISTS (
        SELECT 1 FROM ${table('flowModels')} original WHERE original.uid = s.uid
      ))`;
      needsBinding = `b.${sqlKey} IS NULL`;
    }
  }
  const repo = db.getCollection('flowModels').repository as FlowModelRepository;
  const [rows] = await db.sequelize.query(
    repo.sqlAdapter(`
    WITH RECURSIVE ancestors AS (
      SELECT DISTINCT p.ancestor AS uid FROM ${path} p WHERE p.descendant IN (:uids)
    ), menus AS (
      SELECT r.id, r.${route('parentId')} AS pid, r.${route('schemaUid')} AS schema_uid,
             r.type, a.uid AS anchor, 0 AS lvl
      FROM ancestors a JOIN ${routes} r ON r.${route('schemaUid')} = a.uid WHERE r.type IN ('tabs', 'flowPage')
      UNION ALL
      SELECT r.id, r.${route('parentId')}, r.${route('schemaUid')}, r.type, m.anchor, m.lvl + 1
      FROM menus m JOIN ${routes} r ON r.id = m.pid WHERE m.lvl < 64
    )
    SELECT a.uid, n.options, edge.ancestor AS parent, s.uid AS "sqlUid", s.sql, s.${sourceKey} AS source,
           m.id AS "routeId", m.pid AS "parentId", m.schema_uid AS "schemaUid", m.type AS "routeType", m.lvl AS "level",
           (${needsBinding}) AS "needsBinding", (${grants} ${layout}) AS allowed
    FROM ancestors a JOIN ${table('flowModels')} n ON n.uid = a.uid
    LEFT JOIN ${path} edge ON edge.descendant = a.uid AND edge.depth = 1
    ${association}
    LEFT JOIN ${table('flowSql')} s ON s.uid = :uid AND ${binding}
    LEFT JOIN menus m ON m.anchor = a.uid
  `),
    {
      transaction,
      replacements: {
        uid,
        modelUid: location.modelUid,
        roles,
        layout: location.layout || 'admin-layout-model',
        uids: [location.modelUid, ...(location.references || []), ...(location.views || []).map((view) => view.uid)],
      },
    },
  );
  return rows as Row[];
}

function checkMenu(ctx: Context, routes: Row[], views: View[], owner: Row) {
  routes.sort((a, b) => a.level - b.level);
  // A page event belongs to the page's own model. Blocks still need their actual tab.
  const pageEvent =
    owner.options.use === 'RootPageModel' && owner.options.subKey === 'page' && owner.parent === routes[0].schemaUid;
  if (!pageEvent && routes[0].routeType !== 'tabs') fail(ctx, 404);
  const page = routes[pageEvent ? 0 : 1];
  if (page?.routeType !== 'flowPage' || routes.at(-1).parentId != null) fail(ctx, 404);
  if (routes.some((row, index) => !row.allowed || row.level !== index)) fail(ctx, 404);
  if (views.length > 1 || (views.length && views[0].uid !== page.schemaUid)) fail(ctx, 404);
}

function matchesBinding(node: Node, owner: string, saved: SavedSql) {
  if (node.use !== 'ChartBlockModel' || owner !== saved.uid) return isSqlScriptOwner(node);
  const query = node.stepParams?.chartSettings?.configure?.query;
  return (
    query?.mode === 'sql' &&
    typeof query.sql === 'string' &&
    query.sql.trim() === saved.sql.trim() &&
    (query.sqlDatasource || 'main') === (saved.dataSourceKey || 'main')
  );
}

async function resolvePage(
  ctx: Context,
  rows: Row[],
  location: Location,
  uid: string,
  transaction?: Transaction,
): Promise<SavedSql> {
  const nodes = new Map<string, Row>();
  const menus = new Map<string, Row[]>();
  for (const row of rows) {
    if (nodes.has(row.uid) && nodes.get(row.uid).parent !== row.parent) fail(ctx, 404);
    row.options = FlowModelRepository.optionsToJson(row.options || {});
    nodes.set(row.uid, row);
    if (row.routeId != null) {
      if (!menus.has(row.uid)) menus.set(row.uid, []);
      menus.get(row.uid).push(row);
    }
  }
  const owner = nodes.get(location.modelUid);
  if (!owner || owner.sqlUid !== uid || !owner.sql?.trim()) fail(ctx, 404);
  const saved = { uid, sql: owner.sql, dataSourceKey: owner.source };
  if (location.recovery) {
    if (!isSqlScriptOwner(owner.options, location.recovery)) fail(ctx, 404);
  } else if (!matchesBinding(owner.options, owner.uid, saved)) fail(ctx, 404);

  const views = [...(location.views || [])];
  const references = [...(location.references || [])];
  const templates: { uid: string; target: string; type: string }[] = [];
  const visited = new Set<string>();
  let node = owner;
  while (node) {
    if (visited.has(node.uid)) fail(ctx, 404);
    visited.add(node.uid);
    const ref = nodes.get(references.at(-1));
    const settings = ref?.options.stepParams?.referenceSettings;
    // Only the referenced grid subtree is mounted. Sibling actions on the template
    // root must not inherit the host form's menu.
    const fields = settings?.useTemplate;
    if (
      ref?.options.use === 'ReferenceFormGridModel' &&
      node.options.subKey === 'grid' &&
      fields?.targetUid === node.parent
    ) {
      if (
        ref.options.subKey !== 'grid' ||
        !isUid(fields?.templateUid) ||
        !isUid(node.parent) ||
        (fields.mode && fields.mode !== 'reference') ||
        (fields.targetPath && fields.targetPath !== 'subModels.grid')
      ) {
        fail(ctx, 404);
      }
      templates.push({ uid: fields.templateUid, target: node.parent, type: 'block' });
      references.pop();
      node = ref;
      continue;
    }
    if (ref?.options.use === 'ReferenceBlockModel' && settings?.target?.targetUid === node.uid) {
      if (settings.target.mode === 'copy') fail(ctx, 404);
      const templateUid = settings.useTemplate?.templateUid || settings.target.templateUid;
      if (templateUid) templates.push({ uid: templateUid, target: node.uid, type: 'block' });
      references.pop();
      node = ref;
      continue;
    }
    if (menus.has(node.uid)) {
      if (references.length) fail(ctx, 404);
      checkMenu(ctx, menus.get(node.uid), views, owner);
      break;
    }
    if (node.options.use !== 'ChildPageModel') {
      node = nodes.get(node.parent);
      continue;
    }

    // A detached popup is attached to its target, not to the action that opened it.
    // Cross that boundary only when the persisted openView points to this exact host.
    const current = views.at(-1);
    let target = nodes.get(node.parent);
    // openView can mount a child page in a dedicated subModelKey container.
    if (target?.options.use === 'FlowModel' && target.parent) {
      const parent = nodes.get(target.parent);
      if (parent && findFlowTemplateOpenViewStep(parent.options)?.openView?.subModelKey) target = parent;
    }
    if (!target) fail(ctx, 404);
    const entry = nodes.get(current?.uid);
    const open = entry && findFlowTemplateOpenViewStep(entry.options)?.openView;
    const external = entry && entry.uid !== target.uid && open?.uid === target.uid;
    const host = external ? entry : target;
    const config = findFlowTemplateOpenViewStep(host.options)?.openView || {};
    if ((config.uid || host.uid) !== target.uid) fail(ctx, 404);
    if (config.popupTemplateUid && config.popupTemplateMode !== 'copy' && !config.popupTemplateContext) {
      templates.push({ uid: config.popupTemplateUid, target: target.uid, type: 'popup' });
    }
    if (location.views?.length && current?.uid !== host.uid) fail(ctx, 404);
    views.pop();
    node = host;
  }
  if (!node) fail(ctx, 404);
  if (templates.length) {
    if (!ctx.app.db.getCollection('flowModelTemplates') || !templates.every((entry) => isUid(entry.uid)))
      fail(ctx, 404);
    const records = await ctx.app.db.getRepository('flowModelTemplates').find({
      transaction,
      fields: ['uid', 'targetUid', 'type'],
      filter: { uid: templates.map((entry) => entry.uid) },
    });
    if (
      !templates.every((entry) =>
        records.some(
          (row) => row.uid === entry.uid && row.targetUid === entry.target && (row.type || 'block') === entry.type,
        ),
      )
    ) {
      fail(ctx, 404);
    }
  }
  return owner.needsBinding ? { ...saved, missingOwner: owner.uid } : saved;
}

export function isSqlDesigner(ctx: Context, action: 'run' | 'save') {
  const roles: string[] = ctx.state.currentRoles || [];
  const acl = ctx.app.acl;
  return (
    roles.includes('root') ||
    (acl.getRoles(roles).some((role) => role.effectiveSnippets().allowed.includes('ui.flowSql')) &&
      !!acl.can({ roles, resource: 'flowSql', action }))
  );
}

function canRecoverSqlBinding(ctx: Context) {
  const roles: string[] = ctx.state.currentRoles || [];
  return (
    roles.includes('root') ||
    (roles.includes('admin') &&
      isSqlDesigner(ctx, 'save') &&
      !!ctx.app.acl.can({ roles, resource: 'flowModels', action: 'save' }))
  );
}

export async function authorizeSql(
  ctx: Context,
  uid: unknown,
  input: unknown,
  { transaction, metadata = false }: { transaction?: Transaction; metadata?: boolean } = {},
): Promise<SavedSql> {
  if (!isUid(uid)) fail(ctx, 400);
  const roles: string[] = ctx.state.currentRoles || [];
  if (!roles.length) fail(ctx, 404);
  if (input === undefined && isSqlDesigner(ctx, 'run')) {
    const row = await ctx.app.db.getRepository('flowSql').findOne({ filterByTk: uid });
    if (!row || row.uid !== uid || !row.sql?.trim()) fail(ctx, 404);
    return { uid, sql: row.sql, dataSourceKey: row.dataSourceKey };
  }
  const location = input === undefined ? { modelUid: uid } : parseLocation(ctx, input);
  const { recovery } = location;
  if (recovery !== undefined) {
    if (!canRecoverSqlBinding(ctx)) ctx.throw(403);
    if (
      metadata ||
      uid === location.modelUid ||
      !isPlainObject(recovery) ||
      recovery.preview !== false ||
      typeof recovery.code !== 'string' ||
      typeof recovery.version !== 'string'
    )
      fail(ctx, 400);
  }
  const checkLegacy =
    recovery !== undefined || (metadata && location.checkLegacyBinding === true && canRecoverSqlBinding(ctx));
  const paths = await loadPaths(ctx, uid, location, roles, checkLegacy, transaction);
  return resolvePage(ctx, paths, location, uid, transaction);
}
