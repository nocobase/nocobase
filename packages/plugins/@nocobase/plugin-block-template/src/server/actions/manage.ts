/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import type { UiSchemaRepository } from '@nocobase/plugin-ui-schema-storage';
import { uid } from '@nocobase/utils';
import _ from 'lodash';

interface TemplateSchema {
  'x-uid': string;
  properties?: Record<string, TemplateSchema>;
  [key: string]: unknown;
}

const layoutFields = ['configured', 'collection', 'dataSource', 'componentType', 'menuName'];

function emptyTemplate(isMobile: boolean): TemplateSchema {
  return {
    _isJSONSchemaObject: true,
    version: '2.0',
    type: 'void',
    'x-component': 'div',
    ...(isMobile
      ? {
          'x-component-props': {
            style: {
              padding: '10px',
              maxHeight: '100%',
              overflow: 'scroll',
            },
          },
        }
      : {}),
    properties: {
      blocks: {
        _isJSONSchemaObject: true,
        version: '2.0',
        type: 'void',
        'x-decorator': 'TemplateGridDecorator',
        'x-component': 'Grid',
        'x-initializer': isMobile ? 'mobile:addBlock' : 'page:addBlock',
        'x-uid': uid(),
        'x-async': false,
        'x-index': 1,
        properties: {},
      },
    },
    'x-uid': uid(),
    'x-async': true,
    'x-index': 1,
  };
}

function renewSchemaIds(schema: TemplateSchema) {
  if (schema['x-component'] === 'CustomRequestAction') {
    schema['x-custom-request-id'] ||= schema['x-uid'];
  }
  schema['x-uid'] = uid();
  Object.values(schema.properties || {}).forEach(renewSchemaIds);
}

export async function createTemplate(ctx: Context, next: Next) {
  const { values, filterByTk } = ctx.action.params;
  const duplicate = ctx.action.actionName === 'duplicate';
  const templates = ctx.db.getRepository('blockTemplates');
  const schemas = ctx.db.getRepository<UiSchemaRepository>('uiSchemas');
  ctx.body = await ctx.db.sequelize.transaction(async (transaction) => {
    let attributes: Record<string, unknown> = _.pick(values, ['key', 'title', 'type', 'description']);
    let schema: TemplateSchema;
    if (duplicate) {
      ctx.assert(typeof filterByTk === 'string' && filterByTk.length, 400);
      const source = await templates.findOne({ filterByTk, transaction });
      ctx.assert(source?.get('uid'), 404);
      schema = await schemas.getJsonSchema(source.get('uid') as string, { includeAsyncNode: true, transaction });
      ctx.assert(schema?.['x-uid'], 404);
      renewSchemaIds(schema);
      attributes = {
        ..._.pick(source.toJSON(), [...layoutFields, 'description', 'type']),
        title: values.title,
        key: `t_${uid()}`,
      };
    } else if (values.uid) {
      // Older clients with interface configuration permission insert their own schema.
      return templates.create({
        values: _.pick(values, ['key', 'title', 'type', 'description', 'uid', ...layoutFields]),
        transaction,
      });
    } else {
      schema = emptyTemplate(values.type === 'Mobile');
    }
    const template = await templates.create({ values: { ...attributes, uid: schema['x-uid'] }, transaction });
    await schemas.insert(
      {
        name: template.get('key'),
        type: 'void',
        'x-uid': `template-${schema['x-uid']}`,
        _isJSONSchemaObject: true,
        properties: { template: schema },
      },
      { transaction },
    );
    return template;
  });
  await next();
}

export async function updateTemplate(ctx: Context, next: Next) {
  const { values, filterByTk } = ctx.action.params;
  ctx.assert(typeof filterByTk === 'string' && filterByTk.length, 400);
  const fields = ctx.action.actionName === 'configure' ? layoutFields : ['title', 'description'];
  ctx.body = await ctx.db.getRepository('blockTemplates').update({ filterByTk, values: _.pick(values, fields) });
  await next();
}

export async function listConfigured(ctx: Context, next: Next) {
  ctx.body = await ctx.db.getRepository('blockTemplates').find({
    filter: { configured: true, type: ctx.action.params.type === 'Mobile' ? 'Mobile' : { $ne: 'Mobile' } },
  });
  await next();
}
