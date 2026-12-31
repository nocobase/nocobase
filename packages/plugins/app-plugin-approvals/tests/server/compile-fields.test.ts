import {
  canUpload,
  collectAttachments,
} from '../../server/documents/attachments.js';
import { checkApprovalPackage } from '../../server/definitions/check.js';
import type {
  AuthorizationContext,
  DatabaseAuthorizationConditions,
} from '@nocobase/app-plugin-authorization';
import type { DatabaseManager } from '@nocobase/db';
import {
  importCollectionFields,
  listImportCollections,
  mapImportCollection,
} from '../../server/definitions/import-fields.js';
import { approvalEnv } from '../../server/code/compile.js';
import {
  compileField,
  compileFieldModel,
  type DocumentField,
} from '../../shared/definition/field-model.js';
import { valueValidator } from '../../server/definitions/model-validation.js';
import { describe, expect, it } from 'vitest';

import { compileVersion } from '../../server/compiler/compile.js';
import { approvalPackage } from '../fixtures/approval-package.js';

describe('fields of a compiled version', () => {
  it('D21: never exposes an undeclared field in a compiled step', () => {
    const pkg = approvalPackage({
      'model.json': {
        fields: [
          { name: 'title', type: 'string' },
          { name: 'total', type: 'decimal' },
          { name: 'note', type: 'string' },
        ],
      },
    });
    const model = compileVersion({
      id: '1',
      key: pkg.key,
      hash: 'h',
      envHash: 'e',
      files: Object.fromEntries(pkg.files),
      env: {},
    });
    expect([...model.columnFields('fin')]).toEqual([
      ['title', 'read'],
      ['total', 'read'],
      ['note', 'edit'],
    ]);
  });
});

it('compiles hybrid relation keys, snapshot fields and editable columns into hook values', () => {
  const model = compileFieldModel({
    fields: [
      {
        name: 'customer',
        type: 'belongsTo',
        target: 'customers',
        targetKey: 'code',
        snapshot: [{ name: 'phone', type: 'string' }],
        fields: [
          { name: 'newPhone', type: 'string', from: 'phone', nullable: false },
        ],
      },
    ],
  });
  const check = valueValidator(model);
  expect(
    check({ customer: { code: 'C-1', phone: 'old', newPhone: 'new' } }),
  ).toBe(true);
  expect(check({ customer: { code: 'C-1', phone: 'old' } })).toBe(false);
  const env = approvalEnv({ model, nodeKeys: [] });
  expect(env).toContain('"newPhone": string');
  expect(env).toContain('"phone": string | null');
});

it('requires a key for an existing selection and validates snapshot inputs on added rows', () => {
  const model = compileFieldModel({
    fields: [
      {
        name: 'customer',
        type: 'belongsTo',
        target: 'customers',
        targetKey: 'code',
      },
      {
        name: 'items',
        type: 'hasMany',
        target: 'lines',
        targetKey: 'code',
        snapshot: [
          {
            name: 'quantity',
            type: 'integer',
            nullable: false,
            validation: { minimum: 1 },
          },
        ],
        validation: { minItems: 1 },
      },
    ],
  });
  const validate = valueValidator(model);
  expect(
    validate({
      customer: { code: 'customer' },
      items: [
        { code: 'existing', quantity: 0 },
        { __rowId: 'new', quantity: 1 },
      ],
    }),
  ).toBe(true);
  expect(validate({ customer: {} })).toBe(false);
  expect(validate({ items: [{ __rowId: 'new', quantity: 0 }] })).toBe(false);
  expect(validate({ items: [{ __rowId: 'new' }] })).toBe(false);
  expect(
    validate({ items: [{ code: 'existing', quantity: 1, __removed: true }] }),
  ).toBe(false);
  expect(approvalEnv({ model, nodeKeys: [] })).toMatch(
    /\{[^}]*readonly "__rowId": string;[^}]*readonly "quantity": number;[^}]*readonly "code"\?: never;[^}]*\}/,
  );
});

