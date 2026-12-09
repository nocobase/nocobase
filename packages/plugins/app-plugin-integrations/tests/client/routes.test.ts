import { describe, expect, it } from 'vitest';

import routes from '../../client/routes.js';

describe('@nocobase/app-plugin-integrations client routes', () => {
  it('declares the Integrations category and the Connections settings page behind its settings item', () => {
    const declared = routes(undefined);
    const [contribution] = declared;
    expect(contribution).toMatchObject({
      routes: expect.arrayContaining([
        expect.objectContaining({ name: 'integrations', category: true }),
        expect.objectContaining({
          name: 'integrationsSettings',
          parent: 'integrations',
          path: '/integrations/connections',
          authz: {
            resource: { type: 'settings', id: 'integrations' },
            action: 'read',
          },
        }),
      ]),
    });
  });

  it('declares nothing for an application that routes the page itself', () => {
    expect(routes({ routes: false })).toEqual([]);
  });
});
