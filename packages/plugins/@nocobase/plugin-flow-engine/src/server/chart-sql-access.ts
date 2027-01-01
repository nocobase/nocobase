/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Op, type Model } from '@nocobase/database';
import type { Application } from '@nocobase/server';
import { isPlainObject } from 'lodash';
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

export class ChartSqlAccess {
  constructor(private readonly app: Application) {}

  /** Returns undefined for SQL without a page. Its caller decides the non-page policy. */
  async canRun(uid: string, roles: string[]): Promise<boolean | undefined> {
    const charts = await this.charts([uid]);
    if (!charts.length) return;
    const direct = await this.ancestors(charts);
    // Most charts are mounted directly. Don't scan popup settings in that case.
    const local = await this.routes(direct);
    if (await this.canOpen(local.get(uid), roles)) return true;
    const routes = (await this.resolve(direct)).get(uid);
    if (routes.length) return this.canOpen(routes, roles);
  }

  /** Resolve the complete set for the catalog in batches. Absent = RunJS, empty = off-page chart. */
  async findChartRoutes(uids: string[]) {
    const charts = await this.charts(uids);
    if (!charts.length) return new Map<string, string[]>();
    return this.resolve(await this.ancestors(charts));
  }

  private async charts(uids: string[]) {
    if (!uids.length) return [];
    const models = await this.app.db.getModel('flowModels').findAll({
      attributes: ['uid', 'options'],
      where: { uid: uids },
    });
    return models
      .filter((model) => {
        const options = FlowModelRepository.optionsToJson(model.get('options') || {});
        return (options.use ?? options.schema?.use) === 'ChartBlockModel';
      })
      .map((model) => model.get('uid') as string);
  }

  private async ancestors(uids: string[]) {
    const links: Links = new Map(uids.map((uid) => [uid, new Set([uid])]));
    const paths = await this.app.db.getRepository('flowModelTreePath').find({
      filter: { descendant: { $in: uids } },
      fields: ['descendant', 'ancestor'],
    });
    for (const path of paths) link(links, path.get('descendant'), path.get('ancestor'));
    return links;
  }

  // Work outward from each chart. Reuse work for common ancestors within this request only.
  // A popup can be referenced, detached or moved between consecutive requests.
  private async resolve(owners: Links) {
    const edges: Links = new Map();
    const seen = new Set<string>();
    let pending = new Set([...owners.values()].flatMap((nodes) => [...nodes]));
    while (pending.size) {
      pending.forEach((node) => seen.add(node));
      const users = await this.referrers([...pending]);
      const ids = new Set([...users.values()].flatMap((nodes) => [...nodes]));
      if (!ids.size) break;
      const parents = await this.ancestors([...ids]);
      pending = new Set();
      for (const [target, models] of users) {
        for (const model of models) {
          for (const node of parents.get(model)) {
            link(edges, target, node);
            if (!seen.has(node)) pending.add(node);
          }
        }
      }
    }
    for (const nodes of owners.values()) {
      // Set iteration also visits newly discovered ancestors and terminates on cycles.
      for (const node of nodes) edges.get(node)?.forEach((parent) => nodes.add(parent));
    }
    return this.routes(owners);
  }

  private async referrers(uids: string[]) {
    const { db } = this.app;
    const users: Links = new Map();
    const targets = new Map(uids.map((uid) => [uid, uid]));
    if (db.hasCollection('flowModelTemplates')) {
      const templates = await db.getRepository('flowModelTemplates').find({
        filter: { targetUid: { $in: uids } },
        fields: ['uid', 'targetUid'],
      });
      for (const template of templates) targets.set(template.get('uid'), template.get('targetUid'));
      if (templates.length && db.hasCollection('flowModelTemplateUsages')) {
        const usages = await db.getRepository('flowModelTemplateUsages').find({
          filter: { templateUid: { $in: templates.map((template) => template.get('uid')) } },
          fields: ['templateUid', 'modelUid'],
        });
        for (const usage of usages) link(users, targets.get(usage.get('templateUid')), usage.get('modelUid'));
      }
    }
    // Calendar, kanban, Gantt, event-flow and direct popup references have no usage row.
    const { cast, col, where } = db.sequelize;
    const options = cast(col('options'), db.isMySQLCompatibleDialect() ? 'char' : 'text');
    const keys = targets.size <= 32 ? [...targets.keys()] : ['openView', 'popup', 'Popup', 'targetUid', 'templateUid'];
    const models = await db.getModel('flowModels').findAll({
      attributes: ['uid', 'options'],
      where: { [Op.or]: keys.map((key) => where(options, { [Op.like]: `%${key}%` })) },
    });
    for (const model of models) {
      references(FlowModelRepository.optionsToJson(model.get('options') || {}), (key) => {
        if (targets.has(key)) link(users, targets.get(key), model.get('uid'));
      });
    }
    return users;
  }

  private async routes(owners: Links) {
    const ids = new Set([...owners.values()].flatMap((nodes) => [...nodes]));
    const routes = await this.app.db.getRepository('desktopRoutes').find({
      filter: { schemaUid: { $in: [...ids] }, type: { $in: ['tabs', 'flowPage'] } },
      fields: ['id', 'parentId', 'type', 'hidden', 'schemaUid'],
    });
    const bySchema = new Map<string, string>(
      routes.map((route) => [
        route.get('schemaUid'),
        String(
          route.get('type') === 'tabs' && route.get('hidden') && route.get('parentId')
            ? route.get('parentId')
            : route.get('id'),
        ),
      ]),
    );
    const result = new Map<string, string[]>();
    for (const [chart, nodes] of owners) {
      result.set(chart, [...new Set([...nodes].map((node) => bySchema.get(node)).filter(Boolean))]);
    }
    return result;
  }

  private async canOpen(ids: string[], roles: string[]) {
    if (!ids.length || !roles.length) return false;
    const { db } = this.app;
    const layouts = db.hasCollection('uiLayouts');
    const allowed = new Map<string, Model>();
    let pending = ids;
    while (pending.length) {
      const rows = await db.getRepository('desktopRoutes').find({
        filter: { id: { $in: pending }, 'roles.name': { $in: roles } },
        fields: ['id', 'parentId'],
        appends: layouts ? ['uiLayouts'] : [],
      });
      for (const row of rows) allowed.set(String(row.get('id')), row);
      pending = rows
        .map((row) => row.get('parentId'))
        .filter(Boolean)
        .map(String)
        .filter((id) => !allowed.has(id));
    }
    return ids.some((id) => {
      const seen = new Set<string>();
      let common: string[] | undefined;
      while (id) {
        const row = allowed.get(id);
        if (!row || seen.has(id)) return false;
        seen.add(id);
        if (layouts) {
          const active = (row.get('uiLayouts') as Model[])
            .filter((l) => l.get('enabled'))
            .map((l) => String(l.get('uid')));
          common = common ? common.filter((uid) => active.includes(uid)) : active;
          if (!common.length) return false;
        }
        id = row.get('parentId') && String(row.get('parentId'));
      }
      return true;
    });
  }
}
