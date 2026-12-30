import { describe, expect, it } from 'vitest';

import {
  ACTION_RISKS,
  BUSINESS_KEYS,
  PAGES,
  RESOURCE_TYPE,
} from '../../shared/access.js';
import { registerBusinesses } from '../../server/providers/authorization.js';
import { ApprovalAccessRegistry } from '../../server/spi.js';
import { communityRouteMetadata } from '../../server/route-kit.js';
import { apiSuggestionsOf } from '../../../../app/app-cli-client/src/lib/envelope.ts';
import { ApprovalFlowsError } from '../../server/errors.js';
import { toApiError, holds } from '../../server/routes/http.js';
import enUS from '../../server/locales/en-US.js';
import zhCN from '../../server/locales/zh-CN.js';

it('delivers recovery steps through the CLI without losing error details', () => {
  for (const code of [
    'DRAFT_CHANGED',
    'SETTINGS_CHANGED',
    'VERSION_FROZEN',
    'VERSION_ACTIVE',
    'ENV_MISSING',
    'NO_CURRENT_VERSION',
    'CODE_NOT_ALLOWED',
    'DRAFT_HAS_ERRORS',
    'DEFINITION_INVALID',
  ] as const) {
    const details = {
      key: 'expense',
      no: 2,
      missing: [{ nodeKey: 'manager' }],
    };
    const error = toApiError(new ApprovalFlowsError(code, 'Failed', details));
    expect(error.metadata).toMatchObject(details);
    const steps = apiSuggestionsOf(error.metadata);
    expect(steps).toEqual([{ message: expect.any(String) }]);
    if (code === 'ENV_MISSING')
      expect(steps?.[0]?.message).toContain('manager');
  }
});

it.each([
  [
    'HAS_DOCUMENTS',
    { key: 'expense', documents: 1 },
    'approvals settings update expense --enabled=false',
  ],
  ['HAS_DOCUMENTS', { key: 'expense', no: 1 }, 'Keep this version'],
  [
    'VERSION_IS_CURRENT',
    { key: 'expense', no: 2 },
    'approvals versions enable expense <other-no> --revision <revision> --enable-flow=false',
  ],
] as const)(
  'explains a refused deletion for %s with %j',
  (code, details, expected) => {
    const error = toApiError(new ApprovalFlowsError(code, 'Failed', details));
    expect(error.metadata).toMatchObject(details);
    const message = apiSuggestionsOf(error.metadata)?.[0]?.message;
    expect(message).toContain(expected);
    if ('no' in details)
      expect(message).not.toMatch(/disable|settings update/i);
  },
);

