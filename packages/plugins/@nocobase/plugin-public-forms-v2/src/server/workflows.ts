/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context } from '@nocobase/actions';
import type { Model } from '@nocobase/database';
import type { Application } from '@nocobase/server';
import type PluginWorkflowServer from '@nocobase/plugin-workflow';
import { EXECUTION_STATUS } from '@nocobase/plugin-workflow';
import { PublicFormV2Error } from './errors';

const POST_ACTION = 'action';
const PRE_ACTION = 'request-interception';

/**
 * Submissions do not go through the generic create action, so the workflows bound to it are started here. Which ones
 * is decided by the published form and by the global workflows of the collection, never by the request. Workflows
 * that listen to collection events need nothing: they react to the created record.
 */
export class FormWorkflows {
  constructor(private readonly app: Application) {}

  private get plugin() {
    const plugin = this.app.pm.get('workflow') as unknown as PluginWorkflowServer | undefined;
    return plugin?.enabled ? plugin : undefined;
  }

  private find(type: string, dataSource: string, collection: string) {
    const names = dataSource === 'main' ? [collection, `main:${collection}`] : [`${dataSource}:${collection}`];
    return [...(this.plugin?.enabledCache.values() ?? [])]
      .filter((workflow) => workflow.type === type && names.includes(workflow.config.collection))
      .sort((a, b) => Number(a.id) - Number(b.id));
  }

  private isGlobal(workflow: { config: { global?: boolean; actions?: string[] } }) {
    return !!workflow.config.global && !!workflow.config.actions?.includes('create');
  }

  list(dataSource: string, collection: string) {
    return this.find(POST_ACTION, dataSource, collection)
      .filter((workflow) => !workflow.config.global || this.isGlobal(workflow))
      .map((workflow) => ({ key: workflow.key, title: workflow.title, always: this.isGlobal(workflow) }));
  }

  /** Runs the global pre-action workflows. Returns false when one of them ended the request without an error. */
  async beforeCreate(ctx: Context, dataSource: string, collection: string, values: Record<string, unknown>) {
    for (const workflow of this.find(PRE_ACTION, dataSource, collection).filter(this.isGlobal)) {
      const processor = await this.plugin?.trigger(
        workflow,
        { user: null, roleName: null, params: { values } },
        { httpContext: ctx },
      );
      if (!processor || processor.execution.status !== EXECUTION_STATUS.RESOLVED) {
        throw new PublicFormV2Error('SUBMIT_REJECTED', 'The submission was rejected');
      }
      if (processor.nodesMap.get(processor.lastSavedJob?.nodeId)?.type === 'end') {
        return false;
      }
    }
    return true;
  }

  /** The record already exists, so a failing workflow is logged and does not turn the submission into an error. */
  async afterCreate(dataSource: string, record: Model, collection: string, keys: string[]) {
    for (const workflow of this.find(POST_ACTION, dataSource, collection)) {
      if (!this.isGlobal(workflow) && (workflow.config.global || !keys.includes(workflow.key))) {
        continue;
      }
      try {
        const { repository, filterTargetKey } = (record.constructor as typeof Model).collection;
        const appends: string[] = workflow.config.appends ?? [];
        const data =
          appends.length && typeof filterTargetKey === 'string'
            ? await repository.findOne({ filterByTk: record.get(filterTargetKey) as string, appends })
            : record;
        await this.plugin?.trigger(workflow, { data: data.toJSON(), user: null, roleName: null });
      } catch (error) {
        this.app.logger.error('[public-forms-v2] workflow failed', { error, workflowKey: workflow.key });
      }
    }
  }
}