const values: readonly [Omit<DocumentField, 'name'>, unknown, unknown][] = [
  [{ type: 'string', interface: 'text', length: 2 }, 'ok', 'long'],
  [{ type: 'text', interface: 'textarea' }, 'one\ntwo', 42],
  [{ type: 'string', interface: 'phone' }, '+44 20 1234 5678', 'phone'],
  [{ type: 'string', interface: 'email' }, 'test@example.com', 'test'],
  [{ type: 'string', interface: 'url' }, 'https://example.com/', 'example'],
  [{ type: 'integer', interface: 'integer' }, 7, 3.4],
  [
    { type: 'decimal', interface: 'decimal', precision: 4, scale: 2 },
    99.99,
    100,
  ],
  [
    { type: 'decimal', interface: 'money', scale: 2, ui: { currency: 'USD' } },
    2.45,
    2.456,
  ],
  [{ type: 'decimal', interface: 'percent' }, 0.25, 25],
  [{ type: 'enum', interface: 'select', values: ['paid'] }, 'paid', 'unpaid'],
  [
    { type: 'json', interface: 'multiSelect', values: ['paid', 'open'] },
    ['paid', 'open'],
    ['paid', 'paid'],
  ],
  [{ type: 'boolean', interface: 'boolean' }, false, 'false'],
  [{ type: 'date', interface: 'date' }, '2026-02-28', '2026-02-30'],
  [
    { type: 'datetimeTz', interface: 'datetime' },
    '2026-02-28T13:00:00+01:00',
    '2026-02-28T13:00:00',
  ],
  [{ type: 'time', interface: 'time' }, '13:45', '25:30'],
  [
    { type: 'belongsTo', interface: 'user', target: 'users' },
    { id: 'u', nickname: 'User' },
    { id: 'u' },
  ],
  [
    {
      type: 'belongsTo',
      interface: 'record',
      target: 'customer',
      targetKey: 'code',
      snapshot: [{ name: 'name', type: 'string' }],
    },
    { code: 'c', name: 'Customer' },
    { code: 'c' },
  ],
  [
    { type: 'hasMany', interface: 'subtable', fields: [] },
    [{ id: '00000000-0000-0000-0000-000000000001' }],
    [{}],
  ],
  [
    { type: 'hasMany', interface: 'file', target: 'files' },
    [{ fileId: 'f', filename: 'file', mimeType: 'text/plain', size: 20 }],
    { fileId: 'f' },
  ],
  [
    { type: 'json', interface: 'json', nullable: false },
    { foo: ['bar'] },
    null,
  ],
];

it.each(values)('validates the values of %j', (field, valid, invalid) => {
  const validate = valueValidator(compileField({ name: 'field', ...field }));
  expect({ valid: validate(valid), errors: validate.errors }).toEqual({
    valid: true,
    errors: null,
  });
  expect(validate(invalid)).toBe(false);
});

it('generates hook types from snapshot columns and stable detail row IDs', () => {
  const model = compileFieldModel({
    fields: [
      {
        name: 'customer',
        type: 'belongsTo',
        target: 'customers',
        targetKey: 'code',
        snapshot: [{ name: 'name', type: 'string', nullable: false }],
      },
      {
        name: 'items',
        type: 'hasMany',
        fields: [{ name: 'price', type: 'decimal', nullable: false }],
      },
    ],
  });
  const env = approvalEnv({ model, nodeKeys: [] });
  expect(env).toContain(
    'readonly "customer"?: { readonly "code": string | number; readonly "name": string; } | null;',
  );
  expect(env).toContain(
    'ReadonlyArray<{ readonly "id": string; readonly "price": number; }>',
  );
});

