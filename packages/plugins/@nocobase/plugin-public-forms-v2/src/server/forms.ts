/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Collection, Model } from '@nocobase/database';
import type { FlowModelRepository } from '@nocobase/plugin-flow-engine';
import type { Application } from '@nocobase/server';
import { createHash } from 'crypto';
import { flattenFields } from '../common/fields';
import type { AdminForm, ModelNode, Snapshot } from '../common/types';
import { compile, type Compiled } from './compile';
import { refreshFields } from './definition';
import { PublicFormV2Error } from './errors';
import { canReceiveSubmissions } from './field-policy';
import { isEnvTemplate } from './security';

export const KEY_PATTERN = /^[a-z0-9]{6,32}$/i;

export type Published = Snapshot & { collection: Collection; dataSource: string; version: number };

const sha = (value: unknown) => createHash('sha256').update(canonical(value)).digest('hex').slice(0, 16);

export class Forms {
  constructor(private readonly app: Application) {}

  get repository() {
    return this.app.db.getRepository('publicFormsV2');
  }

  get designs() {
    return this.app.db.getRepository('flowModels') as unknown as FlowModelRepository;
  }

  /** Keys must be plain strings: a query object such as { $startsWith } must never reach the filter. */
  async find(key: unknown): Promise<Model> {
    if (typeof key !== 'string' || !KEY_PATTERN.test(key)) {
      throw new PublicFormV2Error('INVALID_REQUEST', 'Invalid form key');
    }
    const form = await this.repository.findOne({ filter: { key: { $eq: key } } });
    if (!form) {
      throw new PublicFormV2Error('NOT_FOUND', 'The form does not exist');
    }
    return form;
  }

  collection(dataSource: string, name: string): Collection {
    const collection = this.app.dataSourceManager.dataSources.get(dataSource)?.collectionManager.getCollection(name) as
      | Collection
      | undefined;
    if (!canReceiveSubmissions(collection, dataSource)) {
      throw new PublicFormV2Error('INVALID_DEFINITION', 'This collection cannot be used by a public form');
    }
    return collection;
  }

  /** Reads the models as the administrator left them and derives what a publication would contain. */
  async compile(form: Model): Promise<Compiled> {
    const dataSource: string = form.get('dataSource');
    const collection = this.collection(dataSource, form.get('collection'));
    const design = (await this.designs.findModelById(form.get('key'), { includeAsyncNode: true })) as ModelNode | null;
    return compile(design, collection, dataSource);
  }

  /** The published version, checked again against the current collection. Any mismatch closes the form. */
  published(form: Model): Published {
    const stored = publishedOf(form);
    if (!form.get('enabled') || !stored) {
      throw new PublicFormV2Error('CLOSED', 'The form is closed');
    }
    const problem = this.problem(form);
    if (problem) {
      this.app.logger.warn('[public-forms-v2] form closed because its collection changed', {
        key: form.get('key'),
        problem,
      });
      throw new PublicFormV2Error('CLOSED', 'The form is closed');
    }
    const dataSource: string = form.get('dataSource');
    return {
      ...stored,
      collection: this.collection(dataSource, form.get('collection')),
      dataSource,
      version: form.get('publishedVersion'),
    };
  }

  private problem(form: Model): AdminForm['problem'] {
    const definition = publishedOf(form)?.definition;
    if (!definition) {
      return null;
    }
    try {
      const dataSource: string = form.get('dataSource');
      const current = refreshFields(definition, this.collection(dataSource, form.get('collection')), dataSource);
      const now = flattenFields(current);
      const changed = flattenFields(definition.fields).find(({ field }, index) => {
        const next = now[index].field;
        return (
          next.kind !== field.kind ||
          next.options?.length !== field.options?.length ||
          next.relation?.target !== field.relation?.target ||
          next.relation?.valueKey !== field.relation?.valueKey ||
          next.relation?.foreignKey !== field.relation?.foreignKey ||
          next.relation?.multiple !== field.relation?.multiple ||
          next.nested?.target !== field.nested?.target ||
          next.nested?.multiple !== field.nested?.multiple ||
          next.file?.target !== field.file?.target
        );
      });
      return changed ? { field: changed.path } : null;
    } catch (error) {
      if (!(error instanceof PublicFormV2Error)) {
        throw error;
      }
      return { field: Object.keys(error.fields ?? {})[0] ?? null };
    }
  }

  async toAdmin(form: Model): Promise<AdminForm> {
    const password: string | null = form.get('password');
    const published = publishedOf(form);
    let compiled: Compiled | null = null;
    try {
      compiled = await this.compile(form);
    } catch (error) {
      if (!(error instanceof PublicFormV2Error)) {
        throw error;
      }
    }
    const draft = compiled && snapshotOf(compiled);
    const revision = sha(draft);
    return {
      key: form.get('key'),
      dataSource: form.get('dataSource'),
      collection: form.get('collection'),
      title: form.get('title') || form.get('key'),
      enabled: !!form.get('enabled'),
      draft: compiled?.definition ?? null,
      issues: compiled?.issues ?? [{ level: 'error', code: 'COLLECTION_UNAVAILABLE' }],
      revision,
      published: published?.definition ?? null,
      publishedVersion: form.get('publishedVersion'),
      publishedAt: form.get('publishedAt'),
      hasPassword: !!password,
      passwordFromEnv: !!password && isEnvTemplate(password),
      sessionMinutes: form.get('sessionMinutes'),
      ipHourlyLimit: form.get('ipHourlyLimit'),
      formHourlyLimit: form.get('formHourlyLimit'),
      dirty: revision !== sha(published),
      problem: this.problem(form),
    };
  }
}

/** Versions published before the configuration was stored as flow models have no view and count as not published. */
function publishedOf(form: Model): Snapshot | null {
  const stored: Partial<Snapshot> | null = form.get('published');
  return stored?.definition && stored.view ? { definition: stored.definition, view: stored.view } : null;
}

export const snapshotOf = ({ definition, view }: Snapshot): Snapshot => ({ definition, view });

/** JSON columns do not keep the order of keys, so definitions are compared with sorted keys. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, item) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1)))
      : item,
  );
}
