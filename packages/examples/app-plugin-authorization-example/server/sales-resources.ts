import { buildFilter } from '@nocobase/repository-input';
import type { ResourceDefinition } from '@nocobase/authorization/core';
import { label, PROJECTS, QUOTES, ORDERS } from '../catalog.js';

export const projectReference = {
  type: 'resource',
  id: 'example.sales.projects',
} as const;
export const quoteReference = {
  type: 'resource',
  id: 'example.sales.quotes',
} as const;
export const orderReference = {
  type: 'resource',
  id: 'example.sales.orders',
} as const;

const projectFields = [
  'id',
  'title',
  'region',
  'ownerId',
  'confidential',
  'notes',
] as const;
const quoteFields = [
  'id',
  'projectId',
  'preparedById',
  'preparedByName',
  'title',
  'amount',
  'status',
  'notes',
] as const;
const orderFields = [
  'id',
  'projectId',
  'quoteId',
  'title',
  'status',
  'deliveryReference',
] as const;
const activeCarriers = {
  key: 'customFilter',
  params: {
    filter: buildFilter((filter) => filter.boolean('active').isTrue()),
  },
};

const createCheck = { fields: ['id', 'title', 'done'] };
const updateCheck = { fields: ['title', 'done'] };
const collaborator = { through: { fields: ['note'] } };

export const salesResources: readonly ResourceDefinition[] = [
  {
    id: projectReference.id,
    title: label('sales.projects'),
    collection: PROJECTS,
    usedOn: [projectReference.id],
    actions: {
      view: { title: label('sales.view'), defaultFor: [projectReference.id] },
      edit: { title: label('sales.editProject') },
    },
  },
  {
    id: quoteReference.id,
    title: label('sales.quotes'),
    collections: { quotes: QUOTES, projects: PROJECTS },
    usedOn: [quoteReference.id],
    actions: {
      view: {
        title: label('sales.view'),
        defaultFor: [quoteReference.id],
        scopes: [{ slot: 'quotes', on: 'read', fields: quoteFields }],
      },
      edit: {
        title: label('sales.editQuote'),
        scopes: [{ slot: 'quotes', on: 'update', fields: ['amount', 'notes'] }],
      },
      submit: {
        title: label('sales.submit'),
        scopes: [
          { slot: 'projects', on: 'read', fields: projectFields },
          { slot: 'quotes', on: 'update', fields: ['status'] },
        ],
      },
    },
  },
  {
    id: orderReference.id,
    title: label('sales.orders'),
    collections: { orders: ORDERS },
    usedOn: [orderReference.id],
    actions: {
      view: {
        title: label('sales.view'),
        defaultFor: [orderReference.id],
        scopes: [
          {
            slot: 'orders',
            on: 'read',
            fields: orderFields,
            relations: {
              carrier: { fields: ['id', 'title'] },
              checks: createCheck,
              collaborators: { fields: ['id', 'title'] },
            },
          },
        ],
      },
      manageRelations: {
        title: label('sales.manageRelations'),
        scopes: [
          {
            slot: 'orders',
            on: 'update',
            fields: [],
            relations: {
              carrier: {
                recordAccess: [activeCarriers],
                connect: {},
                disconnect: {},
              },
              checks: {
                create: createCheck,
                update: updateCheck,
                upsert: { create: createCheck, update: updateCheck },
                delete: {},
              },
              collaborators: {
                recordAccess: [activeCarriers],
                connect: collaborator,
                set: collaborator,
                disconnect: {},
              },
            },
          },
        ],
      },
      deliver: {
        title: label('sales.deliver'),
        scopes: [
          {
            slot: 'orders',
            on: 'update',
            fields: ['status', 'deliveryReference'],
          },
        ],
      },
    },
  },
];
export const salesCollections = [
  {
    name: PROJECTS,
    title: label('sales.projects'),
    actions: ['read', 'update'],
  },
  { name: QUOTES, title: label('sales.quotes'), actions: ['read', 'update'] },
  { name: ORDERS, title: label('sales.orders'), actions: ['read', 'update'] },
];