describe('required fields at start', () => {
  it.each(['hide', 'read', 'edit', 'req', undefined] as const)(
    'locates an unavailable required field with start access %s',
    (start) => {
      const pkg = approvalPackage({
        'model.json': {
          fields: [
            { name: 'title', type: 'string' },
            { name: 'note', type: 'string', nullable: false },
            {
              name: 'total',
              type: 'decimal',
              nullable: false,
              defaultValue: 0,
            },
          ],
        },
        'permissions.json': {
          fields: {
            title: { start: 'req', fin: 'read' },
            note: { start, fin: 'edit' },
            total: { start: 'read', fin: 'read' },
          },
        },
      });
      const problems = checkApprovalPackage(pkg).filter(
        ({ file }) => file === 'model.json',
      );
      if (start === 'edit' || start === 'req') expect(problems).toEqual([]);
      else
        expect(problems).toEqual([
          expect.objectContaining({
            code: 'MODEL_INVALID',
            path: '/fields/1/nullable',
            message: expect.stringContaining('"note"'),
          }),
        ]);
    },
  );

  it('checks a people actor default against the relation constraints', () => {
    const pkg = approvalPackage({
      'model.json': {
        fields: [
          {
            name: 'owners',
            type: 'hasMany',
            target: 'users',
            nullable: false,
            defaultValue: '{{actor.id}}',
            validation: { minItems: 2 },
          },
        ],
      },
    });
    expect(checkApprovalPackage(pkg)).toContainEqual(
      expect.objectContaining({
        file: 'model.json',
        path: '/fields/0/defaultValue',
        level: 'error',
      }),
    );
  });
});

function modelProblems(fields: readonly DocumentField[]) {
  return checkApprovalPackage(
    approvalPackage({ 'model.json': { fields } }),
  ).filter(({ file }) => file === 'model.json');
}

it('keeps the existing-selection and new-data modes distinct for business to-one fields', () => {
  expect(
    modelProblems([
      { name: 'newCustomer', type: 'belongsTo', fields: [] },
      {
        name: 'customer',
        type: 'hasOne',
        target: 'customers',
        targetKey: 'code',
      },
    ]),
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ path: '/fields/0/type', level: 'error' }),
      expect.objectContaining({ path: '/fields/1/type', level: 'error' }),
    ]),
  );
  expect(
    modelProblems([
      { name: 'newCustomer', type: 'hasOne', fields: [] },
      {
        name: 'customer',
        type: 'belongsTo',
        target: 'customers',
        targetKey: 'code',
      },
    ]),
  ).toEqual([]);
});

