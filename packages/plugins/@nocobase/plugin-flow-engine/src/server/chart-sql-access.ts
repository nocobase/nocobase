/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Op } from '@nocobase/database';
import type { Application } from '@nocobase/server';
import { isPlainObject } from 'lodash';
import { QueryTypes } from 'sequelize';
import { FlowModelRepository } from './repository';

type Links = Map<string, Set<string>>;

function link(links: Links, from: string, to: string) {
  if (!links.has(from)) links.set(from, new Set());
  links.get(from).add(to);
}

// Only follow popup and template settings. Other properties named "uid" (including the
// model's own uid) do not embed a chart. A copied template owns its own models.
function references(value: unknown, visit: (target: string) => void, popup = false) {
  if (Array.isArray(value)) {
    for (const item of value) references(item, visit, popup);
    return;
  }
  if (!isPlainObject(value)) return;
  const settings = value as Record<string, unknown>;
  if (settings.mode === 'copy' || settings.popupTemplateMode === 'copy') return;
  for (const [key, item] of Object.entries(settings)) {
    if (
      typeof item === 'string' &&
      (['templateUid', 'popupTemplateUid', 'targetUid'].includes(key) || (popup && key === 'uid'))
    ) {
      visit(item);
    } else {
      references(
        item,
        visit,
        ['openView', 'popup', 'eventPopupSettings', 'quickCreatePopupSettings'].includes(key) ||
          (key === 'defaultParams' && settings.use === 'openView'),
      );
    }
  }
}

type Location = {
  origin_uid: string;
  node_uid: string;
  template_uid: string | null;
  route_id: string | number | null;
  allowed: number;
};

export function isChartModel(value: unknown) {
  if (!value) return false;
  const options = FlowModelRepository.optionsToJson(value);
  return (options.use ?? options.schema?.use) === 'ChartBlockModel';
}

export class ChartSqlAccess {
  constructor(private readonly app: Application) {}

  /** Both actions check the same saved UID. Never carry grants across requests. */
  async canRun(uid: string, roles: string[]): Promise<boolean | undefined> {
    const { allowed, routes } = await this.resolve([uid], roles);
    if (allowed) return true;
    if (routes.get(uid)?.length) return false;
  }

  /** The catalog needs every host, including popup references without a usage row. */
  async findChartRoutes(uids: string[]) {
    if (!uids.length) return new Map<string, string[]>();
    const models = await this.app.db.getModel('flowModels').findAll({
      attributes: ['uid', 'options'],
      where: { uid: uids },
    });
    const charts = models.filter((m) => isChartModel(m.get('options'))).map((m) => m.get('uid') as string);
    return (await this.resolve(charts)).routes;
  }

  private async resolve(uids: string[], roles?: string[]) {
    const routes = new Map<string, string[]>();
    const hosts: Links = new Map();
    const edges: Links = new Map();
    const visited = new Set<string>();
    let pending = new Set(uids);
    while (pending.size) {
      const rows = await this.locations([...pending], roles);
      // Execution checks a single chart. Any accessible host is sufficient.
      if (roles && rows.some((row) => Number(row.allowed) === 1)) return { allowed: true, routes };

      const targets: Links = new Map();
      for (const row of rows) {
        // The same opener may also appear in saved settings. Its entire path has already been checked.
        if (roles) visited.add(row.node_uid);
        if (row.route_id != null) link(hosts, row.origin_uid, String(row.route_id));
        link(targets, row.node_uid, row.origin_uid);
        if (row.template_uid) link(targets, row.template_uid, row.origin_uid);
      }

      pending.forEach((uid) => visited.add(uid));
      pending = new Set();
      for (const [target, referrers] of await this.referrers([...targets.keys()])) {
        for (const origin of targets.get(target)) {
          for (const uid of referrers) {
            link(edges, origin, uid);
            if (!visited.has(uid)) pending.add(uid);
          }
        }
      }
    }

    for (const uid of uids) {
      const ids = new Set<string>();
      const models = new Set([uid]);
      for (const model of models) {
        hosts.get(model)?.forEach((id) => ids.add(id));
        edges.get(model)?.forEach((id) => models.add(id));
      }
      routes.set(uid, [...ids]);
    }
    return { allowed: false, routes };
  }

