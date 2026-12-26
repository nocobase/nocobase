/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it, vi } from 'vitest';
import { AIContextDatasourceManager } from '../manager/ai-context-datasource-manager';

describe('AIContextDatasourceManager', () => {
  it('should serialize datetime-like values before returning query records', async () => {
    const repository = {
      find: vi.fn().mockResolvedValue([
        {
          order_time: new Date('2026-04-10T12:35:11.627Z'),
        },
      ]),
      count: vi.fn().mockResolvedValue(1),
    };
    const collection = {
      repository,
      getField: vi.fn().mockReturnValue({
        options: {
          name: 'order_time',
          type: 'datetimeTz',
        },
      }),
    };
    const ds = {
      acl: {
        allowManager: {
          isAllowed: vi.fn().mockResolvedValue(true),
        },
      },
      collectionManager: {
        getCollection: vi.fn().mockReturnValue(collection),
      },
    };
    const plugin = {
      app: {
        dataSourceManager: {
          get: vi.fn().mockReturnValue(ds),
        },
      },
      log: {
        warn: vi.fn(),
      },
    };

    const manager = new AIContextDatasourceManager(plugin as any);
    const result = await manager.query(
      {} as any,
      {
        datasource: 'service_en',
        collectionName: 'orders',
        fields: ['order_time'],
        filter: {},
        sort: [],
        limit: 10,
        offset: 0,
      } as any,
    );

    expect(result?.records).toEqual([
      [
        {
          name: 'order_time',
          type: 'datetimeTz',
          value: '2026-04-10T12:35:11.627Z',
        },
      ],
    ]);
  });

  it('should query appended associations and serialize dotted relation fields', async () => {
    const repository = {
      find: vi.fn().mockResolvedValue([
        {
          title: 'Open task',
          due_date: '2026-07-20',
          related_item: {
            display_name: 'Related item',
          },
          assigned_user: {
            nickname: 'User Alpha',
          },
        },
      ]),
      count: vi.fn().mockResolvedValue(1),
    };
    const relatedItemCollection = {
      getField: vi.fn().mockReturnValue({
        options: {
          name: 'display_name',
          type: 'string',
        },
      }),
    };
    const assignedUserCollection = {
      getField: vi.fn().mockReturnValue({
        options: {
          name: 'nickname',
          type: 'string',
        },
      }),
    };
    const collection = {
      repository,
      getField: vi.fn((name: string) => {
        const fields = {
          title: {
            options: {
              name: 'title',
              type: 'string',
            },
          },
          due_date: {
            options: {
              name: 'due_date',
              type: 'dateOnly',
            },
          },
          related_item: {
            options: {
              name: 'related_item',
              type: 'belongsTo',
            },
            isRelationField: () => true,
            targetCollection: () => relatedItemCollection,
          },
          assigned_user: {
            options: {
              name: 'assigned_user',
              type: 'belongsTo',
            },
            isRelationField: () => true,
            targetCollection: () => assignedUserCollection,
          },
        };
        return fields[name];
      }),
    };
    const ds = {
      acl: {
        allowManager: {
          isAllowed: vi.fn().mockResolvedValue(true),
        },
      },
      collectionManager: {
        getCollection: vi.fn().mockReturnValue(collection),
      },
    };
    const plugin = {
      app: {
        dataSourceManager: {
          get: vi.fn().mockReturnValue(ds),
        },
      },
      log: {
        warn: vi.fn(),
      },
    };

    const manager = new AIContextDatasourceManager(plugin as any);
    const result = await manager.query(
      {} as any,
      {
        datasource: 'main',
        collectionName: 'task_items',
        fields: ['title', 'due_date', 'related_item.display_name', 'assigned_user.nickname'],
        appends: ['related_item', 'assigned_user'],
        filter: {
          status: {
            $eq: 'open',
          },
        },
        sort: ['due_date'],
        limit: 1,
        offset: 0,
      } as any,
    );

    expect(repository.find).toHaveBeenCalledWith({
      fields: ['title', 'due_date', 'related_item.display_name', 'assigned_user.nickname'],
      appends: ['related_item', 'assigned_user'],
      filter: {
        status: {
          $eq: 'open',
        },
      },
      sort: ['due_date'],
      offset: 0,
      limit: 1,
    });
    expect(result?.records).toEqual([
      [
        {
          name: 'title',
          type: 'string',
          value: 'Open task',
        },
        {
          name: 'due_date',
          type: 'dateOnly',
          value: '2026-07-20',
        },
        {
          name: 'related_item.display_name',
          type: 'string',
          value: 'Related item',
        },
        {
          name: 'assigned_user.nickname',
          type: 'string',
          value: 'User Alpha',
        },
      ],
    ]);
  });

  it('should resolve the current user variable in the role data scope filter', async () => {
    const repository = {
      find: vi.fn().mockResolvedValue([{ id: 1 }]),
      count: vi.fn().mockResolvedValue(1),
    };
    const collection = {
      repository,
      getField: vi.fn().mockReturnValue({
        options: {
          name: 'id',
          type: 'bigInt',
        },
      }),
    };
    const ds = {
      acl: {
        allowManager: {
          isAllowed: vi.fn().mockResolvedValue(false),
        },
        can: vi.fn().mockReturnValue({
          params: {
            filter: {
              $and: [{ employee_id: { $eq: '{{$user.id}}' } }],
            },
          },
        }),
      },
      collectionManager: {
        getCollection: vi.fn().mockReturnValue(collection),
      },
    };
    const plugin = {
      app: {
        dataSourceManager: {
          get: vi.fn().mockReturnValue(ds),
        },
      },
      log: {
        warn: vi.fn(),
      },
    };
    const ctx = {
      state: {
        currentRoles: ['member'],
        currentUser: { id: 7 },
      },
      db: {
        getFieldByPath: vi.fn().mockReturnValue({}),
        getRepository: vi.fn().mockReturnValue({
          findOne: vi.fn().mockResolvedValue({ id: 7 }),
        }),
      },
    };

    const manager = new AIContextDatasourceManager(plugin as any);
    const result = await manager.query(
      ctx as any,
      {
        datasource: 'ai_external_mysql',
        collectionName: 'orders',
        fields: ['id'],
        filter: {},
        sort: [],
        limit: 10,
        offset: 0,
      } as any,
    );

    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: {
          $and: [{}, { $and: [{ employee_id: { $eq: 7 } }] }],
        },
      }),
    );
    expect(result?.total).toBe(1);
  });

  it('should apply the user X-Timezone header to date filters for timezone-aware fields', async () => {
    const repository = {
      find: vi.fn().mockResolvedValue([{ id: 1 }]),
      count: vi.fn().mockResolvedValue(1),
    };
    const collection = {
      repository,
      getField: vi.fn((name: string) => {
        if (name === 'paid_at') {
          return {
            options: {
              name: 'paid_at',
              type: 'datetimeTz',
            },
          };
        }
        return {
          options: {
            name,
            type: 'bigInt',
          },
        };
      }),
    };
    const ds = {
      acl: {
        allowManager: {
          isAllowed: vi.fn().mockResolvedValue(true),
        },
      },
      collectionManager: {
        getCollection: vi.fn().mockReturnValue(collection),
      },
    };
    const plugin = {
      app: {
        dataSourceManager: {
          get: vi.fn().mockReturnValue(ds),
        },
      },
      log: {
        warn: vi.fn(),
      },
    };
    const ctx = {
      get: vi.fn((key: string) => (key.toLowerCase() === 'x-timezone' ? '+01:00' : '')),
    };

    const manager = new AIContextDatasourceManager(plugin as any);
    await manager.query(
      ctx as any,
      {
        datasource: 'main',
        collectionName: 'orders',
        fields: ['id'],
        filter: {
          paid_at: {
            $dateOn: '2026-12-01',
          },
        },
        limit: 10,
        offset: 0,
      } as any,
    );

    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: {
          paid_at: {
            $dateOn: '2026-12-01+01:00',
          },
        },
      }),
    );
    expect(repository.count).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: {
          paid_at: {
            $dateOn: '2026-12-01+01:00',
          },
        },
      }),
    );
  });

  it('should preserve dateOnly/datetimeNoTz fields, parse nested/relation date filters, and not mutate caller arrays', async () => {
    const repository = {
      find: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    };
    const customerCollection = {
      getField: vi.fn((name: string) =>
        name === 'created_at'
          ? {
              options: {
                name: 'created_at',
                type: 'datetimeTz',
              },
            }
          : undefined,
      ),
    };
    const collection = {
      repository,
      getField: vi.fn((name: string) => {
        const fields = {
          id: { options: { name: 'id', type: 'bigInt' } },
          paid_at: { options: { name: 'paid_at', type: 'datetimeTz' } },
          due_date: { options: { name: 'due_date', type: 'dateOnly' } },
          local_dt: { options: { name: 'local_dt', type: 'datetimeNoTz' } },
          customer: {
            options: { name: 'customer', type: 'belongsTo' },
            isRelationField: () => true,
            targetCollection: () => customerCollection,
          },
        };
        return fields[name];
      }),
    };
    const ds = {
      acl: {
        allowManager: {
          isAllowed: vi.fn().mockResolvedValue(true),
        },
      },
      collectionManager: {
        getCollection: vi.fn().mockReturnValue(collection),
      },
    };
    const plugin = {
      app: {
        dataSourceManager: {
          get: vi.fn().mockReturnValue(ds),
        },
      },
      log: {
        warn: vi.fn(),
      },
    };
    const ctx = {
      request: {
        header: {
          'x-timezone': '+01:00',
        },
      },
    };

    const dateRange = ['2026-12-01', '2026-12-05'];
    const manager = new AIContextDatasourceManager(plugin as any);
    await manager.query(
      ctx as any,
      {
        datasource: 'main',
        collectionName: 'orders',
        fields: ['id'],
        filter: {
          $and: [
            { due_date: { $dateOn: '2026-12-01' } },
            { local_dt: { $dateAfter: '2026-12-01' } },
            { 'customer.created_at': { $dateOn: '2026-12-01' } },
            { paid_at: { $dateBetween: dateRange } },
            { paid_at: { $dateBefore: '2026-12-01+08:00' } },
          ],
        },
        limit: 10,
        offset: 0,
      } as any,
    );

    expect(dateRange).toEqual(['2026-12-01', '2026-12-05']);
    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: {
          $and: [
            { due_date: { $dateOn: '2026-12-01' } },
            { local_dt: { $dateAfter: '2026-12-01' } },
            { customer: { created_at: { $dateOn: '2026-12-01+01:00' } } },
            { paid_at: { $dateBetween: ['2026-12-01', '2026-12-05', '[]', '+01:00'] } },
            { paid_at: { $dateBefore: '2026-12-01+08:00' } },
          ],
        },
      }),
    );
  });

  it('should normalize IANA X-Timezone headers for date filters and merge cleanly with ACL data scope', async () => {
    const repository = {
      find: vi.fn().mockResolvedValue([{ id: 1 }]),
      count: vi.fn().mockResolvedValue(1),
    };
    const collection = {
      repository,
      getField: vi.fn((name: string) => ({
        options: {
          name,
          type: name === 'paid_at' ? 'datetimeTz' : 'bigInt',
        },
      })),
    };
    const ds = {
      acl: {
        allowManager: {
          isAllowed: vi.fn().mockResolvedValue(false),
        },
        can: vi.fn().mockReturnValue({
          params: {
            filter: {
              $and: [{ employee_id: { $eq: '{{$user.id}}' } }],
            },
          },
        }),
      },
      collectionManager: {
        getCollection: vi.fn().mockReturnValue(collection),
      },
    };
    const plugin = {
      app: {
        dataSourceManager: {
          get: vi.fn().mockReturnValue(ds),
        },
      },
      log: {
        warn: vi.fn(),
      },
    };
    const ctx = {
      get: vi.fn((key: string) => (key.toLowerCase() === 'x-timezone' ? 'Asia/Shanghai' : '')),
      state: {
        currentRoles: ['member'],
        currentUser: { id: 7 },
      },
      db: {
        getFieldByPath: vi.fn().mockReturnValue({}),
        getRepository: vi.fn().mockReturnValue({
          findOne: vi.fn().mockResolvedValue({ id: 7 }),
        }),
      },
    };

    const manager = new AIContextDatasourceManager(plugin as any);
    await manager.query(
      ctx as any,
      {
        datasource: 'main',
        collectionName: 'orders',
        fields: ['id'],
        filter: {
          paid_at: {
            $dateOn: '2026-12-01',
          },
        },
        limit: 10,
        offset: 0,
      } as any,
    );

    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: {
          $and: [{ paid_at: { $dateOn: '2026-12-01+08:00' } }, { $and: [{ employee_id: { $eq: 7 } }] }],
        },
      }),
    );
  });
});