describe('field definition constraints', () => {
  it.each([
    [
      {
        type: 'decimal',
        interface: 'money',
        validation: { minimum: 100, maximum: 10 },
      },
      'maximum',
    ],
    [{ type: 'integer', validation: { minLength: 3 } }, 'minLength'],
    [{ type: 'text', validation: { minimum: 1 } }, 'minimum'],
    [{ type: 'date', validation: { pattern: '^2026' } }, 'pattern'],
    [
      { type: 'enum', values: ['ready'], validation: { minLength: 1 } },
      'minLength',
    ],
    [{ type: 'json', validation: { minItems: 1 } }, 'minItems'],
    [
      { type: 'belongsTo', target: 'users', validation: { minItems: 1 } },
      'minItems',
    ],
    [
      { type: 'hasMany', target: 'files', validation: { maxLength: 10 } },
      'maxLength',
    ],
    [
      { type: 'string', validation: { minLength: 3, maxLength: 2 } },
      'maxLength',
    ],
    [
      {
        type: 'json',
        interface: 'multiSelect',
        values: ['ready'],
        validation: { minItems: 2, maxItems: 1 },
      },
      'maxItems',
    ],
    [{ type: 'char', length: 2, validation: { minLength: 3 } }, 'minLength'],
    [{ type: 'string', length: 2, validation: { maxLength: 3 } }, 'maxLength'],
    [
      { type: 'decimal', interface: 'percent', validation: { minimum: 1.01 } },
      'minimum',
    ],
    [
      { type: 'decimal', interface: 'percent', validation: { maximum: -0.01 } },
      'maximum',
    ],
    [
      {
        type: 'decimal',
        precision: 2,
        scale: 1,
        validation: { minimum: 9.91 },
      },
      'minimum',
    ],
    [
      {
        type: 'decimal',
        interface: 'money',
        precision: 2,
        scale: 1,
        validation: { maximum: -9.91 },
      },
      'maximum',
    ],
    [
      {
        type: 'decimal',
        scale: 2,
        validation: { minimum: -0.029, maximum: -0.021 },
      },
      'maximum',
    ],
    [
      { type: 'decimal', precision: 2, validation: { minimum: 100 } },
      'minimum',
    ],
  ] satisfies readonly [Omit<DocumentField, 'name'>, string][])(
    'points to the invalid constraint in %j',
    (field, key) => {
      expect(modelProblems([{ name: 'field', ...field }])).toEqual([
        expect.objectContaining({
          code: 'MODEL_INVALID',
          path: `/fields/0/validation/${key}`,
        }),
      ]);
    },
  );

  it('locates a malformed regular expression within a detail row', () => {
    expect(
      modelProblems([
        {
          name: 'items',
          type: 'hasMany',
          fields: [
            { name: 'memo', type: 'text', validation: { pattern: '[' } },
          ],
        },
      ]),
    ).toEqual([
      expect.objectContaining({
        code: 'MODEL_INVALID',
        path: '/fields/0/fields/0/validation/pattern',
      }),
    ]);
  });

  it('accepts overlapping ranges and validates defaults at their boundaries', () => {
    const fields = [
      {
        name: 'percent',
        type: 'decimal',
        interface: 'percent',
        defaultValue: 1,
        validation: { minimum: 1, maximum: 2 },
      },
      {
        name: 'charge',
        type: 'decimal',
        interface: 'money',
        precision: 3,
        scale: 2,
        defaultValue: '9.99',
        validation: { minimum: 9.99 },
      },
      {
        name: 'code',
        type: 'string',
        length: 3,
        defaultValue: 'ABC',
        validation: { minLength: 3, maxLength: 3, pattern: '^[A-Z]+$' },
      },
      {
        name: 'tags',
        type: 'json',
        interface: 'multiSelect',
        values: ['ready'],
        defaultValue: ['ready'],
        validation: { minItems: 1, maxItems: 1 },
      },
      {
        name: 'large',
        type: 'bigInt',
        defaultValue: '9007199254740993',
        validation: { minimum: 9007199254740992 },
      },
    ] satisfies DocumentField[];
    expect(modelProblems(fields)).toEqual([]);
    expect(
      modelProblems(
        fields.map((field, index) => ({
          ...field,
          defaultValue: [2, '9.98', 'abc', [], '9007199254740991'][index],
        })),
      ),
    ).toEqual(
      fields.map((_, index) =>
        expect.objectContaining({
          code: 'MODEL_INVALID',
          path: `/fields/${index}/defaultValue`,
        }),
      ),
    );
  });
});

it('accepts exact decimal strings within their configured precision and scale', () => {
  const validate = valueValidator(
    compileField({
      name: 'amount',
      type: 'decimal',
      interface: 'money',
      precision: 20,
      scale: 2,
    }),
  );
  expect(validate('999999999999999999.99')).toBe(true);
  expect(validate('1000000000000000000.00')).toBe(false);
  expect(validate('1.001')).toBe(false);
  expect(validate('1e3')).toBe(false);
  expect(validate(1234.5)).toBe(true);
  const bounded = valueValidator(
    compileField({
      name: 'amount',
      type: 'decimal',
      validation: { minimum: -1, maximum: 1 },
    }),
  );
  expect(bounded('-1.0')).toBe(true);
  expect(bounded('1.0000000000000000001')).toBe(false);
  expect(bounded('-1.0000000000000000001')).toBe(false);
});