describe('approval business actions', () => {
  it('describes community operations to extensions, one or several actions each', () => {
    expect(
      communityRouteMetadata('approvalFlowsTerminateDocument')['x-cli'],
    ).toMatchObject({
      action: 'approvalFlows.documents/manage',
      requiresAll: ['approvalFlows.documents/view'],
    });
    expect(
      communityRouteMetadata('approvalFlowsListPeople')['x-cli'],
    ).toMatchObject({
      command: 'approvals people list',
      requiresAny: [
        'approvalFlows.flows/configure',
        'approvalFlows.documents/manage',
      ],
    });
    for (const id of [
      'approvalFlowsEnableVersion',
      'approvalFlowsPatchSettings',
    ]) {
      expect(communityRouteMetadata(id)).toMatchObject({
        'x-cli': {
          command: id.endsWith('Version')
            ? 'approvals versions enable'
            : 'approvals settings update',
          confirm: expect.any(String),
          action: 'approvalFlows.flows/publish',
          requiresAll: ['approvalFlows.flows/view'],
        },
      });
    }
    expect(communityRouteMetadata('approvalFlowsApproveTask')['x-cli']).toEqual(
      { hidden: true, identities: ['person'] },
    );
  });

  it('offers the community actions under the approvalFlows prefix', () => {
    expect(RESOURCE_TYPE).toBe('approvalFlows');
    expect(BUSINESS_KEYS.map(({ key }) => key)).toEqual([
      'approvalFlows.flows/view',
      'approvalFlows.flows/manage',
      'approvalFlows.flows/code',
      'approvalFlows.flows/publish',
      'approvalFlows.flows/configure',
      'approvalFlows.flows/delete',
      'approvalFlows.documents/view',
      'approvalFlows.documents/manage',
    ]);
    expect(PAGES).toEqual(['settings.approvals']);
  });

  it('registers each business as a resource, with its risk, its former type, and a title in both locales', () => {
    const defined: {
      id: string;
      surface?: string;
      usedOn: string[];
      legacyAliases: { type: string; id: string }[];
      actions: Record<
        string,
        {
          humanOnly?: unknown;
          risk?: string;
          agentDefault?: boolean;
          requires?: string[];
          defaultFor?: string[];
        }
      >;
    }[] = [];
    registerBusinesses({
      resources: {
        define: (definition: (typeof defined)[number]) =>
          defined.push(definition),
      },
    } as never);
    expect(defined.map(({ id }) => id)).toEqual([
      'approvalFlows.flows',
      'approvalFlows.documents',
    ]);
    for (const { id, legacyAliases, surface, usedOn } of defined) {
      expect(legacyAliases).toEqual([{ type: RESOURCE_TYPE, id }]);
      expect(surface).toBe('settings');
      expect(usedOn).toEqual(['settings.approvals']);
    }
    // Opening the page in the role editor turns on viewing flows, and nothing else.
    expect(
      defined.flatMap(({ id, actions }) =>
        Object.entries(actions).flatMap(([action, { defaultFor }]) =>
          defaultFor ? [[`${id}/${action}`, defaultFor]] : [],
        ),
      ),
    ).toEqual([['approvalFlows.flows/view', ['settings.approvals']]]);
    for (const { key, business, action } of BUSINESS_KEYS) {
      const registeredAction = defined.find(({ id }) => id === business)
        ?.actions[action];
      expect(registeredAction).toBeDefined();
      expect(registeredAction?.humanOnly).toBeUndefined();
      expect(registeredAction?.risk).toBe(ACTION_RISKS[key]);
      expect(registeredAction?.agentDefault).toBeUndefined();
    }
    // Each action is checked with the actions it requires, so no grant or agent reaches it without them.
    const flowActions = defined.find(
      ({ id }) => id === 'approvalFlows.flows',
    )?.actions;
    expect(flowActions?.['view']?.requires).toBeUndefined();
    for (const action of ['manage', 'configure', 'delete'])
      expect(flowActions?.[action]?.requires).toEqual(['view']);
    expect(flowActions?.['code']).toMatchObject({
      risk: 'high',
      requires: ['view', 'manage'],
    });
    expect(flowActions?.['publish']).toMatchObject({
      risk: 'high',
      requires: ['view'],
    });
    expect(flowActions?.['manage']).toMatchObject({
      risk: 'sensitive',
      description: {
        key: 'access.businesses.flows.actions.manage.description',
      },
    });
    const documentActions = defined.find(
      ({ id }) => id === 'approvalFlows.documents',
    )?.actions;
    expect(documentActions?.['view']?.requires).toBeUndefined();
    // Managing approvals is the community's one administrator permission; a key or an agent has to be ticked for it.
    expect(documentActions?.['manage']).toMatchObject({
      requires: ['view'],
      risk: 'sensitive',
    });
    for (const { business, action } of BUSINESS_KEYS) {
      const local = business.slice(business.indexOf('.') + 1) as
        'flows' | 'documents';
      const en = enUS.access.businesses[local].actions as Record<
        string,
        { title: string }
      >;
      const zh = zhCN.access.businesses[local].actions as Record<
        string,
        { title: string }
      >;
      expect(en[action]?.title).toBeTruthy();
      expect(zh[action]?.title).toBeTruthy();
    }
  });

  it('registers the Approvals Pro actions it lacks as retained, and leaves those Approvals Pro contributes to it', () => {
    type Action = {
      description?: { key: string };
      requires?: string[];
      agentDefault?: boolean;
    };
    const register = (registry?: ApprovalAccessRegistry) => {
      const defined: { id: string; actions: Record<string, Action> }[] = [];
      registerBusinesses(
        {
          resources: {
            define: (definition: (typeof defined)[number]) =>
              defined.push(definition),
          },
        } as never,
        registry,
      );
      return Object.fromEntries(
        defined.map(({ id, actions }) => [id, actions]),
      );
    };
    const community = register();
    expect(Object.keys(community['approvalFlows.flows']!)).toEqual([
      'view',
      'manage',
      'code',
      'publish',
      'configure',
      'delete',
    ]);
    expect(Object.keys(community['approvalFlows.documents']!)).toEqual([
      'view',
      'manage',
      'handover',
    ]);

    const registry = new ApprovalAccessRegistry();
    registry.contribute('approvalFlows.documents', [
      { action: 'view', title: { key: 'view', ns: 'test' } },
      {
        action: 'manage',
        title: { key: 'manage', ns: 'test' },
        requires: ['view'],
        risk: 'sensitive',
      },
    ]);
    const documents = register(registry)['approvalFlows.documents']!;
    expect(documents['manage']).toEqual({
      title: { key: 'manage', ns: 'test' },
      requires: ['view'],
      risk: 'sensitive',
    });
    expect(documents['handover']?.description?.key).toBe(
      'access.retainedAction',
    );
    for (const { access } of [enUS, zhCN])
      expect(access.businesses.documents.actions.handover.title).toBeTruthy();
    expect(enUS.access.retainedAction).toBeTruthy();
    expect(zhCN.access.retainedAction).toBeTruthy();
  });

  it('holds a scoped API key to the actions it was given, whatever their risk', async () => {
    const given = 'delete';
    const context = {
      get: (name: string) =>
        name === 'authz'
          ? {
              identity: { keyScope: { keyId: 'scoped' } },
              can: async ({ action }: { action: string }) => action === given,
            }
          : undefined,
    } as never;
    expect(await holds(context, 'approvalFlows.flows/delete')).toBe(true);
    expect(await holds(context, 'approvalFlows.flows/manage')).toBe(false);
    expect(await holds(context, 'approvalFlows.documents/manage')).toBe(false);
  });
});
