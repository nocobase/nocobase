import { Stamp } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import routes, { adminRoutes, centerRoutes } from '../../client/routes.js';

const DOCUMENTS_VIEW = {
  resource: { type: 'resource', id: 'approvalFlows.documents' },
  action: 'view',
};
const FLOWS_VIEW = {
  resource: { type: 'resource', id: 'approvalFlows.flows' },
  action: 'view',
};

describe('@nocobase/app-plugin-approvals client routes', () => {
  it('opens the todo center to every signed-in person and lists approval management for either business', () => {
    expect(centerRoutes.routes[0]).toMatchObject({
      name: 'approvals',
      path: '/approvals',
      auth: 'required',
      authz: 'skip',
    });
    expect(routes).toHaveLength(2);
    const admin = adminRoutes.routes[0];
    expect(admin?.navigation?.icon).toBe(Stamp);
    // Either business opens the settings item; each tab still needs its own view (ui.md 2).
    expect(admin?.authz).toEqual([DOCUMENTS_VIEW, FLOWS_VIEW]);
    const child = (name: string) =>
      admin?.children?.find((item) => item.name === name);
    expect(child('approvals-admin-flows')).toMatchObject({
      path: 'flows',
      authz: FLOWS_VIEW,
    });
    expect(child('approvals-admin-list')).toMatchObject({
      path: 'items',
      authz: DOCUMENTS_VIEW,
    });
    expect(child('approvals-admin-item')).toMatchObject({
      path: 'items/:id',
      authz: DOCUMENTS_VIEW,
    });
  });
});