describe('business collection field mapping', () => {
  it('distinguishes physical keys, inverse relations and file-shaped collections', async () => {
    const schema = await mapImportCollection(
      {
        name: 'orders',
        fields: [
          { name: 'buyer_id', type: 'integer' },
          {
            name: 'lines',
            type: 'hasMany',
            target: 'items',
            foreignKey: 'orderId',
          },
          { name: 'receipt', type: 'belongsTo', target: 'receipts' },
          { name: 'hidden', type: 'belongsTo', target: 'missing' },
        ],
        constraints: [
          {
            type: 'foreignKey',
            fields: ['buyer_id'],
            references: { collection: 'items', fields: ['id'] },
          },
        ],
      },
      'en-US',
      async (name) =>
        name === 'items'
          ? {
              fields: [
                { name: 'id', type: 'integer', primaryKey: true },
                { name: 'orderId', type: 'integer', nullable: false },
              ],
            }
          : undefined,
      async (name) =>
        name === 'receipts'
          ? {
              fields: [
                'id',
                'disk',
                'key',
                'filename',
                'ext',
                'mimeType',
                'size',
                'createdAt',
                'updatedAt',
              ].map((name) => ({ name, type: 'string' as const })),
            }
          : undefined,
    );
    expect(schema.model.fields).toEqual([
      {
        name: 'buyerId',
        type: 'belongsTo',
        interface: 'record',
        target: 'items',
        targetKey: 'id',
        source: { collection: 'orders', column: 'buyer_id', target: 'items' },
      },
      {
        name: 'lines',
        type: 'hasMany',
        interface: 'subtable',
        target: 'items',
        targetKey: 'id',
        snapshot: [{ name: 'orderId', type: 'integer', nullable: false }],
        source: { collection: 'orders', column: 'lines', target: 'items' },
      },
      {
        name: 'receipt',
        type: 'belongsTo',
        interface: 'file',
        target: 'files',
        source: { collection: 'orders', column: 'receipt', target: 'receipts' },
      },
    ]);
    expect(schema.targets.map(({ collection }) => collection)).toEqual([
      'items',
    ]);
    expect(schema.sourceFields).toEqual({
      buyerId: { name: 'buyer_id', type: 'integer', basis: 'foreignKey' },
      lines: { name: 'lines', type: 'hasMany', basis: 'schema' },
      receipt: { name: 'receipt', type: 'belongsTo', basis: 'schema' },
    });
    expect(schema.notices.map(({ code }) => code)).toEqual([
      'confirmSnapshot',
      'renamed',
      'confirmSnapshot',
      'unavailableTarget',
    ]);
  });

  it('reserves normalized names only for imported columns', async () => {
    const schema = await mapImportCollection(
      {
        fields: [
          { name: 'item_code', type: 'blob' },
          { name: 'itemCode', type: 'string', length: 10, nullable: false },
          { name: 'item-code', type: 'boolean', defaultValue: false },
        ],
      },
      'en-US',
      async () => undefined,
    );
    expect(schema.model.fields).toEqual([
      {
        name: 'itemCode',
        type: 'string',
        interface: 'text',
        length: 10,
        nullable: false,
      },
      {
        name: 'itemCode2',
        type: 'boolean',
        interface: 'boolean',
        defaultValue: false,
      },
    ]);
    expect(schema.notices.map(({ code }) => code)).toEqual([
      'useFile',
      'renamed',
    ]);
  });

  it('lists and reads permitted and conditionally permitted business tables', async () => {
    const names = [
      'permitted',
      'conditional',
      'denied',
      'files',
      'users',
      'session',
    ];
    const database = {
      collections: () => ({
        list: async () => ({ items: names.map((name) => ({ name })) }),
        get: async (name: string) => ({
          name,
          fields: [
            { name: 'publicName', type: 'string' },
            { name: 'privateNote', type: 'string' },
          ],
        }),
      }),
    } as unknown as DatabaseManager;
    const authorization = {
      authorize: async ({ resource }: { resource: { id: string } }) => {
        const collection = resource.id;
        if (collection === 'conditional') {
          const conditions: DatabaseAuthorizationConditions = {
            type: 'database',
            collection,
            action: 'read',
            fields: ['publicName'],
            scope: true,
          };
          return { effect: 'conditional', conditions };
        }
        return { effect: collection === 'denied' ? 'deny' : 'permit' };
      },
    } as unknown as AuthorizationContext;
    expect(await listImportCollections(database, authorization)).toEqual([
      { collection: 'conditional' },
      { collection: 'permitted' },
    ]);
    for (const [collection, names] of [
      ['permitted', ['publicName', 'privateNote']],
      ['conditional', ['publicName']],
    ] as const) {
      const imported = await importCollectionFields(
        database,
        { collection },
        'en-US',
        authorization,
      );
      expect(imported.columns.map(({ name }) => name)).toEqual(names);
    }
  });

  it('keeps relation cardinalities, precision, options, defaults, and generated names', async () => {
    const schema = await mapImportCollection(
      {
        name: 'orders',
        fields: [
          { name: 'order_id', type: 'increments', primaryKey: true },
          {
            name: 'line_amount',
            type: 'decimal',
            precision: 12,
            scale: 3,
            nullable: false,
            defaultValue: 0,
          },
          {
            name: 'shipping_state',
            type: 'enum',
            values: ['waiting', 'shipped'],
            title: 'Shipping state',
          },
          { name: 'owner_id', type: 'integer' },
          {
            name: 'owner',
            type: 'belongsTo',
            target: 'users',
            foreignKey: 'owner_id',
          },
          { name: 'customer', type: 'hasOne', target: 'contacts' },
          {
            name: 'sales',
            type: 'hasMany',
            target: 'contacts',
            targetKey: 'uniqueCode',
            foreignKey: 'order_id',
          },
          { name: 'followers', type: 'belongsToMany', target: 'contacts' },
          { name: 'photo', type: 'blob' },
          { name: 'geo', type: 'native', nullable: false },
          { name: 'score', type: 'double' },
          { name: '3-points', type: 'smallInt' },
          { name: 'received_at', type: 'datetime' },
          { name: 'written_at', type: 'timestamp' },
          {
            name: 'inline',
            type: 'string',
            defaultValue: { sql: 'CURRENT_USER' },
          },
        ],
      },
      'en-US',
      async () => ({
        kind: 'view',
        fields: [
          { name: 'uniqueCode', type: 'string' },
          { name: 'name', type: 'string' },
        ],
      }),
    );
    expect(schema.targetKey).toBe('order_id');
    expect(schema.model.fields).toEqual([
      {
        name: 'lineAmount',
        source: { collection: 'orders', column: 'line_amount' },
        type: 'decimal',
        interface: 'money',
        precision: 12,
        scale: 3,
        defaultValue: 0,
      },
      {
        name: 'shippingState',
        source: { collection: 'orders', column: 'shipping_state' },
        type: 'enum',
        interface: 'select',
        values: ['waiting', 'shipped'],
      },
      {
        name: 'owner',
        type: 'belongsTo',
        interface: 'user',
        target: 'users',
        source: { collection: 'orders', column: 'owner', target: 'users' },
      },
      {
        name: 'customer',
        source: {
          collection: 'orders',
          column: 'customer',
          target: 'contacts',
        },
        type: 'hasOne',
        interface: 'record',
        target: 'contacts',
      },
      {
        name: 'sales',
        source: {
          collection: 'orders',
          column: 'sales',
          target: 'contacts',
        },
        type: 'hasMany',
        interface: 'subtable',
        target: 'contacts',
        targetKey: 'uniqueCode',
      },
      {
        name: 'followers',
        source: {
          collection: 'orders',
          column: 'followers',
          target: 'contacts',
        },
        type: 'belongsToMany',
        interface: 'subtable',
        target: 'contacts',
      },
      {
        name: 'geo',
        source: { collection: 'orders', column: 'geo' },
        type: 'text',
        interface: 'textarea',
        readOnly: true,
      },
      {
        name: 'score',
        source: { collection: 'orders', column: 'score' },
        type: 'double',
        interface: 'decimal',
      },
      {
        name: 'field3Points',
        source: { collection: 'orders', column: '3-points' },
        type: 'smallInt',
        interface: 'integer',
      },
      {
        name: 'receivedAt',
        source: { collection: 'orders', column: 'received_at' },
        type: 'datetime',
        interface: 'datetime',
      },
      {
        name: 'writtenAt',
        source: { collection: 'orders', column: 'written_at' },
        type: 'timestamp',
        interface: 'datetime',
      },
      {
        name: 'inline',
        source: { collection: 'orders', column: 'inline' },
        type: 'string',
        interface: 'text',
      },
    ]);
    expect(schema.messages['field.shippingState']).toBe('Shipping state');
    expect(schema.targets).toEqual([
      {
        collection: 'contacts',
        keys: ['uniqueCode', 'name'],
        columns: [
          { name: 'uniqueCode', type: 'string' },
          { name: 'name', type: 'string' },
        ],
      },
    ]);
    expect(schema.notices).toEqual(
      expect.arrayContaining([
        { column: 'inline', field: 'inline', code: 'defaultOmitted' },
        expect.objectContaining({
          column: 'photo',
          field: 'photo',
          code: 'useFile',
          storageType: 'blob',
        }),
        {
          column: 'shipping_state',
          field: 'shippingState',
          code: 'optionLabels',
        },
        { column: 'line_amount', field: 'lineAmount', code: 'nameInferred' },
        { column: 'geo', field: 'geo', code: 'nativeReadOnly' },
        { column: 'customer', field: 'customer', code: 'chooseKey' },
        { column: 'sales', field: 'sales', code: 'confirmSnapshot' },
      ]),
    );
  });

  it('identifies views without primary keys and refuses composite relation keys', async () => {
    const schema = await mapImportCollection(
      {
        kind: 'view',
        fields: [
          { name: 'left_key', type: 'integer' },
          { name: 'right_key', type: 'integer' },
          { name: 'order', type: 'belongsTo', target: 'orders' },
        ],
      },
      'en-US',
      async () => ({
        fields: [
          { name: 'left', type: 'integer' },
          { name: 'right', type: 'integer' },
        ],
        constraints: [{ type: 'primary', fields: ['left', 'right'] }],
      }),
    );
    expect(schema.keys).toEqual(['left_key', 'right_key']);
    expect(schema.targetKey).toBeUndefined();
    expect(schema.model.fields.map(({ name }) => name)).toEqual([
      'leftKey',
      'rightKey',
      'order',
    ]);
    expect(schema.targets[0].keys).toEqual([]);
    expect(schema.model.fields[2]?.targetKey).toBeUndefined();
    expect(schema.notices).toContainEqual({
      column: 'order',
      field: 'order',
      code: 'unsupportedKey',
    });
  });
});

