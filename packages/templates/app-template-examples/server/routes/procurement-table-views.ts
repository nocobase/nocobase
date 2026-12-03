import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { lifecycleExampleServiceToken } from '@nocobase/app-plugin-lifecycle-example/server';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ProcurementRecord } from '../../shared/procurement.js';
import {
  PROCUREMENT_TABLE_PATH,
  procurementTableSource,
  tableViewsRegistered,
} from '../../shared/procurement-table.js';
import { ProcurementService } from '../providers/procurement.js';

/**
 * The procurement list as the table with table settings reads it: the same rows, scope and capability checks as
 * `GET /api/procurement`, with the table's conditions, search and sort. It exists only while the application registers
 * `@nocobase/app-plugin-table-views`; otherwise this contributes no route and never loads the plugin.
 */
export const procurementTableViewsRoutes = defineApiRoutes(
  (app: Application) => {
    const root = new Hono();
    if (!tableViewsRegistered(app) || !app.container.has(databaseManagerToken))
      return root;
    // Loaded on the first request, which only a registered application receives.
    let loaded: Promise<
      typeof import('@nocobase/app-plugin-table-views/server')
    > | null = null;
    const viewQuery = () =>
      (loaded ??= import('@nocobase/app-plugin-table-views/server'));
    const service = new ProcurementService(
      app.container.resolve(databaseManagerToken).connection(),
      app.container.resolve(lifecycleExampleServiceToken).runtime,
      app.container.resolve(authorizationToken),
    );
    const router = new Hono<AuthEnv>();
    router.get(
      '/',
      app.container
        .resolve(authenticationToken)
        .required({ scopedKeys: false }),
      async (c, next) => {
        service.require(await service.actor(c.get('auth')!.user.id));
        await next();
      },
      describeRoute({
        tags: ['Procurement'],
        operationId: 'procurementTableList',
        summary:
          'List your requests and designated reviews with table settings',
        description:
          'The procurement list with the conditions, search and sort of its table settings. Requires a native session and the request or review capability; rows keep the applicant/designated-reviewer scope.',
        responses: {
          200: listResponse(
            ProcurementRecord,
            z.object({
              total: z.number(),
              page: z.number(),
              pageSize: z.number(),
            }),
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator(
        'query',
        z.object({
          filter: z.string().max(4000).optional(),
          orderBy: z.string().max(200).optional(),
          search: z.string().max(160).optional(),
          page: z.coerce.number().int().min(1).default(1),
          pageSize: z.coerce.number().int().min(1).max(100).default(20),
        }),
      ),
      async (c) => {
        const { parseViewQuery, viewFilter, viewSort } = await viewQuery();
        const input = c.req.valid('query');
        const view = parseViewQuery(procurementTableSource, input);
        return c.json(
          await service.list(await service.actor(c.get('auth')!.user.id), {
            q: '',
            page: input.page,
            pageSize: input.pageSize,
            where: viewFilter(procurementTableSource, view),
            sort: viewSort(view.sort, {
              fallback: [{ id: 'createdAt', desc: true }],
            }),
          }),
        );
      },
    );
    return root.route(`/${PROCUREMENT_TABLE_PATH}`, router);
  },
);
