/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { once } from 'node:events';
import { createServer } from 'node:http';
import { createMockServer, type MockServer } from '@nocobase/test';
import type { FlowModelRepository } from '@nocobase/plugin-flow-engine';
import { MODELS, PUBLIC_SETTINGS, SESSION_HEADER } from '../../common/constants';

export type Agent = ReturnType<MockServer['agent']>;

export async function createApp(plugins: string[] = []) {
  const app = await createMockServer({
    acl: true,
    registerActions: true,
    plugins: [
      'flow-engine',
      'field-sort',
      'file-manager',
      'users',
      'auth',
      'acl',
      'data-source-manager',
      'data-source-main',
      'error-handler',
      'ui-schema-storage',
      'system-settings',
      'workflow',
      'workflow-action-trigger',
      'workflow-request-interceptor',
      'map',
      'public-forms-v2',
      ...plugins,
    ],
  });
  // Keep one loopback listener per test app. Each agent still has its own headers and cookies.
  const server = createServer(app.callback());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  app.once(
    'beforeDestroy',
    () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );
  const agent = app.agent.bind(app);
  app.agent = (callback = server) => agent(callback);

  const root = await app.db.getRepository('users').findOne({ filter: { 'roles.name': 'root' } });
  const admin = await app.agent().login(root);

  const text = (name: string, title = name) => ({
    name,
    type: 'string',
    interface: 'input',
    uiSchema: { title, 'x-component': 'Input' },
  });
  const relation = (name: string, target: string, foreignKey: string) => ({
    name,
    type: 'belongsTo',
    interface: 'm2o',
    target,
    foreignKey,
    targetKey: 'id',
    uiSchema: { title: name, 'x-component': 'AssociationField' },
  });
  const collection = (values: object) => admin.resource('collections').create({ values });

  await collection({
    name: 'lookup',
    title: 'Lookup',
    createdBy: true,
    fields: [
      text('name'),
      text('secret'),
      text('ssn'),
      { name: 'active', type: 'boolean', interface: 'checkbox', uiSchema: { title: 'active' } },
    ],
  });
  await collection({ name: 'other_files', title: 'Other files', template: 'file', fields: [] });
  await collection({
    name: 'tickets',
    title: 'Tickets',
    createdBy: true,
    updatedBy: true,
    fields: [
      text('title', 'Title'),
      text('note'),
      { name: 'approved', type: 'boolean', interface: 'checkbox', uiSchema: { title: 'approved' } },
      {
        name: 'level',
        type: 'string',
        interface: 'select',
        uiSchema: {
          title: 'level',
          enum: [
            { value: 'low', label: 'Low' },
            { value: 'high', label: 'High' },
          ],
        },
      },
      { name: 'amount', type: 'bigInt', interface: 'integer', uiSchema: { title: 'amount' } },
      { name: 'body', type: 'text', interface: 'richText', uiSchema: { title: 'body' } },
      relation('assignee', 'users', 'assignee_id'),
      relation('employee', 'lookup', 'employee_id'),
      {
        name: 'tags',
        type: 'belongsToMany',
        interface: 'm2m',
        target: 'lookup',
        through: 'tickets_tags',
        foreignKey: 'ticket_id',
        otherKey: 'lookup_id',
        targetKey: 'id',
        uiSchema: { title: 'tags' },
      },
      {
        name: 'files',
        type: 'belongsToMany',
        interface: 'attachment',
        target: 'attachments',
        through: 'tickets_files',
        foreignKey: 'ticket_id',
        otherKey: 'file_id',
        targetKey: 'id',
        uiSchema: { title: 'files', 'x-component-props': { multiple: true } },
      },
    ],
  });
  return { app, admin };
}

const COMPONENTS: Record<string, string> = {
  approved: 'CheckboxFieldModel',
  level: 'SelectFieldModel',
  amount: 'NumberFieldModel',
  assignee: 'RecordSelectFieldModel',
  employee: 'RecordSelectFieldModel',
  tags: 'RecordSelectFieldModel',
  files: 'UploadFieldModel',
  createdBy: 'RecordSelectFieldModel',
};

type Params = Record<string, unknown>;
type StepParams = Record<string, Params>;
export type TestField = {
  name: string;
  label?: string;
  required?: boolean;
  options?: string[];
  files?: Params;
  /** Settings of the select component. */
  select?: Params;
  use?: string;
  item?: StepParams;
  component?: StepParams;
  /** The fields of a sub-form or the columns of a sub-table. */
  inner?: (TestField & { itemUse?: string })[];
  rows?: number;
};

type Item = { uid: string; use: string; stepParams: object; subModels: object };