  // The closure table already includes the block itself and all parents, including popup levels.
  // Expand persisted template references in the same query. UNION stops cyclic references.
  private async locations(uids: string[], roles?: string[]) {
    const { db } = this.app;
    const paths = db.getCollection('flowModelTreePath').quotedTableName();
    const routes = db.getCollection('desktopRoutes');
    const templates = db.getCollection('flowModelTemplates');
    const usages = db.getCollection('flowModelTemplateUsages');
    const target = templates?.getRealFieldName('targetUid', true);
    const references =
      templates && usages
        ? `
        UNION
        SELECT n.origin_uid, p.ancestor
        FROM nodes n
        JOIN ${templates.quotedTableName()} t ON t.${target} = n.node_uid
        JOIN ${usages.quotedTableName()} u ON u.${usages.getRealFieldName('templateUid', true)} = t.uid
        JOIN ${paths} p ON p.descendant = u.${usages.getRealFieldName('modelUid', true)}`
        : '';
    const parent = routes.getRealFieldName('parentId', true);
    const check = roles?.length ? this.menuCheck() : '';
    const sql = `
      WITH RECURSIVE nodes(origin_uid, node_uid) AS (
        SELECT descendant, ancestor FROM ${paths} WHERE descendant IN (:uids)
        ${references}
      ), hosts AS (
        SELECT n.origin_uid, n.node_uid,
          CASE WHEN r.type = 'tabs' AND r.hidden AND r.${parent} IS NOT NULL
               THEN r.${parent} ELSE r.id END AS route_id
        FROM nodes n
        LEFT JOIN ${routes.quotedTableName()} r ON r.${routes.getRealFieldName('schemaUid', true)} = n.node_uid
          AND r.type IN ('flowPage', 'tabs')
      )
      ${check}
      SELECT h.*, ${templates ? 't.uid' : 'NULL'} AS template_uid,
        ${
          check ? 'CASE WHEN EXISTS (SELECT 1 FROM permitted WHERE parent_id IS NULL) THEN 1 ELSE 0 END' : '0'
        } AS allowed
      FROM hosts h
      ${templates ? `LEFT JOIN ${templates.quotedTableName()} t ON t.${target} = h.node_uid` : ''}`;
    return db.sequelize.query<Location>(sql, { type: QueryTypes.SELECT, replacements: { uids, roles } });
  }

  // A path must reach a root through role grants in one common enabled layout.
  private menuCheck() {
    const { db } = this.app;
    const routes = db.getCollection('desktopRoutes');
    const grants = db.getCollection('rolesDesktopRoutes');
    const layouts = db.getCollection('uiLayouts');
    const mapping = db.getCollection('desktopRoutesUiLayouts');
    const layoutJoin = layouts
      ? `
        JOIN ${mapping.quotedTableName()} d ON d.${mapping.getRealFieldName('desktopRouteId', true)} = r.id
        JOIN ${layouts.quotedTableName()} l ON l.uid = d.${mapping.getRealFieldName('uiLayoutUid', true)} AND l.enabled`
      : '';
    const step = (from: string) => `
        SELECT r.id, r.${routes.getRealFieldName('parentId', true)}, ${layouts ? 'l.uid' : '1'}
        FROM ${from}
        JOIN ${grants.quotedTableName()} g ON g.${grants.getRealFieldName('desktopRouteId', true)} = r.id
          AND g.${grants.getRealFieldName('roleName', true)} IN (:roles)
        ${layoutJoin}`;
    const table = routes.quotedTableName();
    return `, permitted(id, parent_id, layout_id) AS (
      ${step(`hosts h JOIN ${table} r ON r.id = h.route_id`)}
      UNION
      ${step(`permitted child JOIN ${table} r ON r.id = child.parent_id`)}
      ${layouts ? 'WHERE l.uid = child.layout_id' : ''}
    )`;
  }

  // Calendar, kanban, Gantt, event flows and direct popup UIDs can lack a usage row.
  // Check the saved fields when no indexed path grants access, or when listing every host.
  private async referrers(uids: string[]) {
    const users: Links = new Map();
    if (!uids.length) return users;
    const { db } = this.app;
    const targets = new Set(uids);
    const { cast, col, where } = db.sequelize;
    const options = cast(col('options'), db.isMySQLCompatibleDialect() ? 'char' : 'text');
    const keys = targets.size <= 32 ? uids : ['openView', 'popup', 'Popup', 'targetUid', 'templateUid'];
    const models = await db.getModel('flowModels').findAll({
      attributes: ['uid', 'options'],
      where: { [Op.or]: keys.map((key) => where(options, { [Op.like]: `%${key}%` })) },
    });
    for (const model of models) {
      references(FlowModelRepository.optionsToJson(model.get('options') || {}), (key) => {
        if (targets.has(key)) link(users, key, model.get('uid'));
      });
    }
    return users;
  }
}
