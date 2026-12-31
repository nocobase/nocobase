/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import type { Collection, Model } from '@nocobase/database';
import { sortBy } from 'lodash';
import { FORM_LIST_MAX_PAGE_SIZE, FORM_LIST_PAGE_SIZE, NAMESPACE, SUCCESS_TEXT } from '../common/constants';
import { flattenFields } from '../common/fields';
import { createDesign } from './design';
import { PublicFormV2Error } from './errors';
import { canReceiveSubmissions, describeFields, isUsers } from './field-policy';
import { snapshotOf } from './forms';
import type PluginPublicFormsV2Server from './plugin';
import { hashPassword, isEnvTemplate, randomToken } from './security';

const integer = (value: unknown, min: number, max: number, name: string) => {
  if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
    throw new PublicFormV2Error('INVALID_REQUEST', `"${name}" must be between ${min} and ${max}`);
  }
  return value as number;
};

async function toStoredPassword(password: unknown) {
  if (typeof password !== 'string' || !password || password.length > 200) {
    throw new PublicFormV2Error('INVALID_REQUEST', 'Invalid password');
  }
  return isEnvTemplate(password) ? password.trim() : hashPassword(password);
}

function toTitle(title: unknown) {
  if (typeof title !== 'string' || !title.trim() || title.length > 200) {
    throw new PublicFormV2Error('INVALID_REQUEST', 'A title is required');
  }
  return title.trim();
}