/** The model that the field menu of the designer adds. */
export function createItem(
  { name, label, required, options, files, select, use, item, component, inner, rows }: TestField,
  itemUse: string = MODELS.item,
): Item {
  const init = { dataSourceKey: 'main', collectionName: 'tickets', fieldPath: name };
  const isColumn = itemUse === MODELS.column;
  const isTable = use === MODELS.subTable;
  const children = inner?.map((field) => createItem(field, field.itemUse ?? (isTable ? MODELS.column : MODELS.item)));
  const subModels = isTable ? { columns: children } : { grid: { use: MODELS.grid, subModels: { items: children } } };
  const titleField = COMPONENTS[name] === 'RecordSelectFieldModel' ? { fieldNames: { label: 'name' } } : {};
  return {
    uid: `item_${name.replace(/\W/g, '_')}_${Math.random().toString(36).slice(2)}`,
    use: itemUse,
    stepParams: {
      fieldSettings: { init },
      [isColumn ? 'subTableColumnSettings' : 'editItemSettings']: {
        ...(label ? { [isColumn ? 'title' : 'label']: { [isColumn ? 'title' : 'label']: label } } : {}),
        ...(required ? { required: { required } } : {}),
      },
      [PUBLIC_SETTINGS]: {
        ...(options ? { options: { options } } : {}),
        ...(files ? { files } : {}),
        ...(rows ? { rows: { maxRows: rows } } : {}),
      },
      ...item,
    },
    subModels: {
      field: {
        use: use ?? COMPONENTS[name] ?? 'InputFieldModel',
        stepParams: {
          selectSettings: {
            ...titleField,
            ...(name === 'assignee' ? { fieldNames: { label: 'nickname' } } : {}),
            ...select,
          },
          ...component,
        },
        ...(inner ? { subModels } : {}),
      },
    },
  };
}

type Design = { items: object[]; grid?: StepParams; submit?: StepParams; form?: StepParams; success?: string };

/** Replaces the configuration of a form, like an administrator who edits its blocks. */
export async function configure(app: MockServer, key: string, design: Design, collection = 'tickets') {
  const repository = app.db.getRepository('flowModels') as unknown as FlowModelRepository;
  await repository.remove(key);
  await repository.insertModel({
    uid: key,
    use: MODELS.design,
    subModels: {
      form: {
        use: MODELS.form,
        stepParams: {
          resourceSettings: { init: { dataSourceKey: 'main', collectionName: collection } },
          cardSettings: { titleDescription: { title: 'Form' } },
          ...design.form,
        },
        subModels: {
          grid: { use: MODELS.grid, stepParams: design.grid ?? {}, subModels: { items: design.items } },
          actions: [{ use: MODELS.submit, stepParams: design.submit ?? {} }],
        },
      },
      success: {
        use: MODELS.success,
        stepParams: { markdownBlockSettings: { editMarkdown: { content: design.success ?? 'Thank you' } } },
      },
    },
  });
}

export async function createForm(admin: Agent, collection = 'tickets'): Promise<string> {
  const values = { title: 'Form', collection, dataSource: 'main' };
  return (await admin.resource('publicFormsV2').create({ values })).body.data.key;
}

export async function publish(admin: Agent, key: string) {
  const { revision } = (await admin.get(`/publicFormsV2:get/${key}`)).body.data;
  return admin.post(`/publicFormsV2:publish/${key}`).send({ revision, publishUsers: true, publishLinks: true });
}

/** Creates and publishes a form, and returns its key. */
export async function publishForm(
  app: MockServer,
  admin: Agent,
  fields: TestField[],
  extra: Partial<Design> = {},
  collection = 'tickets',
) {
  const key = await createForm(admin, collection);
  await configure(app, key, { items: fields.map((field) => createItem(field)), ...extra }, collection);
  const response = await publish(admin, key);
  if (response.status !== 200) {
    throw new Error(JSON.stringify(response.body));
  }
  return key;
}

export class Visitor {
  session = '';
  version = 1;

  constructor(
    private readonly app: MockServer,
    readonly key: string,
  ) {}

  async open() {
    const response = await this.app.agent().get(`/publicFormsV2Access:open/${this.key}`);
    this.session = response.body.data?.session ?? '';
    this.version = response.body.data?.form?.version ?? 1;
    return response;
  }

  /** Sends any request with the session of this visitor, including ones a form never makes. */
  request(method: 'get' | 'post', url: string) {
    return this.app.agent()[method](url).set(SESSION_HEADER, this.session).set('X-Form-Token', this.session);
  }

  submit(values: object, query = '') {
    return this.request('post', `/publicFormsV2Access:submit/${this.key}${query}`).send({
      version: this.version,
      values,
    });
  }

  options(field: string, query = '') {
    return this.request('get', `/publicFormsV2Access:options/${this.key}?field=${field}${query}`);
  }

  upload(field: string, content: Buffer, name: string) {
    return this.request('post', `/publicFormsV2Access:upload/${this.key}?field=${field}`).attach('file', content, name);
  }
}

export async function visit(app: MockServer, key: string) {
  const visitor = new Visitor(app, key);
  await visitor.open();
  return visitor;
}

export const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('image content'),
]);
