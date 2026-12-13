/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */
import _, { omit } from 'lodash';
import { FlowEngine } from '../flowEngine';
import { FlowModel } from '../models/flowModel';

interface CheckOptions {
  dataSourceKey: string;
  resourceName: string;
  actionName: string;
  fields?: string[];
  recordPkValue?: string | number;
  allowedActions?: Record<string, Array<string | number>>;
}

export class ACL {
  private data: Record<string, any> = {};
  private meta: Record<string, any> = {};
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  // 用于识别当前鉴权状态（例如切换登录用户后应重新加载）
  // 记录上一次用于鉴权的 token，用于识别登录态变更
  private lastToken: string | null = null;

  constructor(private flowEngine: FlowEngine) {}

  setData(data: Record<string, any>) {
    this.data = _.cloneDeep(data);
  }

  setMeta(data: Record<string, any>) {
    this.meta = _.cloneDeep(data);
  }

  async load() {
    // 基于 token 识别登录态是否发生变化
    const currentToken = this.flowEngine?.context?.api?.auth?.token || '';

    // 已加载但登录态变更：强制重载
    if (this.loaded && this.lastToken !== currentToken) {
      this.loaded = false;
      this.loadingPromise = null;
      this.data = {};
      this.meta = {};
    }

    const { data } = await this.flowEngine.context.api.request({
      url: 'roles:check',
    });
    this.data = data?.data || {};
    this.meta = data?.meta || {};
    this.loaded = true;
    this.lastToken = currentToken;

    await this.loadingPromise;
  }

  getActionAlias(actionName: string) {
    return this.data.actionAlias?.[actionName] || actionName;
  }

  inResources(resourceName: string, dataSourceName) {
    const { dataSources: dataSourcesAcl } = this?.meta || {};
    const data = { ...this.data, ...omit(dataSourcesAcl?.[dataSourceName], 'snippets') };
    return data.resources?.includes?.(resourceName);
  }
  getResourceActionParams(resourceName, actionName, dataSourceName) {
    const actionAlias = this.getActionAlias(actionName);
    const { dataSources: dataSourcesAcl } = this?.meta || {};
    const data = { ...this.data, ...omit(dataSourcesAcl?.[dataSourceName], 'snippets') };
    return data.actions?.[`${resourceName}:${actionAlias}`] || data.actions?.[actionName];
  }

  getStrategyActionParams(actionName: string, dataSourceName) {
    const actionAlias = this.getActionAlias(actionName);
    const { dataSources: dataSourcesAcl } = this?.meta || {};
    const data = { ...this.data, ...omit(dataSourcesAcl?.[dataSourceName], 'snippets') };
    const strategyAction = data?.strategy?.actions?.find((action) => {
      const [value] = action.split(':');
      return value === actionAlias;
    });
    return strategyAction ? {} : null;
  }

  getIgnoreScope = (options: any = {}) => {
    const { recordPkValue, allowedActions, actionName } = options;
    let ignoreScope = false;
    if (options.ignoreScope) {
      ignoreScope = true;
    }
    if (actionName === 'create') {
      ignoreScope = true;
    }
    if (!recordPkValue || !allowedActions) {
      ignoreScope = true;
    }
    return ignoreScope;
  };
  verifyScope = (actionName: string, recordPkValue: any, allowedActions) => {
    const actionAlias = this.getActionAlias(actionName);
    const scopeValues = allowedActions?.[actionAlias];

    if (!Array.isArray(scopeValues)) {
      return null;
    }

    return scopeValues.map((v) => String(v)).includes(String(recordPkValue));
  };
  parseAction(options: CheckOptions) {
    const { resourceName, actionName, dataSourceKey = 'main', recordPkValue, allowedActions } = options;
    const targetResource =
      resourceName?.includes('.') &&
      this.flowEngine.context.dataSourceManager
        .getDataSource(dataSourceKey)
        .collectionManager.getAssociation(resourceName)?.target;
    if (!this.getIgnoreScope(options)) {
      const r = this.verifyScope(actionName, recordPkValue, allowedActions);
      if (!r) {
        return null;
      }
    }

    if (this.inResources(targetResource, dataSourceKey)) {
      return this.getResourceActionParams(targetResource, actionName, dataSourceKey);
    }
    if (this.inResources(resourceName, dataSourceKey)) {
      return this.getResourceActionParams(resourceName, actionName, dataSourceKey);
    }
    return this.getStrategyActionParams(actionName, dataSourceKey);
  }

  parseField(options: CheckOptions) {
    const { fields } = options;
    const params = this.parseAction(options);
    if (!params) {
      return false;
    }
    const keys = Object.keys(params);
    if (!keys.length) {
      return true;
    }
    // An inherited own-record scope limits rows without restricting form fields.
    const action = this.getActionAlias(options.actionName);
    if ((action === 'view' || action === 'update') && keys.every((key) => key === 'filter' || key === 'own')) {
      return true;
    }
    const whitelist = []
      .concat(params.whitelist || [])
      .concat(params.fields || [])
      .concat(params.appends || []);
    return whitelist.includes(fields[0]);
  }

  can(options: CheckOptions): boolean {
    const { allowAll } = this.data;
    if (allowAll) {
      return true;
    }

    const { actionName, allowedActions, recordPkValue } = options;
    const hasRecordPkValue = recordPkValue !== undefined && recordPkValue !== null;
    const recordPermission =
      hasRecordPkValue && allowedActions ? this.verifyScope(actionName, recordPkValue, allowedActions) : null;
    if (hasRecordPkValue && allowedActions && recordPermission !== true) {
      return false;
    }

    const params = this.parseAction(options);
    if (!params) {
      return false;
    }
    if (!_.isEmpty(params.filter) && recordPermission !== true) {
      return false;
    }
    if (!options.fields?.length) {
      return true;
    }

    const allowedFields: string[] = []
      .concat(params.whitelist || [])
      .concat(params.fields || [])
      .concat(params.appends || []);
    if (!allowedFields.length) {
      return this.getActionAlias(actionName) !== 'create' || !Array.isArray(params.whitelist);
    }
    return options.fields.every((field) => allowedFields.includes(field));
  }

  async aclCheck(options: CheckOptions): Promise<boolean> {
    // await this.load();
    const { allowAll } = this.data;
    if (allowAll) {
      return true;
    }
    if (options.fields) {
      return this.parseField(options);
    }
    return this.parseAction(options);
  }
}
