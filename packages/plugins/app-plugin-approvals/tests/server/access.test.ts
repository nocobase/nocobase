import { describe, expect, it } from 'vitest';

import {
  ACTION_RISKS,
  BUSINESS_KEYS,
  HUMAN_ONLY_KEYS,
  PAGES,
  RESOURCE_TYPE,
} from '../../shared/access.js';
import { registerBusinesses } from '../../server/providers/authorization.js';
import { ApprovalAccessRegistry } from '../../server/spi.js';
import { holds } from '../../server/routes/http.js';
import enUS from '../../server/locales/en-US.js';
import zhCN from '../../server/locales/zh-CN.js';

describe('approval business actions', () => {
  it('offers the community actions under the approvalFlows prefix', () => {
    expect(RESOURCE_TYPE).toBe('approvalFlows');
    expect(BUSINESS_KEYS.map(({ key }) => key)).toEqual([
      'approvalFlows.flows/view',
      'approvalFlows.flows/manage',
      'approvalFlows.flows/configure',
      'approvalFlows.flows/delete',
      'approvalFlows.documents/view',
      'approvalFlows.documents/manage',
    ]);
    expect(PAGES).toEqual([]);
  });

  it('registers each business as a resource, with the human-only reason, its risk, its former type, and a title in both locales', () => {
    const defined: {
      id: string;
      usedOn: { page: string; linkPage: boolean }[];
      legacyAliases: { type: string; id: string }[];
      actions: Record<
        string,
        {
          humanOnly?: { key: string };
          risk?: string;
          agentDefault?: boolean;
          requires?: string[];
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
    for (const { id, legacyAliases, usedOn } of defined) {
      expect(legacyAliases).toEqual([{ type: RESOURCE_TYPE, id }]);
      expect(usedOn).toEqual([{ page: 'approvals-admin', linkPage: false }]);
    }
    for (const { key, business, action } of BUSINESS_KEYS) {
      const local = business.slice(business.indexOf('.') + 1);
      const registeredAction = defined.find(({ id }) => id === business)
        ?.actions[action];
      expect(registeredAction).toBeDefined();
      expect(registeredAction?.humanOnly?.key).toBe(
        HUMAN_ONLY_KEYS.includes(key)
          ? `access.businesses.${local}.actions.${action}.humanOnly`
          : undefined,
      );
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
    // Changing approvals is one permission: agents may hold it, its risk is high, and the role editor explains it.
    expect(flowActions?.['manage']).toMatchObject({
      risk: 'high',
      description: {
        key: 'access.businesses.flows.actions.manage.description',
      },
    });
    expect(flowActions?.['manage']?.humanOnly).toBeUndefined();
    const documentActions = defined.find(
      ({ id }) => id === 'approvalFlows.documents',
    )?.actions;
    expect(documentActions?.['view']?.requires).toBeUndefined();
    // Managing approvals is the community's one administrator permission; a person decides it, never an agent.
    expect(documentActions?.['manage']).toMatchObject({
      requires: ['view'],
      risk: 'sensitive',
      humanOnly: {
        key: 'access.businesses.documents.actions.manage.humanOnly',
      },
    });
    // What a person alone decides is never turned on without a confirmation.
    for (const key of HUMAN_ONLY_KEYS) {
      expect(ACTION_RISKS[key]).toBeDefined();
    }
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
    expect(enUS.access.retainedAction).toBeTruthy();
    expect(zhCN.access.retainedAction).toBeTruthy();
  });

  it('refuses a scoped API key what agents may do but keys may not', async () => {
    const context = (keyScope?: object) =>
      ({
        get: (name: string) =>
          name === 'authz'
            ? { identity: { keyScope }, can: async () => true }
            : undefined,
      }) as never;
    for (const key of [
      'approvalFlows.flows/configure',
      'approvalFlows.flows/manage',
    ]) {
      expect(await holds(context(), key)).toBe(true);
      expect(await holds(context({ keyId: 'scoped' }), key)).toBe(false);
    }
    expect(
      await holds(context({ keyId: 'scoped' }), 'approvalFlows.flows/view'),
    ).toBe(true);
  });
});