/** Management of forms. Available to roles that hold the settings permission of this plugin. */
export function createAdminActions(plugin: PluginPublicFormsV2Server) {
  const { app, forms, workflows } = plugin;

  const valuesOf = (ctx: Context): Record<string, unknown> => ctx.action.params.values ?? {};
  const updatedBy = (ctx: Context) => ({ updatedById: ctx.state.currentUser?.id ?? null });

  return {
    async list(ctx: Context, next: Next) {
      const requestedPage = Number(ctx.action.params.page);
      const requestedSize = Number(ctx.action.params.pageSize);
      const pageSize =
        Number.isSafeInteger(requestedSize) && requestedSize > 0
          ? Math.min(FORM_LIST_MAX_PAGE_SIZE, requestedSize)
          : FORM_LIST_PAGE_SIZE;
      const page =
        Number.isSafeInteger(requestedPage) && requestedPage > 0 && Number.isSafeInteger((requestedPage - 1) * pageSize)
          ? requestedPage
          : 1;
      const [rows, count] = await forms.repository.findAndCount({
        sort: ['-createdAt', '-id'],
        offset: (page - 1) * pageSize,
        limit: pageSize,
      });
      ctx.body = { rows: await Promise.all(rows.map((form) => forms.toAdmin(form))), count, page, pageSize };
      await next();
    },

    async get(ctx: Context, next: Next) {
      ctx.body = await forms.toAdmin(await forms.find(ctx.action.params.filterByTk));
      await next();
    },

    async create(ctx: Context, next: Next) {
      const { title, dataSource = 'main', collection } = valuesOf(ctx);
      if (typeof dataSource !== 'string' || typeof collection !== 'string') {
        throw new PublicFormV2Error('INVALID_REQUEST', 'A collection is required');
      }
      const name = toTitle(title);
      const target = forms.collection(dataSource, collection);
      const form = await app.db.sequelize.transaction(async (transaction) => {
        const created = await forms.repository.create({
          values: {
            title: name,
            dataSource,
            collection: target.name,
            secret: randomToken(),
            createdById: ctx.state.currentUser?.id ?? null,
            ...updatedBy(ctx),
          },
          transaction,
        });
        const key: string = created.get('key');
        const design = createDesign({
          key,
          success: ctx.t(SUCCESS_TEXT, { ns: NAMESPACE }),
          dataSource,
          collection: target.name,
        });
        await forms.designs.insertModel(design, { transaction });
        return created;
      });
      ctx.body = await forms.toAdmin(form);
      await next();
    },

    /** Names the form in the settings and in the browser of visitors. The form block has a title of its own. */
    async rename(ctx: Context, next: Next) {
      const form = await forms.find(ctx.action.params.filterByTk);
      await form.update({ title: toTitle(valuesOf(ctx).title), ...updatedBy(ctx) });
      ctx.body = await forms.toAdmin(form);
      await next();
    },

    async destroy(ctx: Context, next: Next) {
      const { filterByTk } = ctx.action.params;
      for (const key of Array.isArray(filterByTk) ? filterByTk : [filterByTk]) {
        const form = await forms.find(key);
        await app.db.sequelize.transaction(async (transaction) => {
          await form.destroy({ transaction });
          await forms.designs.remove(form.get('key'), { transaction });
        });
      }
      ctx.body = { ok: true };
      await next();
    },

    /** Publishes the configuration that was shown to the administrator, and nothing that changed since then. */
    async publish(ctx: Context, next: Next) {
      const form = await forms.find(ctx.action.params.filterByTk);
      const { revision, publishUsers, publishLinks } = valuesOf(ctx);
      const compiled = await forms.compile(form);
      const errors = compiled.issues.filter((issue) => issue.level === 'error');
      if (errors.length) {
        const text = errors.map(({ code, field }) => (field ? `${code} (${field})` : code)).join(', ');
        throw new PublicFormV2Error('INVALID_DEFINITION', `The form cannot be published: ${text}`);
      }
      if (revision !== (await forms.toAdmin(form)).revision) {
        throw new PublicFormV2Error('DRAFT_CHANGED', 'The configuration has changed. Check it again before publishing');
      }
      const { fields } = compiled.definition;
      if (
        flattenFields(fields).some(({ field }) => field.relation && isUsers(field.relation.target)) &&
        publishUsers !== true
      ) {
        throw new PublicFormV2Error('INVALID_DEFINITION', 'Publishing the nicknames of users must be confirmed');
      }
      if (fields.some((field) => field.relation?.foreignKey) && publishLinks !== true) {
        throw new PublicFormV2Error('INVALID_DEFINITION', 'Letting visitors take records must be confirmed');
      }
      const isFirst = !form.get('published');
      await form.update({
        published: snapshotOf(compiled),
        publishedVersion: Number(form.get('publishedVersion')) + 1,
        publishedAt: new Date(),
        ...(isFirst ? { enabled: true } : {}),
        ...updatedBy(ctx),
      });
      ctx.body = await forms.toAdmin(form);
      await next();
    },

    /** Takes effect at once, without publishing. Anything that narrows access also ends the current sessions. */
    async saveAccess(ctx: Context, next: Next) {
      const form = await forms.find(ctx.action.params.filterByTk);
      const input = valuesOf(ctx);
      const values: Record<string, unknown> = {};
      if (input.enabled !== undefined) {
        if (input.enabled && !(await forms.toAdmin(form)).published) {
          throw new PublicFormV2Error('INVALID_REQUEST', 'Publish the form before enabling it');
        }
        values.enabled = input.enabled === true;
      }
      if (input.password !== undefined) {
        values.password = input.password === null ? null : await toStoredPassword(input.password);
      }
      if (input.sessionMinutes !== undefined) {
        values.sessionMinutes = integer(input.sessionMinutes, 5, 1440, 'sessionMinutes');
      }
      if (input.ipHourlyLimit !== undefined) {
        values.ipHourlyLimit = integer(input.ipHourlyLimit, 1, 100_000, 'ipHourlyLimit');
      }
      if (input.formHourlyLimit !== undefined) {
        values.formHourlyLimit = integer(input.formHourlyLimit, 1, 1_000_000, 'formHourlyLimit');
      }
      if (values.enabled === false || values.password !== undefined || input.endSessions === true) {
        values.secret = randomToken();
      }
      await form.update({ ...values, ...updatedBy(ctx) });
      ctx.body = await forms.toAdmin(form);
      await next();
    },

    /** Everything the settings pages need to know about collections. */
    async targets(ctx: Context, next: Next) {
      const targets = [];
      // The lists of the data source settings: the main one can be sorted by hand, the others are sorted by name. The
      // order is read from the database, because what is kept in memory does not follow a change until a restart.
      const sorted: Model[] = await app.db.getRepository('collections').find({ fields: ['name'], sort: ['sort'] });
      const positions = new Map(sorted.map((item, index) => [item.get('name') as string, index]));
      for (const [key, dataSource] of app.dataSourceManager.dataSources) {
        const collections = sortBy(
          (dataSource.collectionManager.getCollections() as Collection[]).filter((collection) =>
            canReceiveSubmissions(collection, key),
          ),
          ({ name }) => (key === 'main' ? positions.get(name) ?? Infinity : name),
        );
        targets.push({
          key,
          title: String(dataSource.options?.displayName || key),
          collections: collections.map(({ name, options }) => ({ name, title: String(options.title || name) })),
        });
      }
      ctx.body = {
        targets,
        visitorIp: plugin.resolveIp(ctx.req.socket.remoteAddress, ctx.get('X-Forwarded-For')),
      };
      await next();
    },

    async fields(ctx: Context, next: Next) {
      const form = await forms.find(ctx.action.params.filterByTk);
      const dataSource: string = form.get('dataSource');
      const name: string = form.get('collection');
      const collection = forms.collection(dataSource, name);
      const available = describeFields(collection, dataSource);
      ctx.body = {
        fields: available,
        workflows: workflows.list(dataSource, name),
      };
      await next();
    },
  };
}