it('follows nested file controls and reads immutable business snapshots without treating JSON as files', () => {
  const single = {
    name: 'receipt',
    type: 'belongsTo',
    target: 'files',
  } as const;
  const pkg = approvalPackage();
  const model = {
    ...compileVersion({
      id: '1',
      key: pkg.key,
      hash: 'h',
      envHash: 'e',
      files: Object.fromEntries(pkg.files),
      env: {},
    }),
    documentModel: compileFieldModel({
      fields: [
        { name: 'group', type: 'hasOne', fields: [single] },
        {
          name: 'rows',
          type: 'hasMany',
          fields: [{ name: 'proofs', type: 'hasMany', target: 'files' }],
        },
        {
          name: 'customer',
          type: 'belongsTo',
          target: 'customers',
          snapshot: [single],
        },
        { name: 'extra', type: 'json' },
        { ...single, name: 'locked', readOnly: true },
      ],
    }),
  };
  for (const name of ['rows', 'group'])
    expect(canUpload(model, new Map([[name, 'req']]))).toBe(true);
  for (const name of ['customer', 'extra', 'locked'])
    expect(canUpload(model, new Map([[name, 'edit']]))).toBe(false);
  const access = new Map(
    ['group', 'rows', 'customer', 'extra'].map((name) => [name, 'read']),
  );
  expect(canUpload(model, access)).toBe(false);
  const ids = new Set<string>();
  collectAttachments(ids, model, access, {
    group: { receipt: { fileId: 'a' } },
    rows: [{ proofs: [{ fileId: 'b' }, { fileId: 'c' }] }],
    customer: { receipt: { fileId: 'd' } },
    extra: { fileId: 'forged' },
    locked: { fileId: 'hidden' },
  });
  collectAttachments(
    ids,
    model,
    access,
    {
      group: {
        from: { receipt: { fileId: 'old' } },
        to: { receipt: { fileId: 'new' } },
      },
    },
    true,
  );
  expect(ids).toEqual(new Set(['a', 'b', 'c', 'd', 'old', 'new']));
});
