/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import type { Model, Transactionable } from '@nocobase/database';
import { InstallOptions, Plugin } from '@nocobase/server';
import _ from 'lodash';
import flowModelTemplates from './resources/flowModelTemplates';
import flowModelTemplateUsages from './resources/flowModelTemplateUsages';
import { FlowModelRepository } from '@nocobase/plugin-flow-engine';
import { uid } from '@nocobase/utils';

type FlowModelSaveOptions = Transactionable & { context?: { duplicatedFrom?: string } };

export class PluginBlockReferenceServer extends Plugin {
  async load() {
    this.app.resourceManager.define(flowModelTemplates);
    this.app.resourceManager.define(flowModelTemplateUsages);

    const templateReads = ['list', 'get'];
    const manageTemplates = `pm.${this.name}.templates`;
    this.app.acl.allow('flowModelTemplates', templateReads, 'loggedIn');
    this.app.acl.registerSnippet({
      name: manageTemplates,
      actions: ['flowModelTemplates:*', 'flowModelTemplateUsages:*'],
    });
    // General data permissions can grant CRUD actions. Template management requires the plugin permission.
    this.app.acl.use(
      async (ctx: Context, next: Next) => {
        const { resourceName, actionName } = ctx.permission;
        if (
          resourceName === 'flowModelTemplateUsages' ||
          (resourceName === 'flowModelTemplates' && !templateReads.includes(actionName))
        ) {
          const roles = this.app.acl.getRoles(ctx.state.currentRoles || [ctx.state.currentRole]);
          if (
            !roles.some((role) => role.name === 'root' || role.effectiveSnippets().allowed.includes(manageTemplates))
          ) {
            ctx.throw(403);
          }
        }
        await next();
      },
      { before: 'core' },
    );

    this.app.auditManager?.registerActions([
      'flowModelTemplates:create',
      'flowModelTemplates:update',
      'flowModelTemplates:destroy',
      'flowModelTemplateUsages:create',
      'flowModelTemplateUsages:destroy',
    ]);

    const parseOptions = (value: any) => FlowModelRepository.optionsToJson(value || {});
    const omitSubModels = (value: any) => {
      if (!value || typeof value !== 'object') return value;
      const { subModels, ...rest } = value;
      return rest;
    };
    const collectFlowModelsFromTree = (value: any) => {
      const result: Array<any> = [];
      const ensureNodeUid = (node: any): string => {
        const existing = node?.uid;
        if (typeof existing === 'string' && existing) return existing;
        if (typeof existing === 'undefined' || existing === null || existing === '') {
          const next = uid();
          node.uid = next;
          return next;
        }
        throw new Error('[block-reference] flowModels uid must be a non-empty string');
      };
      const walk = (node: any, inheritedParentId?: string) => {
        if (!node || typeof node !== 'object') return;
        const nodeUid = ensureNodeUid(node);
        const nextNode = omitSubModels(node);
        if (inheritedParentId && nextNode && typeof nextNode === 'object' && !nextNode.parentId) {
          nextNode.parentId = inheritedParentId;
        }
        if (nodeUid) {
          result.push(nextNode);
        }
        const subModels = node?.subModels;
        if (!subModels || typeof subModels !== 'object') return;
        for (const val of Object.values(subModels)) {
          const items = Array.isArray(val) ? val : [val];
          for (const child of items) {
            walk(child, nodeUid || inheritedParentId);
          }
        }
      };
      walk(value);
      return result;
    };
    const extractTemplateUids = (options: any) => {
      const stepParams = options?.stepParams || {};
      const uids = new Set<string>();

      // 模板引用（不限定 use；后续其它模型也可复用 referenceSettings.useTemplate ）
      const mode = _.get(stepParams, ['referenceSettings', 'useTemplate', 'mode']) || 'reference';
      const tplUid = _.get(stepParams, ['referenceSettings', 'useTemplate', 'templateUid']);
      if (tplUid && mode !== 'copy') {
        uids.add(String(tplUid));
      }

      // openView（弹窗模板引用）
      // 兼容：openView step key 可能不是 "openView"，这里扫描 popupSettings 下所有 stepParams
      const popupSettings = _.get(stepParams, ['popupSettings']);
      if (popupSettings && typeof popupSettings === 'object') {
        for (const val of Object.values(popupSettings)) {
          if (!val || typeof val !== 'object') continue;
          const step = val as Record<string, unknown>;
          const tplUidRaw = step['popupTemplateUid'];
          const tplMode = String(step['popupTemplateMode'] || '') || 'reference';
          if (tplUidRaw !== null && typeof tplUidRaw !== 'undefined' && String(tplUidRaw) && tplMode !== 'copy') {
            uids.add(String(tplUidRaw));
          }
        }
      }

      return Array.from(uids);
    };

    const syncUsages = async (
      modelUid: string,
      options: unknown,
      { transaction, context }: FlowModelSaveOptions = {},
    ) => {
      const usageRepo = this.db.getRepository('flowModelTemplateUsages');
      const templateUids = extractTemplateUids(options);
      // duplicate() generated a fresh model UID. Create its references once, in the model's transaction.
      if (context?.duplicatedFrom) {
        for (const templateUid of templateUids) {
          await usageRepo.create({ values: { uid: uid(), templateUid, modelUid }, transaction });
        }
        return;
      }

      await usageRepo.destroy({ filter: { modelUid }, transaction });
      for (const templateUid of templateUids) {
        await usageRepo.updateOrCreate({
          filterKeys: ['templateUid', 'modelUid'],
          values: { uid: uid(), templateUid, modelUid },
          transaction,
          context: { disableAfterDestroy: true },
        });
      }
    };

    const removeUsagesByInstances = async (instanceUids: string[], { transaction }: { transaction?: any } = {}) => {
      const usageRepo = this.db.getRepository('flowModelTemplateUsages');
      const uids = _.uniq(instanceUids.map(String).filter(Boolean));
      for (const chunk of _.chunk(uids, 500)) {
        await usageRepo.destroy({
          filter: {
            modelUid: {
              $in: chunk,
            },
          },
          transaction,
        });
      }
    };

    // 区块删除时自动清理 usage 记录，避免垃圾数据
    this.db.on('flowModels.afterDestroy', async (instance: any, { transaction }: any = {}) => {
      const instanceUid = instance?.get?.('uid') || instance?.uid;
      if (!instanceUid) return;
      await removeUsagesByInstances([instanceUid], { transaction });
    });

    this.db.on(
      'flowModels.beforeRemoveTree',
      async ({ uids }: { rootUid?: string; uids?: string[] } = {}, options: { transaction?: any } = {}) => {
        if (!uids?.length) return;
        await removeUsagesByInstances(uids, { transaction: options?.transaction });
      },
    );

    // 区块保存时维护 usage：
    // - referenceSettings.useTemplate.templateUid（且 mode!==copy）
    // - popupSettings.openView.popupTemplateUid + popupTemplateMode!==copy
    const handleFlowModelSave = async (
      instance: Model | { uid: string; options?: unknown },
      options: FlowModelSaveOptions,
    ) => {
      const model = 'get' in instance ? { uid: instance.get('uid'), options: instance.get('options') } : instance;
      if (typeof model.uid !== 'string' || !model.uid) return;
      await syncUsages(model.uid, parseOptions(model.options), options);
    };

    this.db.on('flowModels.afterSaveWithAssociations', handleFlowModelSave);

    // flowModels:save/destroy 等自定义 action 不会触发 afterSaveWithAssociations/afterDestroy（FlowModelRepository 使用 hooks:false + raw SQL）
    // 这里通过 resourcer middleware 补齐 usages 维护，保持“后端自动维护”为主的设计。
    this.app.resourceManager.use(async (ctx: any, next) => {
      const isFlowModels = ctx?.action?.resourceName === 'flowModels';
      if (!isFlowModels) {
        return next();
      }

      const actionName = ctx?.action?.actionName;

      if (actionName === 'save') {
        // Initializing an empty route slot can return an existing model without changing its template references.
        if (String(ctx.action.params.ensureRouteContent) === 'true') return next();
        const values = ctx?.action?.params?.values;
        if (!values || typeof values !== 'object') {
          ctx.throw(400, {
            code: 'INVALID_PAYLOAD',
            message: 'values is required',
          });
        }
        const nodes = collectFlowModelsFromTree(values);

        await next();

        for (const node of nodes) {
          const instanceUid = node?.uid;
          if (!instanceUid) continue;
          const currentOptions = parseOptions(node);
          await syncUsages(instanceUid, currentOptions, { transaction: ctx.transaction });
        }
        return;
      }

      if (actionName === 'destroy') {
        const rootUid = ctx?.action?.params?.filterByTk;
        if (!rootUid || typeof rootUid !== 'string') {
          ctx.throw(400, {
            code: 'INVALID_PAYLOAD',
            message: 'filterByTk is required',
          });
        }
        const flowRepo = ctx.db.getRepository('flowModels') as FlowModelRepository;
        const nodes = (await flowRepo.findNodesById(rootUid, {
          includeAsyncNode: true,
          transaction: ctx.transaction,
        })) as Array<{ uid?: string; options?: unknown; parent?: string | null }>;

        await next();

        for (const node of nodes) {
          const instanceUid = node?.uid;
          if (!instanceUid) continue;
          await removeUsagesByInstances([instanceUid], { transaction: ctx.transaction });
        }
        return;
      }

      return next();
    });
  }

  async install(options?: InstallOptions) {}
  async afterEnable() {}
  async afterDisable() {}
  async remove() {}
}

export default PluginBlockReferenceServer;
