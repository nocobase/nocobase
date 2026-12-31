import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { z } from 'zod';
import {
  approvalExtensionsToken,
  approvalViewsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  centerSchemas,
  holds,
  requireAction,
  tags,
  viewerOf,
  PeopleQuery,
  ApprovalFlowsError,
  approvalRouteMiddleware,
  noStore,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsListPeople: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const { PersonSchema } = centerSchemas(app);
    // An extension's administrator actions (such as handing tasks over) may pick people for others too, disabled
    // people included; without one, disabled people are not listed.
    const lookup = container.has(approvalExtensionsToken)
      ? container.resolve(approvalExtensionsToken).peopleLookup
      : { detailed: [], disabled: [] };
    const mention = (keys: readonly string[]) =>
      keys.map((key) => `\`${key}\``);
    const pickers = [
      '`approvalFlows.documents/manage`',
      ...mention(lookup.detailed),
      '`approvalFlows.flows/configure`',
    ];
    const anyOf = async (
      c: Parameters<typeof holds>[0],
      keys: readonly string[],
    ) => {
      for (const key of keys) if (await holds(c, key)) return true;
      return false;
    };
    const router = approvalRouter();
    router.get(
      '/approvalFlows/people',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsListPeople'),
        summary: 'Look people up',
        description: `Active people for the person pickers: whoever can start an approval with a writable people field, has an open task (to transfer it or add signers), or holds ${pickers.slice(0, -1).join(', ')} or ${pickers.at(-1)}. Ids, display names and account names that differ from them; people who share a display name are marked \`ambiguous\`. Who configures approvals or manages documents also sees every account name, a masked email and role keys, to tell same-named people apart. ${lookup.disabled.length ? `\`disabled=true\` needs ${mention(lookup.disabled).join(' or ')}.` : '`disabled=true` is refused (`FEATURE_UNAVAILABLE`): no installed extension lists disabled people.'}`,
        responses: {
          200: listResponse(PersonSchema, z.object({})),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', PeopleQuery),
      async (c) => {
        const query = c.req.valid('query');
        const viewer = await viewerOf(c);
        // Who configures approvals or manages documents picks people for others and may tell namesakes apart.
        const detailed =
          viewer.canManage ||
          (await anyOf(c, lookup.detailed)) ||
          // Configuring people needs `view` as well, on the person's side and on an agent run's.
          (await holds(
            c,
            'approvalFlows.flows/view',
            'approvalFlows.flows/configure',
          ));
        if (
          !detailed &&
          (viewer.scopedKey ||
            (!(await views().hasOpenTask(viewer)) &&
              !(
                query.approvalKey &&
                (await views().hasStartablePeopleField(
                  query.approvalKey,
                  viewer,
                ))
              )))
        )
          throw new ApprovalFlowsError(
            'PERMISSION_DENIED',
            'People lookup is unavailable here.',
          );
        if (query.ids && !detailed)
          throw new ApprovalFlowsError(
            'PERMISSION_DENIED',
            'Looking people up by id is unavailable here.',
          );
        if (query.disabled) {
          if (!lookup.disabled.length)
            throw new ApprovalFlowsError(
              'FEATURE_UNAVAILABLE',
              'Listing disabled people needs an extension that uses them.',
            );
          if (!(await anyOf(c, lookup.disabled)))
            await requireAction(c, lookup.disabled[0]);
        }
        return c.json({
          data: await views().people(
            query.q,
            query.ids?.length ?? query.pageSize,
            {
              ...(query.ids ? { allowedIds: query.ids } : {}),
              disabled: query.disabled === true,
              detailed,
            },
          ),
          meta: {},
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListPeople;
