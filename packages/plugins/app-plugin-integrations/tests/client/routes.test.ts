import { SYSTEM_SETTINGS_CATEGORIES } from '@nocobase/app-client/plugins';
import { describe, expect, it } from 'vitest';

import routes from '../../client/routes.js';

describe('@nocobase/app-plugin-integrations client routes', () => {
  it('puts the Integrations page in the System category behind its settings item', () => {
    const [contribution] = routes(undefined);
    expect(contribution).toMatchObject({
      routes: [
        expect.objectContaining({
          name: 'integrationsSettings',
          parent: SYSTEM_SETTINGS_CATEGORIES.system,
          path: '/integrations',
          authz: {
            resource: { type: 'settings', id: 'integrations' },
            action: 'read',
          },
        }),
      ],
    });
  });

  it('declares nothing for an application that routes the page itself', () => {
    expect(routes({ routes: false })).toEqual([]);
  });
});
