/**
 * A stand-in for an HR system, so the example works without one: `GET /api/userSyncExample/organization` answers
 * fictional people to whoever sends the demo key. A real source plugin has no such route.
 */
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  cliRoute,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import type { HrData } from './hr-source.js';

export const DEMO_API_KEY = 'demo-hr-key';

export const demoData: HrData = {
  departments: [
    { id: 'd-1', name: 'Product', parentId: null },
    { id: 'd-2', name: 'Frontend', parentId: 'd-1' },
    { id: 'd-3', name: 'Backend', parentId: 'd-1' },
    { id: 'd-4', name: 'Sales', parentId: null },
  ],
  employees: [
    {
      id: 'e-1001',
      account: 'emma.wilson',
      name: 'Emma Wilson',
      email: 'emma.wilson@example.com',
      departmentId: 'd-1',
    },
    {
      id: 'e-1002',
      account: 'liam.chen',
      name: 'Liam Chen',
      email: 'liam.chen@example.com',
      departmentId: 'd-2',
    },
    {
      id: 'e-1003',
      account: 'sofia.garcia',
      name: 'Sofia Garcia',
      departmentId: 'd-3',
    },
    {
      id: 'e-1004',
      account: 'noah.kim',
      name: 'Noah Kim',
      email: 'noah.kim@example.com',
    },
  ],
};

const demoHr: AppApiRouteContribution<AppPluginApplication> = defineApiRoutes(
  () =>
    new Hono().get(
      '/userSyncExample/organization',
      describeRoute({
        ...cliRoute(false),
        hide: true,
        operationId: 'userSyncExampleGetOrganization',
        summary: 'Read the fictional organization of the user sync example',
        description:
          'Stands in for an HR system. Expects the demo key as a bearer token.',
        tags: ['UserSyncExample'],
        security: [],
        'x-agent-read-opt-out': 'It only plays the part of an external system.',
        responses: {
          200: { description: 'Fictional departments and employees.' },
          401: { description: 'The demo key is missing or wrong.' },
        },
      }),
      (context) =>
        context.req.header('authorization') === `Bearer ${DEMO_API_KEY}`
          ? context.json(demoData)
          : context.json({ message: 'Wrong key.' }, 401),
    ),
);

export default demoHr;
